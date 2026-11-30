import { useCallback, useState, useRef } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import AddToCartModal from "./AddToCartModal";
import { useFeaturedProducts, useProducts } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import type { Product } from "@/types";
import { flyToCart } from "@/lib/flyToCart";

interface ProductGridProps {
  onAddToCart?: () => void;
  onRemoveFromCart?: () => void;
}

const ProductGrid = ({ onAddToCart, onRemoveFromCart }: ProductGridProps) => {
  const { data: featuredProducts = [] } = useFeaturedProducts();
  const { data: allProductsData } = useProducts({ perPage: 10 });
  const { addItem } = useCart();
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Show featured products or fallback to top products
  const displayProducts = (
    featuredProducts.length > 0 ? featuredProducts : allProductsData?.data || []
  ).slice(0, 10);

  const handleAdd = useCallback(
    (product: Product, cardRef: React.RefObject<HTMLDivElement>) => {
      flyToCart(cardRef, () => {
        addItem(product);
        setModalProduct(product);
        onAddToCart?.();
      });
    },
    [addItem, onAddToCart]
  );

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const offset = direction === "left" ? -320 : 320;
      scrollContainerRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  if (displayProducts.length === 0) return null;

  return (
    <section className="py-12 md:py-16 px-4 bg-transparent">
      <div className="container mx-auto">
        {/* Section Header */}
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-5 h-1 bg-[#C91F26] rounded-full inline-block" />
              <h2 className="font-serif-display text-2xl md:text-3xl font-bold text-[#1A1613]">
                Produtos em destaque
              </h2>
            </div>
            <p className="font-sans-body text-xs md:text-sm text-[#786C60] pl-7">
              Selecionados com todo o carinho para você.
            </p>
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => scroll("left")}
              aria-label="Rolar para a esquerda"
              className="w-9 h-9 rounded-full border border-[#D9CFC0] bg-white flex items-center justify-center text-[#1A1613] hover:bg-[#1A1613] hover:text-white transition-colors shadow-2xs"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => scroll("right")}
              aria-label="Rolar para a direita"
              className="w-9 h-9 rounded-full border border-[#D9CFC0] bg-white flex items-center justify-center text-[#1A1613] hover:bg-[#1A1613] hover:text-white transition-colors shadow-2xs"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Product Grid / Horizontal Scroll for 5 items per row on large screens */}
        <div
          ref={scrollContainerRef}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 lg:gap-5"
        >
          {displayProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={handleAdd}
              onRemove={onRemoveFromCart}
            />
          ))}
        </div>

        {/* Link para a Loja Completa */}
        <div className="mt-8 sm:mt-10 text-center">
          <Link
            to="/loja"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[#D9CFC0] bg-white hover:bg-[#1A1613] text-[#1A1613] hover:text-white font-semibold text-xs sm:text-sm uppercase tracking-wider transition-all duration-300 shadow-2xs hover:shadow-md group"
          >
            <span>Ver todos os produtos</span>
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-1 text-[#C98D1B]" />
          </Link>
        </div>
      </div>

      <AddToCartModal
        open={!!modalProduct}
        onOpenChange={(o) => !o && setModalProduct(null)}
        product={modalProduct}
      />
    </section>
  );
};

export default ProductGrid;
