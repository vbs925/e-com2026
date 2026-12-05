import React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: React.ReactNode;
}

const base =
  'inline-flex items-center justify-center gap-2 font-mono uppercase tracking-wider font-semibold cursor-pointer transition-colors duration-150 select-none';

const variants: Record<Variant, string> = {
  primary: 'bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] border border-[#141413]',
  secondary: 'border border-[#141413] text-[#141413] bg-[#fcfbf8] hover:bg-[#141413] hover:text-[#f3efe6]',
  ghost: 'text-[#57534e] hover:text-[#141413] hover:bg-[#e7e1d4]',
};

const sizes: Record<Size, string> = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-4 text-sm',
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
