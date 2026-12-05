import type { VoltiqRepository } from '../db/repository.ts';
import type { CategoryEntity, ProductEntity, ProductStatus, ReviewEntity } from '../types/index.ts';
import { ApiError } from '../middleware/error-handler.ts';
import {
  computeDiscountPercent,
  isValidCategorySlug,
  isValidSlug,
  validateProductPricingAndStock,
} from '../lib/validation.ts';

export type ProductSort = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';

// BR-008: Only these flagship SKUs are previewable before sign-in
export const GUEST_PREVIEW_SLUGS = new Set<string>(['zenith-pro', 'chronox-s2']);

export interface ProductDTO {
  id: string;
  slug: string;
  name: string;
  category: ProductEntity['category'];
  priceCents: number;
  originalPriceCents: number | null;
  discountPercent: number | null;
  currency: 'USD';
  stock: number;
  lowStockBadge: string | null;
  rating: number;
  reviewCount: number;
  image: string;
  specs: Record<string, string>;
  tags: string[];
  featured: boolean;
  spotlight: boolean;
  status: ProductStatus;
  version: number;
}

export function toProductDTO(p: ProductEntity): ProductDTO {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    priceCents: p.priceCents,
    originalPriceCents: p.originalPriceCents,
    discountPercent: computeDiscountPercent(p.originalPriceCents, p.priceCents),
    currency: 'USD',
    stock: p.stock,
    lowStockBadge: p.stock > 0 && p.stock <= 10 ? `${p.stock} LEFT` : null,
    rating: p.rating,
    reviewCount: p.reviewCount,
    image: p.imageUrl,
    specs: p.specs,
    tags: p.tags,
    featured: p.featured,
    spotlight: p.spotlight,
    status: p.status,
    version: p.version,
  };
}

// CMP-003: Catalog & Inventory Module
export class CatalogService {
  private repo: VoltiqRepository;

  constructor(repo: VoltiqRepository) {
    this.repo = repo;
  }

  async listCategories(): Promise<
    Array<{
      slug: CategoryEntity['slug'];
      index: string;
      label: string;
      description: string;
      image: string;
    }>
  > {
    const categories = await this.repo.listCategories();
    return categories.map((c) => ({
      slug: c.slug,
      index: c.displayIndex,
      label: c.label,
      description: c.description,
      image: c.imageUrl,
    }));
  }

  async listProducts(
    filters: {
      category?: string;
      q?: string;
      featured?: string;
      sort?: string;
      limit?: number;
    },
    isAuthenticated = true
  ): Promise<{
    items: ProductDTO[];
    lockedCount: number;
    totalCount: number;
    requiresAuth: boolean;
    nextCursor: string | null;
  }> {
    if (filters.category && !isValidCategorySlug(filters.category)) {
      throw new ApiError(400, 'VALIDATION_FAILED', `Invalid category '${filters.category}'.`);
    }

    const validSorts = new Set<string>(['featured', 'price_asc', 'price_desc', 'rating_desc']);
    if (filters.sort && !validSorts.has(filters.sort)) {
      throw new ApiError(400, 'VALIDATION_FAILED', `Invalid sort '${filters.sort}'.`);
    }
    const sort: ProductSort = (filters.sort as ProductSort | undefined) ?? 'featured';
    const limit = Math.min(50, Math.max(1, filters.limit ?? 20));

    const allMatching = await this.repo.listProducts({
      category: filters.category,
      q: filters.q?.trim() || undefined,
      onlyFeatured: filters.featured === 'true',
      sort,
      limit,
    });

    if (isAuthenticated) {
      return {
        items: allMatching.map(toProductDTO),
        lockedCount: 0,
        totalCount: allMatching.length,
        requiresAuth: false,
        nextCursor: null,
      };
    }

    const previewItems = allMatching.filter((p) => GUEST_PREVIEW_SLUGS.has(p.slug));
    const lockedCount = allMatching.length - previewItems.length;
    return {
      items: previewItems.map(toProductDTO),
      lockedCount,
      totalCount: allMatching.length,
      requiresAuth: lockedCount > 0,
      nextCursor: null,
    };
  }

  async getProductDetail(
    slug: string,
    isAuthenticated = true
  ): Promise<{ product: ProductDTO; reviews: ReviewEntity[] }> {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Product slug must be lowercase letters, numbers, and hyphens only.');
    }

    const product = await this.repo.findProductBySlug(slug, true);
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    if (!isAuthenticated && !GUEST_PREVIEW_SLUGS.has(product.slug)) {
      throw new ApiError(
        401,
        'UNAUTHENTICATED',
        'Sign in or create an account to view this product.',
        [{ slug: product.slug, name: product.name, category: product.category }]
      );
    }

    const reviews = await this.repo.listPublishedReviews(product.id);
    return { product: toProductDTO(product), reviews };
  }

  // API-013 (UC-007)
  async adminUpdateProduct(
    slug: string,
    patch: {
      priceCents?: unknown;
      originalPriceCents?: unknown;
      stock?: unknown;
      status?: unknown;
      featured?: unknown;
      version?: unknown;
    }
  ): Promise<ProductDTO> {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product slug.');
    }

    const existing = await this.repo.findProductBySlug(slug, false);
    if (!existing) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    const nextPrice = patch.priceCents !== undefined ? patch.priceCents : existing.priceCents;
    const nextOriginal =
      patch.originalPriceCents !== undefined ? patch.originalPriceCents : existing.originalPriceCents;
    const issues = validateProductPricingAndStock({
      priceCents: nextPrice,
      originalPriceCents: nextOriginal,
      stock: patch.stock,
    });
    if (issues.length > 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Product update failed validation.', issues);
    }

    let nextStatus: ProductStatus | undefined;
    if (patch.status !== undefined) {
      if (patch.status !== 'draft' && patch.status !== 'active' && patch.status !== 'archived') {
        throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product status.');
      }
      nextStatus = patch.status;
    }

    const res = await this.repo.updateProductAdmin(slug, {
      priceCents: typeof patch.priceCents === 'number' ? patch.priceCents : undefined,
      originalPriceCents:
        patch.originalPriceCents === null || typeof patch.originalPriceCents === 'number'
          ? patch.originalPriceCents
          : undefined,
      stock: typeof patch.stock === 'number' ? patch.stock : undefined,
      status: nextStatus,
      featured: typeof patch.featured === 'boolean' ? patch.featured : undefined,
      expectedVersion: typeof patch.version === 'number' ? patch.version : undefined,
    });

    if (res.notFound) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }
    if (res.conflict || !res.product) {
      throw new ApiError(409, 'CONFLICT', 'Product was modified concurrently. Reload and retry.');
    }

    return toProductDTO(res.product);
  }
}
