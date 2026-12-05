import { testimonials } from '../../data/testimonials';
import StarRating from '../ui/star-rating';

export default function Testimonials() {
  return (
    <section id="testimonials" className="py-28" style={{ fontFamily: 'var(--font-body)' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-14">
          <p className="section-tracker mb-3">04 // SIGNALS</p>
          <h2
            className="text-white font-bold"
            style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)' }}
          >
            What the community says
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonials.map((r) => (
            <article
              key={r.id}
              className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-7 flex flex-col gap-5 hover:border-white/18 transition-colors"
            >
              <StarRating rating={r.rating} />

              <blockquote className="text-white/85 leading-relaxed text-sm flex-1">
                &ldquo;{r.quote}&rdquo;
              </blockquote>

              <div className="pt-5 border-t border-white/8">
                <p className="font-semibold text-white text-sm">{r.author}</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5 capitalize">
                  Verified purchase · {r.product.replace(/-/g, ' ')}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
