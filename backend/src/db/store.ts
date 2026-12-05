import type {
  CartEntity,
  CartItemEntity,
  CategoryEntity,
  MerchantInquiryEntity,
  NewsletterSubscriberEntity,
  OrderEntity,
  OrderItemEntity,
  ProductEntity,
  ReviewEntity,
  SessionRecord,
  UserEntity,
  WishlistItemEntity,
} from '../types/index.ts';
import {
  buildSeedCategories,
  buildSeedProducts,
  buildSeedReviews,
  buildSeedUsers,
} from './seed.ts';

/**
 * DataStore holds VOLTIQ's entities (ENT-001..ENT-011) in memory for instant local
 * dev and unit/integration tests, matching the exact schema in src/db/schema.sql.
 * Swap to a Neon/Supabase PostgreSQL repository implementation once DATABASE_URL is configured (ADR-002).
 */
export class DataStore {
  categories: CategoryEntity[];
  products: ProductEntity[];
  users: UserEntity[];
  carts: CartEntity[];
  cartItems: CartItemEntity[];
  orders: OrderEntity[];
  orderItems: OrderItemEntity[];
  wishlistItems: WishlistItemEntity[];
  reviews: ReviewEntity[];
  newsletterSubscribers: NewsletterSubscriberEntity[];
  merchantInquiries: MerchantInquiryEntity[];
  sessions: Map<string, SessionRecord>;
  checkoutIdempotency: Map<string, { orderId: string; orderNumber: string; checkoutUrl: string }>;
  processedWebhookEvents: Set<string>;
  orderSequence: number;

  constructor() {
    this.categories = buildSeedCategories();
    this.products = buildSeedProducts();
    this.users = buildSeedUsers();
    this.carts = [];
    this.cartItems = [];
    this.orders = [];
    this.orderItems = [];
    this.wishlistItems = [];
    this.reviews = buildSeedReviews();
    this.newsletterSubscribers = [];
    this.merchantInquiries = [];
    this.sessions = new Map();
    this.checkoutIdempotency = new Map();
    this.processedWebhookEvents = new Set();
    this.orderSequence = 1;
  }

  nextOrderNumber(): string {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const seq = String(this.orderSequence++).padStart(4, '0');
    return `VLQ-${datePart}-${seq}`;
  }
}
