import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp, type VoltiqApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { MemoryRepository } from './db/memory-repository.ts';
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

describe('VOLTIQ Backend REST /api/v1 integration (API-001..API-015)', () => {
  let app: VoltiqApp;
  let memoryRepo: MemoryRepository;
  let baseUrl: string;
  const webhookSecret = 'whsec_test_secret';

  before(async () => {
    const env = {
      ...loadEnv(),
      nodeEnv: 'test' as const,
      databaseUrl: null,
      paymentWebhookSecret: webhookSecret,
    };
    memoryRepo = new MemoryRepository();
    app = createApp({ env, repo: memoryRepo });
    await new Promise<void>((resolve) => {
      app.server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = app.server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await app.close();
  });

  it('BR-008 & API-015: gates guest catalog to 2 preview products and blocks login without registration', async () => {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    const healthJson = (await health.json()) as { status: string; dbConnected: boolean };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.dbConnected, true);

    // Guest sees only 2 preview products out of 6
    const guestProdsRes = await fetch(`${baseUrl}/api/v1/products`);
    assert.equal(guestProdsRes.status, 200);
    const guestProds = (await guestProdsRes.json()) as {
      items: Array<{ slug: string }>;
      lockedCount: number;
      requiresAuth: boolean;
    };
    assert.equal(guestProds.items.length, 2);
    assert.equal(guestProds.lockedCount, 4);
    assert.equal(guestProds.requiresAuth, true);

    // Guest can view preview product (zenith-pro) but NOT locked product (spectre-x1)
    const allowedPreview = await fetch(`${baseUrl}/api/v1/products/zenith-pro`);
    assert.equal(allowedPreview.status, 200);
    const lockedDetail = await fetch(`${baseUrl}/api/v1/products/spectre-x1`);
    assert.equal(lockedDetail.status, 401);

    // API-015: Check email existence
    const notRegCheck = await fetch(`${baseUrl}/api/v1/auth/check-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'newuser@signal.dev' }),
    });
    assert.equal(notRegCheck.status, 200);
    assert.equal(((await notRegCheck.json()) as { exists: boolean }).exists, false);

    // Cannot sign in without creating an account first -> 404 ACCOUNT_NOT_FOUND
    const badLogin = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'login',
        email: 'newuser@signal.dev',
        password: 'some-password-123',
      }),
    });
    assert.equal(badLogin.status, 404);
    const badLoginBody = (await badLogin.json()) as { error: { code: string } };
    assert.equal(badLoginBody.error.code, 'ACCOUNT_NOT_FOUND');

    // Create account -> unlocks full catalog & detail
    const regRes = await fetch(`${baseUrl}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'register',
        email: 'newuser@signal.dev',
        password: 'super-secure-password',
        displayName: 'New Member',
      }),
    });
    assert.equal(regRes.status, 200);
    const memberCookie = extractCookieHeader(regRes.headers.getSetCookie());

    // API-015 now reports exists: true
    const regCheck = await fetch(`${baseUrl}/api/v1/auth/check-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'newuser@signal.dev' }),
    });
    assert.equal(((await regCheck.json()) as { exists: boolean }).exists, true);

    // Authenticated member sees all 6 products and can filter/sort + view spectre-x1
    const allProdsRes = await fetch(`${baseUrl}/api/v1/products`, {
      headers: { Cookie: memberCookie },
    });
    const allProds = (await allProdsRes.json()) as {
      items: Array<{ slug: string }>;
      lockedCount: number;
    };
    assert.equal(allProds.items.length, 6);
    assert.equal(allProds.lockedCount, 0);

    const audioProdsRes = await fetch(`${baseUrl}/api/v1/products?category=audio&sort=price_asc`, {
      headers: { Cookie: memberCookie },
    });
    const audioProds = (await audioProdsRes.json()) as {
      items: Array<{ slug: string; priceCents: number }>;
    };
    assert.equal(audioProds.items.length, 2);
    assert.ok(audioProds.items[0].priceCents <= audioProds.items[1].priceCents);

    const detailRes = await fetch(`${baseUrl}/api/v1/products/spectre-x1`, {
      headers: { Cookie: memberCookie },
    });
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as {
      product: { discountPercent: number; lowStockBadge: string };
    };
    assert.equal(detail.product.discountPercent, 10);
    assert.equal(detail.product.lowStockBadge, '9 LEFT');

    const missing = await fetch(`${baseUrl}/api/v1/products/does-not-exist`, {
      headers: { Cookie: memberCookie },
    });
    assert.equal(missing.status, 404);
  });

  it('API-004..API-006: enforces stock bounds, idempotent checkout, HMAC webhook, and atomic stock decrement', async () => {
    const spectre = memoryRepo.store.products.find((p) => p.slug === 'spectre-x1')!;
    spectre.stock = 1;

    const overRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productSlug: 'spectre-x1', qty: 2 }),
    });
    assert.equal(overRes.status, 409);

    const addRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productSlug: 'spectre-x1', qty: 1 }),
    });
    assert.equal(addRes.status, 200);
    const guestCookie = extractCookieHeader(addRes.headers.getSetCookie());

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

    const rawWebhook = JSON.stringify({ eventId: 'evt_001', type: 'payment.succeeded', orderId: s1.orderId });
    const badSig = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': 'bad-sig' },
      body: rawWebhook,
    });
    assert.equal(badSig.status, 401);

    const goodSig = signWebhookPayload(rawWebhook, webhookSecret);
    const settle1 = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': goodSig },
      body: rawWebhook,
    });
    assert.equal(settle1.status, 200);
    assert.equal(spectre.stock, 0);

    const settle2 = await fetch(`${baseUrl}/api/v1/webhooks/payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Voltiq-Signature': goodSig },
      body: rawWebhook,
    });
    assert.equal(settle2.status, 200);
    assert.equal(((await settle2.json()) as { outcome: string }).outcome, 'duplicate_ignored');
    assert.equal(spectre.stock, 0);
  });

  it('API-007..API-014: auth, wishlist, newsletter, merchant inquiry, RBAC, and admin updates', async () => {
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

    const wishRes = await fetch(`${baseUrl}/api/v1/wishlist/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ productSlug: 'chronox-s2', action: 'add' }),
    });
    assert.equal(wishRes.status, 200);

    const forbiddenAdmin = await fetch(`${baseUrl}/api/v1/admin/products/zenith-pro`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({ stock: 10 }),
    });
    assert.equal(forbiddenAdmin.status, 403);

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
