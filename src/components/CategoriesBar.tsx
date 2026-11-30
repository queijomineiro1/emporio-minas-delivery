import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useCategories } from "@/hooks/useProducts";

const CategoriesBar = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { data: categories = [] } = useCategories();
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  };

  const scroll = (dir: "left" | "right") => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir === "left" ? -240 : 240, behavior: "smooth" });
    }
  };

  if (categories.length === 0) return null;

  return (
    <section className="pt-8 pb-4 px-4 relative">
      <div className="container mx-auto relative">
        {canScrollLeft && (
          <button
            onClick={() => scroll("left")}
            className="absolute -left-2 top-1/2 -translate-y-1/2 z-10 bg-primary text-primary-foreground shadow-lg rounded-full w-9 h-9 hidden md:flex items-center justify-center hover:bg-wood-light transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex gap-5 md:gap-7 overflow-x-auto px-2 md:px-12 pb-2 snap-x snap-mandatory"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {categories.map((cat, i) => (
            <Link
              key={cat.slug}
              to={`/loja?categoria=${cat.slug}`}
              className="group flex flex-col items-center flex-shrink-0 snap-center"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, duration: 0.4 }}
                className="relative"
              >
                <div className="w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden ring-2 ring-border group-hover:ring-secondary shadow-md group-hover:shadow-lg transition-all duration-300 group-hover:scale-105">
                  <img
                    src={cat.image_url}
                    alt={cat.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                    loading="lazy"
                  />
                </div>
              </motion.div>
              <span className="mt-2 text-xs md:text-sm font-medium text-foreground text-center leading-tight max-w-[80px] md:max-w-[96px] group-hover:text-secondary transition-colors duration-200">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>

        {canScrollRight && (
          <button
            onClick={() => scroll("right")}
            className="absolute -right-2 top-1/2 -translate-y-1/2 z-10 bg-primary text-primary-foreground shadow-lg rounded-full w-9 h-9 hidden md:flex items-center justify-center hover:bg-wood-light transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        )}
      </div>
    </section>
  );
};

export default CategoriesBar;
