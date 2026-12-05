import React from 'react';

type BadgeVariant = 'discount' | 'stock' | 'index' | 'spec';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variants: Record<BadgeVariant, string> = {
  discount:
    'bg-[#141413] text-[#f3efe6] font-mono font-semibold text-xs px-2.5 py-1 tracking-wider uppercase',
  stock:
    'bg-[#d9381e] text-[#fcfbf8] font-mono font-semibold text-xs px-2.5 py-1 tracking-wider uppercase',
  index:
    'text-[#d9381e] font-mono text-xs font-semibold tracking-widest uppercase',
  spec:
    'bg-[#f3efe6] border border-[#141413] text-[#141413] text-xs px-3 py-1 font-mono tracking-wider uppercase',
};

export default function Badge({
  variant = 'index',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span className={`inline-flex items-center ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
