import { Suspense } from 'react';
import type { Metadata } from 'next';
import CatalogClient from '../../components/catalog/catalog-client';

export const metadata: Metadata = {
  title: 'Catalog — VOLTIQ',
  description:
    'Browse VOLTIQ curated audio, wearables, workstations and gaming hardware with full technical specs.',
};

export default function CatalogPage() {
  return (
    <section className="pt-28 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-12">
          <p className="section-tracker mb-3">VOLTIQ // FULL ARSENAL</p>
          <h1
            className="text-white font-bold uppercase leading-tight"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.2rem, 5vw, 3.75rem)',
            }}
          >
            Hardware Catalog
            <span style={{ color: 'var(--color-accent-cyan)' }}>.</span>
          </h1>
          <p className="text-[var(--color-text-dim)] text-base mt-3 max-w-xl">
            Every SKU stress-tested, spec&apos;d in full, and backed by 48-hour
            worldwide dispatch and a 2-year warranty.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl bg-[var(--color-surface)] border border-white/8 animate-pulse"
                />
              ))}
            </div>
          }
        >
          <CatalogClient />
        </Suspense>
      </div>
    </section>
  );
}
