'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '../../hooks/use-cart';
import { useAuth } from '../../hooks/use-auth';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/catalog', label: 'Catalog' },
  { href: '/sell', label: 'Sell' },
];

function Logo({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      className="flex items-center gap-3 group"
      aria-label="VOLTIQ Home"
    >
      <span className="w-9 h-9 bg-[#141413] text-[#f3efe6] flex items-center justify-center font-mono text-sm font-semibold tracking-tight group-hover:bg-[#d9381e] transition-colors">
        VQ
      </span>
      <div className="flex flex-col leading-none">
        <span
          className="text-[#141413] font-bold text-lg tracking-[0.14em] uppercase"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          VOLTIQ
        </span>
        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#57534e]">
          HARDWARE LAB
        </span>
      </div>
    </Link>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { totalItems, openCart } = useCart();
  const { user, signOut } = useAuth();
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
    <header className="sticky top-0 left-0 right-0 z-50 bg-[#f3efe6]/95 backdrop-blur-sm border-b border-[#141413]">
      <div className="voltiq-container h-20 flex items-center justify-between gap-6">
        <Logo onNavigate={() => setMobileOpen(false)} />

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-10">
          {NAV_LINKS.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1.5 font-mono text-sm uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? 'text-[#d9381e] font-semibold'
                    : 'text-[#57534e] hover:text-[#141413]'
                }`}
              >
                {label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#d9381e]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-3">
          {/* Cart button */}
          <button
            id="cart-button"
            type="button"
            onClick={openCart}
            aria-label={`Open cart (${totalItems} items)`}
            className="relative h-11 px-4 border border-[#141413] bg-[#fcfbf8] hover:bg-[#141413] hover:text-[#f3efe6] text-[#141413] flex items-center gap-2 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            <svg
              width="17"
              height="17"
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
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1 bg-[#d9381e] text-[#fcfbf8] text-xs font-semibold">
              {totalItems}
            </span>
          </button>

          {/* Account / Sign in */}
          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/account"
                className="h-11 px-4 border border-[#141413] bg-[#e7e1d4] hover:bg-[#141413] hover:text-[#fcfbf8] text-[#141413] inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider transition-colors"
              >
                <span className="w-2 h-2 bg-[#1f5c3e]" aria-hidden="true" />
                {user.displayName}
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="h-11 px-3.5 border border-[#141413]/30 hover:border-[#141413] text-[#57534e] hover:text-[#141413] font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              id="sign-in-button"
              href="/account"
              className="hidden sm:inline-flex items-center h-11 px-6 bg-[#141413] text-[#f3efe6] hover:bg-[#d9381e] font-mono text-xs font-semibold uppercase tracking-[0.14em] transition-colors"
            >
              Sign in
            </Link>
          )}

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden w-11 h-11 border border-[#141413] bg-[#fcfbf8] flex items-center justify-center text-[#141413] cursor-pointer"
          >
            {mobileOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-[#fcfbf8] border-t border-[#141413] px-6 py-5 space-y-2"
        >
          {NAV_LINKS.map(({ href, label }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`block py-3 px-4 font-mono text-sm uppercase tracking-wider border ${
                  active
                    ? 'border-[#141413] bg-[#141413] text-[#f3efe6]'
                    : 'border-transparent text-[#141413] hover:bg-[#e7e1d4]'
                }`}
              >
                {label}
              </Link>
            );
          })}
          <div className="pt-3 border-t border-[#141413]/15">
            {user ? (
              <div className="flex gap-2">
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-3 px-4 border border-[#141413] bg-[#e7e1d4] font-mono text-xs uppercase text-[#141413]"
                >
                  {user.displayName}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signOut();
                  }}
                  className="py-3 px-4 border border-[#141413] font-mono text-xs uppercase text-[#141413] cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                href="/account"
                onClick={() => setMobileOpen(false)}
                className="block text-center py-3 px-5 bg-[#141413] text-[#f3efe6] font-mono text-xs uppercase tracking-widest"
              >
                Sign in
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
