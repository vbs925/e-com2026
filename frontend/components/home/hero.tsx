'use client';

import Link from 'next/link';
import Image from 'next/image';
import Badge from '../ui/badge';

export default function Hero() {
  return (
    <section
      id="hero"
      className="relative min-h-screen flex items-center pt-24 pb-16"
      style={{ fontFamily: 'var(--font-body)' }}
    >
      <div className="max-w-7xl mx-auto px-6 w-full py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left: copy */}
          <div className="space-y-8 animate-fade-up">
            {/* Section tracker */}
            <p className="section-tracker">● VOLTIQ // NEXT-GEN ELECTRONICS</p>

            {/* Headline with alternating solid + outline text */}
            <h1
              className="leading-[0.92] uppercase tracking-tight"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.8rem, 7vw, 5.75rem)',
                fontWeight: 900,
              }}
            >
              <span className="block text-white">GEAR THAT</span>
              <span className="block text-outline">GOES</span>
              <span className="block text-outline">BEYOND</span>
              <span className="block text-white">
                ORDINARY
                <span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
              </span>
            </h1>

            {/* Subheading */}
            <p className="text-[var(--color-text-dim)] text-base sm:text-lg leading-relaxed max-w-md">
              A curated arsenal of audio, wearables, workstations and gaming
              hardware — stress-tested, spec&apos;d to the limit, and shipped in
              48 hours.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/catalog"
                id="hero-shop-cta"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-bold text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 hover:shadow-[0_0_40px_rgba(0,240,255,0.45)] transition-all text-sm"
              >
                Shop the catalog <span aria-hidden="true">→</span>
              </Link>
              <Link
                href="/sell"
                id="hero-sell-cta"
                className="inline-flex items-center gap-2 px-8 py-4 rounded-full font-semibold text-white border border-white/20 bg-white/[0.03] hover:bg-white/10 hover:border-white/35 transition-all text-sm"
              >
                Sell with VOLTIQ <span aria-hidden="true">↗</span>
              </Link>
            </div>

            {/* Scroll hint */}
            <a
              href="#disciplines"
              className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] uppercase text-[var(--color-text-muted)] hover:text-[var(--color-accent-cyan)] transition-colors"
            >
              SCROLL TO EXPLORE <span aria-hidden="true">↓</span>
            </a>
          </div>

          {/* Right: showcase card */}
          <div className="relative animate-fade-up" style={{ animationDelay: '0.15s' }}>
            <Link
              href="/product/zenith-pro"
              aria-label="Inspect Zenith Pro headphones"
              className="group block relative rounded-2xl overflow-hidden border border-white/10 hover:border-[var(--color-accent-cyan)]/40 transition-colors aspect-[4/5] bg-[#0a0b0f]"
            >
              <Image
                src="/images/products/zenith-pro.jpg"
                alt="Zenith Pro headphones"
                fill
                priority
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />

              {/* Subtle bottom vignette for badge legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

              {/* Price badge — top right */}
              <div className="absolute top-4 right-4 bg-black/75 backdrop-blur-md border border-white/12 rounded-xl px-4 py-2.5">
                <p className="font-mono text-[10px] tracking-widest uppercase text-[var(--color-text-dim)]">
                  ZENITH PRO
                </p>
                <p
                  className="font-bold text-xl"
                  style={{ color: 'var(--color-accent-lime)' }}
                >
                  $349.00
                </p>
              </div>

              {/* Rating badge — bottom left */}
              <div className="absolute bottom-16 left-4 bg-black/75 backdrop-blur-md border border-white/12 rounded-xl px-4 py-3 flex items-center gap-3">
                <span style={{ color: '#ff5500', fontSize: '1.1rem' }} aria-hidden="true">★</span>
                <div>
                  <p className="font-mono text-[10px] tracking-widest uppercase text-[var(--color-text-dim)]">
                    2,314 REVIEWS
                  </p>
                  <p className="font-bold text-white text-sm">4.9 / 5.0</p>
                </div>
              </div>

              {/* Spec chip — bottom right */}
              <div className="absolute bottom-4 right-4">
                <Badge variant="spec">-42dB ANC ACTIVE</Badge>
              </div>
            </Link>

            {/* Decorative glow under card */}
            <div
              className="absolute -inset-4 -z-10 rounded-3xl opacity-25 blur-3xl pointer-events-none"
              style={{ background: 'radial-gradient(ellipse, #00f0ff, transparent 70%)' }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
