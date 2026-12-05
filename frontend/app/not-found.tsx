import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="min-h-[75vh] flex items-center justify-center py-20 px-6">
      <div className="max-w-lg w-full text-center space-y-6 border border-[#141413] bg-[#fcfbf8] p-10 shadow-[6px_6px_0_0_#141413]">
        <p className="section-tracker">ERROR 404 — NOT FOUND</p>
        <h1
          className="text-[#141413] font-bold tracking-tight leading-none"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.75rem, 6vw, 4.25rem)',
          }}
        >
          OFF GRID<span className="text-[#d9381e]">.</span>
        </h1>
        <p className="text-[#57534e] text-base leading-relaxed">
          The hardware or route you requested could not be located in the VOLTIQ index.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/catalog"
            className="px-7 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
          >
            Browse Catalog →
          </Link>
          <Link
            href="/"
            className="px-7 py-3.5 bg-[#fcfbf8] text-[#141413] border border-[#141413] hover:bg-[#e7e1d4] font-semibold text-sm transition-colors"
          >
            Back Home
          </Link>
        </div>
      </div>
    </section>
  );
}
