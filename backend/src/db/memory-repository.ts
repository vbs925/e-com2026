import type {
  CartEntity,
  CartItemEntity,
  CategoryEntity,
  MerchantInquiryEntity,
  OrderEntity,
  OrderItemEntity,
  OrderStatus,
  ProductEntity,
  ProductStatus,
  ReviewEntity,
  SessionRecord,
  UserEntity,
} from '../types/index.ts';
import type {
  CheckoutIdempotencyRecord,
  SettleOrderResult,
  VoltiqRepository,
} from './repository.ts';
import { DataStore } from './store.ts';
import { newId } from '../lib/crypto.ts';

/**
 * In-memory implementation of VoltiqRepository used for fast offline unit/integration
 * tests and zero-setup local dev when DATABASE_URL is not configured.
 */
export class MemoryRepository implements VoltiqRepository {
  readonly driver = 'memory-dev' as const;
  readonly store: DataStore;

  constructor(store = new DataStore()) {
    this.store = store;
  }

  async healthCheck(): Promise<boolean> {
    return true;
  }

  async close(): Promise<void> {}

  async listCategories(): Promise<CategoryEntity[]> {
    return [...this.store.categories].sort((a, b) =>
      a.displayIndex.localeCompare(b.displayIndex)
    );
  }

  async listProducts(filters: {
    category?: string;
    q?: string;
    onlyFeatured?: boolean;
    sort: 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';
    limit: number;
  }): Promise<ProductEntity[]> {
    const query = filters.q?.trim().toLowerCase() ?? '';
    let items = this.store.products.filter((p) => {
      if (p.status !== 'active') return false;
      if (filters.category && p.category !== filters.category) return false;
      if (filters.onlyFeatured && !p.featured) return false;
      if (query) {
        const matches =
          p.name.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.tags.some((t) => t.toLowerCase().includes(query)) ||
          Object.values(p.specs).some((v) => v.toLowerCase().includes(query));
        if (!matches) return false;
      }
      return true;
    });

    items = [...items].sort((a, b) => {
      if (filters.sort === 'price_asc') return a.priceCents - b.priceCents;
      if (filters.sort === 'price_desc') return b.priceCents - a.priceCents;
      if (filters.sort === 'rating_desc') return b.rating - a.rating;
      return Number(b.featured) - Number(a.featured);
    });

    return items.slice(0, filters.limit);
  }

  async findProductBySlug(slug: string, activeOnly = true): Promise<ProductEntity | null> {
    const found = this.store.products.find(
      (p) => p.slug === slug && (!activeOnly || p.status === 'active')
    );
    return found ?? null;
  }

  async findProductById(id: string): Promise<ProductEntity | null> {
    return this.store.products.find((p) => p.id === id) ?? null;
  }

  async updateProductAdmin(
    slug: string,
    patch: {
      priceCents?: number;
      originalPriceCents?: number | null;
      stock?: number;
      status?: ProductStatus;
      featured?: boolean;
      expectedVersion?: number;
    }
  ): Promise<{ product?: ProductEntity; conflict?: boolean; notFound?: boolean }> {
    const product = this.store.products.find((p) => p.slug === slug);
    if (!product) return { notFound: true };
    if (patch.expectedVersion !== undefined && patch.expectedVersion !== product.version) {
      return { conflict: true };
    }
    if (patch.priceCents !== undefined) product.priceCents = patch.priceCents;
    if (patch.originalPriceCents !== undefined) product.originalPriceCents = patch.originalPriceCents;
    if (patch.stock !== undefined) product.stock = patch.stock;
    if (patch.status !== undefined) product.status = patch.status;
    if (patch.featured !== undefined) product.featured = patch.featured;
    product.version += 1;
    product.updatedAt = new Date().toISOString();
    return { product };
  }

  async findUserByEmail(email: string): Promise<UserEntity | null> {
    return (
      this.store.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null
    );
  }

  async findUserById(id: string): Promise<UserEntity | null> {
    return this.store.users.find((u) => u.id === id) ?? null;
  }

  async createUser(user: UserEntity): Promise<UserEntity> {
    this.store.users.push(user);
    return user;
  }

  async createSession(session: SessionRecord): Promise<void> {
    this.store.sessions.set(session.tokenHash, session);
  }

  async findSession(tokenHash: string): Promise<SessionRecord | null> {
    return this.store.sessions.get(tokenHash) ?? null;
  }

  async deleteSession(tokenHash: string): Promise<void> {
    this.store.sessions.delete(tokenHash);
  }

  async getOrCreateActiveCart(owner: {
    userId?: string;
    guestTokenHash?: string;
    newGuestTokenHash?: string;
  }): Promise<CartEntity> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 86400 * 1000).toISOString();

    if (owner.userId) {
      let cart = this.store.carts.find((c) => c.userId === owner.userId && c.status === 'active');
      if (!cart) {
        cart = {
          id: newId(),
          userId: owner.userId,
          sessionTokenHash: null,
          status: 'active',
          expiresAt,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        };
        this.store.carts.push(cart);
      }
      return cart;
    }

    if (owner.guestTokenHash) {
      const existing = await this.findActiveCartByGuestHash(owner.guestTokenHash);
      if (existing) return existing;
    }

    const cart: CartEntity = {
      id: newId(),
      userId: null,
      sessionTokenHash: owner.newGuestTokenHash ?? null,
      status: 'active',
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    this.store.carts.push(cart);
    return cart;
  }

  async findActiveCartByGuestHash(guestTokenHash: string): Promise<CartEntity | null> {
    return (
      this.store.carts.find(
        (c) => c.sessionTokenHash === guestTokenHash && c.status === 'active'
      ) ?? null
    );
  }

  async listCartItemsWithProducts(
    cartId: string
  ): Promise<Array<{ item: CartItemEntity; product: ProductEntity }>> {
    const rows = this.store.cartItems.filter((ci) => ci.cartId === cartId);
    const result: Array<{ item: CartItemEntity; product: ProductEntity }> = [];
    for (const item of rows) {
      const product = this.store.products.find(
        (p) => p.id === item.productId && p.status === 'active'
      );
      if (product) result.push({ item, product });
    }
    return result;
  }

  async upsertCartItem(cartId: string, productId: string, qty: number): Promise<void> {
    const idx = this.store.cartItems.findIndex(
      (ci) => ci.cartId === cartId && ci.productId === productId
    );
    const nowIso = new Date().toISOString();
    if (qty === 0) {
      if (idx !== -1) this.store.cartItems.splice(idx, 1);
    } else if (idx !== -1) {
      this.store.cartItems[idx].qty = qty;
      this.store.cartItems[idx].updatedAt = nowIso;
    } else {
      this.store.cartItems.push({
        id: newId(),
        cartId,
        productId,
        qty,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  async mergeCarts(guestCartId: string, userCartId: string): Promise<number> {
    const guestItems = this.store.cartItems.filter((ci) => ci.cartId === guestCartId);
    const nowIso = new Date().toISOString();
    let merged = 0;

    for (const gi of guestItems) {
      const product = this.store.products.find(
        (p) => p.id === gi.productId && p.status === 'active'
      );
      if (!product || product.stock <= 0) continue;
      const maxAllowed = Math.min(10, product.stock);
      const existing = this.store.cartItems.find(
        (ui) => ui.cartId === userCartId && ui.productId === gi.productId
      );
      if (existing) {
        existing.qty = Math.min(maxAllowed, existing.qty + gi.qty);
        existing.updatedAt = nowIso;
      } else {
        this.store.cartItems.push({
          id: newId(),
          cartId: userCartId,
          productId: gi.productId,
          qty: Math.min(maxAllowed, gi.qty),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
      merged += gi.qty;
    }

    const guestCart = this.store.carts.find((c) => c.id === guestCartId);
    if (guestCart) guestCart.status = 'converted';
    this.store.cartItems = this.store.cartItems.filter((ci) => ci.cartId !== guestCartId);
    return merged;
  }

  async markCartConverted(cartId: string): Promise<void> {
    const cart = this.store.carts.find((c) => c.id === cartId);
    if (cart) cart.status = 'converted';
    this.store.cartItems = this.store.cartItems.filter((ci) => ci.cartId !== cartId);
  }

  async findCheckoutIdempotency(key: string): Promise<CheckoutIdempotencyRecord | null> {
    return this.store.checkoutIdempotency.get(key) ?? null;
  }

  async nextOrderNumber(): Promise<string> {
    return this.store.nextOrderNumber();
  }

  async createPendingOrder(
    order: OrderEntity,
    items: OrderItemEntity[],
    idempotency?: { key: string; checkoutUrl: string }
  ): Promise<void> {
    this.store.orders.push(order);
    this.store.orderItems.push(...items);
    if (idempotency) {
      this.store.checkoutIdempotency.set(idempotency.key, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        checkoutUrl: idempotency.checkoutUrl,
      });
    }
  }

  async settleOrderFromWebhook(eventId: string, orderId: string): Promise<SettleOrderResult> {
    if (this.store.processedWebhookEvents.has(eventId)) {
      return { outcome: 'duplicate_ignored' };
    }
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) return { outcome: 'not_found' };
    if (order.status !== 'pending_payment') {
      this.store.processedWebhookEvents.add(eventId);
      return { outcome: 'already_settled', order };
    }

    const items = this.store.orderItems.filter((oi) => oi.orderId === order.id);
    const nowIso = new Date().toISOString();
    const ok = items.every((item) => {
      const p = this.store.products.find((prod) => prod.id === item.productId);
      return p !== undefined && p.stock >= item.qty;
    });

    if (!ok) {
      order.status = 'refunded';
      order.updatedAt = nowIso;
      this.store.processedWebhookEvents.add(eventId);
      return { outcome: 'refunded_insufficient_stock', order };
    }

    for (const item of items) {
      const p = this.store.products.find((prod) => prod.id === item.productId)!;
      p.stock -= item.qty;
      p.updatedAt = nowIso;
    }

    order.status = 'paid';
    order.paidAt = nowIso;
    order.updatedAt = nowIso;

    if (order.userId) {
      const activeCart = this.store.carts.find(
        (c) => c.userId === order.userId && c.status === 'active'
      );
      if (activeCart) await this.markCartConverted(activeCart.id);
    }

    this.store.processedWebhookEvents.add(eventId);
    return { outcome: 'paid', order };
  }

  async listOrdersByUser(
    userId: string
  ): Promise<Array<{ order: OrderEntity; items: OrderItemEntity[] }>> {
    return this.store.orders
      .filter((o) => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => ({
        order,
        items: this.store.orderItems.filter((oi) => oi.orderId === order.id),
      }));
  }

  async findOrderByGuestToken(
    guestToken: string
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const order = this.store.orders.find((o) => o.guestLookupToken === guestToken);
    if (!order) return null;
    return { order, items: this.store.orderItems.filter((oi) => oi.orderId === order.id) };
  }

  async findOrderById(
    orderId: string
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) return null;
    return { order, items: this.store.orderItems.filter((oi) => oi.orderId === order.id) };
  }

  async updateOrderStatus(
    orderId: string,
    patch: { status: OrderStatus; trackingNumber?: string; deliveredAt?: string }
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null> {
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) return null;
    order.status = patch.status;
    if (patch.trackingNumber !== undefined) order.trackingNumber = patch.trackingNumber;
    if (patch.deliveredAt !== undefined) order.deliveredAt = patch.deliveredAt;
    order.updatedAt = new Date().toISOString();
    return { order, items: this.store.orderItems.filter((oi) => oi.orderId === order.id) };
  }

  async listWishlistProducts(userId: string): Promise<ProductEntity[]> {
    const ids = new Set(
      this.store.wishlistItems.filter((w) => w.userId === userId).map((w) => w.productId)
    );
    return this.store.products.filter((p) => p.status === 'active' && ids.has(p.id));
  }

  async setWishlistItem(
    userId: string,
    productId: string,
    action?: 'add' | 'remove'
  ): Promise<boolean> {
    const idx = this.store.wishlistItems.findIndex(
      (w) => w.userId === userId && w.productId === productId
    );
    const desired = action === 'add' ? true : action === 'remove' ? false : idx === -1;
    if (desired && idx === -1) {
      this.store.wishlistItems.push({
        id: newId(),
        userId,
        productId,
        createdAt: new Date().toISOString(),
      });
    } else if (!desired && idx !== -1) {
      this.store.wishlistItems.splice(idx, 1);
    }
    return desired;
  }

  async listPublishedReviews(productId: string): Promise<ReviewEntity[]> {
    return this.store.reviews
      .filter((r) => r.productId === productId && r.status === 'published')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findDeliveredOrderIdForProduct(userId: string, productId: string): Promise<string | null> {
    const found = this.store.orders.find(
      (o) =>
        o.userId === userId &&
        o.status === 'delivered' &&
        this.store.orderItems.some((oi) => oi.orderId === o.id && oi.productId === productId)
    );
    return found?.id ?? null;
  }

  async hasUserReviewedProduct(userId: string, productId: string): Promise<boolean> {
    return this.store.reviews.some((r) => r.userId === userId && r.productId === productId);
  }

  async createReviewAndUpdateProduct(
    review: ReviewEntity
  ): Promise<{ rating: number; reviewCount: number }> {
    this.store.reviews.push(review);
    const product = this.store.products.find((p) => p.id === review.productId)!;
    const prevTotal = product.rating * product.reviewCount;
    product.reviewCount += 1;
    product.rating = Number(((prevTotal + review.rating) / product.reviewCount).toFixed(2));
    product.updatedAt = new Date().toISOString();
    return { rating: product.rating, reviewCount: product.reviewCount };
  }

  async upsertNewsletterSubscriber(email: string): Promise<{ created: boolean }> {
    const existing = this.store.newsletterSubscribers.find((s) => s.email === email);
    const nowIso = new Date().toISOString();
    if (existing) {
      if (existing.status === 'unsubscribed') {
        existing.status = 'subscribed';
        existing.consentedAt = nowIso;
        existing.unsubscribedAt = null;
      }
      return { created: false };
    }
    this.store.newsletterSubscribers.push({
      id: newId(),
      email,
      status: 'subscribed',
      consentedAt: nowIso,
      unsubscribedAt: null,
    });
    return { created: true };
  }

  async createMerchantInquiry(inquiry: MerchantInquiryEntity): Promise<MerchantInquiryEntity> {
    this.store.merchantInquiries.push(inquiry);
    return inquiry;
  }
}
