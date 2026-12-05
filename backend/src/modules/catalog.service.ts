import type { DataStore } from '../db/store.ts';
import type { CategoryEntity, ProductEntity, ProductStatus, ReviewEntity } from '../types/index.ts';
import { ApiError } from '../middleware/error-handler.ts';
import {
  computeDiscountPercent,
  isValidCategorySlug,
  isValidSlug,
  validateProductPricingAndStock,
} from '../lib/validation.ts';

export type ProductSort = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';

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
  private store: DataStore;

  constructor(store: DataStore) {
    this.store = store;
  }

  listCategories(): Array<{
    slug: CategoryEntity['slug'];
    index: string;
    label: string;
    description: string;
    image: string;
  }> {
    return [...this.store.categories]
      .sort((a, b) => a.displayIndex.localeCompare(b.displayIndex))
      .map((c) => ({
        slug: c.slug,
        index: c.displayIndex,
        label: c.label,
        description: c.description,
        image: c.imageUrl,
      }));
  }

  listProducts(filters: {
    category?: string;
    q?: string;
    featured?: string;
    sort?: string;
    limit?: number;
  }): { items: ProductDTO[]; nextCursor: string | null } {
    if (filters.category && !isValidCategorySlug(filters.category)) {
      throw new ApiError(400, 'VALIDATION_FAILED', `Invalid category '${filters.category}'.`);
    }

    const validSorts = new Set<string>(['featured', 'price_asc', 'price_desc', 'rating_desc']);
    const sort: ProductSort = filters.sort && validSorts.has(filters.sort)
      ? (filters.sort as ProductSort)
      : filters.sort
        ? (() => {
            throw new ApiError(400, 'VALIDATION_FAILED', `Invalid sort '${filters.sort}'.`);
          })()
        : 'featured';

    const query = filters.q?.trim().toLowerCase() ?? '';
    const onlyFeatured = filters.featured === 'true';
    const limit = Math.min(50, Math.max(1, filters.limit ?? 20));

    let items = this.store.products.filter((p) => {
      if (p.status !== 'active') return false;
      if (filters.category && p.category !== filters.category) return false;
      if (onlyFeatured && !p.featured) return false;
      if (query) {
        const matches =
          p.name.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.tags.some((t) => t.toLowerCase().includes(query)) ||
          Object.values(p.specs).some((v) => v.toLowerCase().includes(query));
        if (!matches) return false;
      }
      return true;
    });

    items = [...items].sort((a, b) => {
      if (sort === 'price_asc') return a.priceCents - b.priceCents;
      if (sort === 'price_desc') return b.priceCents - a.priceCents;
      if (sort === 'rating_desc') return b.rating - a.rating;
      return Number(b.featured) - Number(a.featured);
    });

    return {
      items: items.slice(0, limit).map(toProductDTO),
      nextCursor: null,
    };
  }

  getProductDetail(slug: string): { product: ProductDTO; reviews: ReviewEntity[] } {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Product slug must be lowercase letters, numbers, and hyphens only.');
    }

    const product = this.store.products.find((p) => p.slug === slug && p.status === 'active');
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    const reviews = this.store.reviews
      .filter((r) => r.productId === product.id && r.status === 'published')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return { product: toProductDTO(product), reviews };
  }

  // API-013 (UC-007)
  adminUpdateProduct(
    slug: string,
    patch: {
      priceCents?: unknown;
      originalPriceCents?: unknown;
      stock?: unknown;
      status?: unknown;
      featured?: unknown;
      version?: unknown;
    }
  ): ProductDTO {
    if (!isValidSlug(slug)) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product slug.');
    }

    const product = this.store.products.find((p) => p.slug === slug);
    if (!product) {
      throw new ApiError(404, 'RESOURCE_NOT_FOUND', `Product '${slug}' was not found.`);
    }

    if (typeof patch.version === 'number' && patch.version !== product.version) {
      throw new ApiError(409, 'CONFLICT', 'Product was modified concurrently. Reload and retry.');
    }

    const nextPrice = patch.priceCents !== undefined ? patch.priceCents : product.priceCents;
    const nextOriginal =
      patch.originalPriceCents !== undefined ? patch.originalPriceCents : product.originalPriceCents;
    const issues = validateProductPricingAndStock({
      priceCents: nextPrice,
      originalPriceCents: nextOriginal,
      stock: patch.stock,
    });
    if (issues.length > 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Product update failed validation.', issues);
    }

    if (patch.status !== undefined) {
      if (patch.status !== 'draft' && patch.status !== 'active' && patch.status !== 'archived') {
        throw new ApiError(400, 'VALIDATION_FAILED', 'Invalid product status.');
      }
      product.status = patch.status;
    }

    if (typeof patch.priceCents === 'number') product.priceCents = patch.priceCents;
    if (patch.originalPriceCents === null || typeof patch.originalPriceCents === 'number') {
      product.originalPriceCents = patch.originalPriceCents;
    }
    if (typeof patch.stock === 'number') product.stock = patch.stock;
    if (typeof patch.featured === 'boolean') product.featured = patch.featured;

    product.version += 1;
    product.updatedAt = new Date().toISOString();
    return toProductDTO(product);
  }
}
