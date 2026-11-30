import { Link } from "react-router-dom";
import institutionalDesktop from "@/assets/institutional-desktop.png";
import institutionalMobile from "@/assets/institutional-mobile.jpg";

const StorySection = () => {
  return (
    <section
      id="historia"
      aria-label="Aqui tem mais que queijo, tem história! — Empório Minas"
      className="relative w-full overflow-hidden block bg-[#FAF7F2]"
    >
      <Link
        to="/sobre"
        className="group block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C98D1B]"
        title="Conheça a história do Empório Minas"
      >
        <picture className="w-full block">
          {/* Desktop Banner: Full width panoramic banner (ANEXO 01) */}
          <source media="(min-width: 768px)" srcSet={institutionalDesktop} />
          {/* Mobile Banner: Dedicated vertical/taller composition (ANEXO 02) */}
          <img
            src={institutionalMobile}
            alt="Aqui tem mais que queijo, tem história! — Empório Minas"
            className="w-full h-auto block select-none group-hover:opacity-95 transition-opacity duration-300"
            loading="lazy"
            decoding="async"
          />
        </picture>
      </Link>
    </section>
  );
};

export default StorySection;
