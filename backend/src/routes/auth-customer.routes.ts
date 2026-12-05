import type { RouteContext } from './context.ts';
import {
  CART_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  requireAuth,
  resolveSessionUser,
} from '../middleware/auth.ts';
import {
  appendSetCookie,
  buildCookie,
  parseCookies,
  readJsonBody,
  sendJson,
} from '../middleware/http.ts';

export async function handleAuthCustomerRoutes(ctx: RouteContext): Promise<boolean> {
  const { req, res, url, method, path, env, repo, authCustomer, cartCheckout } = ctx;
  const isProd = env.nodeEnv === 'production';

  // API-015: POST /api/v1/auth/check-email
  if (method === 'POST' && path === '/api/v1/auth/check-email') {
    const body = await readJsonBody<{ email?: unknown }>(req);
    sendJson(res, 200, await authCustomer.checkAccountExists(body.email));
    return true;
  }

  // API-007: POST /api/v1/auth/session
  if (method === 'POST' && path === '/api/v1/auth/session') {
    const cookies = parseCookies(req);
    const body = await readJsonBody<{
      mode?: unknown;
      email?: unknown;
      password?: unknown;
      displayName?: unknown;
    }>(req);

    const result = await authCustomer.authenticate({
      mode: body.mode,
      email: body.email,
      password: body.password,
      displayName: body.displayName,
      guestCartToken: cookies[CART_COOKIE_NAME],
    });

    appendSetCookie(
      res,
      buildCookie(SESSION_COOKIE_NAME, result.sessionToken, { maxAgeSeconds: 7 * 86400, isProd })
    );
    sendJson(res, 200, {
      user: result.user,
      mergedCartItems: result.mergedCartItems,
    });
    return true;
  }

  // DELETE /api/v1/auth/session
  if (method === 'DELETE' && path === '/api/v1/auth/session') {
    const cookies = parseCookies(req);
    await authCustomer.logout(cookies[SESSION_COOKIE_NAME]);
    appendSetCookie(res, buildCookie(SESSION_COOKIE_NAME, '', { maxAgeSeconds: 0, isProd }));
    sendJson(res, 200, { signedOut: true });
    return true;
  }

  // GET /api/v1/auth/session
  if (method === 'GET' && path === '/api/v1/auth/session') {
    const user = await resolveSessionUser(req, repo);
    sendJson(res, 200, {
      user: user
        ? { id: user.id, email: user.email, displayName: user.displayName, role: user.role }
        : null,
    });
    return true;
  }

  // API-008: GET /api/v1/orders
  if (method === 'GET' && path === '/api/v1/orders') {
    const user = await resolveSessionUser(req, repo);
    const guestToken = url.searchParams.get('token') ?? undefined;
    sendJson(res, 200, await cartCheckout.listOrders({ userId: user?.id, guestToken }));
    return true;
  }

  // GET /api/v1/wishlist/items
  if (method === 'GET' && path === '/api/v1/wishlist/items') {
    const user = await requireAuth(req, repo);
    sendJson(res, 200, { items: await authCustomer.listWishlist(user.id) });
    return true;
  }

  // API-009: POST /api/v1/wishlist/items
  if (method === 'POST' && path === '/api/v1/wishlist/items') {
    const user = await requireAuth(req, repo);
    const body = await readJsonBody<{ productSlug?: unknown; action?: unknown }>(req);
    sendJson(
      res,
      200,
      await authCustomer.toggleWishlistItem(user.id, {
        productSlug: body.productSlug,
        action: body.action,
      })
    );
    return true;
  }

  // API-012: POST /api/v1/products/:slug/reviews
  const reviewMatch = path.match(/^\/api\/v1\/products\/([^/]+)\/reviews$/);
  if (method === 'POST' && reviewMatch) {
    const user = await requireAuth(req, repo);
    const slug = decodeURIComponent(reviewMatch[1]);
    const body = await readJsonBody<{ rating?: unknown; quote?: unknown }>(req);
    sendJson(
      res,
      201,
      await authCustomer.createVerifiedReview(user, slug, {
        rating: body.rating,
        quote: body.quote,
      })
    );
    return true;
  }

  return false;
}
