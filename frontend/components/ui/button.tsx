import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: React.ReactNode;
}

const base =
  'inline-flex items-center justify-center gap-2 font-semibold rounded-full cursor-pointer transition-all duration-200 select-none';

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-[#00f0ff] to-[#0066ff] text-[#050507] shadow-[0_0_24px_rgba(0,240,255,0.35)] hover:shadow-[0_0_40px_rgba(0,240,255,0.55)] hover:brightness-110 active:scale-[0.97]',
  secondary:
    'border border-white/20 text-white bg-white/5 hover:bg-white/10 hover:border-white/35 active:scale-[0.97]',
  ghost:
    'text-[var(--color-text-dim)] hover:text-white hover:bg-white/8 active:scale-[0.97]',
};

const sizes: Record<Size, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-4 text-base',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
