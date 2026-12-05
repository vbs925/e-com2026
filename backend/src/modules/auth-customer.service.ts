import type { VoltiqRepository } from '../db/repository.ts';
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
  private repo: VoltiqRepository;
  private cartCheckout: CartCheckoutService;

  constructor(repo: VoltiqRepository, cartCheckout: CartCheckoutService) {
    this.repo = repo;
    this.cartCheckout = cartCheckout;
  }

  // API-015: Check whether an email is already registered in the database
  async checkAccountExists(emailInput: unknown): Promise<{ exists: boolean; email: string }> {
    const email = normalizeEmail(emailInput);
    if (!email) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please enter a valid email address.');
    }
    const found = await this.repo.findUserByEmail(email);
    return {
      exists: Boolean(found && found.status === 'active'),
      email,
    };
  }

  // API-007
  async authenticate(input: {
    mode?: unknown;
    email: unknown;
    password: unknown;
    displayName?: unknown;
    guestCartToken?: string;
  }): Promise<{ user: PublicUserDTO; sessionToken: string; mergedCartItems: number }> {
    const email = normalizeEmail(input.email);
    if (!email) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please enter a valid email address.');
    }

    const mode = input.mode === 'register' ? 'register' : 'login';
    let user: UserEntity | null = null;

    if (mode === 'register') {
      const pwIssues = validatePassword(input.password);
      if (pwIssues.length > 0) {
        throw new ApiError(400, 'VALIDATION_FAILED', pwIssues[0].message, pwIssues);
      }
      const existing = await this.repo.findUserByEmail(email);
      if (existing) {
        throw new ApiError(409, 'CONFLICT', 'An account with this email already exists.');
      }
      const displayName =
        typeof input.displayName === 'string' && input.displayName.trim().length >= 2
          ? input.displayName.trim().slice(0, 120)
          : email.split('@')[0];

      const nowIso = new Date().toISOString();
      user = await this.repo.createUser({
        id: newId(),
        email,
        displayName,
        passwordHash: hashPassword(input.password as string),
        role: 'customer',
        status: 'active',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } else {
      if (typeof input.password !== 'string' || input.password.length === 0) {
        throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password.');
      }
      const found = await this.repo.findUserByEmail(email);
      if (!found || found.status !== 'active') {
        throw new ApiError(
          404,
          'ACCOUNT_NOT_FOUND',
          'No account found for this email. Please create an account to continue.'
        );
      }
      if (!found.passwordHash || !verifyPassword(input.password, found.passwordHash)) {
        throw new ApiError(401, 'UNAUTHENTICATED', 'Incorrect password. Please try again.');
      }
      user = found;
    }

    const sessionToken = randomToken(32);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await this.repo.createSession({
      tokenHash: sha256(sessionToken),
      userId: user.id,
      role: user.role,
      expiresAt,
    });

    const mergedCartItems = await this.cartCheckout.mergeGuestCartIntoUser(
      input.guestCartToken,
      user.id
    );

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

  async logout(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken) return;
    await this.repo.deleteSession(sha256(sessionToken));
  }

  async listWishlist(userId: string): Promise<ProductDTO[]> {
    const products = await this.repo.listWishlistProducts(userId);
    return products.map(toProductDTO);
  }

  // API-009 (UC-004)
  async toggleWishlistItem(
    userId: string,
    input: { productSlug: unknown; action?: unknown }
  ): Promise<{ saved: boolean; productSlug: string }> {
    if (!isValidSlug(input.productSlug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid productSlug.');
    }
    const product = await this.repo.findProductBySlug(input.productSlug, true);
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${input.productSlug}' was not found.`);
    }

    const action =
      input.action === 'add' || input.action === 'remove' ? input.action : undefined;
    const saved = await this.repo.setWishlistItem(userId, product.id, action);
    return { saved, productSlug: product.slug };
  }

  // API-012 (UC-006, BR-006)
  async createVerifiedReview(
    user: UserEntity,
    slug: string,
    input: { rating: unknown; quote: unknown }
  ): Promise<{ review: ReviewEntity; productRating: number; reviewCount: number }> {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product slug.');
    }

    const validated = validateReviewInput(input);
    if (validated.issues.length > 0 || validated.rating === undefined || !validated.quote) {
      throw new ApiError(400, 'VALIDATION_FAILED', validated.issues[0].message, validated.issues);
    }

    const product = await this.repo.findProductBySlug(slug, true);
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    const deliveredOrderId = await this.repo.findDeliveredOrderIdForProduct(user.id, product.id);
    if (!deliveredOrderId) {
      throw new ApiError(
        403,
        'FORBIDDEN',
        'Only verified buyers with a delivered order can review this product.'
      );
    }

    const alreadyReviewed = await this.repo.hasUserReviewedProduct(user.id, product.id);
    if (alreadyReviewed) {
      throw new ApiError(409, 'CONFLICT', 'You have already reviewed this product.');
    }

    const review: ReviewEntity = {
      id: newId(),
      productId: product.id,
      userId: user.id,
      authorName: user.displayName,
      orderId: deliveredOrderId,
      rating: validated.rating,
      quote: validated.quote,
      status: 'published',
      createdAt: new Date().toISOString(),
    };

    const agg = await this.repo.createReviewAndUpdateProduct(review);
    return {
      review,
      productRating: agg.rating,
      reviewCount: agg.reviewCount,
    };
  }
}
