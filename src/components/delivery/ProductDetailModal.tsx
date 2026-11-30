// Modal de produto do delivery, no padrão do delivery digital:
// foto, nome, peso/volume, preço (antigo riscado + promocional),
// campo Observação, quantidade e botão ADICIONAR AO CARRINHO.
// Não navega para página nenhuma: abrir e fechar volta para a
// mesma lista. Adicionar usa o carrinho existente (CartContext),
// com observação por item, sem duplicar lógica de carrinho.
//
// Correção mobile (30/11/2026): o modal inteiro rolava e o botão
// de adicionar estourava a tela em ~360-390 px. Agora o modal é
// uma coluna flex com altura máxima em dvh: só o meio rola, e o
// rodapé com quantidade + botão fica fixo e inteiro dentro da
// tela. A foto tem altura fixa contida (sem aspect-square, que
// empurrava o conteúdo para fora da altura do modal).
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
  /** Quantidade inicial ao abrir; padrão 1 (edição no carrinho passa a atual). */
  initialQuantity?: number;
  /** Observação inicial ao abrir; padrão vazia (edição no carrinho passa a atual). */
  initialObservation?: string;
  /**
   * Quando fornecido, confirmar ATUALIZA a linha existente do
   * carrinho (quantidade + observação) em vez de adicionar um item
   * novo. Usado pelo carrinho; a vitrine continua usando onAdded.
   */
  onConfirm?: (quantity: number, observation: string) => void;
}

export function formatPrice(value: number): string {
  return `R$ ${Number(value).toFixed(2).replace(".", ",")}`;
}

// Caminho do placeholder dentro do subcaminho da prévia (GitHub
// Pages) e da raiz: import.meta.env.BASE_URL já traz a barra final.
const PLACEHOLDER_IMAGE = `${import.meta.env.BASE_URL}placeholder.svg`;

const ProductDetailModal = ({ product, open, onOpenChange, onAdded, initialQuantity, initialObservation, onConfirm }: ProductDetailModalProps) => {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [observation, setObservation] = useState("");
  const [imageBroken, setImageBroken] = useState(false);

  // Abertura do modal: começa com a quantidade/observação iniciais
  // (1 e vazia na vitrine; os valores atuais da linha ao editar
  // no carrinho) e tenta carregar a foto de novo.
  useEffect(() => {
    if (product && open) {
      setQuantity(Math.max(1, initialQuantity ?? 1));
      setObservation(initialObservation ?? "");
      setImageBroken(false);
    }
  }, [product?.id, open, initialQuantity, initialObservation]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const hasSale = product.sale_price != null && Number(product.sale_price) > 0;
  const effectivePrice = hasSale ? Number(product.sale_price) : product.price;
  const maxQuantity = Math.max(product.stock, 1);
  const isEditing = Boolean(onConfirm);
  const description =
    product.description && product.description !== product.name
      ? product.description
      : null;

  const handleAdd = () => {
    if (outOfStock) return;
    const cleanObservation = observation.trim();
    // Edição no carrinho: quem abriu o modal atualiza a linha
    // existente (quantidade + observação), sem duplicar o item.
    if (onConfirm) {
      onConfirm(quantity, cleanObservation);
      onOpenChange(false);
      return;
    }
    addItem(product, quantity, cleanObservation || undefined);
    onOpenChange(false);
    onAdded?.(product, cleanObservation);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md p-0 overflow-hidden rounded-2xl border border-[#D9CFC0] bg-[#FAF7F2] shadow-2xl max-h-[92dvh] flex flex-col">
        {/* Cabeçalho fixo */}
        <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 sm:pt-6 pb-3 flex-shrink-0 min-w-0">
          <DialogTitle className="text-lg sm:text-xl font-bold text-foreground font-serif-display leading-tight min-w-0 break-words">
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

        {/* Meio rolável: foto, peso, descrição, preço e observação */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-6 pb-4 space-y-4">
          {/* Foto: altura fixa e contida, nunca empurra o modal */}
          <div className="w-full h-44 sm:h-60 overflow-hidden rounded-xl bg-white border border-[#EAE2D5] flex items-center justify-center p-2">
            <img
              src={imageBroken ? PLACEHOLDER_IMAGE : product.image_url}
              alt={product.name}
              onError={() => setImageBroken(true)}
              className="max-w-full max-h-full w-auto h-auto object-contain"
            />
          </div>

          {product.weight && (
            <p className="text-sm text-[#786C60]">{product.weight}</p>
          )}

          {description && (
            <p className="text-sm text-[#52463C] leading-relaxed break-words">{description}</p>
          )}

          {/* Preço */}
          <div className="flex items-baseline gap-2 flex-wrap">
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
                className="w-full max-w-full rounded-xl border border-[#D9CFC0] bg-white px-3 py-2 text-sm text-[#1A1613] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C98D1B] resize-none"
              />
            </div>
          )}
        </div>

        {/* Rodapé fixo: quantidade + adicionar, sempre visível */}
        {!outOfStock && (
          <div className="flex-shrink-0 border-t border-[#EAE2D5] bg-[#FAF7F2] px-5 sm:px-6 py-3.5 sm:py-4">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="flex items-center justify-between sm:justify-start rounded-full border border-[#D9CFC0] bg-white overflow-hidden flex-shrink-0">
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-11 h-11 flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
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
                  className="w-11 h-11 flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>

              <Button
                onClick={handleAdd}
                className="w-full sm:flex-1 sm:w-auto h-auto min-h-12 py-2.5 rounded-full bg-[#1A1613] hover:bg-[#C98D1B] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 text-center leading-snug"
              >
                <ShoppingCart size={16} className="flex-shrink-0" />
                <span className="min-w-0 break-words">
                  {isEditing ? "Atualizar carrinho" : "Adicionar ao carrinho"} · {formatPrice(effectivePrice * quantity)}
                </span>
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ProductDetailModal;
