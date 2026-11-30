import { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Truck, ShieldCheck, Heart, ArrowRight } from "lucide-react";
import frameFinalImg from "@/assets/framefinalvaca.png";

const HeroSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isEnded, setIsEnded] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Garantir propriedades essenciais para autoplay e reprodução única
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = false;

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        // Autoplay pode ter sido restringido por política do navegador
        console.warn("Autoplay foi prevenido ou adiado:", err);
      });
    }
  }, []);

  const handleEnded = () => {
    // Ao finalizar a reprodução única, congela no último frame indefinidamente
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setIsEnded(true);
  };

  return (
    <section 
      className="relative w-full md:aspect-[1515/563] overflow-hidden bg-[#FAF7F2] border-b border-[#EAE2D5]"
      style={{
        // Proporção exata 1515 / 563 (~2.69:1) para desktop/telas médias
      }}
    >
      {/* ══════════════════════════════════════════════════════
          VÍDEO DE BACKGROUND (1 ÚNICO ELEMENTO HTML5)
          Proporção Exata: 1515 × 563 pixels (Aspect Ratio: 1515 / 563)
          Sem cortes (zero crop), sem zoom, sem distorção.
          ══════════════════════════════════════════════════════ */}
      <div 
        className="relative md:absolute md:inset-0 w-full aspect-[1515/563] md:aspect-auto md:h-full overflow-hidden bg-[#FAF7F2]"
        style={{ aspectRatio: "1515 / 563" }}
      >
        {/* Elemento de Vídeo HTML5 */}
        <video
          ref={videoRef}
          src={`${import.meta.env.BASE_URL}videos/video-hero2.mp4`}
          poster={`${import.meta.env.BASE_URL}images/framefinalvaca.png`}
          autoPlay
          muted
          playsInline
          loop={false}
          controls={false}
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onEnded={handleEnded}
          className="w-full h-full object-contain pointer-events-none select-none z-0"
          style={{ transform: "none" }}
        />

        {/* Fallback do frame final oficial (framefinalvaca.png) para garantir congelamento perfeito */}
        <img
          src={frameFinalImg}
          alt="Empório Minas — Vaquinha mascote com queijos artesanais"
          className={`absolute inset-0 w-full h-full object-contain pointer-events-none select-none -z-10 transition-opacity duration-300 ${
            isEnded ? "opacity-100" : "opacity-0"
          }`}
          style={{ transform: "none" }}
        />

        {/* Gradiente suave à esquerda para legibilidade no Desktop (>= 768px) */}
        <div className="hidden md:block absolute inset-y-0 left-0 w-[55%] lg:w-[46%] bg-gradient-to-r from-[#FAF7F2] via-[#FAF7F2]/80 to-transparent pointer-events-none z-10" />

        {/* Gradiente sutil na base para transição fluida no Mobile (< 768px) */}
        <div className="md:hidden absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-[#FAF7F2] to-transparent pointer-events-none z-10" />
      </div>

      {/* ══════════════════════════════════════════════════════
          DESKTOP & TABLET: CONTEÚDO EDITORIAL & AÇÕES (>= 768px)
          Sobreposto à esquerda sobre a área aberta da paisagem
          ══════════════════════════════════════════════════════ */}
      <div className="hidden md:flex absolute inset-y-0 left-0 w-[52%] lg:w-[44%] z-20 flex-col justify-center pl-6 md:pl-8 lg:pl-14 xl:pl-20 pr-4 pointer-events-auto">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col justify-center"
        >
          <h1 className="font-serif-display text-xl md:text-2xl lg:text-3xl xl:text-4xl 2xl:text-5xl font-bold leading-[1.14] text-[#1A1613] tracking-tight mb-2 lg:mb-3">
            Um pedacinho de Minas
            <br />
            direto <span className="text-[#C91F26] inline-block">na sua mesa.</span>
          </h1>

          <p className="font-sans-body text-[11px] md:text-xs lg:text-sm xl:text-base text-[#52463C] leading-relaxed mb-3 lg:mb-5 max-w-xs md:max-w-sm lg:max-w-md">
            Queijos, doces, cafés e sabores artesanais que
            <br />
            carregam a tradição mineira em cada detalhe.
          </p>

          <div className="mb-3 lg:mb-5">
            <Link
              to="/loja"
              className="inline-flex items-center gap-2 px-5 py-2 lg:px-7 lg:py-3 bg-[#C98D1B] hover:bg-[#b57d15] text-white font-bold text-xs lg:text-sm uppercase tracking-wider rounded-full shadow-md hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>EXPLORAR PRODUTOS</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Mini Trust Badges */}
          <div className="flex flex-wrap items-center gap-3 lg:gap-5 pt-2 lg:pt-3 border-t border-[#E8DFD3]/80 text-[10px] lg:text-xs text-[#52463C] font-medium">
            <div className="flex items-center gap-1.5">
              <Truck size={14} className="text-[#C98D1B] flex-shrink-0" />
              <span>Entrega para todo o Brasil</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#C98D1B] flex-shrink-0" />
              <span>Compra 100% Segura</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Heart size={14} className="text-[#C91F26] fill-[#C91F26] flex-shrink-0" />
              <span>Sabor e tradição</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* ══════════════════════════════════════════════════════
          MOBILE: CONTEÚDO INTEGRADO ABAIXO DO VÍDEO (< 768px)
          Preserva o vídeo 1515:563 100% visível e textos legíveis abaixo
          ══════════════════════════════════════════════════════ */}
      <div className="md:hidden relative z-20 px-5 pt-3 pb-7 text-center flex flex-col items-center bg-[#FAF7F2]">
        <h1 className="font-serif-display text-2xl sm:text-3xl font-bold leading-[1.18] text-[#1A1613] tracking-tight mb-2 max-w-sm">
          Um pedacinho de Minas
          <br />
          direto <span className="text-[#C91F26] inline-block">na sua mesa.</span>
        </h1>

        <p className="font-sans-body text-xs sm:text-sm text-[#52463C] leading-relaxed mb-4 max-w-xs sm:max-w-sm">
          Queijos, doces, cafés e sabores artesanais que
          <br />
          carregam a tradição mineira em cada detalhe.
        </p>

        <Link
          to="/loja"
          className="inline-flex items-center justify-center gap-2 w-full max-w-xs py-3 px-8 bg-[#C98D1B] hover:bg-[#b57d15] text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-md active:scale-95 transition-all duration-200"
        >
          <span>EXPLORAR PRODUTOS</span>
          <ArrowRight size={15} />
        </Link>

        {/* Mobile Trust Badges */}
        <div className="grid grid-cols-3 gap-2 w-full max-w-xs sm:max-w-sm mt-5 pt-4 border-t border-[#E8DFD3]/80 text-center">
          <div className="flex flex-col items-center gap-1">
            <Truck size={14} className="text-[#C98D1B]" />
            <span className="text-[10px] leading-tight text-[#52463C] font-medium">
              Entrega para o Brasil
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <ShieldCheck size={14} className="text-[#C98D1B]" />
            <span className="text-[10px] leading-tight text-[#52463C] font-medium">
              Compra Segura
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Heart size={14} className="text-[#C91F26] fill-[#C91F26]" />
            <span className="text-[10px] leading-tight text-[#52463C] font-medium">
              Sabor de Minas
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
