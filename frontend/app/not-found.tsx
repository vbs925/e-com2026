import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="min-h-[80vh] flex items-center justify-center pt-24 pb-20 px-6">
      <div className="max-w-lg w-full text-center space-y-6 rounded-3xl border border-white/10 bg-[var(--color-surface)] p-10">
        <p className="section-tracker">ERROR 404 // SIGNAL LOST</p>
        <h1
          className="text-white font-bold uppercase"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          }}
        >
          OFF GRID<span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
        </h1>
        <p className="text-[var(--color-text-dim)] text-sm leading-relaxed">
          The hardware or route you requested could not be located on this circuit.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/catalog"
            className="px-7 py-3 rounded-full font-bold text-sm text-[#050507] bg-gradient-to-r from-[#00f0ff] to-[#0066ff] hover:brightness-110 transition-all"
          >
            Browse Catalog →
          </Link>
          <Link
            href="/"
            className="px-7 py-3 rounded-full font-semibold text-sm text-white border border-white/20 hover:bg-white/8 transition-all"
          >
            Back Home
          </Link>
        </div>
      </div>
    </section>
  );
}
