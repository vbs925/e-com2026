'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../../hooks/use-auth';
import { GUEST_PREVIEW_SLUGS } from '../../lib/api';

interface ProductDetailGateProps {
  slug: string;
  name: string;
  category: string;
  children: React.ReactNode;
}

export default function ProductDetailGate({
  slug,
  name,
  category,
  children,
}: ProductDetailGateProps) {
  const { user, loading } = useAuth();

  if (GUEST_PREVIEW_SLUGS.has(slug) || user) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <section className="py-20 min-h-[75vh] flex items-center justify-center px-6">
        <p className="font-mono text-xs tracking-widest uppercase text-[#d9381e] animate-pulse">
          VERIFYING ACCESS...
        </p>
      </section>
    );
  }

  return (
    <section className="py-20 min-h-[75vh] flex items-center justify-center px-6">
      <div className="max-w-lg w-full border border-[#141413] bg-[#fcfbf8] p-8 sm:p-10 text-center space-y-6 shadow-[6px_6px_0_0_#141413]">
        <div className="w-14 h-14 mx-auto bg-[#e7e1d4] border border-[#141413] flex items-center justify-center text-[#141413]">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <div className="space-y-3">
          <p className="section-tracker">{`${category} — MEMBER ACCESS REQUIRED`}</p>
          <h1
            className="text-[#141413] font-bold tracking-tight text-2xl sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {name}
            <span className="text-[#d9381e]">.</span>
          </h1>
          <p className="text-base text-[#57534e] leading-relaxed">
            Guest visitors can preview selected flagship drops. Sign in or create a
            free VOLTIQ account to view full specs, pricing, and stock for this unit.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={`/account?next=${encodeURIComponent(`/product/${slug}`)}`}
            className="px-7 py-3.5 bg-[#d9381e] text-[#fcfbf8] hover:bg-[#b82b14] font-semibold text-sm transition-colors"
          >
            Sign in / Create account →
          </Link>
          <Link
            href="/catalog"
            className="px-7 py-3.5 bg-[#fcfbf8] text-[#141413] border border-[#141413] hover:bg-[#e7e1d4] font-semibold text-sm transition-colors"
          >
            Back to Catalog
          </Link>
        </div>
      </div>
    </section>
  );
}
