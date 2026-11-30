import { motion } from "framer-motion";

const CtaBanner = () => {
  return (
    <section className="py-20 md:py-24 bg-primary">
      <div className="container mx-auto px-4 text-center">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="font-serif-display text-3xl md:text-5xl text-primary-foreground leading-tight max-w-2xl mx-auto mb-8"
        >
          Leve um pedacinho de Minas{" "}
          <span className="italic">para sua casa.</span>
        </motion.h2>

        <motion.button
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.5, delay: 0.2 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="px-10 py-4 bg-secondary text-secondary-foreground font-semibold rounded-full font-sans-body text-sm tracking-wide shadow-lg hover:brightness-110 transition-all"
        >
          Explorar Produtos
        </motion.button>
      </div>
    </section>
  );
};

export default CtaBanner;
