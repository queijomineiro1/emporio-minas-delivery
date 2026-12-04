import { useCallback, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from "lucide-react";
import ProductCard from "./ProductCard";
import AddToCartModal from "./AddToCartModal";
import ProductDetailModal from "./delivery/ProductDetailModal";
import { useProducts } from "@/hooks/useProducts";
import type { Product } from "@/types";

interface NewArrivalsSectionProps {
  onAddToCart?: () => void;
  onRemoveFromCart?: () => void;
}

const NewArrivalsSection = ({ onAddToCart, onRemoveFromCart }: NewArrivalsSectionProps) => {
  // Fetch latest products (ordered by created_at desc)
  const { data: productsData, isLoading } = useProducts({ perPage: 10 });
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [addedObservation, setAddedObservation] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const newProducts = productsData?.data || [];

  // Vitrine do delivery: o card abre o modal do produto; adicionar
  // acontece dentro do modal, com observação e quantidade.
  const handleSelect = useCallback((product: Product) => {
    setDetailProduct(product);
  }, []);

  const handleAdded = useCallback(
    (product: Product, observation: string) => {
      setModalProduct(product);
      setAddedObservation(observation);
      onAddToCart?.();
    },
    [onAddToCart]
  );

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const offset = direction === "left" ? -320 : 320;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (isLoading || newProducts.length === 0) return null;

  return (
    <section className="py-12 md:py-16 px-4 bg-[#FAF7F2]">
      <div className="mx-auto w-full max-w-[1200px]">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-5 h-1 bg-[#C91F26] rounded-full inline-block" />
              <div className="flex items-center gap-2">
                <h2 className="font-serif-display text-2xl md:text-3xl font-bold text-[#1A1613]">
                  Novidades do Empório
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#C98D1B]/15 text-[#9E6908]">
                  <Sparkles size={11} className="text-[#C98D1B]" />
                  Recém-chegados
                </span>
              </div>
            </div>
            <p className="font-sans-body text-xs md:text-sm text-[#786C60] pl-7">
              Os mais recentes sabores artesanais diretamente da Serra da Canastra para sua mesa.
            </p>
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => scroll("left")}
              aria-label="Rolar novidades para a esquerda"
              className="w-8 h-8 md:w-9 md:h-9 rounded-full border border-[#D9CFC0] bg-white flex items-center justify-center text-[#1A1613] hover:bg-[#1A1613] hover:text-white transition-colors shadow-2xs"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              onClick={() => scroll("right")}
              aria-label="Rolar novidades para a direita"
              className="w-8 h-8 md:w-9 md:h-9 rounded-full border border-[#D9CFC0] bg-white flex items-center justify-center text-[#1A1613] hover:bg-[#1A1613] hover:text-white transition-colors shadow-2xs"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        {/* Product Grid / Row */}
        <div
          ref={scrollContainerRef}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 lg:gap-5"
        >
          {newProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={handleSelect}
              onRemove={onRemoveFromCart}
              onSelect={handleSelect}
            />
          ))}
        </div>

        {/* Link para todas as novidades abaixo dos cards */}
        <div className="mt-8 sm:mt-10 text-center">
          <button
            type="button"
            onClick={() => document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" })}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#D9CFC0] bg-white hover:bg-[#1A1613] text-[#1A1613] hover:text-white font-semibold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-2xs hover:shadow-md group"
          >
            <span>Ver todo o cardápio</span>
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1 text-[#C98D1B]" />
          </button>
        </div>
      </div>

      <ProductDetailModal
        product={detailProduct}
        open={!!detailProduct}
        onOpenChange={(open) => {
          if (!open) setDetailProduct(null);
        }}
        onAdded={handleAdded}
      />

      <AddToCartModal
        product={modalProduct}
        open={!!modalProduct}
        onClose={() => setModalProduct(null)}
        observation={addedObservation}
      />
    </section>
  );
};

export default NewArrivalsSection;
