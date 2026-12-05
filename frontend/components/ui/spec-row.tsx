interface SpecRowProps {
  label: string;
  value: string;
}

export default function SpecRow({ label, value }: SpecRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-3.5 border-b border-[#141413]/15">
      <span className="font-mono text-xs sm:text-sm tracking-wider uppercase text-[#57534e] shrink-0">
        {label}
      </span>
      <span className="font-mono text-sm sm:text-base text-right text-[#141413] font-medium">
        {value}
      </span>
    </div>
  );
}
