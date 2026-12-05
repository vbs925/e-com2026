import type { CategorySlug, ShippingAddress } from '../types/index.ts';

export interface ValidationIssue {
  field: string;
  rule: string;
  message: string;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COUNTRY_RE = /^[A-Z]{2}$/;
const VALID_CATEGORIES = new Set<string>(['audio', 'wearables', 'workstations', 'gaming']);

// VAL-001
export function isValidSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length > 0 && slug.length <= 120 && SLUG_RE.test(slug);
}

// VAL-002 & BR-001
export function validateProductPricingAndStock(input: {
  priceCents?: unknown;
  originalPriceCents?: unknown;
  stock?: unknown;
}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (input.priceCents !== undefined) {
    if (typeof input.priceCents !== 'number' || !Number.isInteger(input.priceCents) || input.priceCents <= 0) {
      issues.push({
        field: 'priceCents',
        rule: 'VAL-002',
        message: 'Price must be a positive integer in cents.',
      });
    }
  }

  if (input.originalPriceCents !== undefined && input.originalPriceCents !== null) {
    if (
      typeof input.originalPriceCents !== 'number' ||
      !Number.isInteger(input.originalPriceCents) ||
      (typeof input.priceCents === 'number' && input.originalPriceCents <= input.priceCents)
    ) {
      issues.push({
        field: 'originalPriceCents',
        rule: 'VAL-002',
        message: 'Original price must be an integer strictly greater than price.',
      });
    }
  }

  if (input.stock !== undefined) {
    if (typeof input.stock !== 'number' || !Number.isInteger(input.stock) || input.stock < 0) {
      issues.push({
        field: 'stock',
        rule: 'VAL-002',
        message: 'Stock cannot be negative.',
      });
    }
  }

  return issues;
}

// VAL-003
export function validateCartQty(qty: unknown, allowZero = false): ValidationIssue[] {
  const min = allowZero ? 0 : 1;
  if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < min || qty > 10) {
    return [
      {
        field: 'qty',
        rule: 'VAL-003',
        message: 'Quantity must be between 1 and the available stock limit (max 10).',
      },
    ];
  }
  return [];
}

// VAL-004
export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const normalized = email.trim().toLowerCase();
  if (normalized.length === 0 || normalized.length > 254 || !EMAIL_RE.test(normalized)) {
    return null;
  }
  return normalized;
}

// VAL-005
export function validateShippingAddress(input: unknown): {
  address?: ShippingAddress;
  issues: ValidationIssue[];
} {
  if (!input || typeof input !== 'object') {
    return {
      issues: [{ field: 'shippingAddress', rule: 'VAL-005', message: 'Please provide a complete shipping address.' }],
    };
  }

  const raw = input as Record<string, unknown>;
  const issues: ValidationIssue[] = [];

  const recipientName = typeof raw.recipientName === 'string' ? raw.recipientName.trim() : '';
  const line1 = typeof raw.line1 === 'string' ? raw.line1.trim() : '';
  const line2 = typeof raw.line2 === 'string' ? raw.line2.trim() : undefined;
  const city = typeof raw.city === 'string' ? raw.city.trim() : '';
  const postalCode = typeof raw.postalCode === 'string' ? raw.postalCode.trim() : '';
  const countryCode = typeof raw.countryCode === 'string' ? raw.countryCode.trim().toUpperCase() : '';

  if (recipientName.length < 2 || recipientName.length > 120) {
    issues.push({ field: 'shippingAddress.recipientName', rule: 'VAL-005', message: 'Recipient name must be 2-120 characters.' });
  }
  if (line1.length < 3 || line1.length > 200) {
    issues.push({ field: 'shippingAddress.line1', rule: 'VAL-005', message: 'Street address must be 3-200 characters.' });
  }
  if (city.length < 2 || city.length > 100) {
    issues.push({ field: 'shippingAddress.city', rule: 'VAL-005', message: 'City must be 2-100 characters.' });
  }
  if (postalCode.length < 3 || postalCode.length > 20) {
    issues.push({ field: 'shippingAddress.postalCode', rule: 'VAL-005', message: 'Postal code must be 3-20 characters.' });
  }
  if (!COUNTRY_RE.test(countryCode)) {
    issues.push({ field: 'shippingAddress.countryCode', rule: 'VAL-005', message: 'Country code must be ISO 3166-1 alpha-2 (e.g., US).' });
  }

  if (issues.length > 0) return { issues };

  return {
    address: { recipientName, line1, ...(line2 ? { line2 } : {}), city, postalCode, countryCode },
    issues: [],
  };
}

// VAL-006
export function validatePassword(password: unknown): ValidationIssue[] {
  if (typeof password !== 'string' || password.length < 12 || password.length > 128) {
    return [
      {
        field: 'password',
        rule: 'VAL-006',
        message: 'Password must be at least 12 characters long.',
      },
    ];
  }
  return [];
}

// VAL-007
export function validateReviewInput(input: { rating: unknown; quote: unknown }): {
  rating?: number;
  quote?: string;
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const rating = input.rating;
  const quote = typeof input.quote === 'string' ? input.quote.trim() : '';

  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    issues.push({ field: 'rating', rule: 'VAL-007', message: 'Rating must be an integer between 1 and 5.' });
  }
  if (quote.length < 10 || quote.length > 1000) {
    issues.push({ field: 'quote', rule: 'VAL-007', message: 'Review text must be between 10 and 1000 characters.' });
  }

  if (issues.length > 0) return { issues };
  return { rating: rating as number, quote, issues: [] };
}

// VAL-008
export function validateMerchantInquiry(input: {
  companyName: unknown;
  contactEmail: unknown;
  category: unknown;
  message: unknown;
}): {
  data?: { companyName: string; contactEmail: string; category: string; message: string };
  issues: ValidationIssue[];
} {
  const issues: ValidationIssue[] = [];
  const companyName = typeof input.companyName === 'string' ? input.companyName.trim() : '';
  const contactEmail = normalizeEmail(input.contactEmail);
  const category = typeof input.category === 'string' ? input.category.trim().toLowerCase() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';

  if (companyName.length < 2 || companyName.length > 120) {
    issues.push({ field: 'companyName', rule: 'VAL-008', message: 'Company name must be 2-120 characters.' });
  }
  if (!contactEmail) {
    issues.push({ field: 'contactEmail', rule: 'VAL-004', message: 'Please enter a valid email address.' });
  }
  if (!VALID_CATEGORIES.has(category) && category !== 'other') {
    issues.push({ field: 'category', rule: 'VAL-008', message: 'Category must be a valid VOLTIQ discipline or other.' });
  }
  if (message.length < 20 || message.length > 2000) {
    issues.push({ field: 'message', rule: 'VAL-008', message: 'Inquiry details must be 20-2000 characters.' });
  }

  if (issues.length > 0 || !contactEmail) return { issues };
  return { data: { companyName, contactEmail, category, message }, issues: [] };
}

export function isValidCategorySlug(value: unknown): value is CategorySlug {
  return typeof value === 'string' && VALID_CATEGORIES.has(value);
}

// BR-007
export function computeDiscountPercent(originalPriceCents: number | null, priceCents: number): number | null {
  if (originalPriceCents === null || originalPriceCents <= priceCents) return null;
  return Math.round(((originalPriceCents - priceCents) / originalPriceCents) * 100);
}
