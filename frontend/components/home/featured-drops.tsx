import Link from 'next/link';
import { products } from '../../data/products';
import ProductCard from '../ui/product-card';

export default function FeaturedDrops() {
  const featured = products.filter((p) => p.featured);

  return (
    <section id="featured-drops" className="py-28 border-t border-white/6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="section-tracker mb-3">02 // DROPS</p>
            <h2
              className="text-white font-bold"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)' }}
            >
              Featured hardware
            </h2>
          </div>
          <Link
            href="/catalog"
            id="featured-full-catalog"
            className="hidden md:flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] hover:brightness-125 transition-all"
          >
            FULL CATALOG <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {/* Product grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featured.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
