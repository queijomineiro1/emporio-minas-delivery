// Página do carrinho do delivery, no formato do delivery digital:
// título "CARRINHO DE COMPRAS", cada item num card (foto, nome,
// quantidade xN, "Ver detalhes" que abre o modal do produto, Valor
// Total, controle −/+ e X para remover), card "Cupom de Desconto" e
// barra fixa embaixo com "Finalizar Pedido — Selecione pagamento e
// entrega" + total, levando ao checkout. O resumo (taxa, desconto,
// pedido mínimo) fica num card compacto acima da barra.
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Minus, X, ShoppingBag, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  deliveryFeeFor,
  deliveryFeeLabel,
  formatBRL,
  isBelowMinimumOrder,
  minimumOrderMessage,
} from "@/config/delivery";
import { lineUnitPrice } from "@/lib/addons";
import type { SelectedAddon } from "@/types";
import DeliveryModeToggle from "@/components/DeliveryModeToggle";
import PickupStoreSelector from "@/components/delivery/PickupStoreSelector";
import ProductDetailModal from "@/components/delivery/ProductDetailModal";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { CartItem } from "@/types";

const CartPage = () => {
  const navigate = useNavigate();
  const {
    items, cartCount, cartBounce, subtotal, discount,
    updateQuantity, removeItem, setItemObservation, setItemAddons,
    appliedCoupon, couponLoading, applyCoupon, removeCoupon, persistCart,
  } = useCart();
  const { mode, settings } = useDelivery();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  // Item em edição no modal do delivery (foto, observação,
  // quantidade). Sem navegação para página de produto: clicar na
  // miniatura, no nome ou em "Ver detalhes" abre o mesmo modal da
  // vitrine.
  const [editingItem, setEditingItem] = useState<CartItem | null>(null);
  const editingCartItem = editingItem
    ? items.find(
        (i) =>
          (i.key ?? String(i.product.id)) ===
          (editingItem.key ?? String(editingItem.product.id))
      )
    : undefined;

  // Confirmar a edição: ATUALIZA a linha existente (quantidade
  // absoluta + observação + adicionais), sem duplicar o item no
  // carrinho.
  const handleEditConfirm = (quantity: number, observation: string, addons: SelectedAddon[]) => {
    if (!editingCartItem) return;
    const lineKey = editingCartItem.key ?? String(editingCartItem.product.id);
    updateQuantity(editingCartItem.product.id, quantity, lineKey);
    setItemObservation(editingCartItem.product.id, observation, lineKey);
    setItemAddons(editingCartItem.product.id, addons, lineKey);
    setEditingItem(null);
  };

  // Taxa do delivery (v1): retirada é zero; na entrega, o valor
  // confirmado fica em src/config/delivery.ts.
  const deliveryFee = deliveryFeeFor(subtotal, mode, settings);
  const deliveryTotal = Math.max(subtotal + deliveryFee - discount, 0);
  // Pedido mínimo: mesma regra do checkout, sobre produtos depois
  // do desconto e sem contar a taxa de entrega.
  const belowMinimumOrder = isBelowMinimumOrder(settings, subtotal, discount);
  const minimumMessage = minimumOrderMessage(settings, subtotal, discount);

  const handleApplyCoupon = async () => {
    const message = await applyCoupon(couponInput);
    if (message) {
      setCouponError(message);
    } else {
      setCouponError(null);
      setCouponInput("");
    }
  };

  const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

  // ─── Empty state ───
  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header cartCount={cartCount} cartBounce={cartBounce} />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-[#E7DCC6] p-10 md:p-16 shadow-md text-center max-w-md mx-auto"
          >
            <ShoppingBag size={48} className="mx-auto text-muted-foreground mb-6" />
            <h1 className="font-serif-display text-2xl md:text-3xl text-foreground mb-3">
              Seu carrinho está vazio.
            </h1>
            <p className="font-sans-body text-muted-foreground mb-8">
              Que tal escolher um sabor mineiro para levar para casa?
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-full py-3 px-8 font-semibold hover:bg-wood-light transition-colors"
            >
              Explorar Produtos
            </Link>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      {/* pb para o conteúdo não ficar escondido atrás da barra fixa */}
      <main className="flex-1 py-8 px-4 pb-32">
        <div className="mx-auto w-full max-w-3xl">
          {/* Título */}
          <div className="mb-6">
            <h1 className="font-serif-display text-3xl md:text-4xl font-bold uppercase tracking-wide text-foreground mb-1">
              Carrinho de Compras
            </h1>
            <p className="font-sans-body text-sm text-muted-foreground">
              Revise seus itens antes de finalizar.
            </p>
          </div>

          {/* ─── Itens: um card por linha ─── */}
          <div className="space-y-3">
            {items.map((item, idx) => (
              <motion.div
                key={item.key ?? item.product.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white rounded-2xl border border-[#E7DCC6] p-4 shadow-md flex gap-4"
              >
                {/* Foto: abre o modal de edição do item */}
                <button
                  type="button"
                  onClick={() => setEditingItem(item)}
                  aria-label={`Ver detalhes de ${item.product.name}`}
                  className="flex-shrink-0 cursor-pointer"
                >
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="w-20 h-20 md:w-24 md:h-24 rounded-xl object-cover"
                  />
                </button>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingItem(item)}
                      className="block text-left hover:text-secondary transition-colors cursor-pointer min-w-0"
                    >
                      <h3 className="font-semibold text-foreground text-sm md:text-base leading-snug">
                        {item.product.name}
                      </h3>
                    </button>
                    {/* X para remover */}
                    <button
                      type="button"
                      onClick={() => removeItem(item.product.id, item.key)}
                      className="p-1.5 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                      aria-label={`Remover ${item.product.name} do carrinho`}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <p className="text-xs text-muted-foreground mt-0.5">
                    x{item.quantity}
                    {item.product.weight ? ` · ${item.product.weight}` : ""}
                  </p>

                  {item.product.sale_price != null && Number(item.product.sale_price) > 0 ? (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground line-through">{formatPrice(item.product.price)}</span>
                      <span className="text-price text-sm font-bold">{formatPrice(Number(item.product.sale_price))}</span>
                    </div>
                  ) : (
                    <p className="text-price text-sm mt-1">{formatPrice(item.product.price)}</p>
                  )}

                  {item.addons && item.addons.length > 0 && (
                    <div className="mt-1 space-y-px">
                      {item.addons.map((a) => (
                        <p key={a.itemId} className="text-xs text-muted-foreground">
                          + {a.quantity}x {a.name} ({formatPrice(a.price * a.quantity)})
                        </p>
                      ))}
                    </div>
                  )}

                  {item.observation && (
                    <p className="text-xs text-muted-foreground mt-1">Obs.: {item.observation}</p>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditingItem(item)}
                    className="text-xs font-semibold text-[#C98D1B] hover:underline mt-1.5"
                  >
                    Ver detalhes
                  </button>

                  {/* Quantidade −/+ */}
                  <div className="flex items-center gap-3 mt-2.5">
                    <div className="flex items-center border border-border rounded-full px-1 py-0.5 bg-card">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.key)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-foreground font-semibold text-sm min-w-[24px] text-center select-none">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.key)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Valor Total da linha */}
                <div className="text-right flex-shrink-0">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Valor Total</p>
                  <p className="text-price text-base md:text-lg font-bold">
                    {formatPrice(lineUnitPrice(item.product, item.addons) * item.quantity)}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* ─── Cupom de Desconto ─── */}
          <section className="bg-white rounded-2xl border border-[#E7DCC6] p-5 md:p-6 shadow-md mt-6">
            <h2 className="font-serif-display text-lg text-foreground mb-3">Cupom de Desconto</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Digite seu cupom"
                disabled={couponLoading}
                className="min-w-0 flex-1 rounded-full border border-[#D9CFC0] bg-white px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponInput.trim()}
                className="shrink-0 rounded-full bg-[#1A1613] text-white px-5 py-2.5 text-sm font-semibold hover:bg-[#C98D1B] disabled:opacity-50 transition-colors"
              >
                Aplicar
              </button>
            </div>
            {couponError && <p className="text-xs text-destructive mt-2">{couponError}</p>}
            {appliedCoupon && (
              <p className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                <span>Cupom {appliedCoupon.code} aplicado</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-destructive hover:underline"
                >
                  Remover
                </button>
              </p>
            )}
          </section>

          {/* ─── Resumo compacto ─── */}
          <section className="bg-white rounded-2xl border border-[#E7DCC6] p-5 md:p-6 shadow-md mt-6">
            <h2 className="font-serif-display text-lg text-foreground mb-4">Resumo do Pedido</h2>
            <div className="mb-5">
              <DeliveryModeToggle variant="full" />
            </div>
            {/* Retirada: escolha da loja (as 3 ativas), já no carrinho. */}
            {mode === "retirada" && (
              <div className="mb-5">
                <PickupStoreSelector />
              </div>
            )}
            <div className="space-y-3 font-sans-body text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Subtotal ({cartCount} {cartCount === 1 ? "item" : "itens"})
                </span>
                <span className="text-foreground">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">
                  {mode === "retirada" ? "Retirada" : "Taxa de entrega"}
                </span>
                <span className="text-foreground text-right">
                  {mode === "retirada" ? (
                    <span className="font-medium">Sem taxa</span>
                  ) : deliveryFeeLabel(subtotal, mode, settings) === "Grátis" ? (
                    <span className="text-accent font-medium">Grátis</span>
                  ) : (
                    formatPrice(deliveryFee)
                  )}
                </span>
              </div>
              {mode === "entrega" && (
                <p className="text-xs text-muted-foreground -mt-1">
                  Taxa promocional (lote)
                  {settings.freeDeliveryEnabled && (
                    <> — grátis em pedidos acima de {formatBRL(settings.freeDeliveryThreshold)}</>
                  )}
                  . A entrega imediata pode ser escolhida no checkout.
                </p>
              )}
              {discount > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Desconto</span>
                  <span className="text-accent font-medium">-{formatPrice(discount)}</span>
                </div>
              )}
              <div className="border-t border-border pt-3 flex justify-between">
                <span className="font-semibold text-foreground text-base">Total</span>
                <span className="text-price text-xl">{formatPrice(deliveryTotal)}</span>
              </div>
            </div>

            {subtotal > 0 && settings.freeDeliveryEnabled && subtotal < settings.freeDeliveryThreshold && mode === "entrega" && (
              <p className="text-xs text-accent mt-3 font-sans-body">
                Faltam {formatPrice(settings.freeDeliveryThreshold - subtotal)} para frete grátis!
              </p>
            )}

            {belowMinimumOrder && minimumMessage && (
              <p className="rounded-xl bg-[#FDECEC] px-3 py-2 text-xs font-semibold text-[#7C1D1D] mt-3 font-sans-body">
                {minimumMessage}
              </p>
            )}

            <Link
              to="/"
              onClick={persistCart}
              className="flex items-center gap-2 mt-5 text-sm text-muted-foreground hover:text-foreground transition-colors font-sans-body"
            >
              <ArrowLeft size={14} />
              Continuar Comprando
            </Link>
          </section>
        </div>
      </main>

      {/* Barra fixa embaixo: Finalizar Pedido + total */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E7DCC6] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="mx-auto w-full max-w-3xl px-4 py-3 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-sans-body text-xs text-muted-foreground">Total</p>
            <p className="text-price text-xl font-bold leading-tight">{formatPrice(deliveryTotal)}</p>
          </div>
          <button
            type="button"
            className="shrink-0 bg-primary text-primary-foreground rounded-full px-6 md:px-8 py-3 font-semibold text-sm md:text-base hover:bg-wood-light transition-colors disabled:opacity-50 text-center leading-tight"
            onClick={() => navigate("/delivery/checkout")}
            disabled={belowMinimumOrder}
          >
            Finalizar Pedido
            <span className="block text-[11px] font-normal opacity-80">
              Selecione pagamento e entrega
            </span>
          </button>
        </div>
      </div>

      {/* Modal de edição do item (mesmo modal da vitrine) */}
      <ProductDetailModal
        product={editingCartItem?.product ?? null}
        open={!!editingCartItem}
        onOpenChange={(open) => {
          if (!open) setEditingItem(null);
        }}
        initialQuantity={editingCartItem?.quantity}
        initialObservation={editingCartItem?.observation}
        initialAddons={editingCartItem?.addons}
        onConfirm={handleEditConfirm}
      />

      <Footer />
    </div>
  );
};

export default CartPage;
