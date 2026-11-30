import { motion } from "framer-motion";
import { Star } from "lucide-react";
import type { ProductReview } from "@/data/productDetails";

const ReviewsBlock = ({ reviews }: { reviews: ProductReview[] }) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;

  return (
    <section className="py-8 px-4">
      <div className="container mx-auto">
        <div className="bg-background rounded-2xl p-6 md:p-10 shadow-sm">
          <h2 className="font-serif-display text-xl md:text-2xl text-foreground text-center mb-8">
            Quem já experimentou
          </h2>
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {reviews.map((r, i) => (
              <motion.div
                key={r.name || i}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="bg-card rounded-xl p-5"
              >
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: Math.min(5, Math.max(1, Number(r.stars) || 5)) }).map((_, si) => (
                    <Star key={si} size={14} className="fill-secondary text-secondary" />
                  ))}
                </div>
                <p className="font-sans-body text-sm text-foreground/80 leading-relaxed mb-4 italic">
                  "{r.text}"
                </p>
                <div>
                  <p className="font-sans-body text-sm font-semibold text-foreground">{r.name}</p>
                  <p className="font-sans-body text-xs text-muted-foreground">{r.city}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewsBlock;
