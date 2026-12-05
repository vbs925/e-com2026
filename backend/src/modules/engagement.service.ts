import type { VoltiqRepository } from '../db/repository.ts';
import type { EmailAdapter } from '../integrations/email.adapter.ts';
import { ApiError } from '../middleware/error-handler.ts';
import { newId } from '../lib/crypto.ts';
import { normalizeEmail, validateMerchantInquiry } from '../lib/validation.ts';

// CMP-006: Engagement & Leads Module (Newsletter + Merchant Inquiries)
export class EngagementService {
  private repo: VoltiqRepository;
  private email: EmailAdapter;

  constructor(repo: VoltiqRepository, email: EmailAdapter) {
    this.repo = repo;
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

    const { created } = await this.repo.upsertNewsletterSubscriber(email);
    if (created) {
      await this.email.send({
        to: email,
        subject: 'Welcome to VOLTIQ // Transmission',
        text: "You're on the list for early drops, restock alerts, and subscriber-only pricing.",
      });
    }

    return { status: 'subscribed', created };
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

    const inquiry = await this.repo.createMerchantInquiry({
      id: newId(),
      companyName: result.data.companyName,
      contactEmail: result.data.contactEmail,
      category: result.data.category,
      message: result.data.message,
      status: 'new',
      createdAt: new Date().toISOString(),
    });

    await this.email.send({
      to: inquiry.contactEmail,
      subject: 'VOLTIQ Partner Inquiry Received',
      text: `Thanks ${inquiry.companyName}, our merchandising team received your inquiry.`,
    });

    return { id: inquiry.id, status: 'new' };
  }
}
