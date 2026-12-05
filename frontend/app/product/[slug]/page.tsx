import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { products } from '../../../data/products';
import { testimonials } from '../../../data/testimonials';
import { formatPrice, discountPercent } from '../../../lib/format';
import Badge from '../../../components/ui/badge';
import StarRating from '../../../components/ui/star-rating';
import SpecRow from '../../../components/ui/spec-row';
import ProductCard from '../../../components/ui/product-card';
import ProductActions from '../../../components/catalog/product-actions';

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);
  if (!product) return { title: 'Not Found — VOLTIQ' };
  return {
    title: `${product.name} — VOLTIQ`,
    description: `${product.name} (${product.category}) — ${formatPrice(product.price)}. Stress-tested next-gen hardware from VOLTIQ.`,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  const discount = product.originalPrice
    ? discountPercent(product.originalPrice, product.price)
    : null;
  const productReviews = testimonials.filter((r) => r.product === product.slug);
  const related = products
    .filter((p) => p.slug !== product.slug)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 3);

  return (
    <section className="pt-28 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-6 space-y-20">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-[var(--color-text-muted)]">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/catalog" className="hover:text-white transition-colors">
            Catalog
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/catalog?category=${product.category}`}
            className="hover:text-[var(--color-accent-cyan)] transition-colors"
          >
            {product.category}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-white">{product.name}</span>
        </nav>

        {/* Main split */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          {/* Image */}
          <div className="relative">
            <div className="relative aspect-square rounded-2xl overflow-hidden border border-white/10 bg-[#0a0b0f]">
              <Image
                src={product.image}
                alt={product.name}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {discount && (
                <div className="absolute top-4 left-4">
                  <Badge variant="discount">-{discount}%</Badge>
                </div>
              )}
              {product.stock != null && product.stock <= 10 && (
                <div className="absolute top-4 right-4">
                  <Badge variant="stock">
                    {product.stock === 0 ? 'OUT OF STOCK' : `${product.stock} LEFT`}
                  </Badge>
                </div>
              )}
            </div>
            <div
              className="absolute -inset-6 -z-10 rounded-3xl blur-3xl opacity-20 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse, #00f0ff, transparent 70%)' }}
              aria-hidden="true"
            />
          </div>

          {/* Details */}
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="section-tracker">{`${product.category} // SPEC SHEET`}</p>
              <h1
                className="text-white font-bold leading-tight"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(2rem, 4.5vw, 3.25rem)',
                }}
              >
                {product.name}
              </h1>
              <StarRating rating={product.rating} reviewCount={product.reviewCount} />
            </div>

            {/* Pricing */}
            <div className="flex items-baseline gap-4">
              <p
                className="text-3xl font-bold font-mono"
                style={{ color: 'var(--color-accent-lime)' }}
              >
                {formatPrice(product.price)}
              </p>
              {product.originalPrice && (
                <p className="text-base text-[var(--color-text-muted)] line-through font-mono">
                  {formatPrice(product.originalPrice)}
                </p>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <Badge key={tag} variant="spec">
                  #{tag}
                </Badge>
              ))}
            </div>

            {/* Actions */}
            <ProductActions product={product} />

            {/* Guarantees */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/8 text-center">
              <div className="rounded-xl bg-[var(--color-surface)] border border-white/8 p-3">
                <p className="font-mono text-xs text-[var(--color-accent-cyan)] font-bold">48H</p>
                <p className="text-[11px] text-[var(--color-text-dim)] mt-0.5">Dispatch</p>
              </div>
              <div className="rounded-xl bg-[var(--color-surface)] border border-white/8 p-3">
                <p className="font-mono text-xs text-[var(--color-accent-cyan)] font-bold">2YR</p>
                <p className="text-[11px] text-[var(--color-text-dim)] mt-0.5">Warranty</p>
              </div>
              <div className="rounded-xl bg-[var(--color-surface)] border border-white/8 p-3">
                <p className="font-mono text-xs text-[var(--color-accent-cyan)] font-bold">30D</p>
                <p className="text-[11px] text-[var(--color-text-dim)] mt-0.5">Returns</p>
              </div>
            </div>

            {/* Technical specs */}
            <div>
              <h2 className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] mb-3">
                TECHNICAL SPECIFICATIONS
              </h2>
              <div className="border-t border-white/8">
                {Object.entries(product.specs).map(([label, value]) => (
                  <SpecRow key={label} label={label} value={value} />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Verified reviews */}
        {productReviews.length > 0 && (
          <div className="pt-12 border-t border-white/8 space-y-6">
            <p className="section-tracker">VERIFIED SIGNALS</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {productReviews.map((r) => (
                <article
                  key={r.id}
                  className="bg-[var(--color-surface)] border border-white/8 rounded-2xl p-6 space-y-4"
                >
                  <StarRating rating={r.rating} />
                  <p className="text-white/85 text-sm leading-relaxed">&ldquo;{r.quote}&rdquo;</p>
                  <p className="text-xs text-[var(--color-text-muted)] font-mono">
                    {r.author} · Verified Purchase
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Related hardware */}
        <div className="pt-12 border-t border-white/8 space-y-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="section-tracker mb-2">MORE FROM THE ARSENAL</p>
              <h2
                className="text-white font-bold"
                style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.5rem, 3vw, 2.25rem)' }}
              >
                Pair your setup
              </h2>
            </div>
            <Link
              href="/catalog"
              className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] hover:brightness-125"
            >
              ALL GEAR ↗
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
