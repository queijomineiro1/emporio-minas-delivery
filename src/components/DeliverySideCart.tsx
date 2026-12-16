// "Seu Pedido": painel branco fixo à direita no desktop, no modelo
// do delivery digital. Ícone de sacola, título "Seu Pedido", "Ver
// tempo de entrega" abaixo, estado vazio e botão grande "Finalizar
// Pedido" no rodapé. Sem cartão de cashback (não decidido na
// Empório). No mobile não aparece: o carrinho continua no botão do
// cabeçalho. Só mostra pedidos deste navegador (o carrinho é local).
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  deliveryFeeFor,
  formatBRL,
  isBelowMinimumOrder,
  minimumOrderMessage,
  shortStoreName,
} from "@/config/delivery";
import { lineUnitPrice } from "@/lib/addons";

export default function DeliverySideCart() {
  const { items, subtotal, discount, updateQuantity, removeItem } = useCart();
  const { mode, settings, pickupStore } = useDelivery();
  const navigate = useNavigate();
  const [showTime, setShowTime] = useState(false);

  const fee = items.length > 0 ? deliveryFeeFor(subtotal, mode, settings) : 0;
  const total = subtotal + fee - discount;
  const estimatedMinutes =
    settings.avgDeliveryMinutes > 0
      ? settings.avgDeliveryMinutes
      : settings.prepTimeMinutes;
  const belowMinimum =
    items.length > 0 && isBelowMinimumOrder(settings, subtotal, discount);
  const minimumMessage = belowMinimum
    ? minimumOrderMessage(settings, subtotal, discount)
    : null;

  return (
    <aside className="hidden lg:block w-[340px] shrink-0 py-12 md:py-16">
      <div className="sticky top-24 rounded-3xl bg-white border border-[#EAE2D5] shadow-lg overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-[#F0EAE1]">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-full bg-[#341B0E] text-white flex items-center justify-center shrink-0">
              <ShoppingBag size={19} />
            </span>
            <h2 className="font-serif-display text-xl font-bold text-[#1A1613]">
              Seu Pedido
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowTime((v) => !v)}
            className="mt-2 text-xs font-semibold text-[#C98D1B] hover:underline inline-flex items-center gap-1"
          >
            <Clock size={13} /> Ver tempo de entrega
          </button>
          {showTime && (
            <p className="mt-2 text-xs text-[#786C60] bg-[#FAF7F2] rounded-lg px-3 py-2 leading-relaxed">
              Tempo estimado:{" "}
              {estimatedMinutes > 0 ? `${estimatedMinutes} min` : "A confirmar"}
              {mode === "retirada"
                ? ` · Retirada em ${pickupStore?.name || "loja selecionada"}`
                : " · Entrega em Brasília"}
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="px-5 py-10 flex flex-col items-center text-center">
            <ShoppingBag size={36} className="text-[#D9CFC0] mb-3" />
            <p className="font-semibold text-[#1A1613]">Carrinho vazio</p>
            <p className="text-xs text-[#786C60] mt-1 max-w-[220px]">
              Explore nosso menu e adicione seus favoritos.
            </p>
          </div>
        ) : (
          <ul className="max-h-[320px] overflow-y-auto px-5 py-2 divide-y divide-[#F0EAE1]">
            {items.map((item) => {
              const unitPrice = lineUnitPrice(item.product, item.addons);
              const lineKey = item.key ?? String(item.product.id);
              return (
                <li key={lineKey} className="flex gap-3 py-3">
                  <img
                    src={item.product.image_url}
                    alt=""
                    className="w-12 h-12 rounded-lg object-contain bg-[#FAF7F2] border border-[#EAE2D5] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#1A1613] leading-snug line-clamp-2">
                      {item.product.name}
                    </p>
                    {item.addons && item.addons.length > 0 && (
                      <div className="mt-0.5 space-y-px">
                        {item.addons.map((a) => (
                          <p key={a.itemId} className="text-[11px] text-[#786C60]">
                            + {a.quantity}x {a.name} ({formatBRL(a.price * a.quantity)})
                          </p>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] text-[#786C60] mt-0.5">
                      {formatBRL(unitPrice)} cada
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <button
                        type="button"
                        aria-label="Diminuir quantidade"
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity - 1, lineKey)
                        }
                        className="w-6 h-6 rounded-full border border-[#D9CFC0] flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] transition-colors"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-xs font-bold w-4 text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Aumentar quantidade"
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity + 1, lineKey)
                        }
                        className="w-6 h-6 rounded-full border border-[#D9CFC0] flex items-center justify-center text-[#1A1613] hover:bg-[#F5EFEB] transition-colors"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between shrink-0">
                    <span className="text-xs font-bold text-[#1A1613]">
                      {formatBRL(unitPrice * item.quantity)}
                    </span>
                    <button
                      type="button"
                      aria-label="Remover item"
                      onClick={() => removeItem(item.product.id, lineKey)}
                      className="text-muted-foreground hover:text-[#C91F26] transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="px-5 py-4 border-t border-[#F0EAE1] bg-[#FAF7F2]/60 space-y-1.5 text-sm">
          <div className="flex justify-between text-[#52463C]">
            <span>Subtotal</span>
            <span className="font-semibold text-[#1A1613]">
              {formatBRL(subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-[#52463C]">
            <span>{mode === "retirada" ? "Retirada" : "Taxa de entrega"}</span>
            <span className="font-semibold text-[#1A1613]">
              {items.length === 0
                ? "—"
                : mode === "retirada"
                  ? "Sem taxa"
                  : fee === 0
                    ? "Grátis"
                    : formatBRL(fee)}
            </span>
          </div>
          {mode === "retirada" && pickupStore && items.length > 0 && (
            <p className="text-[11px] text-[#786C60]">
              Retirar em {pickupStore.name} ({shortStoreName(pickupStore)}).
            </p>
          )}
          {discount > 0 && (
            <div className="flex justify-between text-[#2E7D32]">
              <span>Desconto</span>
              <span className="font-semibold">− {formatBRL(discount)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-[#1A1613] text-base pt-1">
            <span>Total</span>
            <span>{formatBRL(total)}</span>
          </div>
          {items.length > 0 && mode === "entrega" && (
            <p className="text-[11px] text-[#786C60]">
              Taxa promocional (lote). A entrega imediata pode ser
              escolhida no checkout.
            </p>
          )}
          {minimumMessage && (
            <p className="rounded-lg bg-[#FDECEC] px-3 py-2 text-[11px] font-semibold text-[#7C1D1D]">
              {minimumMessage}
            </p>
          )}
          <Button
            onClick={() => navigate("/delivery/checkout")}
            disabled={items.length === 0 || belowMinimum}
            className="w-full mt-2 rounded-full bg-[#1A1613] hover:bg-[#C98D1B] text-white font-bold uppercase tracking-wider text-xs py-6"
          >
            Finalizar Pedido
          </Button>
        </div>
      </div>
    </aside>
  );
}
