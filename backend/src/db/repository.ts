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

export interface CheckoutIdempotencyRecord {
  orderId: string;
  orderNumber: string;
  checkoutUrl: string;
}

export interface SettleOrderResult {
  outcome: 'paid' | 'duplicate_ignored' | 'already_settled' | 'refunded_insufficient_stock' | 'not_found';
  order?: OrderEntity;
}

/**
 * VoltiqRepository defines the async persistence boundary implemented by both
 * PostgresRepository (Neon PostgreSQL, ADR-002) and MemoryRepository (local tests).
 */
export interface VoltiqRepository {
  readonly driver: 'neon-postgres' | 'memory-dev';
  healthCheck(): Promise<boolean>;
  close(): Promise<void>;

  // Categories & Products (ENT-001, ENT-002)
  listCategories(): Promise<CategoryEntity[]>;
  listProducts(filters: {
    category?: string;
    q?: string;
    onlyFeatured?: boolean;
    sort: 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';
    limit: number;
  }): Promise<ProductEntity[]>;
  findProductBySlug(slug: string, activeOnly?: boolean): Promise<ProductEntity | null>;
  findProductById(id: string): Promise<ProductEntity | null>;
  updateProductAdmin(
    slug: string,
    patch: {
      priceCents?: number;
      originalPriceCents?: number | null;
      stock?: number;
      status?: ProductStatus;
      featured?: boolean;
      expectedVersion?: number;
    }
  ): Promise<{ product?: ProductEntity; conflict?: boolean; notFound?: boolean }>;

  // Users & Sessions (ENT-003)
  findUserByEmail(email: string): Promise<UserEntity | null>;
  findUserById(id: string): Promise<UserEntity | null>;
  createUser(user: UserEntity): Promise<UserEntity>;
  createSession(session: SessionRecord): Promise<void>;
  findSession(tokenHash: string): Promise<SessionRecord | null>;
  deleteSession(tokenHash: string): Promise<void>;

  // Cart & CartItems (ENT-004, ENT-005)
  getOrCreateActiveCart(owner: { userId?: string; guestTokenHash?: string; newGuestTokenHash?: string }): Promise<CartEntity>;
  findActiveCartByGuestHash(guestTokenHash: string): Promise<CartEntity | null>;
  listCartItemsWithProducts(cartId: string): Promise<Array<{ item: CartItemEntity; product: ProductEntity }>>;
  upsertCartItem(cartId: string, productId: string, qty: number): Promise<void>;
  mergeCarts(guestCartId: string, userCartId: string): Promise<number>;
  markCartConverted(cartId: string): Promise<void>;

  // Orders, OrderItems & Idempotency (ENT-006, ENT-007)
  findCheckoutIdempotency(key: string): Promise<CheckoutIdempotencyRecord | null>;
  nextOrderNumber(): Promise<string>;
  createPendingOrder(
    order: OrderEntity,
    items: OrderItemEntity[],
    idempotency?: { key: string; checkoutUrl: string }
  ): Promise<void>;
  settleOrderFromWebhook(eventId: string, orderId: string): Promise<SettleOrderResult>;
  listOrdersByUser(userId: string): Promise<Array<{ order: OrderEntity; items: OrderItemEntity[] }>>;
  findOrderByGuestToken(guestToken: string): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null>;
  findOrderById(orderId: string): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null>;
  updateOrderStatus(
    orderId: string,
    patch: { status: OrderStatus; trackingNumber?: string; deliveredAt?: string }
  ): Promise<{ order: OrderEntity; items: OrderItemEntity[] } | null>;

  // Wishlist (ENT-008)
  listWishlistProducts(userId: string): Promise<ProductEntity[]>;
  setWishlistItem(userId: string, productId: string, action?: 'add' | 'remove'): Promise<boolean>;

  // Reviews (ENT-009)
  listPublishedReviews(productId: string): Promise<ReviewEntity[]>;
  findDeliveredOrderIdForProduct(userId: string, productId: string): Promise<string | null>;
  hasUserReviewedProduct(userId: string, productId: string): Promise<boolean>;
  createReviewAndUpdateProduct(review: ReviewEntity): Promise<{ rating: number; reviewCount: number }>;

  // Engagement (ENT-010, ENT-011)
  upsertNewsletterSubscriber(email: string): Promise<{ created: boolean }>;
  createMerchantInquiry(inquiry: MerchantInquiryEntity): Promise<MerchantInquiryEntity>;
}
