import { randomToken } from '../lib/crypto.ts';

export interface CreateCheckoutSessionInput {
  orderId: string;
  orderNumber: string;
  totalCents: number;
  currency: 'USD';
  customerEmail: string;
  frontendOrigin: string;
}

export interface CheckoutSessionResult {
  providerRef: string;
  checkoutUrl: string;
}

export interface PaymentAdapter {
  readonly mode: 'mock' | 'live';
  createCheckoutSession(input: CreateCheckoutSessionInput): Promise<CheckoutSessionResult>;
  refundPayment(providerRef: string, idempotencyKey: string): Promise<{ refundRef: string }>;
}

/**
 * MockPaymentAdapter backs v1 checkout while live payment gateway selection is
 * deferred to the next plan (OQ-004, ADR-003). Never handles raw card PAN/CVV (CON-005).
 */
export class MockPaymentAdapter implements PaymentAdapter {
  readonly mode = 'mock' as const;

  async createCheckoutSession(input: CreateCheckoutSessionInput): Promise<CheckoutSessionResult> {
    const providerRef = `mock_cs_${randomToken(8)}`;
    const checkoutUrl = `${input.frontendOrigin}/checkout?order=${encodeURIComponent(input.orderNumber)}&session=${encodeURIComponent(providerRef)}`;
    return { providerRef, checkoutUrl };
  }

  async refundPayment(providerRef: string, _idempotencyKey: string): Promise<{ refundRef: string }> {
    return { refundRef: `mock_re_${providerRef.slice(-8)}_${randomToken(4)}` };
  }
}
