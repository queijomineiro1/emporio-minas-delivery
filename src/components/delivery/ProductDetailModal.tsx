// Modal de produto do delivery, no padrão do delivery digital:
// foto, nome, peso/volume, preço (antigo riscado + promocional),
// campo Observação, quantidade e botão ADICIONAR AO CARRINHO.
// Não navega para página nenhuma: abrir e fechar volta para a
// mesma lista. Adicionar usa o carrinho existente (CartContext),
// com observação por item, sem duplicar lógica de carrinho.
import { useEffect, useState } from "react";
import { Minus, Plus, ShoppingCart, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import type { Product } from "@/types";

interface ProductDetailModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Chamado depois de adicionar, para a vitrine exibir a confirmação. */
  onAdded?: (product: Product, observation: string) => void;
}

export function formatPrice(value: number): string {
  return `R$ ${Number(value).toFixed(2).replace(".", ",")}`;
}

const ProductDetailModal = ({ product, open, onOpenChange, onAdded }: ProductDetailModalProps) => {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [observation, setObservation] = useState("");

  // Novo produto aberto: começa sempre com 1 unidade e sem observação.
  useEffect(() => {
    if (product) {
      setQuantity(1);
      setObservation("");
    }
  }, [product?.id]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const hasSale = product.sale_price != null && Number(product.sale_price) > 0;
  const effectivePrice = hasSale ? Number(product.sale_price) : product.price;
  const maxQuantity = Math.max(product.stock, 1);
  const description =
    product.description && product.description !== product.name
      ? product.description
      : null;

  const handleAdd = () => {
    if (outOfStock) return;
    const cleanObservation = observation.trim();
    addItem(product, quantity, cleanObservation || undefined);
    onOpenChange(false);
    onAdded?.(product, cleanObservation);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md p-0 overflow-hidden rounded-2xl border border-[#D9CFC0] bg-[#FAF7F2] shadow-2xl max-h-[calc(100vh-2rem)] overflow-y-auto">
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <DialogTitle className="text-lg sm:text-xl font-bold text-foreground font-serif-display leading-tight">
              {product.name}
            </DialogTitle>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Fechar"
              className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-black/5 transition-colors flex-shrink-0"
            >
              <X size={20} />
            </button>
          </div>

          {/* Foto */}
          <div className="w-full aspect-square max-h-64 mx-auto overflow-hidden rounded-xl bg-white border border-[#EAE2D5] flex items-center justify-center p-2">
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-contain mix-blend-multiply"
            />
          </div>

          {product.weight && (
            <p className="text-sm text-[#786C60]">{product.weight}</p>
          )}

          {description && (
            <p className="text-sm text-[#52463C] leading-relaxed">{description}</p>
          )}

          {/* Preço */}
          <div className="flex items-baseline gap-2">
            {hasSale && (
              <span className="text-sm text-[#786C60] line-through">
                {formatPrice(product.price)}
              </span>
            )}
            <span className="text-xl font-bold text-[#1A1613]">
              {formatPrice(effectivePrice)}
            </span>
          </div>

          {outOfStock ? (
            <p className="text-sm font-semibold text-[#C91F26]">Produto esgotado no momento.</p>
          ) : (
            <>
              {/* Observação (padrão Pizzaria Master) */}
              <div>
                <label
                  htmlFor="delivery-product-observation"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#786C60] mb-1.5"
                >
                  Observação
                </label>
                <textarea
                  id="delivery-product-observation"
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  rows={2}
                  maxLength={200}
                  placeholder="Ex.: tirar a embalagem, ponto da carne, deixar na portaria…"
                  className="w-full rounded-xl border border-[#D9CFC0] bg-white px-3 py-2 text-sm text-[#1A1613] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C98D1B] resize-none"
                />
              </div>

              {/* Quantidade + adicionar */}
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-full border border-[#D9CFC0] bg-white overflow-hidden flex-shrink-0">
                  <button
                    type="button"
                    aria-label="Diminuir quantidade"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-10 h-11 flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-8 text-center font-bold text-[#1A1613]" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar quantidade"
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    disabled={quantity >= maxQuantity}
                    className="w-10 h-11 flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <Button
                  onClick={handleAdd}
                  className="flex-1 h-11 rounded-full bg-[#1A1613] hover:bg-[#C98D1B] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors"
                >
                  <ShoppingCart size={16} />
                  <span>Adicionar ao carrinho · {formatPrice(effectivePrice * quantity)}</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ProductDetailModal;
