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
import ProductDetailGate from '../../../components/catalog/product-detail-gate';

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
    <ProductDetailGate slug={product.slug} name={product.name} category={product.category}>
      <section className="py-14 lg:py-20 min-h-screen">
        <div className="voltiq-container space-y-20">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2.5 font-mono text-xs sm:text-sm tracking-wider uppercase text-[#57534e] pb-6 border-b border-[#141413]/20"
          >
            <Link href="/" className="hover:text-[#141413] transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/catalog" className="hover:text-[#141413] transition-colors">
              Catalog
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/catalog?category=${product.category}`}
              className="hover:text-[#d9381e] transition-colors"
            >
              {product.category}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#141413] font-semibold">{product.name}</span>
          </nav>

          {/* Main split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
            {/* Gallery image frame */}
            <div className="bg-[#fcfbf8] border border-[#141413] p-3">
              <div className="relative aspect-square overflow-hidden bg-[#141413]">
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
              <div className="flex items-center justify-between pt-3 px-1 font-mono text-xs uppercase tracking-wider text-[#57534e]">
                <span>{`UNIT — ${product.slug}`}</span>
                <span className="text-[#1f5c3e] font-semibold">IN SPEC</span>
              </div>
            </div>

            {/* Details */}
            <div className="space-y-8">
              <div className="space-y-3">
                <p className="section-tracker">{`${product.category} — SPEC SHEET`}</p>
                <h1
                  className="text-[#141413] font-bold tracking-tight leading-[1.04]"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(2.25rem, 4.5vw, 3.5rem)',
                  }}
                >
                  {product.name}
                </h1>
                <StarRating rating={product.rating} reviewCount={product.reviewCount} />
              </div>

              {/* Pricing */}
              <div className="flex items-baseline gap-4 pb-6 border-b border-[#141413]/20">
                <p className="text-3xl sm:text-4xl font-bold font-mono text-[#141413]">
                  {formatPrice(product.price)}
                </p>
                {product.originalPrice && (
                  <p className="text-lg text-[#78716c] line-through font-mono">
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
              <div className="grid grid-cols-3 border border-[#141413] bg-[#fcfbf8] divide-x divide-[#141413] text-center">
                <div className="p-4">
                  <p className="font-mono text-base text-[#141413] font-bold">48H</p>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#57534e] mt-1">
                    Dispatch
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-base text-[#141413] font-bold">2YR</p>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#57534e] mt-1">
                    Warranty
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-base text-[#141413] font-bold">30D</p>
                  <p className="font-mono text-xs uppercase tracking-wider text-[#57534e] mt-1">
                    Returns
                  </p>
                </div>
              </div>

              {/* Technical specs */}
              <div className="bg-[#fcfbf8] border border-[#141413] p-6">
                <h2 className="font-mono text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#d9381e] mb-4">
                  TECHNICAL SPECIFICATIONS
                </h2>
                <div className="border-t border-[#141413]/15">
                  {Object.entries(product.specs).map(([label, value]) => (
                    <SpecRow key={label} label={label} value={value} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Verified reviews */}
          {productReviews.length > 0 && (
            <div className="pt-14 border-t border-[#141413] space-y-6">
              <p className="section-tracker">VERIFIED REVIEWS</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {productReviews.map((r) => (
                  <article
                    key={r.id}
                    className="bg-[#fcfbf8] border border-[#141413] p-7 space-y-4"
                  >
                    <StarRating rating={r.rating} />
                    <p className="text-[#141413] text-base leading-relaxed">
                      &ldquo;{r.quote}&rdquo;
                    </p>
                    <p className="text-xs text-[#57534e] font-mono uppercase tracking-wider pt-3 border-t border-[#141413]/15">
                      {r.author} · Verified Purchase
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Related hardware */}
          <div className="pt-14 border-t border-[#141413] space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="section-tracker mb-2">MORE FROM THE INDEX</p>
                <h2
                  className="text-[#141413] font-bold tracking-tight"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
                  }}
                >
                  Pair your setup
                </h2>
              </div>
              <Link
                href="/catalog"
                className="font-mono text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#141413] hover:text-[#d9381e] underline underline-offset-4 transition-colors"
              >
                ALL HARDWARE ↗
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {related.map((item) => (
                <ProductCard key={item.slug} product={item} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </ProductDetailGate>
  );
}
