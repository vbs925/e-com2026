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
    <article className="card-industrial group relative flex flex-col overflow-hidden">
      {/* Gallery image frame */}
      <div className="relative aspect-square overflow-hidden bg-[#141413] border-b border-[#141413]">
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

        {discount && (
          <div className="absolute top-3 left-3 z-10 pointer-events-none">
            <Badge variant="discount">-{discount}%</Badge>
          </div>
        )}

        {outOfStock ? (
          <div className="absolute top-3 right-3 z-10 pointer-events-none">
            <Badge variant="spec">SOLD OUT</Badge>
          </div>
        ) : (
          product.stock != null &&
          product.stock <= 10 && (
            <div className="absolute top-3 right-3 z-10 pointer-events-none">
              <Badge variant="stock">{product.stock} LEFT</Badge>
            </div>
          )
        )}

        <button
          type="button"
          onClick={() => setWishlisted((prev) => !prev)}
          aria-pressed={wishlisted}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Wishlist ${product.name}`}
          className={`absolute bottom-3 right-3 z-10 w-9 h-9 bg-[#fcfbf8] border border-[#141413] flex items-center justify-center text-base transition-colors cursor-pointer ${
            wishlisted ? 'text-[#d9381e]' : 'text-[#57534e] hover:text-[#d9381e]'
          }`}
        >
          {wishlisted ? '♥' : '♡'}
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div>
          <p className="font-mono text-xs tracking-widest uppercase text-[#d9381e] mb-1">
            {product.category}
          </p>
          <Link href={`/product/${product.slug}`} className="block">
            <h3
              className="text-lg font-bold text-[#141413] leading-snug group-hover:text-[#d9381e] transition-colors"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {product.name}
            </h3>
          </Link>
        </div>

        <StarRating rating={product.rating} reviewCount={product.reviewCount} size="sm" />

        <div className="flex items-center justify-between mt-auto pt-4 border-t border-[#141413]/15">
          <div>
            <p className="text-xl font-bold font-mono text-[#141413]">
              {formatPrice(product.price)}
            </p>
            {product.originalPrice && (
              <p className="text-xs text-[#78716c] line-through font-mono">
                {formatPrice(product.originalPrice)}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={outOfStock}
            aria-label={`Add ${product.name} to bag`}
            onClick={() => addItem(product)}
            className="h-10 px-4 bg-[#141413] text-[#f3efe6] hover:bg-[#d9381e] font-mono text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-35 cursor-pointer"
          >
            + Add
          </button>
        </div>
      </div>
    </article>
  );
}
