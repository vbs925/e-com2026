import Image from 'next/image';
import Link from 'next/link';
import { categories } from '../../data/categories';

export default function Disciplines() {
  return (
    <section id="disciplines" className="py-28" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="section-tracker mb-3">01 // DISCIPLINES</p>
            <h2
              className="text-white font-bold"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)' }}
            >
              Shop by discipline
            </h2>
          </div>
          <Link
            href="/catalog"
            className="hidden md:flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-[var(--color-accent-cyan)] hover:brightness-125 transition-all"
          >
            VIEW ALL <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {/* 2×2 grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?category=${cat.slug}`}
              id={`discipline-${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl aspect-[4/3] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-white/20 transition-all"
            >
              {/* Background image */}
              <Image
                src={cat.image}
                alt={cat.label}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
                sizes="(max-width: 768px) 100vw, 50vw"
              />

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

              {/* Content */}
              <div className="absolute inset-0 p-6 flex flex-col justify-between">
                {/* Index badge */}
                <p className="font-mono text-xs tracking-widest" style={{ color: 'var(--color-accent-cyan)' }}>
                  {cat.index}
                </p>

                {/* Label + link */}
                <div className="flex items-end justify-between">
                  <div>
                    <h3
                      className="text-white font-bold mb-1"
                      style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.4rem, 3vw, 1.9rem)' }}
                    >
                      {cat.label}
                    </h3>
                    <p className="text-sm text-white/60">{cat.description}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white group-hover:bg-[var(--color-accent-cyan)] group-hover:text-[#050507] group-hover:border-transparent transition-all ml-4 shrink-0">
                    <span aria-hidden="true">↗</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
