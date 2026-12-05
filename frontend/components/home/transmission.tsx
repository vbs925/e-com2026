'use client';

import { useState } from 'react';

export default function Transmission() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (email) setSubscribed(true);
  }

  return (
    <section id="transmission" className="py-16 border-t border-white/6" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6">
        {/* Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/8 bg-[var(--color-surface)] px-8 py-16 md:px-16">
          {/* PCB circuit board background pattern */}
          <div
            className="absolute inset-0 opacity-10"
            aria-hidden="true"
            style={{
              backgroundImage: `
                linear-gradient(rgba(0,240,255,0.3) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0,240,255,0.3) 1px, transparent 1px)
              `,
              backgroundSize: '24px 24px',
            }}
          />
          {/* Deep radial glow centre */}
          <div
            className="absolute inset-0 opacity-20"
            aria-hidden="true"
            style={{
              background: 'radial-gradient(ellipse at 50% 50%, rgba(100,40,200,0.7), transparent 70%)',
            }}
          />

          <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-start gap-10">
            {/* Text */}
            <div className="flex-1">
              <p className="section-tracker mb-3">05 // TRANSMISSION</p>
              <h2
                className="text-white font-bold mb-3 leading-tight"
                style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.8rem, 4vw, 3rem)' }}
              >
                Join the circuit.
              </h2>
              <p className="text-[var(--color-text-muted)] text-sm leading-relaxed max-w-sm">
                Early drops, restock alerts and subscriber-only pricing. One email
                a week, zero noise.
              </p>
            </div>

            {/* Form */}
            <div className="w-full lg:w-auto lg:min-w-[460px]">
              {subscribed ? (
                <div className="flex items-center gap-3 px-6 py-4 rounded-full bg-white/8 border border-white/12">
                  <span style={{ color: 'var(--color-accent-cyan)' }}>✓</span>
                  <p className="text-white text-sm font-semibold">You&apos;re on the list. Watch your inbox.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex items-center gap-3">
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@signal.dev"
                    required
                    className="flex-1 px-5 py-3.5 rounded-full bg-white/8 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)] focus:ring-1 focus:ring-[var(--color-accent-cyan)]/30 transition-all"
                  />
                  <button
                    id="newsletter-subscribe"
                    type="submit"
                    className="px-6 py-3.5 rounded-full font-semibold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0099ff] hover:brightness-110 transition-all shadow-[0_0_20px_rgba(0,240,255,0.3)] shrink-0"
                  >
                    Subscribe
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
