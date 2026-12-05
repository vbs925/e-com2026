import type { VoltiqRepository } from '../db/repository.ts';
import type { OrderEntity, OrderItemEntity, OrderStatus } from '../types/index.ts';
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
  private repo: VoltiqRepository;
  private payment: PaymentAdapter;
  private email: EmailAdapter;
  private frontendOrigin: string;
  private webhookSecret: string;

  constructor(deps: {
    repo: VoltiqRepository;
    payment: PaymentAdapter;
    email: EmailAdapter;
    frontendOrigin: string;
    webhookSecret: string;
  }) {
    this.repo = deps.repo;
    this.payment = deps.payment;
    this.email = deps.email;
    this.frontendOrigin = deps.frontendOrigin;
    this.webhookSecret = deps.webhookSecret;
  }

  private async resolveCart(owner: { userId?: string; guestToken?: string }): Promise<{
    cartId: string;
    newGuestToken?: string;
  }> {
    if (owner.userId) {
      const cart = await this.repo.getOrCreateActiveCart({ userId: owner.userId });
      return { cartId: cart.id };
    }

    if (owner.guestToken) {
      const existing = await this.repo.findActiveCartByGuestHash(sha256(owner.guestToken));
      if (existing) return { cartId: existing.id };
    }

    const newGuestToken = randomToken(24);
    const cart = await this.repo.getOrCreateActiveCart({
      newGuestTokenHash: sha256(newGuestToken),
    });
    return { cartId: cart.id, newGuestToken };
  }

  async getCartSnapshot(owner: { userId?: string; guestToken?: string }): Promise<{
    snapshot: CartSnapshot;
    newGuestToken?: string;
  }> {
    const { cartId, newGuestToken } = await this.resolveCart(owner);
    return { snapshot: await this.serializeCart(cartId), newGuestToken };
  }

  // API-004 (UC-002)
  async upsertCartItem(
    owner: { userId?: string; guestToken?: string },
    input: { productSlug: unknown; qty: unknown }
  ): Promise<{ snapshot: CartSnapshot; newGuestToken?: string }> {
    if (!isValidSlug(input.productSlug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid productSlug.');
    }
    const qtyIssues = validateCartQty(input.qty, true);
    if (qtyIssues.length > 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', qtyIssues[0].message, qtyIssues);
    }

    const product = await this.repo.findProductBySlug(input.productSlug, true);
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

    const { cartId, newGuestToken } = await this.resolveCart(owner);
    await this.repo.upsertCartItem(cartId, product.id, qty);
    return { snapshot: await this.serializeCart(cartId), newGuestToken };
  }

  // FR-005
  async mergeGuestCartIntoUser(guestToken: string | undefined, userId: string): Promise<number> {
    if (!guestToken) return 0;
    const guestCart = await this.repo.findActiveCartByGuestHash(sha256(guestToken));
    if (!guestCart) return 0;
    const userCart = await this.repo.getOrCreateActiveCart({ userId });
    return this.repo.mergeCarts(guestCart.id, userCart.id);
  }

  // API-005 (UC-003)
  async createCheckoutSession(
    owner: { userId?: string; guestToken?: string },
    input: { email: unknown; shippingAddress: unknown; idempotencyKey?: string }
  ): Promise<{ orderId: string; orderNumber: string; checkoutUrl: string; guestLookupToken?: string }> {
    const idempotencyKey = input.idempotencyKey?.trim();
    if (idempotencyKey) {
      const cached = await this.repo.findCheckoutIdempotency(idempotencyKey);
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

    const { cartId } = await this.resolveCart(owner);
    const lines = await this.repo.listCartItemsWithProducts(cartId);
    if (lines.length === 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Cannot start checkout with an empty cart.');
    }

    let subtotalCents = 0;
    const orderId = newId();
    const orderItems: OrderItemEntity[] = [];

    for (const { item, product } of lines) {
      if (product.stock < item.qty) {
        throw new ApiError(
          409,
          'INSUFFICIENT_STOCK',
          `Insufficient stock for ${product.name}.`,
          [{ availableStock: product.stock }]
        );
      }
      const lineTotalCents = product.priceCents * item.qty;
      subtotalCents += lineTotalCents;
      orderItems.push({
        id: newId(),
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        qty: item.qty,
        lineTotalCents,
      });
    }

    const nowIso = new Date().toISOString();
    const orderNumber = await this.repo.nextOrderNumber();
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

    await this.repo.createPendingOrder(
      order,
      orderItems,
      idempotencyKey ? { key: idempotencyKey, checkoutUrl: session.checkoutUrl } : undefined
    );

    return {
      orderId,
      orderNumber,
      checkoutUrl: session.checkoutUrl,
      ...(owner.userId ? {} : { guestLookupToken }),
    };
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

    const result = await this.repo.settleOrderFromWebhook(payload.eventId, payload.orderId);
    if (result.outcome === 'not_found') {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Order '${payload.orderId}' not found.`);
    }

    if (result.outcome === 'refunded_insufficient_stock' && result.order) {
      if (result.order.paymentProviderRef) {
        await this.payment.refundPayment(
          result.order.paymentProviderRef,
          `oversell_${result.order.id}`
        );
      }
      await this.email.send({
        to: result.order.customerEmail,
        subject: `VOLTIQ Order ${result.order.orderNumber} Refunded — Out of Stock`,
        text: `Unfortunately an item in order ${result.order.orderNumber} sold out simultaneously. A full refund has been initiated.`,
      });
    } else if (result.outcome === 'paid' && result.order) {
      await this.email.send({
        to: result.order.customerEmail,
        subject: `VOLTIQ Order Confirmed — ${result.order.orderNumber}`,
        text: `Your order ${result.order.orderNumber} is confirmed and scheduled for 48H dispatch.`,
      });
    }

    return { received: true, outcome: result.outcome };
  }

  // API-008
  async listOrders(query: { userId?: string; guestToken?: string }): Promise<{
    items: OrderDTO[];
    nextCursor: null;
  }> {
    if (query.userId) {
      const records = await this.repo.listOrdersByUser(query.userId);
      return { items: records.map((r) => this.toOrderDTO(r.order, r.items)), nextCursor: null };
    }

    if (query.guestToken) {
      const record = await this.repo.findOrderByGuestToken(query.guestToken);
      if (!record) {
        throw new ApiError(404, 'RESOURCE_NOT_FOUND', 'Order not found for provided lookup token.');
      }
      return { items: [this.toOrderDTO(record.order, record.items)], nextCursor: null };
    }

    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in or provide a guest order lookup token.');
  }

  // API-014 (UC-007)
  async adminUpdateOrder(
    orderId: string,
    patch: { status?: unknown; trackingNumber?: unknown; idempotencyKey?: string }
  ): Promise<OrderDTO> {
    const existing = await this.repo.findOrderById(orderId);
    if (!existing) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Order '${orderId}' was not found.`);
    }

    const nextStatus = patch.status as OrderStatus | undefined;
    if (!nextStatus || !ALLOWED_ADMIN_TRANSITIONS[existing.order.status].includes(nextStatus)) {
      throw new ApiError(
        400,
        'VALIDATION_FAILED',
        `Cannot transition order from '${existing.order.status}' to '${String(nextStatus)}'.`
      );
    }

    let trackingNumber: string | undefined;
    if (nextStatus === 'shipped') {
      if (typeof patch.trackingNumber !== 'string' || patch.trackingNumber.trim().length < 4) {
        throw new ApiError(400, 'VALIDATION_FAILED', 'Tracking number is required when marking order shipped.');
      }
      trackingNumber = patch.trackingNumber.trim();
    }

    const deliveredAt = nextStatus === 'delivered' ? new Date().toISOString() : undefined;

    if (nextStatus === 'refunded' && existing.order.paymentProviderRef) {
      await this.payment.refundPayment(
        existing.order.paymentProviderRef,
        patch.idempotencyKey ?? `admin_refund_${existing.order.id}`
      );
    }

    const updated = await this.repo.updateOrderStatus(orderId, {
      status: nextStatus,
      trackingNumber,
      deliveredAt,
    });
    if (!updated) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Order '${orderId}' was not found.`);
    }

    if (nextStatus === 'shipped') {
      await this.email.send({
        to: updated.order.customerEmail,
        subject: `VOLTIQ Order Shipped — ${updated.order.orderNumber}`,
        text: `Your order ${updated.order.orderNumber} has shipped. Tracking: ${updated.order.trackingNumber}.`,
      });
    }

    return this.toOrderDTO(updated.order, updated.items);
  }

  private async serializeCart(cartId: string): Promise<CartSnapshot> {
    const rows = await this.repo.listCartItemsWithProducts(cartId);
    let totalItems = 0;
    let subtotalCents = 0;
    const items = rows.map(({ item, product }) => {
      const lineTotalCents = product.priceCents * item.qty;
      totalItems += item.qty;
      subtotalCents += lineTotalCents;
      return { product: toProductDTO(product), qty: item.qty, lineTotalCents };
    });

    return { cartId, items, totalItems, subtotalCents, currency: 'USD' };
  }

  private toOrderDTO(o: OrderEntity, items: OrderItemEntity[]): OrderDTO {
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
      items,
      createdAt: o.createdAt,
    };
  }
}
