import type { DataStore } from '../db/store.ts';
import type { ReviewEntity, UserEntity } from '../types/index.ts';
import type { CartCheckoutService } from './cart-checkout.service.ts';
import { ApiError } from '../middleware/error-handler.ts';
import { hashPassword, newId, randomToken, sha256, verifyPassword } from '../lib/crypto.ts';
import {
  isValidSlug,
  normalizeEmail,
  validatePassword,
  validateReviewInput,
} from '../lib/validation.ts';
import { toProductDTO, type ProductDTO } from './catalog.service.ts';

export interface PublicUserDTO {
  id: string;
  email: string;
  displayName: string;
  role: UserEntity['role'];
}

// CMP-005: Identity, Wishlist & Verified Reviews Module
export class AuthCustomerService {
  private store: DataStore;
  private cartCheckout: CartCheckoutService;

  constructor(store: DataStore, cartCheckout: CartCheckoutService) {
    this.store = store;
    this.cartCheckout = cartCheckout;
  }

  // API-007 (register or login with email/password)
  authenticate(input: {
    mode?: unknown;
    email: unknown;
    password: unknown;
    displayName?: unknown;
    guestCartToken?: string;
  }): { user: PublicUserDTO; sessionToken: string; mergedCartItems: number } {
    const email = normalizeEmail(input.email);
    if (!email) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please enter a valid email address.');
    }

    const mode = input.mode === 'register' ? 'register' : 'login';
    let user: UserEntity | undefined;

    if (mode === 'register') {
      const pwIssues = validatePassword(input.password);
      if (pwIssues.length > 0) {
        throw new ApiError(400, 'VALIDATION_FAILED', pwIssues[0].message, pwIssues);
      }
      const existing = this.store.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        throw new ApiError(409, 'CONFLICT', 'An account with this email already exists.');
      }
      const displayName =
        typeof input.displayName === 'string' && input.displayName.trim().length >= 2
          ? input.displayName.trim().slice(0, 120)
          : email.split('@')[0];

      const nowIso = new Date().toISOString();
      user = {
        id: newId(),
        email,
        displayName,
        passwordHash: hashPassword(input.password as string),
        role: 'customer',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.store.users.push(user);
    } else {
      if (typeof input.password !== 'string' || input.password.length === 0) {
        throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password.');
      }
      user = this.store.users.find(
        (u) => u.email.toLowerCase() === email && u.status === 'active'
      );
      if (!user || !user.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
        throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password.');
      }
    }

    const sessionToken = randomToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    this.store.sessions.set(sha256(sessionToken), {
      tokenHash: sha256(sessionToken),
      userId: user.id,
      role: user.role,
      expiresAt,
    });

    const mergedCartItems = this.cartCheckout.mergeGuestCartIntoUser(input.guestCartToken, user.id);

    return {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
      },
      sessionToken,
      mergedCartItems,
    };
  }

  logout(sessionToken: string | undefined): void {
    if (!sessionToken) return;
    this.store.sessions.delete(sha256(sessionToken));
  }

  listWishlist(userId: string): ProductDTO[] {
    const productIds = new Set(
      this.store.wishlistItems.filter((w) => w.userId === userId).map((w) => w.productId)
    );
    return this.store.products
      .filter((p) => p.status === 'active' && productIds.has(p.id))
      .map(toProductDTO);
  }

  // API-009 (UC-004)
  toggleWishlistItem(
    userId: string,
    input: { productSlug: unknown; action?: unknown }
  ): { saved: boolean; productSlug: string } {
    if (!isValidSlug(input.productSlug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid productSlug.');
    }
    const product = this.store.products.find(
      (p) => p.slug === input.productSlug && p.status === 'active'
    );
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${input.productSlug}' was not found.`);
    }

    const idx = this.store.wishlistItems.findIndex(
      (w) => w.userId === userId && w.productId === product.id
    );
    const desired =
      input.action === 'add' ? true : input.action === 'remove' ? false : idx === -1;

    if (desired && idx === -1) {
      this.store.wishlistItems.push({
        id: newId(),
        userId,
        productId: product.id,
        createdAt: new Date().toISOString(),
      });
    } else if (!desired && idx !== -1) {
      this.store.wishlistItems.splice(idx, 1);
    }

    return { saved: desired, productSlug: product.slug };
  }

  // API-012 (UC-006, BR-006)
  createVerifiedReview(
    user: UserEntity,
    slug: string,
    input: { rating: unknown; quote: unknown }
  ): { review: ReviewEntity; productRating: number; reviewCount: number } {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product slug.');
    }

    const validated = validateReviewInput(input);
    if (validated.issues.length > 0 || validated.rating === undefined || !validated.quote) {
      throw new ApiError(400, 'VALIDATION_FAILED', validated.issues[0].message, validated.issues);
    }

    const product = this.store.products.find((p) => p.slug === slug && p.status === 'active');
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    // BR-006: Must own a delivered order containing this product
    const deliveredOrder = this.store.orders.find(
      (o) =>
        o.userId === user.id &&
        o.status === 'delivered' &&
        this.store.orderItems.some((oi) => oi.orderId === o.id && oi.productId === product.id)
    );
    if (!deliveredOrder) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Only verified buyers with a delivered order can review this product.'
      );
    }

    const duplicate = this.store.reviews.find(
      (r) => r.userId === user.id && r.productId === product.id
    );
    if (duplicate) {
      throw new ApiError(409, 'CONFLICT', 'You have already reviewed this product.');
    }

    const review: ReviewEntity = {
      id: newId(),
      productId: product.id,
      userId: user.id,
      authorName: user.displayName,
      orderId: deliveredOrder.id,
      rating: validated.rating,
      quote: validated.quote,
      status: 'published',
      createdAt: new Date().toISOString(),
    };
    this.store.reviews.push(review);

    const prevTotal = product.rating * product.reviewCount;
    product.reviewCount += 1;
    product.rating = Number(((prevTotal + validated.rating) / product.reviewCount).toFixed(2));
    product.updatedAt = new Date().toISOString();

    return {
      review,
      productRating: product.rating,
      reviewCount: product.reviewCount,
    };
  }
}
