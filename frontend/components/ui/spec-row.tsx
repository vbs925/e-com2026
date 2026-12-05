interface SpecRowProps {
  label: string;
  value: string;
}

export default function SpecRow({ label, value }: SpecRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-4 border-b border-white/8">
      <span
        className="font-mono text-xs tracking-widest uppercase text-[var(--color-text-muted)] shrink-0"
      >
        {label}
      </span>
      <span
        className="font-mono text-sm text-right text-white/80 tracking-wide"
      >
        {value}
      </span>
    </div>
  );
}
