import type { DataStore } from '../db/store.ts';
import type { EmailAdapter } from '../integrations/email.adapter.ts';
import { ApiError } from '../middleware/error-handler.ts';
import { newId } from '../lib/crypto.ts';
import { normalizeEmail, validateMerchantInquiry } from '../lib/validation.ts';

// CMP-006: Engagement & Leads Module (Newsletter + Merchant Inquiries)
export class EngagementService {
  private store: DataStore;
  private email: EmailAdapter;

  constructor(store: DataStore, email: EmailAdapter) {
    this.store = store;
    this.email = email;
  }

  // API-010 (FR-011, UC-005)
  async subscribeNewsletter(emailInput: unknown): Promise<{ status: 'subscribed'; created: boolean }> {
    const email = normalizeEmail(emailInput);
    if (!email) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Please enter a valid email address.', [
        { field: 'email', rule: 'VAL-004', message: 'Please enter a valid email address.' },
      ]);
    }

    const existing = this.store.newsletterSubscribers.find((s) => s.email === email);
    const nowIso = new Date().toISOString();

    if (existing) {
      if (existing.status === 'unsubscribed') {
        existing.status = 'subscribed';
        existing.consentedAt = nowIso;
        existing.unsubscribedAt = null;
      }
      return { status: 'subscribed', created: false };
    }

    this.store.newsletterSubscribers.push({
      id: newId(),
      email,
      status: 'subscribed',
      consentedAt: nowIso,
      unsubscribedAt: null,
    });

    await this.email.send({
      to: email,
      subject: 'Welcome to VOLTIQ // Transmission',
      text: "You're on the list for early drops, restock alerts, and subscriber-only pricing.",
    });

    return { status: 'subscribed', created: true };
  }

  // API-011 (FR-012, UC-005)
  async submitMerchantInquiry(input: {
    companyName: unknown;
    contactEmail: unknown;
    category: unknown;
    message: unknown;
  }): Promise<{ id: string; status: 'new' }> {
    const result = validateMerchantInquiry(input);
    if (result.issues.length > 0 || !result.data) {
      throw new ApiError(400, 'VALIDATION_FAILED', result.issues[0].message, result.issues);
    }

    const inquiry = {
      id: newId(),
      companyName: result.data.companyName,
      contactEmail: result.data.contactEmail,
      category: result.data.category,
      message: result.data.message,
      status: 'new' as const,
      createdAt: new Date().toISOString(),
    };
    this.store.merchantInquiries.push(inquiry);

    await this.email.send({
      to: inquiry.contactEmail,
      subject: 'VOLTIQ Partner Inquiry Received',
      text: `Thanks ${inquiry.companyName}, our merchandising team received your inquiry.`,
    });

    return { id: inquiry.id, status: 'new' };
  }
}
