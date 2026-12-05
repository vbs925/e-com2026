import Image from 'next/image';
import Link from 'next/link';
import SpecRow from '../ui/spec-row';
import { products } from '../../data/products';

export default function Spotlight() {
  const product = products.find((p) => p.slug === 'lumen-x1')!;

  return (
    <section id="spotlight" className="py-24 lg:py-28 border-t border-white/6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: image */}
          <div className="relative">
            <Link
              href={`/product/${product.slug}`}
              className="group block relative rounded-2xl overflow-hidden border border-white/8 hover:border-[var(--color-accent-cyan)]/40 transition-colors aspect-square bg-[#0a0b0f]"
            >
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </Link>
            {/* Decorative glow */}
            <div
              className="absolute -inset-8 -z-10 rounded-3xl blur-3xl opacity-20 pointer-events-none"
              style={{ background: 'radial-gradient(ellipse, #00f0ff, transparent 70%)' }}
              aria-hidden="true"
            />
          </div>

          {/* Right: content */}
          <div>
            <p className="section-tracker mb-5">03 // SPOTLIGHT</p>
            <h2
              className="text-white font-bold mb-4 leading-tight"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3.25rem)' }}
            >
              Optics, engineered to the edge.
            </h2>
            <p className="text-[var(--color-text-dim)] text-base leading-relaxed mb-10 max-w-md">
              The Lumen X1 pairs a 61MP full-frame sensor with our silent
              dual-drive shutter. Every frame, professional grade.
            </p>

            {/* Spec table */}
            <div className="border-t border-white/8">
              {Object.entries(product.specs).map(([label, value]) => (
                <SpecRow key={label} label={label} value={value} />
              ))}
            </div>

            {/* CTA */}
            <div className="mt-8">
              <Link
                href={`/product/${product.slug}`}
                id="spotlight-specs-cta"
                className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] hover:brightness-125 transition-all"
              >
                View full specs <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
