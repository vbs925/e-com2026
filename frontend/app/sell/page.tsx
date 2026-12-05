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
    <section className="py-14 lg:py-20 min-h-screen">
      <div className="voltiq-container space-y-14">
        <div className="pb-10 border-b border-[#141413] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="section-tracker mb-3">PARTNER PROGRAM — SELL WITH VOLTIQ</p>
            <h1
              className="text-[#141413] font-bold tracking-tight leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.25rem, 5vw, 3.75rem)',
              }}
            >
              Build the next drop with us<span className="text-[#d9381e]">.</span>
            </h1>
          </div>
          <p className="text-[#57534e] text-base sm:text-lg max-w-xl leading-relaxed">
            VOLTIQ curates precision audio, wearables, workstation, and gaming
            hardware. Submit your brand details below for our upcoming v2
            merchant partner program.
          </p>
        </div>

        <div className="border border-[#141413] bg-[#fcfbf8] p-8 sm:p-10 shadow-[6px_6px_0_0_#141413]">
          {submitted ? (
            <div className="space-y-5 py-8 text-center">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#1f5c3e]">
                INQUIRY LOGGED
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#141413]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Submission received.
              </h2>
              <p className="text-base text-[#57534e] max-w-md mx-auto leading-relaxed">
                Thanks, {companyName}. Our merchandising team will review your
                hardware catalog and reach out to {contactEmail}.
              </p>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
              >
                Explore the catalog →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label
                    htmlFor="company-name"
                    className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
                  >
                    Company / Brand Name
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Apex Acoustics"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="contact-email"
                    className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
                  >
                    Contact Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="partners@brand.io"
                    className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="merchant-category"
                  className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
                >
                  Primary Discipline
                </label>
                <select
                  id="merchant-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors cursor-pointer"
                >
                  <option value="audio">Audio</option>
                  <option value="wearables">Wearables</option>
                  <option value="workstations">Workstations</option>
                  <option value="gaming">Gaming</option>
                  <option value="other">Other Hardware</option>
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="merchant-message"
                  className="block font-mono text-xs font-semibold tracking-widest uppercase text-[#141413]"
                >
                  Hardware Overview
                </label>
                <textarea
                  id="merchant-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us about your flagship SKUs, engineering specs, and production readiness…"
                  className="w-full px-4 py-3.5 bg-[#f3efe6] border border-[#141413] text-[#141413] placeholder:text-[#78716c] text-base outline-none focus:bg-[#fcfbf8] focus:border-[#d9381e] transition-colors"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-mono text-[#b82b14]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="px-8 py-4 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors cursor-pointer"
              >
                Submit Partner Inquiry →
              </button>
            </form>
          )}
        </div>

        <div id="policies" className="grid grid-cols-1 md:grid-cols-3 border border-[#141413] bg-[#fcfbf8] divide-y md:divide-y-0 md:divide-x divide-[#141413]">
          {[
            {
              index: '01',
              title: '48H Dispatch SLA',
              body: 'All listed hardware ships worldwide within 48 hours of order confirmation.',
            },
            {
              index: '02',
              title: '2YR Full Warranty',
              body: 'Every SKU carries verified hardware coverage and direct replacement support.',
            },
            {
              index: '03',
              title: 'Spec Transparency',
              body: 'Complete technical measurements are published on every product page.',
            },
          ].map((item) => (
            <div key={item.title} className="p-7 space-y-2.5">
              <p className="font-mono text-xs font-semibold tracking-widest uppercase text-[#d9381e]">
                {`${item.index} — ${item.title}`}
              </p>
              <p className="text-sm sm:text-base text-[#57534e] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
