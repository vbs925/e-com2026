'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '../../hooks/use-cart';
import { formatPrice } from '../../lib/format';

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQty, totalPrice, totalItems } = useCart();

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeCart();
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeCart]);

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          id="cart-backdrop"
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm"
          onClick={closeCart}
          aria-hidden="true"
        />
      )}

      {/* Drawer panel */}
      <aside
        id="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        aria-label="Shopping cart"
        className={`fixed top-0 right-0 z-[70] h-full w-full max-w-sm bg-[#0b0c10] border-l border-white/10 flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-accent-cyan)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <h2
              className="font-mono text-sm tracking-widest uppercase text-white"
              style={{ letterSpacing: '0.18em' }}
            >
              YOUR CART{' '}
              <span className="text-[var(--color-text-muted)]">({totalItems})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="w-8 h-8 rounded-full border border-white/12 flex items-center justify-center text-white/60 hover:text-white hover:border-white/30 transition-all text-sm cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 px-8 text-center">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="rgba(255,255,255,0.2)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <p className="text-[var(--color-text-dim)] text-sm">
                Your cart is empty.
              </p>
              <Link
                href="/catalog"
                onClick={closeCart}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#00f0ff] to-[#0066ff] text-[#050507] font-semibold text-sm hover:brightness-110 transition-all"
              >
                Browse the catalog
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/6">
              {items.map(({ product, qty }) => {
                const maxQty = Math.min(10, product.stock ?? 10);
                return (
                  <li key={product.slug} className="flex gap-4 px-6 py-4">
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={closeCart}
                      className="relative w-16 h-16 rounded-lg overflow-hidden bg-[#111318] shrink-0 border border-white/8"
                    >
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeCart}
                        className="block text-sm font-semibold text-white truncate hover:text-[var(--color-accent-cyan)] transition-colors"
                      >
                        {product.name}
                      </Link>
                      <p className="text-xs text-[var(--color-accent-lime)] font-mono mt-0.5">
                        {formatPrice(product.price)}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => updateQty(product.slug, qty - 1)}
                          className="w-6 h-6 rounded border border-white/15 text-white/70 hover:text-white hover:border-white/30 text-xs flex items-center justify-center transition-all cursor-pointer"
                        >
                          −
                        </button>
                        <span className="text-sm text-white w-5 text-center font-mono">{qty}</span>
                        <button
                          type="button"
                          disabled={qty >= maxQty}
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() => updateQty(product.slug, Math.min(maxQty, qty + 1))}
                          className="w-6 h-6 rounded border border-white/15 text-white/70 hover:text-white hover:border-white/30 text-xs flex items-center justify-center transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => removeItem(product.slug)}
                      className="text-white/30 hover:text-white/80 text-sm transition-colors self-start mt-1 cursor-pointer"
                    >
                      ✕
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-white/8 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-widest uppercase text-[var(--color-text-dim)]">
                SUBTOTAL
              </span>
              <span
                className="text-lg font-bold"
                style={{ color: 'var(--color-accent-lime)' }}
              >
                {formatPrice(totalPrice)}
              </span>
            </div>
            <Link
              id="checkout-button"
              href="/checkout"
              onClick={closeCart}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#00f0ff] to-[#0066ff] text-[#050507] font-bold text-sm tracking-wide hover:brightness-110 transition-all shadow-[0_0_24px_rgba(0,240,255,0.3)] flex items-center justify-center gap-2"
            >
              Proceed to checkout <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
