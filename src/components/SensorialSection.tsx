import { motion } from "framer-motion";

const experiences = [
  {
    title: "Doces Zero Açúcar",
    description: "Doçura de verdade, sem abrir mão do cuidado.",
    image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800&h=600&fit=crop&q=80",
  },
  {
    title: "Café Especial",
    description: "Aromas marcantes e torra no ponto certo.",
    image: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800&h=600&fit=crop&q=80",
  },
  {
    title: "Pão de Queijo",
    description: "Quentinho, macio e com gosto de Minas.",
    image: "https://images.unsplash.com/photo-1598142982901-df6cec783caa?w=800&h=600&fit=crop&q=80",
  },
];

const SensorialSection = () => {
  return (
    <section className="py-8 px-4">
      <div className="container mx-auto bg-background rounded-2xl p-6 md:p-10 shadow-sm">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6 }}
          className="font-serif-display text-3xl md:text-4xl text-foreground text-center mb-14"
        >
          Um sabor que{" "}
          <span className="text-secondary italic">abraça a alma.</span>
        </motion.h2>

        <div className="grid md:grid-cols-3 gap-6">
          {experiences.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: i * 0.12 }}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3] cursor-pointer"
            >
              <img
                src={item.image}
                alt={item.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <div className="w-8 h-0.5 bg-secondary mb-3" />
                <h3 className="font-serif-display text-xl text-cream-light font-semibold mb-1.5">
                  {item.title}
                </h3>
                <p className="font-sans-body text-sm text-cream-light/80 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SensorialSection;
