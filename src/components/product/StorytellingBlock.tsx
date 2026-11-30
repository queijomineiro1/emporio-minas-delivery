import { motion } from "framer-motion";
import type { ProductStory } from "@/data/productDetails";

const StorytellingBlock = ({ story }: { story: ProductStory }) => (
  <section className="py-16 md:py-20 bg-background">
    <div className="container mx-auto px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.6 }}
        className="max-w-3xl mx-auto text-center"
      >
        <h2 className="font-serif-display text-2xl md:text-3xl text-foreground mb-6 italic">
          "{story.title}"
        </h2>
        <p className="font-sans-body text-muted-foreground leading-relaxed text-base md:text-lg">
          {story.text}
        </p>
      </motion.div>
    </div>
  </section>
);

export default StorytellingBlock;
