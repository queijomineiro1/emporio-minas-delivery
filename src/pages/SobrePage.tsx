import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, Sparkles, MapPin, Calendar, Heart, ShieldCheck, Truck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageSEO from "@/components/PageSEO";
import { useCart } from "@/contexts/CartContext";
import { DEFAULT_NOSSA_HISTORIA_CONTENT, NossaHistoriaContent } from "@/types/nossaHistoria";
import { getNossaHistoriaContent } from "@/services/nossaHistoriaService";

import ruralLandscape from "@/assets/rural-landscape.jpg";
import heroCheeseBoard from "@/assets/hero-cheese-board.jpg";
import cardQueijos from "@/assets/card-queijos.jpg";
import cardCachacas from "@/assets/card-cachacas.jpg";
import cardDoces from "@/assets/card-doces.jpg";

function resolveImage(url: string | undefined, fallback: string): string {
  if (!url || url.trim() === "") return fallback;
  if (url === "@/assets/rural-landscape.jpg") return ruralLandscape;
  if (url === "@/assets/hero-cheese-board.jpg") return heroCheeseBoard;
  if (url === "@/assets/card-queijos.jpg") return cardQueijos;
  if (url === "@/assets/card-cachacas.jpg") return cardCachacas;
  if (url === "@/assets/card-doces.jpg") return cardDoces;
  return url;
}

const SobrePage = () => {
  const { cartCount, cartBounce } = useCart();
  const [content, setContent] = useState<NossaHistoriaContent>(DEFAULT_NOSSA_HISTORIA_CONTENT);

  useEffect(() => {
    let isMounted = true;
    getNossaHistoriaContent()
      .then((data) => {
        if (isMounted) setContent(data);
      })
      .catch((err) => {
        console.warn("Usando conteúdo padrão para SobrePage:", err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const heroBg = resolveImage(content.hero.bg_image, ruralLandscape);
  const epilogueBg = resolveImage(content.epilogue.bg_image, heroCheeseBoard);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A1613]">
      <PageSEO
        title="Nossa História | Diário de Bordo & Origens"
        description="Conheça a história do Empório Minas: um diário de bordo sensorial pelas estradas de terra da Serra da Canastra, os mestres do queijo cru, os alambiques centenários e a tradição dos tachos de doce."
      />

      <Header cartCount={cartCount} cartBounce={cartBounce} />

      {/* ── 1. HERO EDITORIAL DE CAPA ── */}
      <section className="relative w-full min-h-[65vh] md:min-h-[75vh] flex items-center justify-center overflow-hidden bg-[#1A1613]">
        <div className="absolute inset-0 z-0">
          <img
            src={heroBg}
            alt="Estrada de terra na Serra da Canastra — Minas Gerais"
            className="w-full h-full object-cover object-center opacity-40 scale-105 transition-transform duration-1000 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1613] via-[#1A1613]/50 to-transparent" />
          <div className="absolute inset-0 bg-[#341B0E]/30 mix-blend-multiply" />
        </div>

        <div className="container relative z-10 mx-auto px-4 py-20 text-center max-w-4xl">
          {/* Metadata pill */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md text-[11px] font-semibold text-white/90 uppercase tracking-widest mb-6"
          >
            <Compass size={13} className="text-[#C98D1B]" />
            <span>{content.hero.pill_text}</span>
          </motion.div>

          {/* Main Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-serif-display text-3xl sm:text-5xl md:text-6xl font-bold text-[#FAF7F2] leading-[1.15] tracking-tight mb-6"
          >
            {content.hero.title_prefix} <br className="hidden sm:inline" />
            <span className="italic font-normal text-[#E2B768]">{content.hero.title_highlight}</span>{" "}
            {content.hero.title_suffix}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="font-sans-body text-base sm:text-lg md:text-xl text-[#EAE2D5] font-light max-w-2xl mx-auto leading-relaxed"
          >
            {content.hero.subtitle}
          </motion.p>

          {/* Location & Coordinates */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="mt-8 flex items-center justify-center gap-4 text-xs font-mono text-white/60 tracking-wider"
          >
            <span className="flex items-center gap-1.5">
              <MapPin size={12} className="text-[#C91F26]" />
              {content.hero.location}
            </span>
            <span>•</span>
            <span>{content.hero.coordinates}</span>
          </motion.div>
        </div>
      </section>

      {/* ── 2. PRÓLOGO: O MANIFESTO EDITORIAL ── */}
      <section className="py-16 md:py-24 px-4 bg-[#FAF7F2]">
        <div className="container mx-auto max-w-3xl">
          {/* Issue Header */}
          <div className="border-b border-[#E0D7C8] pb-6 mb-10 flex items-center justify-between text-xs uppercase tracking-widest text-[#786C60] font-mono">
            <span>{content.manifesto.volume_header}</span>
            <span>{content.manifesto.volume_sub}</span>
          </div>

          {/* Opening Paragraph with Drop Cap */}
          <div className="prose prose-lg text-[#332A24] font-sans-body leading-relaxed text-base sm:text-lg">
            <p className="first-letter:text-6xl first-letter:font-serif-display first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:text-[#8B1E1E] first-letter:leading-none text-justify">
              {content.manifesto.paragraph_1}
            </p>

            <p>
              {content.manifesto.paragraph_2}
            </p>
          </div>

          {/* Pull Quote Editorial */}
          <div className="my-14 py-8 px-6 sm:px-10 border-y-2 border-[#C98D1B]/40 bg-[#F4EFE6]/60 rounded-xl relative">
            <span className="font-serif-display text-6xl text-[#C98D1B]/30 absolute top-2 left-4 select-none">“</span>
            <p className="font-serif-display text-xl sm:text-2xl italic text-[#1A1613] text-center leading-relaxed relative z-10">
              {content.manifesto.quote_text}
            </p>
            <p className="text-center font-mono text-xs uppercase tracking-wider text-[#786C60] mt-3">
              {content.manifesto.quote_author}
            </p>
          </div>
        </div>
      </section>

      {/* ── 3. PARADAS TEMÁTICAS DINÂMICAS ── */}
      {content.stops
        .filter((stop) => stop.is_active)
        .map((stop, index) => {
          const fallbackImg =
            index === 0 ? cardQueijos : index === 1 ? cardCachacas : cardDoces;
          const stopImg = resolveImage(stop.image_url, fallbackImg);
          const isBgAlternate = index % 2 === 0;

          return (
            <section
              key={stop.id}
              className={`py-16 md:py-24 px-4 border-t border-[#EAE2D5] ${
                isBgAlternate ? "bg-[#F5EFEB]" : "bg-[#FAF7F2]"
              }`}
            >
              <div className="container mx-auto max-w-4xl">
                {/* Chapter header */}
                <div className="flex items-center gap-2 mb-3 text-xs font-mono uppercase tracking-widest text-[#C91F26]">
                  <Calendar size={13} />
                  <span>{stop.tag}</span>
                </div>

                <h2 className="font-serif-display text-2xl sm:text-4xl font-bold text-[#1A1613] mb-6">
                  {stop.title}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center mb-10">
                  {/* Story text */}
                  <div
                    className={`md:col-span-7 font-sans-body text-base text-[#4A3E36] space-y-4 leading-relaxed ${
                      stop.image_position === "left"
                        ? "order-1 md:order-2"
                        : "order-2 md:order-1"
                    }`}
                  >
                    <p>{stop.text_1}</p>
                    <p>{stop.text_2}</p>
                  </div>

                  {/* Visual focus */}
                  <div
                    className={`md:col-span-5 ${
                      stop.image_position === "left"
                        ? "order-2 md:order-1"
                        : "order-1 md:order-2"
                    }`}
                  >
                    <div className="relative rounded-2xl overflow-hidden shadow-lg border border-[#E0D7C8] group">
                      <img
                        src={stopImg}
                        alt={stop.image_alt || stop.title}
                        className="w-full aspect-square object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 text-white text-xs font-sans-body">
                        <p className="font-semibold text-white/95">{stop.image_caption_title}</p>
                        <p className="text-[11px] text-white/70">{stop.image_caption_sub}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Micro-Card de Degustação */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#D9CFC0] shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <span className="w-10 h-10 rounded-full bg-[#FAF7F2] border border-[#EAE2D5] flex items-center justify-center text-lg">
                      {stop.cta_emoji || "✨"}
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-wider font-mono text-[#786C60]">
                        {stop.cta_pretitle}
                      </p>
                      <h4 className="font-serif-display text-base font-bold text-[#1A1613]">
                        {stop.cta_title}
                      </h4>
                    </div>
                  </div>
                  <Link
                    to={stop.cta_button_link || "/loja"}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1A1613] hover:bg-[#C98D1B] text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-2xs"
                  >
                    <span>{stop.cta_button_text}</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </section>
          );
        })}

      {/* ── 4. O COMPROMISSO INEGOCIÁVEL (PILARES) ── */}
      <section className="py-16 md:py-20 px-4 bg-[#FAF7F2] border-t border-[#EAE2D5]">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <span className="text-xs font-mono uppercase tracking-widest text-[#C98D1B] block mb-2">
              {content.pillars_section_title}
            </span>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#1A1613]">
              {content.pillars_section_subtitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {content.pillars.map((pillar) => {
              const IconComp =
                pillar.icon === "heart"
                  ? Heart
                  : pillar.icon === "shield"
                  ? ShieldCheck
                  : pillar.icon === "truck"
                  ? Truck
                  : Sparkles;
              const iconColor =
                pillar.icon === "heart" || pillar.icon === "truck"
                  ? "text-[#8B1E1E]"
                  : "text-[#C98D1B]";

              return (
                <div
                  key={pillar.id}
                  className="p-6 rounded-2xl bg-white border border-[#EAE2D5] shadow-xs hover:border-[#C98D1B] transition-colors"
                >
                  <div
                    className={`w-10 h-10 rounded-xl bg-[#FAF7F2] flex items-center justify-center ${iconColor} mb-4`}
                  >
                    <IconComp size={20} />
                  </div>
                  <h4 className="font-serif-display text-lg font-bold text-[#1A1613] mb-2">
                    {pillar.number_title}
                  </h4>
                  <p className="font-sans-body text-sm text-[#786C60] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 5. EPÍLOGO & CTA: CONVITE PARA A MESA ── */}
      <section className="py-20 md:py-28 px-4 bg-[#1A1613] text-[#FAF7F2] relative overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={epilogueBg}
            alt="Mesa posta com queijos e iguarias artesanais"
            className="w-full h-full object-cover object-center opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1613] via-[#1A1613]/80 to-transparent" />
        </div>

        <div className="container relative z-10 mx-auto max-w-2xl text-center">
          <span className="font-mono text-xs uppercase tracking-widest text-[#C98D1B] block mb-3">
            {content.epilogue.tag}
          </span>

          <h2 className="font-serif-display text-3xl sm:text-5xl font-bold text-white mb-6 leading-tight">
            {content.epilogue.title}
          </h2>

          <p className="font-sans-body text-base sm:text-lg text-white/80 font-light leading-relaxed mb-10">
            {content.epilogue.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={content.epilogue.button_primary_link || "/loja"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-[#C98D1B] hover:bg-[#b57d15] text-[#1A1613] font-bold text-sm uppercase tracking-wider transition-all transform hover:-translate-y-0.5 shadow-lg"
            >
              <span>{content.epilogue.button_primary_text}</span>
              <ArrowRight size={16} />
            </Link>

            <Link
              to={content.epilogue.button_secondary_link || "/contato"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
            >
              <span>{content.epilogue.button_secondary_text}</span>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default SobrePage;
