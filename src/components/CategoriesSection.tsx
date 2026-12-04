// Categorias do delivery: seleção na mesma página, como no
// delivery digital. Tocar num card filtra o cardápio (e rola até
// ele), sem navegar para /loja. Mantém o visual lúdico dos cards.
import { ArrowRight, Cookie, Beef } from "lucide-react";
import { motion } from "framer-motion";
import cardQueijos from "@/assets/card-queijos.jpg";
import cardDoces from "@/assets/card-doces.jpg";
import cardCachacas from "@/assets/card-cachacas.jpg";

// Custom cheese SVG icon for authentic look
const CheeseIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-[#C98D1B]"
  >
    <path d="M3 11l18-5v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V11z" />
    <path d="M3 11a18 18 0 0 1 18-5" />
    <circle cx="8" cy="15" r="1.5" />
    <circle cx="15" cy="13" r="1" />
    <circle cx="13" cy="17" r="1" />
  </svg>
);

// Custom Cachaça bottle SVG icon
const CachacaIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-[#C98D1B]"
  >
    <path d="M9 2h6v3H9z" />
    <path d="M10 5v4a4 4 0 0 1-2 3.5V20a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-7.5A4 4 0 0 1 14 9V5" />
    <line x1="8" y1="15" x2="16" y2="15" />
  </svg>
);

const CATEGORIES = [
  {
    title: "Queijos",
    description: "Tradição que derrete na boca.",
    slug: "queijo",
    image: cardQueijos,
    icon: CheeseIcon,
  },
  {
    title: "Doces",
    description: "Aquele sabor que lembra casa.",
    slug: "doce",
    image: cardDoces,
    icon: () => <Cookie size={22} className="text-[#C98D1B]" />,
  },
  {
    title: "Charcutaria",
    description: "Carnes e frios artesanais.",
    slug: "carnes",
    image: null,
    icon: () => <Beef size={22} className="text-[#C98D1B]" />,
  },
  {
    title: "Cachaças",
    description: "Tradição mineira de alambique.",
    slug: "cachacas",
    image: cardCachacas,
    icon: CachacaIcon,
  },
];

interface CategoriesSectionProps {
  selectedCategory?: string;
  onSelectCategory?: (slug: string) => void;
}

const CategoriesSection = ({ selectedCategory, onSelectCategory }: CategoriesSectionProps) => {
  const scrollToMenu = () => {
    document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSelect = (slug: string) => {
    onSelectCategory?.(slug);
    scrollToMenu();
  };

  return (
    <section className="py-12 md:py-16 px-4">
      <div className="mx-auto w-full max-w-[1200px]">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-5 h-1 bg-[#C91F26] rounded-full inline-block" />
              <h2 className="font-serif-display text-2xl md:text-3xl font-bold text-[#1A1613]">
                Descubra nossos sabores
              </h2>
            </div>
            <p className="font-sans-body text-xs md:text-sm text-[#786C60] pl-7">
              Tradição, qualidade e o verdadeiro sabor de Minas Gerais.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleSelect("todas")}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold text-[#1A1613] hover:text-[#C98D1B] transition-colors group"
          >
            <span>Ver todo o cardápio</span>
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1 text-[#C98D1B]" />
          </button>
        </div>

        {/* Category Cards: filtram o cardápio na mesma página */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
          {CATEGORIES.map((cat, i) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.slug;
            return (
              <motion.div
                key={cat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
              >
                <button
                  type="button"
                  onClick={() => handleSelect(cat.slug)}
                  aria-pressed={isSelected}
                  className={`group relative flex w-full overflow-hidden rounded-2xl bg-[#341B0E] text-white text-left shadow-md hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 min-h-[170px] ${
                    isSelected ? "ring-2 ring-[#C98D1B] ring-offset-2 ring-offset-[#FAF7F2]" : ""
                  }`}
                >
                  {/* Left Content Area */}
                  <div className="flex-1 p-5 lg:p-6 flex flex-col justify-between z-10">
                    <div>
                      <div className="mb-2">
                        <Icon />
                      </div>
                      <h3 className="font-serif-display text-xl lg:text-2xl font-bold text-white mb-1">
                        {cat.title}
                      </h3>
                      <p className="font-sans-body text-xs text-white/75 leading-snug max-w-[150px]">
                        {cat.description}
                      </p>
                    </div>

                    <div className="pt-4">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#C98D1B] group-hover:bg-[#b57d15] text-white text-[11px] font-bold uppercase tracking-wider rounded-full shadow-xs transition-colors">
                        <span>{isSelected ? "Selecionada" : "Ver no cardápio"}</span>
                        <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>

                  {/* Right Image Area with angled overlay */}
                  <div className="w-[45%] relative flex-shrink-0 overflow-hidden">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.title}
                        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
                        loading="lazy"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#4A2A15]">
                        <Beef size={56} className="text-[#C98D1B]" />
                      </div>
                    )}
                    {/* Dark gradient fade into image */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#341B0E] via-transparent to-transparent" />
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;
