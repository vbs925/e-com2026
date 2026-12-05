'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function AccountPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(true);
  }

  return (
    <section className="pt-28 pb-24 min-h-screen flex items-center">
      <div className="max-w-md mx-auto px-6 w-full">
        <div className="rounded-3xl border border-white/10 bg-[var(--color-surface)] p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="section-tracker">VOLTIQ // ACCESS</p>
            <h1
              className="text-white font-bold uppercase text-2xl sm:text-3xl"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Sign in<span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
            </h1>
            <p className="text-sm text-[var(--color-text-dim)]">
              Access your synced cart, Wishlist, and order tracking. Guest
              checkout is also available without an account.
            </p>
          </div>

          {notice ? (
            <div className="rounded-2xl border border-[var(--color-accent-cyan)]/30 bg-[var(--color-accent-cyan)]/5 p-5 space-y-3">
              <p className="font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)]">
                AUTH BACKEND SCHEDULED (MS-002)
              </p>
              <p className="text-sm text-white/85 leading-relaxed">
                Email/Password &amp; Google OAuth sign-in wires up in Milestone 2
                with PostgreSQL. Meanwhile you can browse the catalog and test
                guest checkout right now.
              </p>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-2 text-xs font-mono tracking-widest uppercase text-[var(--color-accent-cyan)] hover:brightness-125"
              >
                Continue to catalog →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@signal.dev"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/12 text-white placeholder:text-white/30 text-sm outline-none focus:border-[var(--color-accent-cyan)]"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 transition-all shadow-[0_0_24px_rgba(0,240,255,0.3)] cursor-pointer"
              >
                Sign in →
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
