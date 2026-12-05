import React from 'react';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
}

export default function StarRating({
  rating,
  reviewCount,
  size = 'md',
}: StarRatingProps) {
  const starSize = size === 'sm' ? 'text-sm' : 'text-base';

  return (
    <div className="flex items-center gap-2">
      <div className={`flex items-center gap-0.5 ${starSize}`}>
        {[1, 2, 3, 4, 5].map((i) => {
          const filled = rating >= i;
          const half = !filled && rating >= i - 0.5;
          return (
            <span
              key={i}
              style={{ color: filled || half ? '#d9381e' : 'rgba(20,20,19,0.2)' }}
            >
              {filled ? '★' : half ? '½' : '☆'}
            </span>
          );
        })}
      </div>
      <span className="font-mono text-xs sm:text-sm text-[#57534e]">
        {rating.toFixed(1)}
        {reviewCount != null && (
          <> ({reviewCount.toLocaleString()})</>
        )}
      </span>
    </div>
  );
}
