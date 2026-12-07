// Cartão da loja, no modelo do delivery digital: cartão branco
// arredondado sobre a capa, logo à esquerda, nome em negrito com
// selo "ABERTO" ao lado, linha com cidade | taxa | "Mais
// informações", 5 estrelas vazias com (0) — sem avaliação inventada
// — e botão de WhatsApp (círculo verde) no canto direito.
// "Mais informações" abre um modal com horário, formas de
// pagamento, pedido mínimo, tempo estimado (quando configurado)
// e endereço.
import { useState } from "react";
import { Clock, MapPin, MessageCircle, Star, Truck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  activePickupStores,
  composeStoreAddress,
  formatBRL,
  formatPhoneDisplay,
  formatStoreHours,
  storeTodayHoursLabel,
  todayHoursLabel,
  whatsappDigits,
} from "@/config/delivery";
import logo from "@/assets/logo-emporio-oficial.png";

export default function StoreCard() {
  const { settings, badgeStore, badgeStatus } = useDelivery();
  const [infoOpen, setInfoOpen] = useState(false);
  const open = badgeStatus.open;
  const whatsappHref = `https://wa.me/${whatsappDigits(settings.whatsappNumber)}?text=${encodeURIComponent(
    "Olá! Quero fazer um pedido no Empório Minas."
  )}`;
  const estimatedMinutes =
    settings.avgDeliveryMinutes > 0
      ? settings.avgDeliveryMinutes
      : settings.prepTimeMinutes;

  return (
    <>
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 relative z-20 -mt-6 md:-mt-8">
        <div className="bg-white rounded-3xl shadow-xl border border-[#EAE2D5] px-4 py-4 sm:px-5 flex items-start gap-3 sm:gap-4">
          <img
            src={logo}
            alt="Empório Minas"
            className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-contain bg-[#FAF7F2] border border-[#EAE2D5] p-1 shrink-0"
          />

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-serif-display text-lg sm:text-2xl font-bold text-[#1A1613] leading-tight">
                {settings.storeFantasyName || settings.storeName}
              </h2>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full text-white shrink-0 ${
                  open ? "bg-[#2E7D32]" : "bg-[#C91F26]"
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full bg-white inline-block"
                  aria-hidden="true"
                />
                {open ? "ABERTO" : "FECHADO"}
              </span>
            </div>

            <p className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs sm:text-sm text-[#52463C] mt-1">
              <MapPin size={13} className="text-[#C98D1B] shrink-0" />
              <span>{settings.pickupCity}</span>
              <span className="text-[#D9CFC0]">|</span>
              <Truck size={13} className="text-[#C98D1B] shrink-0" />
              <span>
                Taxa de entrega a partir de{" "}
                <strong className="text-[#1A1613]">
                  {formatBRL(settings.deliveryFee)}
                </strong>
              </span>
              <span className="text-[#D9CFC0]">|</span>
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className="font-semibold text-[#C98D1B] hover:underline"
              >
                Mais informações
              </button>
            </p>

            <div className="flex items-center gap-1.5 mt-1.5">
              <span
                className="flex text-[#D9CFC0]"
                aria-label="Sem avaliações ainda"
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} className="fill-[#EFE9DF]" />
                ))}
              </span>
              <span className="text-xs text-[#786C60] font-medium">(0)</span>
            </div>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar no WhatsApp"
            className="ml-auto shrink-0 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#25D366] hover:bg-[#1eb856] text-white flex items-center justify-center shadow-md transition-colors"
          >
            <MessageCircle size={21} />
          </a>
        </div>
      </div>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif-display">
              {settings.storeFantasyName || settings.storeName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#786C60] flex items-center gap-1.5">
                <Clock size={13} /> Horário de funcionamento
              </p>
              <p className="mt-1 text-[#1A1613] font-medium">
                {badgeStore ? formatStoreHours(badgeStore) : settings.openingHoursLabel}
              </p>
              <p className="text-xs text-[#786C60]">
                Hoje:{" "}
                {badgeStore
                  ? storeTodayHoursLabel(badgeStore)
                  : todayHoursLabel(settings)}{" "}
                · {open ? "Aberto agora" : "Fechado agora"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#786C60]">
                Formas de pagamento
              </p>
              <p className="mt-1 text-[#1A1613]">
                Dinheiro e cartão na maquininha
                {settings.onlinePaymentEnabled
                  ? " · Mercado Pago (online)"
                  : " · Pagamento online em breve"}
              </p>
            </div>
            <div
              className={`grid gap-4 ${
                estimatedMinutes > 0 ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#786C60]">
                  Pedido mínimo
                </p>
                <p className="mt-1 text-[#1A1613] font-medium">
                  {formatBRL(settings.minimumOrder)}
                </p>
              </div>
              {estimatedMinutes > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#786C60]">
                    Tempo estimado
                  </p>
                  <p className="mt-1 text-[#1A1613] font-medium">
                    {estimatedMinutes} min
                  </p>
                </div>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#786C60] flex items-center gap-1.5">
                <MapPin size={13} /> Lojas de retirada
              </p>
              {activePickupStores(settings).length > 0 ? (
                <div className="mt-2 space-y-2">
                  {activePickupStores(settings).map((store) => (
                    <div key={store.id}>
                      <p className="text-[#1A1613] font-medium">{store.name}</p>
                      <p className="text-[#1A1613]">{composeStoreAddress(store)}</p>
                      <p className="text-xs text-[#786C60] flex items-center gap-1">
                        <Clock size={12} /> {formatStoreHours(store)}
                      </p>
                      {store.whatsapp && (
                        <p className="text-xs text-[#786C60]">
                          WhatsApp {formatPhoneDisplay(store.whatsapp)}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-[#1A1613]">{settings.pickupAddress}</p>
              )}
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setInfoOpen(false)}>
                Fechar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
