import React from 'react';

type BadgeVariant = 'discount' | 'stock' | 'index' | 'spec';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variants: Record<BadgeVariant, string> = {
  discount:
    'bg-[var(--color-accent-lime)] text-[#050507] font-bold text-xs px-2 py-1 rounded-md',
  stock:
    'bg-[var(--color-accent-orange)] text-white font-bold text-xs px-2 py-1 rounded-md',
  index:
    'text-[var(--color-accent-cyan)] font-mono text-xs tracking-widest',
  spec:
    'bg-black/60 backdrop-blur-md border border-white/10 text-white text-xs px-3 py-1.5 rounded-full font-mono tracking-wider',
};

export default function Badge({
  variant = 'index',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span className={`${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
