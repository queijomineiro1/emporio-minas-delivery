import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Minus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import { deliveryFeeFor, deliveryFeeLabel, formatBRL } from "@/config/delivery";
import { lineUnitPrice } from "@/lib/addons";
import type { SelectedAddon } from "@/types";
import DeliveryModeToggle from "@/components/DeliveryModeToggle";
import ProductDetailModal from "@/components/delivery/ProductDetailModal";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import type { CartItem } from "@/types";

const CartPage = () => {
  const navigate = useNavigate();
  const {
    items, cartCount, cartBounce, subtotal, discount,
    updateQuantity, removeItem, setItemObservation, setItemAddons,
    appliedCoupon, couponLoading, applyCoupon, removeCoupon,
  } = useCart();
  const { mode, settings } = useDelivery();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  // Item em edição no modal do delivery (foto, observação,
  // quantidade). Sem navegação para página de produto: clicar na
  // miniatura ou no nome abre o mesmo modal da vitrine.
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
  // Pedido mínimo do delivery: já verificado no checkout; aqui ele
  // aparece antes, para o cliente não avançar sem saber.
  const belowMinimumOrder =
    settings.minimumOrder > 0 && deliveryTotal < settings.minimumOrder;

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
            className="bg-background rounded-2xl p-10 md:p-16 shadow-sm text-center max-w-md mx-auto"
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

      <main className="flex-1 py-8 px-4">
        <div className="mx-auto w-full max-w-[1200px]">
          {/* Title */}
          <div className="mb-6">
            <h1 className="font-serif-display text-3xl md:text-4xl text-foreground mb-1">
              Seu Carrinho
            </h1>
            <p className="font-sans-body text-sm text-muted-foreground">
              Revise seus sabores antes de finalizar.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
            {/* ─── Items list ─── */}
            <div className="bg-background rounded-2xl p-5 md:p-8 shadow-sm">
              {items.map((item, idx) => (
                <motion.div
                  key={item.key ?? item.product.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`flex gap-4 py-5 ${idx > 0 ? "border-t border-border" : ""}`}
                >
                  {/* Thumbnail: abre o modal de edição do item */}
                  <button
                    type="button"
                    onClick={() => setEditingItem(item)}
                    aria-label={`Editar ${item.product.name}`}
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
                    <button
                      type="button"
                      onClick={() => setEditingItem(item)}
                      className="block w-full text-left hover:text-secondary transition-colors cursor-pointer"
                    >
                      <h3 className="font-semibold text-foreground text-sm md:text-base truncate">
                        {item.product.name}
                      </h3>
                    </button>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.product.weight}</p>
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

                    {/* Quantity */}
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center border border-border rounded-full px-1 py-0.5 bg-card">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1, item.key)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-foreground font-semibold text-sm min-w-[24px] text-center select-none">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1, item.key)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id, item.key)}
                        className="p-1.5 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        aria-label="Remover produto"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={item.observation || ""}
                      onChange={(e) => setItemObservation(item.product.id, e.target.value, item.key)}
                      placeholder="Observação deste item"
                      maxLength={200}
                      aria-label={`Observação de ${item.product.name}`}
                      className="mt-2 w-full rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                  </div>

                  {/* Subtotal */}
                  <div className="text-right flex-shrink-0">
                    <p className="text-price text-base md:text-lg">
                      {formatPrice(lineUnitPrice(item.product, item.addons) * item.quantity)}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* ─── Summary ─── */}
            <div className="lg:sticky lg:top-24 h-fit">
              <div className="bg-background rounded-2xl p-6 md:p-8 shadow-sm">
                <h2 className="font-serif-display text-lg text-foreground mb-2">Resumo do Pedido</h2>
                <p className="text-xs text-muted-foreground mb-5 font-sans-body">
                  {cartCount} {cartCount === 1 ? "item" : "itens"} no carrinho
                </p>

                <div className="mb-5">
                  <DeliveryModeToggle variant="full" />
                </div>

                <div className="space-y-3 font-sans-body text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span className="text-foreground text-right">
                      {deliveryFeeLabel(subtotal, mode, settings) === "Grátis" ? (
                        <span className="text-accent font-medium">Grátis</span>
                      ) : deliveryFeeLabel(subtotal, mode, settings) === "A confirmar" ? (
                        <span className="text-muted-foreground text-xs italic">A confirmar</span>
                      ) : (
                        formatPrice(deliveryFee)
                      )}
                    </span>
                  </div>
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

                <div className="mt-4 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Cupom de desconto"
                      disabled={couponLoading}
                      className="min-w-0 flex-1 rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-secondary"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                      className="shrink-0 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted disabled:opacity-50"
                    >
                      Aplicar
                    </button>
                  </div>
                  {couponError && <p className="text-xs text-destructive">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="flex items-center justify-between text-xs text-muted-foreground">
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
                </div>

                {subtotal > 0 && subtotal < settings.freeDeliveryThreshold && mode === "entrega" && (
                  <p className="text-xs text-accent mt-3 font-sans-body">
                    Faltam {formatPrice(settings.freeDeliveryThreshold - subtotal)} para frete grátis!
                  </p>
                )}

                {belowMinimumOrder && (
                  <p className="text-xs text-destructive mt-3 font-sans-body">
                    Pedido mínimo de {formatBRL(settings.minimumOrder)}.
                  </p>
                )}

                <button
                  className="w-full mt-6 bg-primary text-primary-foreground rounded-full py-3.5 font-semibold text-base hover:bg-wood-light transition-colors disabled:opacity-50"
                  onClick={() => navigate("/delivery/checkout")}
                  disabled={belowMinimumOrder}
                >
                  Finalizar Pedido
                </button>

                <Link
                  to="/"
                  className="flex items-center justify-center gap-2 mt-3 text-sm text-muted-foreground hover:text-foreground transition-colors font-sans-body"
                >
                  <ArrowLeft size={14} />
                  Continuar Comprando
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile sticky checkout */}
      <div className="lg:hidden sticky bottom-0 bg-background border-t border-border p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between mb-2">
          <span className="font-sans-body text-sm text-muted-foreground">Total</span>
          <span className="text-price text-xl">{formatPrice(deliveryTotal)}</span>
        </div>
        <button
          className="w-full bg-primary text-primary-foreground rounded-full py-3.5 font-semibold text-base hover:bg-wood-light transition-colors disabled:opacity-50"
          onClick={() => navigate("/delivery/checkout")}
          disabled={belowMinimumOrder}
        >
          Finalizar Pedido
        </button>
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
