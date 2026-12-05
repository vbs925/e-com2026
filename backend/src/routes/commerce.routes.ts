import type { RouteContext } from './context.ts';
import { CART_COOKIE_NAME, resolveSessionUser } from '../middleware/auth.ts';
import {
  appendSetCookie,
  buildCookie,
  parseCookies,
  readJsonBody,
  readRawBody,
  sendJson,
} from '../middleware/http.ts';

export async function handleCommerceRoutes(ctx: RouteContext): Promise<boolean> {
  const { req, res, method, path, env, store, cartCheckout } = ctx;
  const isProd = env.nodeEnv === 'production';

  // GET /api/v1/cart (helper read for Cart Drawer)
  if (method === 'GET' && path === '/api/v1/cart') {
    const user = resolveSessionUser(req, store);
    const cookies = parseCookies(req);
    const { snapshot, newGuestToken } = cartCheckout.getCartSnapshot({
      userId: user?.id,
      guestToken: cookies[CART_COOKIE_NAME],
    });
    if (newGuestToken) {
      appendSetCookie(
        res,
        buildCookie(CART_COOKIE_NAME, newGuestToken, { maxAgeSeconds: 30 * 86400, isProd })
      );
    }
    sendJson(res, 200, snapshot);
    return true;
  }

  // API-004: PUT /api/v1/cart/items
  if (method === 'PUT' && path === '/api/v1/cart/items') {
    const user = resolveSessionUser(req, store);
    const cookies = parseCookies(req);
    const body = await readJsonBody<{ productSlug?: unknown; qty?: unknown }>(req);
    const { snapshot, newGuestToken } = cartCheckout.upsertCartItem(
      { userId: user?.id, guestToken: cookies[CART_COOKIE_NAME] },
      { productSlug: body.productSlug, qty: body.qty }
    );
    if (newGuestToken) {
      appendSetCookie(
        res,
        buildCookie(CART_COOKIE_NAME, newGuestToken, { maxAgeSeconds: 30 * 86400, isProd })
      );
    }
    sendJson(res, 200, snapshot);
    return true;
  }

  // API-005: POST /api/v1/checkout/sessions
  if (method === 'POST' && path === '/api/v1/checkout/sessions') {
    const user = resolveSessionUser(req, store);
    const cookies = parseCookies(req);
    const body = await readJsonBody<{ email?: unknown; shippingAddress?: unknown }>(req);
    const idempotencyHeader = req.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(idempotencyHeader)
      ? idempotencyHeader[0]
      : idempotencyHeader;

    const session = await cartCheckout.createCheckoutSession(
      { userId: user?.id, guestToken: cookies[CART_COOKIE_NAME] },
      { email: body.email, shippingAddress: body.shippingAddress, idempotencyKey }
    );
    sendJson(res, 201, session);
    return true;
  }

  // API-006: POST /api/v1/webhooks/payments
  if (method === 'POST' && path === '/api/v1/webhooks/payments') {
    const rawBody = await readRawBody(req);
    const sigHeader = req.headers['x-voltiq-signature'];
    const signature = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;
    const outcome = await cartCheckout.handlePaymentWebhook(rawBody, signature);
    sendJson(res, 200, outcome);
    return true;
  }

  return false;
}
