import { testimonials } from '../../data/testimonials';
import StarRating from '../ui/star-rating';

export default function Testimonials() {
  return (
    <section id="testimonials" className="py-20 lg:py-24 border-b border-[#141413] bg-[#f3efe6]">
      <div className="voltiq-container">
        <div className="mb-12">
          <p className="section-tracker mb-2">04 — FIELD NOTES</p>
          <h2
            className="text-[#141413] font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.8vw, 3rem)' }}
          >
            What verified buyers say
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((r) => (
            <article
              key={r.id}
              className="bg-[#fcfbf8] border border-[#141413] p-8 flex flex-col gap-6"
            >
              <StarRating rating={r.rating} />

              <blockquote className="text-[#141413] leading-relaxed text-base flex-1">
                &ldquo;{r.quote}&rdquo;
              </blockquote>

              <div className="pt-5 border-t border-[#141413]/15">
                <p className="font-bold text-[#141413] text-base">{r.author}</p>
                <p className="font-mono text-xs uppercase tracking-wider text-[#57534e] mt-1">
                  Verified · {r.product.replace(/-/g, ' ')}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
