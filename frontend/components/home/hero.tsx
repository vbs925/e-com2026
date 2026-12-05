'use client';

import Link from 'next/link';
import Image from 'next/image';

export default function Hero() {
  return (
    <section id="hero" className="border-b border-[#141413] bg-[#f3efe6]">
      <div className="voltiq-container py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left: editorial copy */}
          <div className="lg:col-span-7 min-w-0 space-y-8">
            <div className="inline-flex items-center gap-3 border border-[#141413] bg-[#fcfbf8] px-3.5 py-1.5">
              <span className="w-2 h-2 bg-[#d9381e]" aria-hidden="true" />
              <span className="font-mono text-xs tracking-[0.16em] uppercase text-[#141413] font-medium">
                SERIES 2026 — PRECISION ELECTRONICS
              </span>
            </div>

            <h1
              className="text-[#141413] font-bold tracking-tight leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.75rem, 5.5vw, 4.75rem)',
              }}
            >
              Hardware built for people who read the spec sheet
              <span className="text-[#d9381e]">.</span>
            </h1>

            <p className="text-[#57534e] text-lg sm:text-xl leading-relaxed max-w-xl">
              Audio, wearables, workstations, and imaging gear — curated to strict
              industrial tolerances, tested in-house, and dispatched within 48 hours.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link
                href="/catalog"
                id="hero-shop-cta"
                className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] border border-[#141413] font-mono text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                Explore Catalog <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/sell"
                id="hero-sell-cta"
                className="inline-flex items-center gap-2.5 px-8 py-4 bg-[#fcfbf8] text-[#141413] hover:bg-[#141413] hover:text-[#f3efe6] border border-[#141413] font-mono text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
              >
                Sell with VOLTIQ <span aria-hidden="true">↗</span>
              </Link>
            </div>

            {/* Technical spec strip */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#141413]/20 max-w-lg">
              <div>
                <p className="font-mono text-xs uppercase text-[#78716c]">Dispatch</p>
                <p className="font-mono text-sm sm:text-base font-semibold text-[#141413]">48H Global</p>
              </div>
              <div>
                <p className="font-mono text-xs uppercase text-[#78716c]">Coverage</p>
                <p className="font-mono text-sm sm:text-base font-semibold text-[#141413]">2-Year Full</p>
              </div>
              <div>
                <p className="font-mono text-xs uppercase text-[#78716c]">Rating</p>
                <p className="font-mono text-sm sm:text-base font-semibold text-[#141413]">4.9 / 5.0 ★</p>
              </div>
            </div>
          </div>

          {/* Right: framed gallery specimen */}
          <div className="lg:col-span-5 min-w-0">
            <Link
              href="/product/zenith-pro"
              aria-label="Inspect Zenith Pro headphones"
              className="card-industrial group block overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#141413] bg-[#e7e1d4]">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[#141413]">
                  FEATURED SPECIMEN // 01
                </span>
                <span className="font-mono text-xs uppercase text-[#d9381e] font-semibold">
                  -42dB ANC
                </span>
              </div>

              <div className="relative aspect-[4/4] bg-[#141413] overflow-hidden">
                <Image
                  src="/images/products/zenith-pro.jpg"
                  alt="Zenith Pro headphones"
                  fill
                  priority
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                />
              </div>

              <div className="p-5 bg-[#fcfbf8] border-t border-[#141413] flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-[#57534e]">
                    AUDIO · 2,314 REVIEWS
                  </p>
                  <p
                    className="text-xl font-bold text-[#141413] mt-0.5 group-hover:text-[#d9381e] transition-colors"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Zenith Pro
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl font-bold text-[#141413]">$349.00</p>
                  <p className="font-mono text-xs text-[#78716c] line-through">$431.00</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
