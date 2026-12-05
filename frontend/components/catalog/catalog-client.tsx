'use client';

import { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { products } from '../../data/products';
import { categories } from '../../data/categories';
import { CategorySlug } from '../../types';
import ProductCard from '../ui/product-card';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'rating_desc';

const VALID_CATEGORIES = new Set<string>(categories.map((c) => c.slug));

export default function CatalogClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  return (
    <div className="space-y-10">
      {/* Filter & search controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-white/8">
        {/* Discipline tabs */}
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
            className={`px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase transition-all cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[var(--color-accent-cyan)] text-[#050507] font-bold shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                : 'bg-[var(--color-surface)] border border-white/10 text-[var(--color-text-dim)] hover:text-white hover:border-white/25'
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
                className={`px-4 py-2 rounded-full font-mono text-xs tracking-widest uppercase transition-all cursor-pointer ${
                  selected
                    ? 'bg-[var(--color-accent-cyan)] text-[#050507] font-bold shadow-[0_0_20px_rgba(0,240,255,0.35)]'
                    : 'bg-[var(--color-surface)] border border-white/10 text-[var(--color-text-dim)] hover:text-white hover:border-white/25'
                }`}
              >
                {cat.index} · {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search & sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hardware, specs, tags…"
            aria-label="Search catalog"
            className="px-4 py-2.5 rounded-full bg-[var(--color-surface)] border border-white/12 text-sm text-white placeholder:text-white/35 outline-none focus:border-[var(--color-accent-cyan)] transition-colors sm:w-64"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            aria-label="Sort products"
            className="px-4 py-2.5 rounded-full bg-[var(--color-surface)] border border-white/12 text-sm text-white outline-none focus:border-[var(--color-accent-cyan)] transition-colors cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-text-muted)]">
        Showing {filtered.length} {filtered.length === 1 ? 'unit' : 'units'}
        {activeCategory !== 'all' ? ` in ${activeCategory}` : ''}
      </p>

      {/* Grid or empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[var(--color-surface)] px-8 py-16 text-center space-y-4">
          <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)]">
            ZERO SIGNALS FOUND
          </p>
          <p className="text-[var(--color-text-dim)] text-sm max-w-md mx-auto">
            No hardware matched your current discipline or search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSort('featured');
              selectCategory('all');
            }}
            className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#00f0ff] to-[#0066ff] text-[#050507] font-semibold text-sm hover:brightness-110 transition-all cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
