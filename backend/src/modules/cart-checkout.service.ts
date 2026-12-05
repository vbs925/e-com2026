import type { DataStore } from '../db/store.ts';
import type { CartEntity, OrderEntity, OrderItemEntity, OrderStatus } from '../types/index.ts';
import type { PaymentAdapter } from '../integrations/payment.adapter.ts';
import type { EmailAdapter } from '../integrations/email.adapter.ts';
import { ApiError } from '../middleware/error-handler.ts';
import { newId, randomToken, sha256, verifyWebhookSignature } from '../lib/crypto.ts';
import {
  isValidSlug,
  normalizeEmail,
  validateCartQty,
  validateShippingAddress,
} from '../lib/validation.ts';
import { toProductDTO, type ProductDTO } from './catalog.service.ts';

export interface CartSnapshot {
  cartId: string;
  items: Array<{ product: ProductDTO; qty: number; lineTotalCents: number }>;
  totalItems: number;
  subtotalCents: number;
  currency: 'USD';
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  currency: 'USD';
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  customerEmail: string;
  trackingNumber: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  returnEligibleUntil: string | null;
  items: OrderItemEntity[];
  createdAt: string;
}

const ALLOWED_ADMIN_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['cancelled'],
  paid: ['shipped', 'refunded'],
  shipped: ['delivered'],
  delivered: ['return_requested', 'refunded'],
  return_requested: ['refunded'],
  cancelled: [],
  refunded: [],
};

// CMP-004: Cart & Checkout Module
export class CartCheckoutService {
  private store: DataStore;
  private payment: PaymentAdapter;
  private email: EmailAdapter;
  private frontendOrigin: string;
  private webhookSecret: string;

  constructor(deps: {
    store: DataStore;
    payment: PaymentAdapter;
    email: EmailAdapter;
    frontendOrigin: string;
    webhookSecret: string;
  }) {
    this.store = deps.store;
    this.payment = deps.payment;
    this.email = deps.email;
    this.frontendOrigin = deps.frontendOrigin;
    this.webhookSecret = deps.webhookSecret;
  }

  private getOrCreateCart(owner: { userId?: string; guestToken?: string }): {
    cart: CartEntity;
    newGuestToken?: string;
  } {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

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
      return { cart };
    }

    if (owner.guestToken) {
      const hash = sha256(owner.guestToken);
      const existing = this.store.carts.find(
        (c) => c.sessionTokenHash === hash && c.status === 'active'
      );
      if (existing) return { cart: existing };
    }

    const newGuestToken = randomToken(24);
    const cart: CartEntity = {
      id: newId(),
      userId: null,
      sessionTokenHash: sha256(newGuestToken),
      status: 'active',
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    this.store.carts.push(cart);
    return { cart, newGuestToken };
  }

  getCartSnapshot(owner: { userId?: string; guestToken?: string }): {
    snapshot: CartSnapshot;
    newGuestToken?: string;
  } {
    const { cart, newGuestToken } = this.getOrCreateCart(owner);
    return { snapshot: this.serializeCart(cart.id), newGuestToken };
  }

  // API-004 (UC-002)
  upsertCartItem(
    owner: { userId?: string; guestToken?: string },
    input: { productSlug: unknown; qty: unknown }
  ): { snapshot: CartSnapshot; newGuestToken?: string } {
    if (!isValidSlug(input.productSlug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid productSlug.');
    }
    const qtyIssues = validateCartQty(input.qty, true);
    if (qtyIssues.length > 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', qtyIssues[0].message, qtyIssues);
    }

    const product = this.store.products.find(
      (p) => p.slug === input.productSlug && p.status === 'active'
    );
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${input.productSlug}' was not found.`);
    }

    const qty = input.qty as number;
    if (qty > 0 && qty > product.stock) {
      throw new ApiError(
        409,
        'INSUFFICIENT_STOCK',
        `Only ${product.stock} unit(s) of ${product.name} available.`,
        [{ availableStock: product.stock }]
      );
    }

    const { cart, newGuestToken } = this.getOrCreateCart(owner);
    const existingIdx = this.store.cartItems.findIndex(
      (ci) => ci.cartId === cart.id && ci.productId === product.id
    );
    const nowIso = new Date().toISOString();

    if (qty === 0) {
      if (existingIdx !== -1) this.store.cartItems.splice(existingIdx, 1);
    } else if (existingIdx !== -1) {
      this.store.cartItems[existingIdx].qty = qty;
      this.store.cartItems[existingIdx].updatedAt = nowIso;
    } else {
      this.store.cartItems.push({
        id: newId(),
        cartId: cart.id,
        productId: product.id,
        qty,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    cart.updatedAt = nowIso;
    return { snapshot: this.serializeCart(cart.id), newGuestToken };
  }

  // FR-005: Merge guest cart into authenticated user cart on login
  mergeGuestCartIntoUser(guestToken: string | undefined, userId: string): number {
    if (!guestToken) return 0;
    const guestCart = this.store.carts.find(
      (c) => c.sessionTokenHash === sha256(guestToken) && c.status === 'active'
    );
    if (!guestCart) return 0;

    const guestItems = this.store.cartItems.filter((ci) => ci.cartId === guestCart.id);
    if (guestItems.length === 0) return 0;

    const { cart: userCart } = this.getOrCreateCart({ userId });
    const nowIso = new Date().toISOString();
    let mergedCount = 0;

    for (const gi of guestItems) {
      const product = this.store.products.find((p) => p.id === gi.productId && p.status === 'active');
      if (!product || product.stock <= 0) continue;

      const existing = this.store.cartItems.find(
        (ui) => ui.cartId === userCart.id && ui.productId === gi.productId
      );
      const maxAllowed = Math.min(10, product.stock);
      if (existing) {
        existing.qty = Math.min(maxAllowed, existing.qty + gi.qty);
        existing.updatedAt = nowIso;
      } else {
        this.store.cartItems.push({
          id: newId(),
          cartId: userCart.id,
          productId: gi.productId,
          qty: Math.min(maxAllowed, gi.qty),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
      mergedCount += gi.qty;
    }

    guestCart.status = 'converted';
    this.store.cartItems = this.store.cartItems.filter((ci) => ci.cartId !== guestCart.id);
    return mergedCount;
  }

  // API-005 (UC-003)
  async createCheckoutSession(
    owner: { userId?: string; guestToken?: string },
    input: { email: unknown; shippingAddress: unknown; idempotencyKey?: string }
  ): Promise<{ orderId: string; orderNumber: string; checkoutUrl: string; guestLookupToken?: string }> {
    const idempotencyKey = input.idempotencyKey?.trim();
    if (idempotencyKey) {
      const cached = this.store.checkoutIdempotency.get(idempotencyKey);
      if (cached) return cached;
    }

    const email = normalizeEmail(input.email);
    const addrResult = validateShippingAddress(input.shippingAddress);
    const issues = [...addrResult.issues];
    if (!email) {
      issues.unshift({ field: 'email', rule: 'VAL-004', message: 'Please enter a valid email address.' });
    }
    if (issues.length > 0 || !email || !addrResult.address) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Checkout details failed validation.', issues);
    }

    const { cart } = this.getOrCreateCart(owner);
    const lines = this.store.cartItems.filter((ci) => ci.cartId === cart.id);
    if (lines.length === 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Cannot start checkout with an empty cart.');
    }

    let subtotalCents = 0;
    const orderItemsDraft: Array<Omit<OrderItemEntity, 'orderId'>> = [];

    for (const line of lines) {
      const product = this.store.products.find((p) => p.id === line.productId && p.status === 'active');
      if (!product || product.stock < line.qty) {
        throw new ApiError(
          409,
          'INSUFFICIENT_STOCK',
          `Insufficient stock for ${product?.name ?? 'requested item'}.`,
          [{ availableStock: product?.stock ?? 0 }]
        );
      }
      const lineTotalCents = product.priceCents * line.qty;
      subtotalCents += lineTotalCents;
      orderItemsDraft.push({
        id: newId(),
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        qty: line.qty,
        lineTotalCents,
      });
    }

    const nowIso = new Date().toISOString();
    const orderId = newId();
    const orderNumber = this.store.nextOrderNumber();
    const guestLookupToken = randomToken(16);

    const session = await this.payment.createCheckoutSession({
      orderId,
      orderNumber,
      totalCents: subtotalCents,
      currency: 'USD',
      customerEmail: email,
      frontendOrigin: this.frontendOrigin,
    });

    const order: OrderEntity = {
      id: orderId,
      orderNumber,
      userId: owner.userId ?? null,
      customerEmail: email,
      guestLookupToken,
      status: 'pending_payment',
      currency: 'USD',
      subtotalCents,
      shippingCents: 0,
      taxCents: 0,
      totalCents: subtotalCents,
      shippingAddress: addrResult.address,
      paymentProviderRef: session.providerRef,
      trackingNumber: null,
      paidAt: null,
      deliveredAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    this.store.orders.push(order);
    for (const item of orderItemsDraft) {
      this.store.orderItems.push({ ...item, orderId });
    }

    const result = {
      orderId,
      orderNumber,
      checkoutUrl: session.checkoutUrl,
      ...(owner.userId ? {} : { guestLookupToken }),
    };

    if (idempotencyKey) {
      this.store.checkoutIdempotency.set(idempotencyKey, {
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        checkoutUrl: result.checkoutUrl,
      });
    }

    return result;
  }

  // API-006 (UC-003 step 6, BR-003, AC-007, AC-016)
  async handlePaymentWebhook(
    rawBody: string,
    signatureHeader: string | undefined
  ): Promise<{ received: true; outcome: string }> {
    if (!verifyWebhookSignature(rawBody, signatureHeader, this.webhookSecret)) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid payment webhook signature.');
    }

    let payload: { eventId?: string; type?: string; orderId?: string };
    try {
      payload = JSON.parse(rawBody) as { eventId?: string; type?: string; orderId?: string };
    } catch {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid webhook JSON.');
    }

    if (!payload.eventId || !payload.orderId) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Webhook payload requires eventId and orderId.');
    }

    // UC-003-A2: idempotent replay protection
    if (this.store.processedWebhookEvents.has(payload.eventId)) {
      return { received: true, outcome: 'duplicate_ignored' };
    }

    const order = this.store.orders.find((o) => o.id === payload.orderId);
    if (!order) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Order '${payload.orderId}' not found.`);
    }

    if (order.status !== 'pending_payment') {
      this.store.processedWebhookEvents.add(payload.eventId);
      return { received: true, outcome: 'already_settled' };
    }

    const items = this.store.orderItems.filter((oi) => oi.orderId === order.id);
    const nowIso = new Date().toISOString();

    // BR-003: Atomic all-or-nothing stock verification before decrementing
    const hasSufficientStock = items.every((item) => {
      const product = this.store.products.find((p) => p.id === item.productId);
      return product !== undefined && product.stock >= item.qty;
    });

    if (!hasSufficientStock) {
      // UC-003-F1: Auto-refund on concurrent oversell conflict
      order.status = 'refunded';
      order.updatedAt = nowIso;
      if (order.paymentProviderRef) {
        await this.payment.refundPayment(order.paymentProviderRef, `oversell_${order.id}`);
      }
      await this.email.send({
        to: order.customerEmail,
        subject: `VOLTIQ Order ${order.orderNumber} Refunded — Out of Stock`,
        text: `Unfortunately an item in order ${order.orderNumber} sold out simultaneously. A full refund has been initiated.`,
      });
      this.store.processedWebhookEvents.add(payload.eventId);
      return { received: true, outcome: 'refunded_insufficient_stock' };
    }

    for (const item of items) {
      const product = this.store.products.find((p) => p.id === item.productId)!;
      product.stock -= item.qty;
      product.updatedAt = nowIso;
    }

    order.status = 'paid';
    order.paidAt = nowIso;
    order.updatedAt = nowIso;

    // Clear active cart for authenticated buyer
    if (order.userId) {
      const activeCart = this.store.carts.find(
        (c) => c.userId === order.userId && c.status === 'active'
      );
      if (activeCart) {
        activeCart.status = 'converted';
        this.store.cartItems = this.store.cartItems.filter((ci) => ci.cartId !== activeCart.id);
      }
    }

    this.store.processedWebhookEvents.add(payload.eventId);

    await this.email.send({
      to: order.customerEmail,
      subject: `VOLTIQ Order Confirmed — ${order.orderNumber}`,
      text: `Your order ${order.orderNumber} is confirmed and scheduled for 48H dispatch.`,
    });

    return { received: true, outcome: 'paid' };
  }

  // API-008
  listOrders(query: { userId?: string; guestToken?: string }): { items: OrderDTO[]; nextCursor: null } {
    let orders: OrderEntity[] = [];
    if (query.userId) {
      orders = this.store.orders.filter((o) => o.userId === query.userId);
    } else if (query.guestToken) {
      orders = this.store.orders.filter((o) => o.guestLookupToken === query.guestToken);
      if (orders.length === 0) {
        throw new ApiError(404, 'RESOURCE_NOT_FOUND', 'Order not found for provided lookup token.');
      }
    } else {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in or provide a guest order lookup token.');
    }

    return {
      items: orders
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((o) => this.toOrderDTO(o)),
      nextCursor: null,
    };
  }

  // API-014 (UC-007)
  async adminUpdateOrder(
    orderId: string,
    patch: { status?: unknown; trackingNumber?: unknown; idempotencyKey?: string }
  ): Promise<OrderDTO> {
    const order = this.store.orders.find((o) => o.id === orderId);
    if (!order) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Order '${orderId}' was not found.`);
    }

    const nextStatus = patch.status as OrderStatus | undefined;
    if (!nextStatus || !ALLOWED_ADMIN_TRANSITIONS[order.status].includes(nextStatus)) {
      throw new ApiError(
        400,
        'VALIDATION_FAILED',
        `Cannot transition order from '${order.status}' to '${String(nextStatus)}'.`
      );
    }

    const nowIso = new Date().toISOString();
    if (nextStatus === 'shipped') {
      if (typeof patch.trackingNumber !== 'string' || patch.trackingNumber.trim().length < 4) {
        throw new ApiError(400, 'VALIDATION_FAILED', 'Tracking number is required when marking order shipped.');
      }
      order.trackingNumber = patch.trackingNumber.trim();
    }

    if (nextStatus === 'delivered') {
      order.deliveredAt = nowIso;
    }

    if (nextStatus === 'refunded' && order.paymentProviderRef) {
      await this.payment.refundPayment(
        order.paymentProviderRef,
        patch.idempotencyKey ?? `admin_refund_${order.id}`
      );
    }

    order.status = nextStatus;
    order.updatedAt = nowIso;

    if (nextStatus === 'shipped') {
      await this.email.send({
        to: order.customerEmail,
        subject: `VOLTIQ Order Shipped — ${order.orderNumber}`,
        text: `Your order ${order.orderNumber} has shipped. Tracking: ${order.trackingNumber}.`,
      });
    }

    return this.toOrderDTO(order);
  }

  private serializeCart(cartId: string): CartSnapshot {
    const rows = this.store.cartItems.filter((ci) => ci.cartId === cartId);
    const items: CartSnapshot['items'] = [];
    let totalItems = 0;
    let subtotalCents = 0;

    for (const row of rows) {
      const product = this.store.products.find((p) => p.id === row.productId && p.status === 'active');
      if (!product) continue;
      const lineTotalCents = product.priceCents * row.qty;
      totalItems += row.qty;
      subtotalCents += lineTotalCents;
      items.push({ product: toProductDTO(product), qty: row.qty, lineTotalCents });
    }

    return { cartId, items, totalItems, subtotalCents, currency: 'USD' };
  }

  private toOrderDTO(o: OrderEntity): OrderDTO {
    // BR-005: 30-day return window from deliveredAt
    const returnEligibleUntil = o.deliveredAt
      ? new Date(new Date(o.deliveredAt).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      status: o.status,
      currency: o.currency,
      subtotalCents: o.subtotalCents,
      shippingCents: o.shippingCents,
      taxCents: o.taxCents,
      totalCents: o.totalCents,
      customerEmail: o.customerEmail,
      trackingNumber: o.trackingNumber,
      paidAt: o.paidAt,
      deliveredAt: o.deliveredAt,
      returnEligibleUntil,
      items: this.store.orderItems.filter((oi) => oi.orderId === o.id),
      createdAt: o.createdAt,
    };
  }
}
