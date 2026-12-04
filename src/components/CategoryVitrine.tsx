import { useCallback } from "react";
import { ChevronRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "./ProductCard";
import SectionTitle from "./SectionTitle";
import { useProductsByCategory } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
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
  const { toast } = useToast();
  const navigate = useNavigate();
  const displayProducts = products.slice(0, maxProducts);

  // Adicionar sem segundo modal de confirmação: a confirmação é um
  // toast com o botão "Ir para o carrinho" (mesmo padrão do cardápio
  // em ProductGrid). O AddToCartModal foi removido do projeto.
  const handleAdd = useCallback(
    (product: Product, cardRef: React.RefObject<HTMLDivElement>) => {
      flyToCart(cardRef, () => {
        addItem(product);
        onAddToCart?.();
        toast({
          title: "Produto adicionado!",
          description: product.name,
          action: (
            <ToastAction
              altText="Ir para o carrinho"
              onClick={() => {
                navigate("/carrinho");
                window.scrollTo(0, 0);
              }}
            >
              Ir para o carrinho
            </ToastAction>
          ),
        });
      });
    },
    [addItem, onAddToCart, toast, navigate]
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
    </section>
  );
};

export default CategoryVitrine;
