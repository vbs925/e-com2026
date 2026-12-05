import Image from 'next/image';
import Link from 'next/link';
import SpecRow from '../ui/spec-row';
import { products } from '../../data/products';

export default function Spotlight() {
  const product = products.find((p) => p.slug === 'lumen-x1')!;

  return (
    <section id="spotlight" className="py-20 lg:py-24 border-b border-[#141413] bg-[#e7e1d4]">
      <div className="voltiq-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left: framed image */}
          <div className="lg:col-span-5 min-w-0">
            <Link
              href={`/product/${product.slug}`}
              className="card-industrial group block overflow-hidden"
            >
              <div className="relative aspect-square bg-[#141413] overflow-hidden">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                />
              </div>
              <div className="px-5 py-3.5 bg-[#fcfbf8] border-t border-[#141413] flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-widest text-[#57534e]">
                  MODEL: {product.name.toUpperCase()}
                </span>
                <span className="font-mono text-sm font-bold text-[#141413]">$2,999.00</span>
              </div>
            </Link>
          </div>

          {/* Right: spec sheet */}
          <div className="lg:col-span-7 min-w-0">
            <p className="section-tracker mb-3">03 — SPOTLIGHT</p>
            <h2
              className="text-[#141413] font-bold mb-4 leading-tight tracking-tight"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.8vw, 3.25rem)' }}
            >
              Optics, engineered to the edge.
            </h2>
            <p className="text-[#57534e] text-lg leading-relaxed mb-8 max-w-xl">
              The Lumen X1 pairs a 61MP full-frame BSI sensor with a silent
              dual-drive shutter inside a weather-sealed magnesium body.
            </p>

            <div className="bg-[#fcfbf8] border border-[#141413] px-6 py-2">
              {Object.entries(product.specs).map(([label, value]) => (
                <SpecRow key={label} label={label} value={value} />
              ))}
            </div>

            <div className="mt-8">
              <Link
                href={`/product/${product.slug}`}
                id="spotlight-specs-cta"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#141413] text-[#f3efe6] hover:bg-[#d9381e] font-mono text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                Inspect full specs <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
