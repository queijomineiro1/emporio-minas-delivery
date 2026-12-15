import { useRef } from "react";
import { ShoppingCart, Heart, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import type { Product } from "@/types";
import { isProductOnOffer } from "@/lib/offers";
import { useCart } from "@/contexts/CartContext";
import { useFavorites } from "@/lib/favorites";

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product, cardRef: React.RefObject<HTMLDivElement>) => void;
  onRemove?: () => void;
  /** Vitrine do delivery: quando definido, o clique no card e no botão
   *  ADICIONAR abre o modal do produto em vez de navegar ou adicionar
   *  direto. Sem ele, mantém o comportamento antigo (página de produto). */
  onSelect?: (product: Product) => void;
}

const ProductCard = ({ product, onAdd, onSelect }: ProductCardProps) => {
  // Favorito de verdade, guardado no navegador e visível na aba
  // "Favoritos" do cardápio (antes o coração era só visual).
  const { isFavorite, toggleFavorite: toggleFavoriteById } = useFavorites();
  const favorite = isFavorite(product.id);
  const cardRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const outOfStock = product.stock <= 0;
  // Quantidade deste produto já no carrinho (todas as linhas dele,
  // com ou sem adicionais): o card mostra o estado e o atalho.
  const { items } = useCart();
  const inCartQty = items
    .filter((i) => i.product.id === product.id)
    .reduce((sum, i) => sum + i.quantity, 0);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    if (onSelect) {
      onSelect(product);
      return;
    }
    onAdd(product, cardRef);
  };

  const toggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavoriteById(product.id);
  };

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(product);
      return;
    }
    navigate(`/produto/${product.slug}`);
  };

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4 }}
      onClick={handleCardClick}
      className={`group relative flex flex-col justify-between p-3.5 sm:p-4 w-full cursor-pointer rounded-2xl bg-white border border-[#EAE2D5] shadow-xs hover:shadow-lg hover:border-[#D9CFC0] transition-all duration-300 ${
        outOfStock ? "opacity-75" : ""
      }`}
    >
      <div>
        {/* Top Actions: Wishlist Heart */}
        <div className="flex items-center justify-end gap-2 mb-2 min-h-[24px]">
          <button
            onClick={toggleFavorite}
            aria-label={favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            aria-pressed={favorite}
            className="p-1 rounded-full text-muted-foreground/60 hover:text-[#C91F26] transition-colors ml-auto"
          >
            <Heart
              size={17}
              className={favorite ? "fill-[#C91F26] text-[#C91F26]" : "text-muted-foreground/60"}
            />
          </button>
        </div>

        {/* Product Image */}
        <div className="relative w-full aspect-square overflow-hidden rounded-xl bg-[#FAF7F2] mb-3 flex items-center justify-center p-1">
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
          />
          {isProductOnOffer(product) && (
            <span className="absolute top-2 left-2 bg-[#C91F26] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow pointer-events-none">
              OFERTA
            </span>
          )}
          {outOfStock && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
              <span className="bg-[#1A1613] text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                Esgotado
              </span>
            </span>
          )}
        </div>

        {/* Product Info */}
        <div className="flex flex-col">
          <h3 className="font-sans-body text-xs sm:text-sm font-semibold text-[#1A1613] leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-[#C98D1B] transition-colors">
            {product.name}
          </h3>

          {product.weight && (
            <p className="text-[11px] text-[#786C60] mt-0.5">{product.weight}</p>
          )}

          {/* Preço (sem avaliação: não há avaliação real dos produtos,
              por isso o card não mostra estrelas nem contagem) */}
          <div className="mt-2.5 mb-3">
            {product.sale_price != null && Number(product.sale_price) > 0 ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-[#786C60] line-through">
                  R$ {product.price.toFixed(2).replace(".", ",")}
                </span>
                <span className="text-base sm:text-lg font-bold text-[#1A1613]">
                  R$ {Number(product.sale_price).toFixed(2).replace(".", ",")}
                </span>
              </div>
            ) : (
              <p className="text-base sm:text-lg font-bold text-[#1A1613]">
                R$ {product.price.toFixed(2).replace(".", ",")}
              </p>
            )}
          </div>

          {/* Já no carrinho: quantidade + atalho para o carrinho
              (sem abrir o modal do produto). */}
          {inCartQty > 0 && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-full bg-[#C98D1B]/10 border border-[#C98D1B]/30 px-3 py-1.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#9E6908]">
                <Check size={13} strokeWidth={3} />
                {inCartQty}x no carrinho
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/carrinho");
                  window.scrollTo(0, 0);
                }}
                className="text-xs font-bold text-[#1A1613] hover:text-[#C98D1B] underline underline-offset-2"
              >
                Ir para o carrinho
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Full-width Black Pill Action Button "ADICIONAR" */}
      <div onClick={(e) => e.stopPropagation()}>
        <button
          onClick={handleAdd}
          disabled={outOfStock}
          className={`w-full py-2.5 px-4 rounded-full font-sans-body text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200 shadow-xs active:scale-95 ${
            outOfStock
              ? "bg-muted text-muted-foreground cursor-not-allowed"
              : "bg-[#1A1613] hover:bg-[#C98D1B] text-white"
          }`}
        >
          <ShoppingCart size={15} />
          <span>ADICIONAR</span>
        </button>
      </div>
    </motion.div>
  );
};

export default ProductCard;
