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
    <section id="transmission" className="py-20 bg-[#f3efe6]">
      <div className="voltiq-container">
        <div className="bg-[#141413] text-[#f3efe6] border border-[#141413] px-8 py-14 md:px-14 md:py-16">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-10">
            <div className="max-w-lg space-y-3">
              <p className="font-mono text-xs tracking-[0.18em] uppercase text-[#d9381e] font-semibold">
                05 — WEEKLY DISPATCH
              </p>
              <h2
                className="text-[#f3efe6] font-bold leading-tight tracking-tight"
                style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.85rem, 3.6vw, 3rem)' }}
              >
                First word on every limited run.
              </h2>
              <p className="text-[#f3efe6]/75 text-base leading-relaxed">
                Restock notices, engineering release notes, and subscriber-only pricing.
                One dispatch per week.
              </p>
            </div>

            <div className="w-full lg:max-w-md shrink-0">
              {subscribed ? (
                <div className="flex items-center gap-3 px-6 py-4 bg-[#1f5c3e] border border-[#f3efe6]/20 text-[#fcfbf8]">
                  <span className="font-mono font-bold">✓</span>
                  <p className="text-base font-medium">You&apos;re subscribed. Watch your inbox.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch gap-3">
                  <input
                    id="newsletter-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    required
                    className="flex-1 px-4 py-3.5 bg-[#fcfbf8] text-[#141413] placeholder:text-[#78716c] text-base outline-none border border-[#fcfbf8]"
                  />
                  <button
                    id="newsletter-subscribe"
                    type="submit"
                    className="px-7 py-3.5 bg-[#d9381e] hover:bg-[#b82b14] text-[#fcfbf8] font-mono text-sm font-semibold uppercase tracking-widest transition-colors shrink-0 cursor-pointer"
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
