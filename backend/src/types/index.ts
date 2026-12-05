export type CategorySlug = 'audio' | 'wearables' | 'workstations' | 'gaming';
export type ProductStatus = 'draft' | 'active' | 'archived';
export type UserRole = 'customer' | 'admin';
export type UserStatus = 'active' | 'suspended' | 'anonymized';
export type CartStatus = 'active' | 'converted' | 'abandoned';
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'refunded';
export type ReviewStatus = 'published' | 'hidden';
export type SubscriberStatus = 'subscribed' | 'unsubscribed';
export type MerchantInquiryStatus = 'new' | 'reviewed' | 'contacted' | 'archived';

// ENT-001
export interface CategoryEntity {
  id: string;
  slug: CategorySlug;
  displayIndex: string;
  label: string;
  description: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

// ENT-002
export interface ProductEntity {
  id: string;
  categoryId: string;
  category: CategorySlug;
  slug: string;
  name: string;
  priceCents: number;
  originalPriceCents: number | null;
  stock: number;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  specs: Record<string, string>;
  tags: string[];
  featured: boolean;
  spotlight: boolean;
  status: ProductStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

// ENT-003
export interface UserEntity {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

// ENT-004
export interface CartEntity {
  id: string;
  userId: string | null;
  sessionTokenHash: string | null;
  status: CartStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

// ENT-005
export interface CartItemEntity {
  id: string;
  cartId: string;
  productId: string;
  qty: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  recipientName: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  countryCode: string;
}

// ENT-006
export interface OrderEntity {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerEmail: string;
  guestLookupToken: string;
  status: OrderStatus;
  currency: 'USD';
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  shippingAddress: ShippingAddress;
  paymentProviderRef: string | null;
  trackingNumber: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ENT-007
export interface OrderItemEntity {
  id: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceCents: number;
  qty: number;
  lineTotalCents: number;
}

// ENT-008
export interface WishlistItemEntity {
  id: string;
  userId: string;
  productId: string;
  createdAt: string;
}

// ENT-009
export interface ReviewEntity {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  orderId: string;
  rating: number;
  quote: string;
  status: ReviewStatus;
  createdAt: string;
}

// ENT-010
export interface NewsletterSubscriberEntity {
  id: string;
  email: string;
  status: SubscriberStatus;
  consentedAt: string;
  unsubscribedAt: string | null;
}

// ENT-011
export interface MerchantInquiryEntity {
  id: string;
  companyName: string;
  contactEmail: string;
  category: string;
  message: string;
  status: MerchantInquiryStatus;
  createdAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  role: UserRole;
  expiresAt: string;
}
