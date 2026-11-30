import { motion } from "framer-motion";
import originImage from "@/assets/origin-producer.jpg";

const OriginSection = () => {
  return (
    <section className="py-8 px-4">
      <div className="container mx-auto bg-background rounded-2xl p-6 md:p-10 shadow-sm">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
          >
            <img
              src={originImage}
              alt="Produtor artesanal cortando queijo"
              loading="lazy"
              className="w-full rounded-2xl shadow-xl object-cover aspect-[3/4] max-h-[520px]"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="flex flex-col gap-6"
          >
            <div className="w-12 h-0.5 bg-secondary" />
            <h2 className="font-serif-display text-3xl md:text-4xl text-foreground leading-tight">
              Direto das mãos de quem faz{" "}
              <span className="text-secondary italic">com carinho.</span>
            </h2>
            <p className="font-sans-body text-muted-foreground text-base md:text-lg leading-relaxed max-w-md">
              Selecionamos produtores mineiros que respeitam o tempo, a tradição
              e o sabor original. Cada produto é escolhido a dedo para levar até
              você a essência de Minas Gerais.
            </p>
            <button className="self-start px-7 py-3 border border-foreground/20 rounded-full font-sans-body text-sm text-foreground hover:bg-foreground hover:text-background transition-all duration-300">
              Conheça Nossa História
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default OriginSection;
