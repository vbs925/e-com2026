'use client';

import { useState } from 'react';
import { Product } from '../../types';
import { useCart } from '../../hooks/use-cart';

export default function ProductActions({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);
  const [wishlisted, setWishlisted] = useState(false);

  const outOfStock = product.stock === 0;
  const maxQty = Math.min(10, product.stock ?? 10);

  function handleAdd() {
    for (let i = 0; i < qty; i++) {
      addItem(product);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 pt-2">
      {/* Quantity stepper */}
      <div className="inline-flex items-center rounded-full border border-white/15 bg-[var(--color-surface)] px-2 py-1.5">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          disabled={qty <= 1 || outOfStock}
          aria-label="Decrease quantity"
          className="w-8 h-8 rounded-full text-white/75 hover:text-white hover:bg-white/8 transition-colors disabled:opacity-35 cursor-pointer"
        >
          −
        </button>
        <span className="w-10 text-center font-mono text-sm text-white">{qty}</span>
        <button
          type="button"
          onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
          disabled={qty >= maxQty || outOfStock}
          aria-label="Increase quantity"
          className="w-8 h-8 rounded-full text-white/75 hover:text-white hover:bg-white/8 transition-colors disabled:opacity-35 cursor-pointer"
        >
          +
        </button>
      </div>

      {/* Add to cart */}
      <button
        type="button"
        disabled={outOfStock}
        onClick={handleAdd}
        className="flex-1 min-w-[200px] py-3.5 px-8 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 hover:shadow-[0_0_32px_rgba(0,240,255,0.4)] transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        {outOfStock ? 'Out of Stock' : 'Add to cart →'}
      </button>

      {/* Wishlist */}
      <button
        type="button"
        onClick={() => setWishlisted((prev) => !prev)}
        aria-pressed={wishlisted}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`w-12 h-12 rounded-full border flex items-center justify-center text-lg transition-all cursor-pointer ${
          wishlisted
            ? 'border-[var(--color-accent-orange)]/60 bg-[var(--color-accent-orange)]/10 text-[var(--color-accent-orange)]'
            : 'border-white/15 bg-[var(--color-surface)] text-white/60 hover:text-[var(--color-accent-orange)] hover:border-white/30'
        }`}
      >
        {wishlisted ? '♥' : '♡'}
      </button>
    </div>
  );
}
