import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";
import type { SensorialNote } from "@/data/productDetails";

const SensorialBlock = ({ sensorial }: { sensorial: SensorialNote }) => (
  <section className="py-8 px-4">
    <div className="container mx-auto">
      <div className="bg-background rounded-2xl p-6 md:p-10 shadow-sm">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl mx-auto text-center"
        >
          <h2 className="font-serif-display text-xl md:text-2xl text-foreground mb-4">
            Notas e Experiência
          </h2>
          <p className="font-sans-body text-muted-foreground leading-relaxed text-sm md:text-base mb-6 italic">
            "{sensorial.description}"
          </p>
          <div className="max-w-xs mx-auto">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Suave</span>
              <span>Intenso</span>
            </div>
            <Progress value={sensorial.intensity * 20} className="h-2 bg-muted" />
          </div>
        </motion.div>
      </div>
    </div>
  </section>
);

export default SensorialBlock;
