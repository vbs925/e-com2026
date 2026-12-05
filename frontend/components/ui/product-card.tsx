'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Badge from './badge';
import StarRating from './star-rating';
import { Product } from '../../types';
import { formatPrice, discountPercent } from '../../lib/format';
import { useCart } from '../../hooks/use-cart';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [wishlisted, setWishlisted] = useState(false);

  const discount = product.originalPrice
    ? discountPercent(product.originalPrice, product.price)
    : null;
  const outOfStock = product.stock === 0;

  return (
    <article className="group relative flex flex-col bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden transition-all duration-300 hover:border-white/20 hover:shadow-[0_0_40px_rgba(0,240,255,0.08)] hover:-translate-y-1">
      {/* Image area */}
      <div className="relative aspect-square overflow-hidden bg-[#0a0b0f]">
        <Link
          href={`/product/${product.slug}`}
          className="block relative w-full h-full"
          aria-label={`View ${product.name}`}
        >
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
          />
        </Link>

        {/* Top-left: discount badge */}
        {discount && (
          <div className="absolute top-3 left-3 z-10 pointer-events-none">
            <Badge variant="discount">-{discount}%</Badge>
          </div>
        )}

        {/* Top-right: stock badge */}
        {outOfStock ? (
          <div className="absolute top-3 right-3 z-10 pointer-events-none">
            <Badge variant="spec">OUT OF STOCK</Badge>
          </div>
        ) : (
          product.stock != null &&
          product.stock <= 10 && (
            <div className="absolute top-3 right-3 z-10 pointer-events-none">
              <Badge variant="stock">{product.stock} LEFT</Badge>
            </div>
          )
        )}

        {/* Bottom-right: wishlist */}
        <button
          type="button"
          onClick={() => setWishlisted((prev) => !prev)}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Wishlist ${product.name}`}
          className={`absolute bottom-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm border flex items-center justify-center transition-all cursor-pointer ${
            wishlisted
              ? 'border-[var(--color-accent-orange)]/60 text-[var(--color-accent-orange)]'
              : 'border-white/12 text-white/60 hover:text-[var(--color-accent-orange)] hover:border-white/30'
          }`}
        >
          {wishlisted ? '♥' : '♡'}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-widest uppercase text-[var(--color-accent-cyan)] mb-1">
            {product.category}
          </p>
          <Link href={`/product/${product.slug}`} className="block">
            <h3 className="font-semibold text-white leading-snug group-hover:text-[var(--color-accent-cyan)] transition-colors">
              {product.name}
            </h3>
          </Link>
        </div>

        <StarRating rating={product.rating} reviewCount={product.reviewCount} size="sm" />

        <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/6">
          <div>
            <p
              className="text-lg font-bold"
              style={{ color: 'var(--color-accent-lime)' }}
            >
              {formatPrice(product.price)}
            </p>
            {product.originalPrice && (
              <p className="text-xs text-[var(--color-text-muted)] line-through">
                {formatPrice(product.originalPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            aria-label={`Add ${product.name} to cart`}
            onClick={() => addItem(product)}
            className="w-9 h-9 rounded-full bg-[var(--color-accent-cyan)] flex items-center justify-center text-[#050507] font-bold text-lg hover:brightness-110 hover:shadow-[0_0_16px_rgba(0,240,255,0.5)] transition-all active:scale-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}
