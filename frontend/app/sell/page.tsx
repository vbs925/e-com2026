'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function SellPage() {
  const [companyName, setCompanyName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [category, setCategory] = useState('audio');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (companyName.trim().length < 2 || message.trim().length < 20) {
      setError('Please enter your company name and at least 20 characters describing your hardware.');
      return;
    }
    setError('');
    setSubmitted(true);
  }

  return (
    <section className="pt-28 pb-24 min-h-screen">
      <div className="max-w-4xl mx-auto px-6 space-y-12">
        <div className="space-y-4">
          <p className="section-tracker">PARTNER PROGRAM // SELL WITH VOLTIQ</p>
          <h1
            className="text-white font-bold uppercase leading-tight"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
            }}
          >
            Build the next drop with us
            <span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
          </h1>
          <p className="text-[var(--color-text-dim)] text-base max-w-2xl leading-relaxed">
            VOLTIQ curates precision audio, wearables, workstation, and gaming
            hardware. Submit your brand details below for our upcoming v2
            merchant partner program.
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[var(--color-surface)] p-8 sm:p-10">
          {submitted ? (
            <div className="space-y-5 py-6 text-center">
              <p className="section-tracker">INQUIRY LOGGED</p>
              <h2 className="text-2xl font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
                Transmission received.
              </h2>
              <p className="text-sm text-[var(--color-text-dim)] max-w-md mx-auto">
                Thanks, {companyName}. Our merchandising team will review your
                hardware catalog and reach out to {contactEmail}.
              </p>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff]"
              >
                Explore the catalog →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label htmlFor="company-name" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                    Company / Brand Name
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Apex Acoustics"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="contact-email" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                    Contact Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="partners@brand.io"
                    className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="merchant-category" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                  Primary Discipline
                </label>
                <select
                  id="merchant-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#0e1016] border border-white/12 text-white text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                >
                  <option value="audio">Audio</option>
                  <option value="wearables">Wearables</option>
                  <option value="workstations">Workstations</option>
                  <option value="gaming">Gaming</option>
                  <option value="other">Other Hardware</option>
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="merchant-message" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                  Hardware Overview
                </label>
                <textarea
                  id="merchant-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your flagship SKUs, engineering specs, and production readiness…"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                />
              </div>

              {error && (
                <p className="text-xs font-mono text-[var(--color-accent-orange)]">{error}</p>
              )}

              <button
                type="submit"
                className="px-8 py-3.5 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(0,240,255,0.3)] cursor-pointer"
              >
                Submit Partner Inquiry →
              </button>
            </form>
          )}
        </div>

        <div id="policies" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: '48H Dispatch SLA', body: 'All listed hardware ships worldwide within 48 hours of order confirmation.' },
            { title: '2YR Full Warranty', body: 'Every SKU carries verified hardware coverage and direct replacement support.' },
            { title: 'Spec Transparency', body: 'Complete technical measurements are published on every product page.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/8 bg-[var(--color-surface)] p-6 space-y-2">
              <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)]">
                {item.title}
              </p>
              <p className="text-sm text-[var(--color-text-dim)] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
