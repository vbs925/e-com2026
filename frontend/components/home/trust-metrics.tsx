const metrics = [
  { stat: '48H', label: 'DISPATCH WORLDWIDE', code: 'SLA-01' },
  { stat: '2YR', label: 'FULL HARDWARE WARRANTY', code: 'SLA-02' },
  { stat: '30D', label: 'NO-QUESTION RETURNS', code: 'SLA-03' },
  { stat: '4.9', label: 'VERIFIED BUYER RATING', code: 'SLA-04' },
];

export default function TrustMetrics() {
  return (
    <section id="trust-metrics" className="border-b border-[#141413] bg-[#fcfbf8]">
      <div className="voltiq-container">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {metrics.map((m, i) => (
            <div
              key={m.stat}
              className={`flex flex-col items-start justify-center gap-2 py-12 px-6 border-[#141413]/15 ${
                i < 2 ? 'border-b lg:border-b-0' : ''
              } ${i % 2 === 0 ? 'border-r' : ''} ${
                i < metrics.length - 1 ? 'lg:border-r' : 'lg:border-r-0'
              }`}
            >
              <span className="font-mono text-xs text-[#d9381e] font-semibold tracking-widest">
                {m.code}
              </span>
              <p
                className="font-bold leading-none text-[#141413]"
                style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.25rem, 4vw, 3.25rem)' }}
              >
                {m.stat}
              </p>
              <p className="font-mono text-xs sm:text-sm tracking-[0.12em] text-[#57534e]">
                {m.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
