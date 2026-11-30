import { useCallback } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import SectionTitle from "./SectionTitle";
import { useProductsByCategory } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { flyToCart } from "@/lib/flyToCart";
import type { Product } from "@/types";

interface CheeseSectionProps {
  onAddToCart?: () => void;
  onRemoveFromCart?: () => void;
}

const CheeseSection = ({ onAddToCart, onRemoveFromCart }: CheeseSectionProps) => {
  const { data: cheeseProducts = [] } = useProductsByCategory("queijo");
  const { addItem } = useCart();
  const displayProducts = cheeseProducts.slice(0, 8);

  const handleAdd = useCallback(
    (product: Product, cardRef: React.RefObject<HTMLDivElement>) => {
      flyToCart(cardRef, () => {
        addItem(product);
        onAddToCart?.();
      });
    },
    [addItem, onAddToCart]
  );

  if (displayProducts.length === 0) return null;

  return (
    <section className="pt-4 pb-12 px-4">
      <div className="container mx-auto">
        <SectionTitle
          title="Queijos que contam histórias."
          subtitle="Do Canastra ao meia cura — tradição mineira em cada fatia."
          highlight="histórias."
          action={
            <Link to="/loja?categoria=queijo" className="flex items-center gap-1 text-sm text-secondary font-medium hover:underline">
              Ver mais <ChevronRight size={16} />
            </Link>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} onAdd={handleAdd} onRemove={onRemoveFromCart} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default CheeseSection;
