import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDiscountPercent,
  isValidSlug,
  normalizeEmail,
  validateCartQty,
  validateMerchantInquiry,
  validatePassword,
  validateProductPricingAndStock,
  validateReviewInput,
  validateShippingAddress,
} from './validation.ts';

describe('VOLTIQ validation & business rules (VAL-001..VAL-008, BR-001, BR-007)', () => {
  it('VAL-001: accepts kebab-case slugs and rejects invalid ones', () => {
    assert.equal(isValidSlug('zenith-pro'), true);
    assert.equal(isValidSlug('spectre-x1'), true);
    assert.equal(isValidSlug('Zenith_Pro'), false);
    assert.equal(isValidSlug('bad slug!'), false);
  });

  it('VAL-002 & BR-001: enforces positive integer cents and originalPrice > price', () => {
    assert.equal(
      validateProductPricingAndStock({ priceCents: 34900, originalPriceCents: 43100, stock: 9 }).length,
      0
    );
    assert.ok(validateProductPricingAndStock({ priceCents: 0 }).length > 0);
    assert.ok(
      validateProductPricingAndStock({ priceCents: 34900, originalPriceCents: 34900 }).length > 0
    );
    assert.ok(validateProductPricingAndStock({ stock: -1 }).length > 0);
  });

  it('BR-007: calculates rounded discount percentage', () => {
    assert.equal(computeDiscountPercent(43100, 34900), 19);
    assert.equal(computeDiscountPercent(88800, 79900), 10);
    assert.equal(computeDiscountPercent(null, 299900), null);
  });

  it('VAL-003: validates cart quantity bounds (1..10, optional 0)', () => {
    assert.equal(validateCartQty(2).length, 0);
    assert.equal(validateCartQty(0, true).length, 0);
    assert.ok(validateCartQty(0, false).length > 0);
    assert.ok(validateCartQty(11).length > 0);
  });

  it('VAL-004, VAL-005, VAL-006, VAL-007, VAL-008: validates email, shipping, password, review, merchant', () => {
    assert.equal(normalizeEmail('  Alex@Signal.DEV '), 'alex@signal.dev');
    assert.equal(normalizeEmail('not-an-email'), null);

    const addr = validateShippingAddress({
      recipientName: 'Alex Rivera',
      line1: '404 Circuit Ave',
      city: 'Austin',
      postalCode: '78701',
      countryCode: 'us',
    });
    assert.equal(addr.issues.length, 0);
    assert.equal(addr.address?.countryCode, 'US');

    assert.equal(validatePassword('1234567').length, 1);
    assert.equal(validatePassword('12345678').length, 0);
    assert.equal(validatePassword('strong-password-123').length, 0);

    assert.equal(validateReviewInput({ rating: 5, quote: 'Crystal-clear audio quality.' }).issues.length, 0);
    assert.ok(validateReviewInput({ rating: 6, quote: 'Short' }).issues.length > 0);

    assert.equal(
      validateMerchantInquiry({
        companyName: 'Apex Acoustics',
        contactEmail: 'partners@apex.io',
        category: 'audio',
        message: 'We engineer planar magnetic studio headphones ready for 48h dispatch.',
      }).issues.length,
      0
    );
  });
});
