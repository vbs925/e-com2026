import Image from 'next/image';
import Link from 'next/link';
import { categories } from '../../data/categories';

export default function Disciplines() {
  return (
    <section id="disciplines" className="py-20 lg:py-24 border-b border-[#141413]">
      <div className="voltiq-container">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="section-tracker mb-2">01 — DISCIPLINES</p>
            <h2
              className="text-[#141413] font-bold tracking-tight"
              style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
            >
              Shop by discipline
            </h2>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 font-mono text-sm font-semibold tracking-widest uppercase text-[#141413] hover:text-[#d9381e] transition-colors"
          >
            View all hardware <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/catalog?category=${cat.slug}`}
              id={`discipline-${cat.slug}`}
              className="card-industrial group flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/10] bg-[#141413] overflow-hidden border-b border-[#141413]">
                <Image
                  src={cat.image}
                  alt={cat.label}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <span className="absolute top-3 left-3 bg-[#f3efe6] border border-[#141413] px-2.5 py-1 font-mono text-xs font-semibold text-[#141413]">
                  {cat.index}
                </span>
              </div>

              <div className="p-6 flex items-center justify-between gap-4 bg-[#fcfbf8]">
                <div>
                  <h3
                    className="text-[#141413] font-bold text-2xl group-hover:text-[#d9381e] transition-colors"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {cat.label}
                  </h3>
                  <p className="text-base text-[#57534e] mt-1">{cat.description}</p>
                </div>
                <span className="w-11 h-11 border border-[#141413] bg-[#f3efe6] group-hover:bg-[#141413] group-hover:text-[#f3efe6] flex items-center justify-center text-lg text-[#141413] transition-colors shrink-0">
                  ↗
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
