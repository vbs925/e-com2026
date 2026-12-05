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
    <section className="py-14 lg:py-20 min-h-screen">
      <div className="voltiq-container">
        <div className="pb-10 mb-10 border-b border-[#141413] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="section-tracker mb-3">CATALOG — HARDWARE INDEX</p>
            <h1
              className="text-[#141413] font-bold tracking-tight leading-[1.02]"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.5rem, 5vw, 4rem)',
              }}
            >
              Hardware Catalog<span className="text-[#d9381e]">.</span>
            </h1>
          </div>
          <p className="text-[#57534e] text-base sm:text-lg max-w-xl leading-relaxed">
            Every SKU stress-tested, spec&apos;d in full, and backed by 48-hour
            worldwide dispatch and a 2-year hardware warranty.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-96 bg-[#e7e1d4] border border-[#141413]/20 animate-pulse"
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
