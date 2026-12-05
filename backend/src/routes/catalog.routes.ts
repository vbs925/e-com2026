import type { RouteContext } from './context.ts';
import { resolveSessionUser } from '../middleware/auth.ts';
import { sendJson } from '../middleware/http.ts';

export async function handleCatalogRoutes(ctx: RouteContext): Promise<boolean> {
  const { req, method, path, url, res, repo, catalog } = ctx;

  // API-001: GET /api/v1/categories
  if (method === 'GET' && path === '/api/v1/categories') {
    sendJson(res, 200, { items: await catalog.listCategories() });
    return true;
  }

  // API-002: GET /api/v1/products
  if (method === 'GET' && path === '/api/v1/products') {
    const user = await resolveSessionUser(req, repo);
    const rawLimit = url.searchParams.get('limit');
    const result = await catalog.listProducts(
      {
        category: url.searchParams.get('category') ?? undefined,
        q: url.searchParams.get('q') ?? undefined,
        featured: url.searchParams.get('featured') ?? undefined,
        sort: url.searchParams.get('sort') ?? undefined,
        limit: rawLimit ? Number(rawLimit) : undefined,
      },
      Boolean(user)
    );
    sendJson(res, 200, result);
    return true;
  }

  // API-003: GET /api/v1/products/:slug
  const productMatch = path.match(/^\/api\/v1\/products\/([^/]+)$/);
  if (method === 'GET' && productMatch) {
    const user = await resolveSessionUser(req, repo);
    const slug = decodeURIComponent(productMatch[1]);
    sendJson(res, 200, await catalog.getProductDetail(slug, Boolean(user)));
    return true;
  }

  return false;
}
