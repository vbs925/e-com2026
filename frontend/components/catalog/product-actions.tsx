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
    <div className="flex flex-wrap items-center gap-3 pt-1">
      {/* Quantity stepper */}
      <div className="inline-flex items-center border border-[#141413] bg-[#fcfbf8]">
        <button
          type="button"
          onClick={() => setQty((q) => Math.max(1, q - 1))}
          disabled={qty <= 1 || outOfStock}
          aria-label="Decrease quantity"
          className="w-11 h-12 text-[#141413] hover:bg-[#e7e1d4] transition-colors disabled:opacity-35 cursor-pointer font-mono text-base"
        >
          −
        </button>
        <span className="w-11 h-12 flex items-center justify-center border-x border-[#141413]/20 font-mono text-sm font-semibold text-[#141413]">
          {qty}
        </span>
        <button
          type="button"
          onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
          disabled={qty >= maxQty || outOfStock}
          aria-label="Increase quantity"
          className="w-11 h-12 text-[#141413] hover:bg-[#e7e1d4] transition-colors disabled:opacity-35 cursor-pointer font-mono text-base"
        >
          +
        </button>
      </div>

      {/* Add to bag */}
      <button
        type="button"
        disabled={outOfStock}
        onClick={handleAdd}
        className="flex-1 min-w-[200px] h-12 px-8 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm tracking-wide transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        {outOfStock ? 'Out of Stock' : 'Add to bag →'}
      </button>

      {/* Wishlist */}
      <button
        type="button"
        onClick={() => setWishlisted((prev) => !prev)}
        aria-pressed={wishlisted}
        aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`w-12 h-12 border flex items-center justify-center text-lg transition-colors cursor-pointer ${
          wishlisted
            ? 'border-[#d9381e] bg-[#d9381e] text-[#fcfbf8]'
            : 'border-[#141413] bg-[#fcfbf8] text-[#141413] hover:text-[#d9381e]'
        }`}
      >
        {wishlisted ? '♥' : '♡'}
      </button>
    </div>
  );
}
