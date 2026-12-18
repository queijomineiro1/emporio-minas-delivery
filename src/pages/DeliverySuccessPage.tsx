import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Copy, Check, MessageCircle, Navigation, ShoppingBag } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import { useToast } from "@/hooks/use-toast";
import { formatBRL, orderEstimateLabel, storeMapsUrl } from "@/config/delivery";
import {
  buildDeliveryOrderText,
  buildWhatsAppUrl,
  loadDeliveryOrderByCode,
  DELIVERY_PAYMENT_LABELS,
  type DeliveryOrder,
} from "@/lib/deliveryOrder";

const DeliverySuccessPage = () => {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { cartCount, cartBounce } = useCart();
  const { settings } = useDelivery();
  const [order, setOrder] = useState<DeliveryOrder | null>(null);
  const [copied, setCopied] = useState(false);

  const code = searchParams.get("pedido") || "";

  useEffect(() => {
    if (code) setOrder(loadDeliveryOrderByCode(code));
  }, [code]);

  const whatsappUrl = order ? buildWhatsAppUrl(order) : null;

  // Quando o cliente recebe: calculado da data de criação do
  // pedido, dos horários da loja e do corte do lote. O pedido é
  // aceito mesmo fora do horário da loja, então a previsão deixa
  // claro se é hoje ou só no próximo dia de funcionamento.
  const estimate = order ? orderEstimateLabel(settings, order) : null;

  const handleCopyOrder = async () => {
    if (!order) return;
    const text = buildDeliveryOrderText(order);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: "Pedido copiado!" });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: "Copie o texto do pedido na tela.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 px-4 py-12 md:py-16">
        <div className="mx-auto w-full max-w-xl rounded-3xl border border-[#EAE2D5] bg-white p-6 text-center shadow-lg sm:p-10">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={48} />
          </div>
          <span className="mb-3 inline-block rounded-full bg-[#F3ECE0] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#7C2D12]">
            Status: Solicitado
          </span>
          <h1 className="font-serif-display text-2xl sm:text-3xl text-[#1A1613] mb-2">
            Pedido confirmado!
          </h1>
          <p className="font-sans-body text-sm sm:text-base text-[#786C60] mb-6">
            Obrigado pelo pedido. Ele foi registrado com status Solicitado e
            aguarda a confirmação da loja.
          </p>

          {!order ? (
            <p className="mb-6 rounded-xl bg-[#FAF7F2] border border-[#EAE2D5] p-4 text-left text-sm text-[#4A4036]">
              Não encontramos os detalhes deste pedido neste aparelho.
              Se você limpou os dados do navegador, refaça o pedido pela
              loja.
            </p>
          ) : (
            <>
              <div className="mb-6 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D5] p-4 text-left sm:p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#786C60]">
                  Número do pedido
                </p>
                <p className="font-mono text-xl sm:text-2xl font-bold text-[#1A1613]">{order.code}</p>
                <p className="mt-1 text-sm text-[#4A4036]">
                  {order.customerName} - {order.customerPhone}
                </p>
                <p className="text-sm text-[#4A4036]">
                  {order.mode === "retirada"
                    ? order.pickupStoreName
                      ? `Retirada em ${order.pickupStoreName}`
                      : settings.pickupAddressLabel
                    : `${order.address?.street}, ${order.address?.number}, ${order.address?.neighborhood}, ${order.address?.city}/${order.address?.state}`}
                </p>
                {order.mode === "retirada" &&
                  (order.pickupStoreAddress || settings.pickupAddress) && (
                    <>
                      <p className="text-sm text-[#4A4036]">
                        {order.pickupStoreAddress || settings.pickupAddress}
                      </p>
                      <a
                        href={storeMapsUrl(
                          order.pickupStoreAddress || settings.pickupAddress
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#D9CFC0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A1613] hover:border-[#C98D1B]"
                      >
                        <Navigation size={13} /> Como chegar
                      </a>
                    </>
                  )}
                {order.mode === "entrega" && order.deliveryType && (
                  <p className="text-sm text-[#4A4036]">
                    {order.deliveryType === "imediata"
                      ? "Entrega imediata (taxa cheia)"
                      : "Entrega programada (lote, taxa promocional)"}
                  </p>
                )}
                {order.scheduledAt && (
                  <p className="text-sm text-[#4A4036]">
                    Agendado para: {new Date(order.scheduledAt).toLocaleString("pt-BR")}
                  </p>
                )}
              </div>

              {estimate && (
                <div className="mb-6 flex items-start gap-3 rounded-2xl border border-[#E7DCC6] bg-[#FFF8E7] p-4 text-left sm:p-5">
                  <Clock size={20} className="mt-0.5 shrink-0 text-[#8B5E00]" />
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#786C60]">
                      Previsão
                    </p>
                    <p className="text-sm font-semibold text-[#1A1613]">{estimate}</p>
                  </div>
                </div>
              )}

              <div className="mb-6 space-y-3 text-left text-sm">
                {order.items.map((item) => (
                  <div key={item.productId} className="flex justify-between gap-3">
                    <span className="text-[#1A1613]">
                      {item.quantity}x {item.name} ({item.weight})
                      {item.addons && item.addons.length > 0 && (
                        <span className="block text-xs text-[#786C60]">
                          {item.addons.map((a) => `+ ${a.quantity}x ${a.name}`).join(" · ")}
                        </span>
                      )}
                      {item.observation && (
                        <span className="block text-xs text-[#786C60]">Obs.: {item.observation}</span>
                      )}
                    </span>
                    <span className="shrink-0 font-semibold">{formatBRL(item.totalPrice)}</span>
                  </div>
                ))}
                <div className="flex justify-between border-t border-border pt-3 text-[#786C60]">
                  <span>Subtotal</span>
                  <span>{formatBRL(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#786C60]">
                  <span>{order.mode === "retirada" ? "Retirada" : "Taxa de entrega"}</span>
                  <span>
                    {order.mode === "retirada"
                      ? "Sem taxa"
                      : formatBRL(order.deliveryFee)}
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-[#786C60]">
                    <span>Desconto</span>
                    <span>-{formatBRL(order.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-[#1A1613]">
                  <span>Total</span>
                  <span>{formatBRL(order.total)}</span>
                </div>
                <p className="text-[#786C60]">
                  Pagamento: {DELIVERY_PAYMENT_LABELS[order.paymentMethod]}
                  {order.paymentMethod === "dinheiro" && order.changeFor
                    ? ` - troco para ${order.changeFor}`
                    : order.paymentMethod === "online" && order.paymentStatus === "approved"
                      ? " pago"
                      : ""}
                </p>
                {order.notes && <p className="text-[#786C60]">Observação: {order.notes}</p>}
              </div>

              {order.sendViaWhatsApp && whatsappUrl && (
                <Button
                  asChild
                  className="w-full rounded-full bg-[#2E7D32] py-3 text-white hover:bg-[#256628]"
                >
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle size={16} className="mr-2" />
                    Enviar pedido no WhatsApp
                  </a>
                </Button>
              )}
              {order.sendViaWhatsApp && !whatsappUrl && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-sm text-amber-900">
                  O número do WhatsApp de pedidos ainda não foi confirmado.
                  Use o botão de copiar abaixo para enviar o pedido por
                  outro canal.
                </p>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={handleCopyOrder}
                className="mt-3 w-full rounded-full border-[#D9CFC0]"
              >
                {copied ? (
                  <>
                    <Check size={14} className="mr-2 text-emerald-600" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy size={14} className="mr-2" />
                    Copiar texto do pedido
                  </>
                )}
              </Button>
            </>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild className="rounded-full bg-[#1A1613] px-8 py-3 text-white hover:bg-[#8B1E1E]">
              <Link to="/loja">
                <ShoppingBag size={16} className="mr-2" />
                Continuar comprando
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full border-[#D9CFC0] px-8 py-3">
              <Link to="/">Voltar ao início</Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default DeliverySuccessPage;
