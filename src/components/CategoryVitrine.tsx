import { useCallback, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "./ProductCard";
import AddToCartModal from "./AddToCartModal";
import SectionTitle from "./SectionTitle";
import { useProductsByCategory } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { flyToCart } from "@/lib/flyToCart";
import type { Product } from "@/types";

interface CategoryVitrineProps {
  categorySlug: string;
  title: string;
  subtitle: string;
  highlight?: string;
  onAddToCart?: () => void;
  onRemoveFromCart?: () => void;
  maxProducts?: number;
}

const CategoryVitrine = ({ categorySlug, title, subtitle, highlight, onAddToCart, onRemoveFromCart, maxProducts = 8 }: CategoryVitrineProps) => {
  const { data: products = [] } = useProductsByCategory(categorySlug);
  const { addItem } = useCart();
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const displayProducts = products.slice(0, maxProducts);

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

  if (displayProducts.length === 0) return null;

  return (
    <section className="py-12 px-4">
      <div className="container mx-auto">
        <SectionTitle
          title={title}
          subtitle={subtitle}
          highlight={highlight}
          action={
            <Link
              to={`/loja?categoria=${categorySlug}`}
              className="flex items-center gap-1 text-sm text-secondary font-medium hover:underline"
            >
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
      <AddToCartModal open={!!modalProduct} onOpenChange={(o) => !o && setModalProduct(null)} product={modalProduct} />
    </section>
  );
};

export default CategoryVitrine;
