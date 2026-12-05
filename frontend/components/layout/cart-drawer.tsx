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
      {isOpen && (
        <div
          id="cart-backdrop"
          className="fixed inset-0 z-[60] bg-[#141413]/45 backdrop-blur-[2px]"
          onClick={closeCart}
          aria-hidden="true"
        />
      )}

      <aside
        id="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        aria-label="Shopping bag"
        className={`fixed top-0 right-0 z-[70] h-full w-full max-w-md bg-[#fcfbf8] border-l border-[#141413] flex flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#141413] bg-[#f3efe6]">
          <h2 className="font-mono text-sm font-semibold tracking-[0.16em] uppercase text-[#141413]">
            YOUR BAG <span className="text-[#d9381e]">({totalItems})</span>
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close bag"
            className="w-9 h-9 border border-[#141413] bg-[#fcfbf8] hover:bg-[#141413] hover:text-[#fcfbf8] flex items-center justify-center text-[#141413] text-sm transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-5 px-8 text-center">
              <p className="font-mono text-xs tracking-widest uppercase text-[#57534e]">
                BAG IS EMPTY
              </p>
              <p className="text-base text-[#57534e]">
                Select hardware from the catalog to begin an order.
              </p>
              <Link
                href="/catalog"
                onClick={closeCart}
                className="px-7 py-3 bg-[#141413] text-[#f3efe6] hover:bg-[#d9381e] font-mono text-xs font-semibold uppercase tracking-widest transition-colors"
              >
                Browse catalog →
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#141413]/15">
              {items.map(({ product, qty }) => {
                const maxQty = Math.min(10, product.stock ?? 10);
                return (
                  <li key={product.slug} className="flex gap-4 px-6 py-5">
                    <Link
                      href={`/product/${product.slug}`}
                      onClick={closeCart}
                      className="relative w-20 h-20 overflow-hidden bg-[#141413] border border-[#141413] shrink-0"
                    >
                      <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={closeCart}
                        className="block text-base font-semibold text-[#141413] truncate hover:text-[#d9381e] transition-colors"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm font-mono font-semibold text-[#141413] mt-0.5">
                        {formatPrice(product.price)}
                      </p>
                      <div className="flex items-center gap-2 mt-3">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${product.name}`}
                          onClick={() => updateQty(product.slug, qty - 1)}
                          className="w-7 h-7 border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#fcfbf8] text-sm flex items-center justify-center transition-colors cursor-pointer"
                        >
                          −
                        </button>
                        <span className="text-sm font-mono font-semibold text-[#141413] w-6 text-center">
                          {qty}
                        </span>
                        <button
                          type="button"
                          disabled={qty >= maxQty}
                          aria-label={`Increase quantity of ${product.name}`}
                          onClick={() => updateQty(product.slug, Math.min(maxQty, qty + 1))}
                          className="w-7 h-7 border border-[#141413] text-[#141413] hover:bg-[#141413] hover:text-[#fcfbf8] text-sm flex items-center justify-center transition-colors disabled:opacity-35 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${product.name}`}
                      onClick={() => removeItem(product.slug)}
                      className="text-[#57534e] hover:text-[#d9381e] text-sm transition-colors self-start mt-1 cursor-pointer"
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
          <div className="px-6 py-6 border-t border-[#141413] bg-[#f3efe6] space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-widest uppercase text-[#57534e]">
                SUBTOTAL
              </span>
              <span className="text-xl font-bold font-mono text-[#141413]">
                {formatPrice(totalPrice)}
              </span>
            </div>
            <Link
              id="checkout-button"
              href="/checkout"
              onClick={closeCart}
              className="w-full py-3.5 bg-[#d9381e] hover:bg-[#b82b14] text-[#fcfbf8] font-mono text-sm font-semibold uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
            >
              Proceed to checkout <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
