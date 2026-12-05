'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { products } from '../../data/products';
import { categories } from '../../data/categories';
import { CategorySlug, Product } from '../../types';
import { useAuth } from '../../hooks/use-auth';
import { GUEST_PREVIEW_SLUGS } from '../../lib/api';
import ProductCard from '../ui/product-card';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';

const VALID_CATEGORIES = new Set<string>(categories.map((c) => c.slug));

function LockedProductCard({ product }: { product: Product }) {
  return (
    <Link
      href={`/account?next=${encodeURIComponent(`/product/${product.slug}`)}`}
      className="card-industrial group relative flex flex-col justify-between bg-[#e7e1d4] min-h-[380px] p-6"
    >
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#141413]/15">
        <span className="font-mono text-xs tracking-widest uppercase text-[#d9381e] font-semibold">
          {product.category}
        </span>
        <span className="px-2.5 py-1 bg-[#141413] text-[#f3efe6] font-mono text-[11px] tracking-wider uppercase font-semibold">
          LOCKED
        </span>
      </div>

      <div className="my-auto py-8 text-center space-y-4">
        <div className="w-12 h-12 mx-auto bg-[#fcfbf8] border border-[#141413] flex items-center justify-center text-[#141413] group-hover:bg-[#d9381e] group-hover:text-[#fcfbf8] group-hover:border-[#d9381e] transition-colors">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <h3
          className="font-bold text-[#141413] text-xl leading-snug"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {product.name}
        </h3>
        <p className="text-sm text-[#57534e] max-w-[230px] mx-auto leading-relaxed">
          Sign in or create a free VOLTIQ account to view pricing, full spec sheets, and live stock.
        </p>
      </div>

      <div className="pt-4 border-t border-[#141413]/15 text-center">
        <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[#141413] group-hover:text-[#d9381e] transition-colors">
          Unlock hardware →
        </span>
      </div>
    </Link>
  );
}

export default function CatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const initialParam = searchParams.get('category');
  const activeCategory: CategorySlug | 'all' =
    initialParam && VALID_CATEGORIES.has(initialParam)
      ? (initialParam as CategorySlug)
      : 'all';

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortOption>('featured');

  function selectCategory(next: CategorySlug | 'all') {
    if (next === 'all') {
      router.push('/catalog', { scroll: false });
    } else {
      router.push(`/catalog?category=${next}`, { scroll: false });
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeCategory !== 'all' && p.category !== activeCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)) ||
        Object.values(p.specs).some((v) => v.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sort === 'price_asc') return a.price - b.price;
      if (sort === 'price_desc') return b.price - a.price;
      if (sort === 'rating_desc') return b.rating - a.rating;
      return Number(b.featured) - Number(a.featured);
    });
  }, [activeCategory, query, sort]);

  const unlockedProducts = user
    ? filtered
    : filtered.filter((p) => GUEST_PREVIEW_SLUGS.has(p.slug));
  const lockedProducts = user
    ? []
    : filtered.filter((p) => !GUEST_PREVIEW_SLUGS.has(p.slug));

  return (
    <div className="space-y-10">
      {/* Guest preview notice */}
      {!loading && !user && (
        <div className="bg-[#fcfbf8] border border-[#141413] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <p className="font-mono text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#d9381e]">
              {`GUEST PREVIEW — ${GUEST_PREVIEW_SLUGS.size} OF ${products.length} UNITS UNLOCKED`}
            </p>
            <p className="text-base text-[#57534e] leading-relaxed">
              Sign in or create an account to view all hardware drops, technical spec sheets, and pricing.
            </p>
          </div>
          <Link
            href="/account?next=/catalog"
            className="shrink-0 inline-flex items-center justify-center px-6 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors"
          >
            Sign in / Create account →
          </Link>
        </div>
      )}

      {/* Filter & search controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-6 border-b border-[#141413]/20">
        <div
          role="tablist"
          aria-label="Filter by discipline"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => selectCategory('all')}
            className={`px-4 py-2.5 border font-mono text-xs tracking-wider uppercase transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#141413] text-[#f3efe6] border-[#141413] font-semibold'
                : 'bg-[#fcfbf8] border-[#141413]/30 text-[#141413] hover:border-[#141413]'
            }`}
          >
            All ({products.length})
          </button>
          {categories.map((cat) => {
            const selected = activeCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => selectCategory(cat.slug)}
                className={`px-4 py-2.5 border font-mono text-xs tracking-wider uppercase transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#141413] text-[#f3efe6] border-[#141413] font-semibold'
                    : 'bg-[#fcfbf8] border-[#141413]/30 text-[#141413] hover:border-[#141413]'
                }`}
              >
                {cat.index} · {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hardware, specs, tags…"
            aria-label="Search catalog"
            className="px-4 py-2.5 bg-[#fcfbf8] border border-[#141413] text-sm text-[#141413] placeholder:text-[#78716c] outline-none focus:border-[#d9381e] transition-colors sm:w-64"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort products"
            className="px-4 py-2.5 bg-[#fcfbf8] border border-[#141413] text-sm text-[#141413] outline-none focus:border-[#d9381e] transition-colors cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="font-mono text-xs sm:text-sm tracking-wider uppercase text-[#57534e]">
        Showing {unlockedProducts.length} unlocked
        {lockedProducts.length > 0 ? ` · ${lockedProducts.length} member-only` : ''}
        {activeCategory !== 'all' ? ` in ${activeCategory}` : ''}
      </p>

      {/* Grid or empty state */}
      {filtered.length === 0 ? (
        <div className="border border-[#141413] bg-[#fcfbf8] px-8 py-16 text-center space-y-4">
          <p className="section-tracker">ZERO MATCHES</p>
          <p className="text-[#57534e] text-base max-w-md mx-auto">
            No hardware matched your current discipline or search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSort('featured');
              selectCategory('all');
            }}
            className="px-6 py-3 bg-[#141413] text-[#f3efe6] hover:bg-[#d9381e] font-semibold text-sm transition-colors cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {unlockedProducts.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
          {lockedProducts.map((product) => (
            <LockedProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
