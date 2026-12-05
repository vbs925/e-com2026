import type { RouteContext } from './context.ts';
import { requireAdmin } from '../middleware/auth.ts';
import { readJsonBody, sendJson } from '../middleware/http.ts';

export async function handleEngagementAndAdminRoutes(ctx: RouteContext): Promise<boolean> {
  const { req, res, method, path, repo, engagement, catalog, cartCheckout } = ctx;

  // API-010: POST /api/v1/newsletter/subscriptions
  if (method === 'POST' && path === '/api/v1/newsletter/subscriptions') {
    const body = await readJsonBody<{ email?: unknown }>(req);
    const result = await engagement.subscribeNewsletter(body.email);
    sendJson(res, result.created ? 201 : 200, { status: result.status });
    return true;
  }

  // API-011: POST /api/v1/merchant-inquiries
  if (method === 'POST' && path === '/api/v1/merchant-inquiries') {
    const body = await readJsonBody<{
      companyName?: unknown;
      contactEmail?: unknown;
      category?: unknown;
      message?: unknown;
    }>(req);
    const inquiry = await engagement.submitMerchantInquiry({
      companyName: body.companyName,
      contactEmail: body.contactEmail,
      category: body.category,
      message: body.message,
    });
    sendJson(res, 201, inquiry);
    return true;
  }

  // API-013: PATCH /api/v1/admin/products/:slug
  const adminProductMatch = path.match(/^\/api\/v1\/admin\/products\/([^/]+)$/);
  if (method === 'PATCH' && adminProductMatch) {
    await requireAdmin(req, repo);
    const slug = decodeURIComponent(adminProductMatch[1]);
    const body = await readJsonBody<{
      priceCents?: unknown;
      originalPriceCents?: unknown;
      stock?: unknown;
      status?: unknown;
      featured?: unknown;
      version?: unknown;
    }>(req);
    const product = await catalog.adminUpdateProduct(slug, body);
    sendJson(res, 200, { product });
    return true;
  }

  // API-014: PATCH /api/v1/admin/orders/:id
  const adminOrderMatch = path.match(/^\/api\/v1\/admin\/orders\/([^/]+)$/);
  if (method === 'PATCH' && adminOrderMatch) {
    await requireAdmin(req, repo);
    const orderId = decodeURIComponent(adminOrderMatch[1]);
    const body = await readJsonBody<{ status?: unknown; trackingNumber?: unknown }>(req);
    const idempotencyHeader = req.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(idempotencyHeader)
      ? idempotencyHeader[0]
      : idempotencyHeader;

    const order = await cartCheckout.adminUpdateOrder(orderId, {
      status: body.status,
      trackingNumber: body.trackingNumber,
      idempotencyKey,
    });
    sendJson(res, 200, { order });
    return true;
  }

  return false;
}
