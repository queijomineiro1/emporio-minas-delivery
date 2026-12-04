import { motion } from "framer-motion";
import { ShieldCheck, Truck, CreditCard, HeartHandshake } from "lucide-react";

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Compra 100% Segura",
    description: "Seus dados protegidos.",
  },
  {
    icon: Truck,
    title: "Entrega em Brasília",
    description: "Só em Brasília, com comodidade.",
  },
  {
    icon: CreditCard,
    title: "Pagamento Facilitado",
    description: "Pix, cartão e boleto.",
  },
  {
    icon: HeartHandshake,
    title: "Atendimento Humanizado",
    description: "Estamos sempre aqui para você.",
  },
];

const TrustSection = () => {
  return (
    <section className="py-9 bg-[#F3EDE4]/80 border-b border-[#EAE2D5]">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {BENEFITS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="flex items-center gap-3.5 sm:justify-center"
              >
                <div className="w-11 h-11 rounded-full bg-[#341B0E]/10 border border-[#341B0E]/15 flex items-center justify-center flex-shrink-0 text-[#341B0E]">
                  <Icon size={22} className="text-[#341B0E]" />
                </div>
                <div>
                  <h3 className="font-serif-display text-xs sm:text-sm font-bold text-[#1A1613] leading-tight">
                    {item.title}
                  </h3>
                  <p className="font-sans-body text-[11px] sm:text-xs text-[#786C60] mt-0.5">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustSection;
