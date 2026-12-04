import { motion } from "framer-motion";
import { Star } from "lucide-react";
import cowPolaroid from "@/assets/cow-polaroid.jpg";

const TESTIMONIALS = [
  {
    text: "O queijo é simplesmente perfeito! Lembra muito o da roça. Chegou tudo certinho e muito bem embalado.",
    name: "Fernanda Oliveira",
    location: "São Paulo - SP",
  },
  {
    text: "O doce de leite é o melhor que já comi. Sabor autêntico de Minas. Virei cliente!",
    name: "Carlos Eduardo",
    location: "Brasília - DF",
  },
  {
    text: "Produtos de altíssima qualidade e atendimento impecável. Super recomendo!",
    name: "Mariana Costa",
    location: "Belo Horizonte - MG",
  },
];

const SocialProofSection = () => {
  return (
    <section className="py-14 md:py-20 px-4 bg-[#FAF7F2]">
      <div className="mx-auto w-full max-w-[1200px]">
        {/* Section Header */}
        <div className="mb-10 text-left">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-1 bg-[#C91F26] rounded-full inline-block" />
            <h2 className="font-serif-display text-2xl md:text-3xl lg:text-4xl font-bold text-[#1A1613]">
              Quem experimenta, <span className="text-[#C91F26]">recomenda.</span>
            </h2>
          </div>
          <p className="font-sans-body text-xs md:text-sm text-[#786C60] pl-7">
            Histórias reais de quem leva Minas para a sua casa.
          </p>
        </div>

        {/* Content Layout: 3 Testimonial Cards + Polaroid Frame */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column (8 cols): 3 Review Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.45, delay: i * 0.1 }}
                className="bg-white rounded-2xl p-5 sm:p-6 border border-[#EAE2D5] shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <p className="font-sans-body text-xs sm:text-sm text-[#52463C] leading-relaxed mb-4 italic">
                    "{t.text}"
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F0EAE1]">
                  <div className="flex text-[#C98D1B] mb-2">
                    {Array.from({ length: 5 }).map((_, si) => (
                      <Star key={si} size={14} className="fill-[#C98D1B]" />
                    ))}
                  </div>
                  <p className="font-sans-body text-xs sm:text-sm font-bold text-[#1A1613]">
                    {t.name}
                  </p>
                  <p className="font-sans-body text-[11px] text-[#786C60]">
                    {t.location}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Right Column (4 cols): Polaroid Photo of the Cow Mascot */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, rotate: 0 }}
            whileInView={{ opacity: 1, scale: 1, rotate: -2 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-4 flex justify-center lg:justify-end"
          >
            <div className="bg-white p-4 pb-6 rounded-2xl shadow-xl border border-[#D9CFC0] max-w-[280px] w-full transform hover:rotate-0 transition-transform duration-500">
              <div className="overflow-hidden rounded-xl bg-[#FAF7F2] aspect-square mb-4 shadow-inner">
                <img
                  src={cowPolaroid}
                  alt="Mascote do Empório Minas"
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="text-center px-2">
                <p className="font-script text-xl lg:text-2xl text-[#1A1613] leading-tight font-semibold">
                  Obrigada por fazer parte dessa história! <span className="text-[#C91F26]">♥</span>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;
