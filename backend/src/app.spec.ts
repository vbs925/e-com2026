import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp, type VoltiqApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { signWebhookPayload } from './lib/crypto.ts';

function extractCookieHeader(setCookieHeaders: string[], previous = ''): string {
  const map = new Map<string, string>();
  for (const part of previous.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) map.set(part.slice(0, idx).trim(), part.slice(idx + 1).trim());
  }
  for (const raw of setCookieHeaders) {
    const first = raw.split(';')[0];
    const idx = first.indexOf('=');
    if (idx > 0) map.set(first.slice(0, idx).trim(), first.slice(idx + 1).trim());
  }
  return [...map.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

describe('VOLTIQ Backend REST /api/v1 integration (API-001..API-014)', () => {
  let app: VoltiqApp;
  let baseUrl: string;
  const webhookSecret = 'whsec_test_secret';

  before(async () => {
    const env = { ...loadEnv(), nodeEnv: 'test' as const, paymentWebhookSecret: webhookSecret };
    app = createApp({ env });
    await new Promise<void>((resolve) => {
      app.server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = app.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      app.server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('GET /health and API-001..API-003 serve categories, filtered products, and product detail', async () => {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);

    const catsRes = await fetch(`${baseUrl}/api/v1/categories`);
    assert.equal(catsRes.status, 200);
    const cats = (await catsRes.json()) as { items: Array<{ slug: string }> };
    assert.equal(cats.items.length, 4);

    // TC-002: filter by audio + sort price_asc
    const prodsRes = await fetch(`${baseUrl}/api/v1/products?category=audio&sort=price_asc`);
    assert.equal(prodsRes.status, 200);
    const prods = (await prodsRes.json()) as { items: Array<{ slug: string; priceCents: number }> };
    assert.equal(prods.items.length, 2);
    assert.ok(prods.items[0].priceCents <= prods.items[1].priceCents);

    // TC-003: product detail with discount & low-stock badge
    const detailRes = await fetch(`${baseUrl}/api/v1/products/spectre-x1`);
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as {
      product: { discountPercent: number; lowStockBadge: string };
    };
    assert.equal(detail.product.discountPercent, 10);
    assert.equal(detail.product.lowStockBadge, '9 LEFT');

    // TC-004: unknown slug -> 404 standard error envelope
    const missing = await fetch(`${baseUrl}/api/v1/products/does-not-exist`);
    assert.equal(missing.status, 404);
    const errBody = (await missing.json()) as { error: { code: string; requestId: string } };
    assert.equal(errBody.error.code, 'RESOURCE_NOT_FOUND');
    assert.ok(errBody.error.requestId.startsWith('req_'));
  });

  it('API-004..API-006: enforces stock bounds, idempotent checkout, HMAC webhook, and atomic stock decrement', async () => {
    // Set spectre-x1 stock to 1 for TC-006 & TC-010
    const spectre = app.store.products.find((p) => p.slug === 'spectre-x1')!;
    spectre.stock = 1;

    // TC-006: Reject qty exceeding stock
    const overRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productSlug: 'spectre-x1', qty: 2 }),
    });
    assert.equal(overRes.status, 409);

    // Add 1 unit to guest cart
    const addRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productSlug: 'spectre-x1', qty: 1 }),
    });
    assert.equal(addRes.status, 200);
    const guestCookie = extractCookieHeader(addRes.headers.getSetCookie());

    // TC-008: Idempotent checkout creation
    const checkoutPayload = JSON.stringify({
      email: 'guest@signal.dev',
      shippingAddress: {
        recipientName: 'Alex Rivera',
        line1: '404 Circuit Ave',
        city: 'Austin',
        postalCode: '78701',
        countryCode: 'US',
      },
    });
    const co1 = await fetch(`${baseUrl}/api/v1/checkout/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: guestCookie,
        'Idempotency-Key': 'idem-key-1',
      },
      body: checkoutPayload,
    });
    assert.equal(co1.status, 201);
    const s1 = (await co1.json()) as { orderId: string; orderNumber: string };

    const co2 = await fetch(`${baseUrl}/api/v1/checkout/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: guestCookie,
        'Idempotency-Key': 'idem-key-1',
      },
      body: checkoutPayload,
    });
    const s2 = (await co2.json()) as { orderId: string };
    assert.equal(s1.orderId, s2.orderId);

    // TC-012: Invalid HMAC signature rejected
    const rawWebhook = JSON.stringify({ eventId: 'evt_001', type: 'payment.succeeded', orderId: s1.orderId });
    const badSig = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': 'bad-sig' },
      body: rawWebhook,
    });
    assert.equal(badSig.status, 401);

    // Valid HMAC settles order & decrements stock atomically
    const goodSig = signWebhookPayload(rawWebhook, webhookSecret);
    const settle1 = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': goodSig },
      body: rawWebhook,
    });
    assert.equal(settle1.status, 200);
    assert.equal(spectre.stock, 0);

    // TC-011: Duplicate webhook event is idempotent
    const settle2 = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': goodSig },
      body: rawWebhook,
    });
    assert.equal(settle2.status, 200);
    const replayBody = (await settle2.json()) as { outcome: string };
    assert.equal(replayBody.outcome, 'duplicate_ignored');
    assert.equal(spectre.stock, 0);
  });

  it('API-007..API-014: auth, wishlist, newsletter, merchant inquiry, RBAC, and admin updates', async () => {
    // Register a customer
    const regRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'register',
        email: 'buyer@signal.dev',
        password: 'super-secure-password',
        displayName: 'Test Buyer',
      }),
    });
    assert.equal(regRes.status, 200);
    const customerCookie = extractCookieHeader(regRes.headers.getSetCookie());

    // TC-014: Wishlist toggle
    const wishRes = await fetch(`${baseUrl}/api/v1/wishlist/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ productSlug: 'chronox-s2', action: 'add' }),
    });
    assert.equal(wishRes.status, 200);

    // TC-013: Customer blocked from Admin routes (403)
    const forbiddenAdmin = await fetch(`${baseUrl}/api/v1/admin/products/zenith-pro`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ stock: 10 }),
    });
    assert.equal(forbiddenAdmin.status, 403);

    // Admin signs in & updates stock (TC-019)
    const adminLogin = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@voltiq.example',
        password: 'voltiq-admin-dev-pass',
      }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookieHeader(adminLogin.headers.getSetCookie());

    const adminPatch = await fetch(`${baseUrl}/api/v1/admin/products/zenith-pro`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ stock: 5, version: 1 }),
    });
    assert.equal(adminPatch.status, 200);
    const updated = (await adminPatch.json()) as { product: { stock: number; lowStockBadge: string } };
    assert.equal(updated.product.stock, 5);
    assert.equal(updated.product.lowStockBadge, '5 LEFT');

    // TC-016: Newsletter deduplication
    const nl1 = await fetch(`${baseUrl}/api/v1/newsletter/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'drops@signal.dev' }),
    });
    assert.equal(nl1.status, 201);
    const nl2 = await fetch(`${baseUrl}/api/v1/newsletter/subscriptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'drops@signal.dev' }),
    });
    assert.equal(nl2.status, 200);

    // TC-017: Merchant inquiry
    const leadRes = await fetch(`${baseUrl}/api/v1/merchant-inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Apex Acoustics',
        contactEmail: 'partners@apex.io',
        category: 'audio',
        message: 'We manufacture reference planar headphones ready for VOLTIQ curation.',
      }),
    });
    assert.equal(leadRes.status, 201);
  });
});
