'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '../../hooks/use-cart';

const NAV_LINKS = [
  { href: '/', label: 'HOME' },
  { href: '/catalog', label: 'CATALOG' },
  { href: '/sell', label: 'SELL' },
];

// ─── VOLTIQ Logo SVG ────────────────────────────────────────────────────────
function Logo({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="flex items-center gap-2.5 group"
      aria-label="VOLTIQ Home"
    >
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect width="36" height="36" rx="8" fill="#070709" />
        <path
          d="M18 3.5L30 10.5V25.5L18 32.5L6 25.5V10.5L18 3.5Z"
          stroke="#00F0FF"
          strokeWidth="2.2"
          fill="none"
        />
        <path
          d="M12 11L24 11L15 20H23L13 27"
          stroke="#C8FF00"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="text-white font-bold text-lg tracking-widest uppercase group-hover:text-[var(--color-accent-cyan)] transition-colors"
        style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.15em' }}
      >
        VOLTIQ
      </span>
    </Link>
  );
}

// ─── Navbar ─────────────────────────────────────────────────────────────────
export default function Navbar() {
  const pathname = usePathname();
  const { totalItems, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function isActive(href: string) {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50"
      style={{ fontFamily: 'var(--font-body)' }}
    >
      {/* Glass bar */}
      <div className="relative h-16 bg-[#050507]/85 backdrop-blur-xl border-b border-white/8">
        <div className="max-w-7xl mx-auto h-full px-6 flex items-center justify-between">
          {/* Logo */}
          <Logo onNavigate={() => setMobileOpen(false)} />

          {/* Desktop nav links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(({ href, label }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 font-mono text-xs tracking-[0.2em] transition-colors ${
                    active
                      ? 'text-[var(--color-accent-cyan)]'
                      : 'text-[var(--color-text-dim)] hover:text-white'
                  }`}
                >
                  {label}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-1 h-[2px] rounded-full bg-[var(--color-accent-cyan)] shadow-[0_0_8px_rgba(0,240,255,0.8)]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            {/* Cart */}
            <button
              id="cart-button"
              type="button"
              onClick={openCart}
              aria-label={`Open cart (${totalItems} items)`}
              className="relative w-10 h-10 rounded-full border border-white/12 flex items-center justify-center text-white/75 hover:text-white hover:border-[var(--color-accent-cyan)]/50 hover:bg-white/5 transition-all cursor-pointer"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--color-accent-cyan)] text-[#050507] text-[10px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Sign in */}
            <Link
              id="sign-in-button"
              href="/account"
              className="hidden sm:inline-flex items-center px-5 py-2 rounded-full text-sm font-semibold text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0099ff] hover:brightness-110 transition-all shadow-[0_0_16px_rgba(0,240,255,0.3)]"
            >
              Sign in
            </Link>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden w-10 h-10 rounded-full border border-white/12 flex items-center justify-center text-white/75 hover:text-white hover:border-white/30 transition-all cursor-pointer"
            >
              {mobileOpen ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile navigation dropdown */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#08090d]/95 backdrop-blur-xl border-b border-white/10 px-6 py-5 space-y-2"
        >
          {NAV_LINKS.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`block py-2.5 px-3 rounded-xl font-mono text-xs tracking-[0.2em] transition-colors ${
                  active
                    ? 'bg-[var(--color-accent-cyan)]/10 text-[var(--color-accent-cyan)] border border-[var(--color-accent-cyan)]/25'
                    : 'text-white/75 hover:text-white hover:bg-white/5'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-white/8">
            <Link
              href="/account"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-semibold text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0099ff]"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
