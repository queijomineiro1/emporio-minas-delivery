// Modal de produto do delivery, no padrão do delivery digital:
// foto, nome, peso/volume, preço (antigo riscado + promocional),
// adicionais configurados no cadastro ("Quer adicionar um
// refrigerante?"), campo Observação, quantidade e botão ADICIONAR
// AO CARRINHO. Não navega para página nenhuma: abrir e fechar
// volta para a mesma lista. Adicionar usa o carrinho existente
// (CartContext), com observação e adicionais por item, sem
// duplicar lógica de carrinho.
//
// Altura: coluna flex com altura máxima em dvh — só o meio rola,
// e o rodapé com quantidade + botão fica fixo e inteiro dentro
// da tela (desktop e mobile). O X de fechar é só o do Dialog
// (o componente base já renderiza um); não há X duplicado.
import { useEffect, useState } from "react";
import { Heart, Minus, Plus, ShoppingCart } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { addonsTotal, getProductAddonGroups } from "@/lib/addons";
import { useFavorites } from "@/lib/favorites";
import type { Product, SelectedAddon } from "@/types";

interface ProductDetailModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Chamado depois de adicionar, para a vitrine exibir a confirmação. */
  onAdded?: (product: Product, observation: string, addons?: SelectedAddon[]) => void;
  /** Quantidade inicial ao abrir; padrão 1 (edição no carrinho passa a atual). */
  initialQuantity?: number;
  /** Observação inicial ao abrir; padrão vazia (edição no carrinho passa a atual). */
  initialObservation?: string;
  /** Adicionais iniciais ao abrir (edição no carrinho passa os atuais). */
  initialAddons?: SelectedAddon[];
  /**
   * Quando fornecido, confirmar ATUALIZA a linha existente do
   * carrinho (quantidade + observação + adicionais) em vez de
   * adicionar um item novo. Usado pelo carrinho; a vitrine
   * continua usando onAdded.
   */
  onConfirm?: (quantity: number, observation: string, addons: SelectedAddon[]) => void;
}

export function formatPrice(value: number): string {
  return `R$ ${Number(value).toFixed(2).replace(".", ",")}`;
}

// Caminho do placeholder dentro do subcaminho da prévia (GitHub
// Pages) e da raiz: import.meta.env.BASE_URL já traz a barra final.
const PLACEHOLDER_IMAGE = `${import.meta.env.BASE_URL}placeholder.svg`;

const ProductDetailModal = ({ product, open, onOpenChange, onAdded, initialQuantity, initialObservation, initialAddons, onConfirm }: ProductDetailModalProps) => {
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [quantity, setQuantity] = useState(1);
  const [observation, setObservation] = useState("");
  const [selectedAddons, setSelectedAddons] = useState<SelectedAddon[]>([]);
  const [imageBroken, setImageBroken] = useState(false);

  // Abertura do modal: começa com a quantidade/observação/adicionais
  // iniciais (1 e vazios na vitrine; os valores atuais da linha ao
  // editar no carrinho) e tenta carregar a foto de novo.
  useEffect(() => {
    if (product && open) {
      setQuantity(Math.max(1, initialQuantity ?? 1));
      setObservation(initialObservation ?? "");
      setSelectedAddons((initialAddons ?? []).filter((a) => a.quantity > 0));
      setImageBroken(false);
    }
  }, [product?.id, open, initialQuantity, initialObservation, initialAddons]);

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
  // Descrições vindas do cadastro usam **negrito** (markdown), mas o
  // modal exibe texto puro: renderiza o negrito e some com os
  // asteriscos literais, sem mudar o texto em si.
  const renderDescription = (text: string) =>
    text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
        <strong key={i} className="font-semibold text-[#1A1613]">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <span key={i}>{part.replace(/\*\*/g, "")}</span>
      ),
    );
  // Adicionais configurados no cadastro do produto (page_content).
  // Sem grupos configurados, esta seção não aparece.
  const addonGroups = getProductAddonGroups(product);
  const addonsUnitTotal = addonsTotal(selectedAddons);
  const unitTotal = effectivePrice + addonsUnitTotal;

  const setAddonQuantity = (groupId: string, itemId: string, name: string, price: number, qty: number) => {
    setSelectedAddons((prev) => {
      const next = prev.filter((a) => a.itemId !== itemId);
      if (qty > 0) {
        next.push({ groupId, itemId, name, price, quantity: Math.min(qty, 10) });
      }
      return next;
    });
  };

  const handleAdd = () => {
    if (outOfStock) return;
    const cleanObservation = observation.trim();
    const cleanAddons = selectedAddons.filter((a) => a.quantity > 0);
    // Edição no carrinho: quem abriu o modal atualiza a linha
    // existente (quantidade + observação + adicionais), sem duplicar
    // o item.
    if (onConfirm) {
      onConfirm(quantity, cleanObservation, cleanAddons);
      onOpenChange(false);
      return;
    }
    addItem(product, quantity, cleanObservation || undefined, cleanAddons);
    onOpenChange(false);
    onAdded?.(product, cleanObservation, cleanAddons);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Sem foco automático ao abrir: o Dialog focava o primeiro
        // campo do modal (a observação) e o teclado do celular
        // abria sozinho ao tocar em ADICIONAR. O cliente toca na
        // observação quando quiser escrever.
        onOpenAutoFocus={(event) => event.preventDefault()}
        className="w-[calc(100vw-2rem)] max-w-md p-0 overflow-hidden rounded-2xl border border-[#D9CFC0] bg-[#FAF7F2] shadow-2xl max-h-[90dvh] flex flex-col"
      >
        {/* Cabeçalho fixo. O X de fechar é o do Dialog (canto superior
            direito); não há um segundo X aqui. */}
        <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-3 flex-shrink-0 min-w-0 flex items-start gap-2">
          <DialogTitle className="flex-1 text-lg sm:text-xl font-bold text-foreground font-serif-display leading-tight min-w-0 break-words">
            {product.name}
          </DialogTitle>
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            aria-label={isFavorite(product.id) ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            aria-pressed={isFavorite(product.id)}
            className="mr-9 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D9CFC0] bg-white text-muted-foreground/70 transition-colors hover:text-[#C91F26]"
          >
            <Heart
              size={17}
              className={isFavorite(product.id) ? "fill-[#C91F26] text-[#C91F26]" : ""}
            />
          </button>
        </div>

        {/* Meio rolável: foto, peso, descrição, preço, adicionais e observação */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-5 sm:px-6 pb-4 space-y-4">
          {/* Foto: altura fixa e contida, nunca empurra o modal */}
          <div className="w-full h-44 sm:h-52 overflow-hidden rounded-xl bg-white border border-[#EAE2D5] flex items-center justify-center p-2">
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
            <p className="text-sm text-[#52463C] leading-relaxed break-words">{renderDescription(description)}</p>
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
            <>
              {/* Adicionais configurados no cadastro do produto.
                  Sem grupos, esta seção não aparece. */}
              {addonGroups.length > 0 && (
                <div className="space-y-4">
                  {addonGroups.map((group) => (
                    <div key={group.id}>
                      <p className="block text-xs font-semibold uppercase tracking-wider text-[#786C60] mb-1.5">
                        {group.title}
                      </p>
                      <div className="rounded-xl border border-[#D9CFC0] bg-white divide-y divide-[#F0EAE1] overflow-hidden">
                        {group.items.map((item) => {
                          const selected = selectedAddons.find((a) => a.itemId === item.id);
                          const qty = selected?.quantity ?? 0;
                          return (
                            <div key={item.id} className="flex items-center gap-2 px-3 py-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[#1A1613] leading-snug break-words">
                                  {item.name}
                                </p>
                                <p className="text-xs text-[#786C60]">
                                  + {formatPrice(item.price)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Diminuir ${item.name}`}
                                  onClick={() => setAddonQuantity(group.id, item.id, item.name, item.price, qty - 1)}
                                  disabled={qty <= 0}
                                  className="w-8 h-8 rounded-full border border-[#D9CFC0] flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
                                >
                                  <Minus size={14} />
                                </button>
                                <span className="w-6 text-center text-sm font-bold text-[#1A1613]" aria-live="polite">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Aumentar ${item.name}`}
                                  onClick={() => setAddonQuantity(group.id, item.id, item.name, item.price, qty + 1)}
                                  disabled={qty >= 10}
                                  className="w-8 h-8 rounded-full border border-[#D9CFC0] flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] disabled:opacity-40 transition-colors"
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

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
                  placeholder="Ex.: tirar a embalagem, deixar na portaria, entregar sem campainha…"
                  className="w-full max-w-full rounded-xl border border-[#D9CFC0] bg-white px-3 py-2 text-sm text-[#1A1613] placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C98D1B] resize-none"
                />
              </div>
            </>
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
                className="w-full sm:flex-1 sm:w-auto min-w-0 h-auto min-h-12 py-2.5 px-4 rounded-full bg-[#1A1613] hover:bg-[#C98D1B] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 text-center leading-snug whitespace-normal"
              >
                <ShoppingCart size={16} className="flex-shrink-0" />
                <span className="min-w-0 break-words">
                  {isEditing ? "Atualizar carrinho" : "Adicionar ao carrinho"} · {formatPrice(unitTotal * quantity)}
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
