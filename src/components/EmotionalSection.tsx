import { motion } from "framer-motion";
import emotionalImage from "@/assets/emotional-board.jpg";

const EmotionalSection = () => {
  return (
    <section className="py-20 md:py-24 bg-primary">
      <div className="container mx-auto px-4 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="font-serif-display text-3xl md:text-5xl text-primary-foreground leading-tight max-w-3xl mx-auto mb-4"
        >
          Minas não é só um lugar.{" "}
          <span className="text-secondary italic">É um sentimento.</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="font-sans-body text-muted-foreground text-base md:text-lg max-w-xl mx-auto mb-10"
        >
          Sabores que atravessam gerações e carregam histórias em cada detalhe.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="max-w-5xl mx-auto"
        >
          <img
            src={emotionalImage}
            alt="Tábua rústica com queijos e doces mineiros"
            loading="lazy"
            className="w-full rounded-2xl shadow-lg object-cover aspect-[16/7]"
          />
        </motion.div>
      </div>
    </section>
  );
};

export default EmotionalSection;
