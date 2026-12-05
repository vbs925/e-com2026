'use client';

import Link from 'next/link';
import { products } from '../../data/products';
import { useAuth } from '../../hooks/use-auth';
import { GUEST_PREVIEW_SLUGS } from '../../lib/api';
import ProductCard from '../ui/product-card';

export default function FeaturedDrops() {
  const { user } = useAuth();
  const featured = products.filter((p) => p.featured);

  return (
    <section id="featured-drops" className="py-20 lg:py-24 border-b border-[#141413] bg-[#fcfbf8]">
      <div className="voltiq-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="section-tracker mb-2">02 — FEATURED DROPS</p>
            <h2
              className="text-[#141413] font-bold tracking-tight"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
            >
              Featured hardware
            </h2>
          </div>
          <Link
            href="/catalog"
            id="featured-full-catalog"
            className="inline-flex items-center gap-2 font-mono text-sm font-semibold tracking-widest uppercase text-[#141413] hover:text-[#d9381e] transition-colors"
          >
            Full catalog <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.map((product) => {
            const isUnlocked = Boolean(user) || GUEST_PREVIEW_SLUGS.has(product.slug);
            if (isUnlocked) {
              return <ProductCard key={product.slug} product={product} />;
            }

            return (
              <Link
                key={product.slug}
                href={`/account?next=${encodeURIComponent(`/product/${product.slug}`)}`}
                className="card-industrial group flex flex-col justify-between p-6 min-h-[360px] bg-[#e7e1d4]"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-widest uppercase text-[#d9381e] font-semibold">
                    {product.category}
                  </span>
                  <span className="px-2.5 py-1 bg-[#141413] text-[#f3efe6] font-mono text-[11px] uppercase tracking-wider">
                    MEMBERS
                  </span>
                </div>
                <div className="my-auto py-8 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto border border-[#141413] bg-[#fcfbf8] flex items-center justify-center text-[#141413]">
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
                    className="text-lg font-bold text-[#141413]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {product.name}
                  </h3>
                  <p className="text-sm text-[#57534e] leading-relaxed">
                    Sign in or create an account to inspect pricing and specs.
                  </p>
                </div>
                <div className="pt-4 border-t border-[#141413]/20 text-center">
                  <span className="font-mono text-xs font-semibold tracking-widest uppercase text-[#141413] group-hover:text-[#d9381e] transition-colors">
                    Sign in to unlock →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
