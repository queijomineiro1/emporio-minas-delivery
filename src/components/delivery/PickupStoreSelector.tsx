// Escolha da loja de retirada: as 3 lojas ativas como cartões
// selecionáveis (nome, endereço completo e WhatsApp). Usado na
// vitrine (quando o modo é Retirada), no carrinho e no checkout.
// A escolha fica salva no navegador e vai para o pedido. Sem loja
// ativa, não mostra nada: a retirada cai no endereço único antigo.
import { Clock, MapPin, MessageCircle, Store } from "lucide-react";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  activePickupStores,
  composeStoreAddress,
  formatPhoneDisplay,
  formatStoreHours,
} from "@/config/delivery";

export default function PickupStoreSelector() {
  const { settings, pickupStore, setPickupStoreId } = useDelivery();
  const stores = activePickupStores(settings);
  if (stores.length === 0) return null;

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-[#1A1613]">
        Escolha a loja para retirar seu pedido
      </p>
      <div
        className="grid grid-cols-1 min-[480px]:grid-cols-3 gap-3"
        role="radiogroup"
        aria-label="Loja de retirada"
      >
        {stores.map((store) => {
          const selected = pickupStore?.id === store.id;
          return (
            <button
              key={store.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPickupStoreId(store.id)}
              className={`rounded-2xl border-2 p-3 sm:p-4 text-left shadow-sm transition-colors ${
                selected
                  ? "border-[#C98D1B] bg-[#C98D1B]/10"
                  : "border-[#EAE2D5] bg-white hover:border-[#D9CFC0]"
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-bold text-[#1A1613]">
                <Store size={16} className="shrink-0 text-[#C98D1B]" />
                {store.name}
              </span>
              <span className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[#52463C]">
                <MapPin size={13} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                {composeStoreAddress(store)}
              </span>
              <span className="mt-1 flex items-center gap-1.5 text-xs text-[#786C60]">
                <Clock size={13} className="shrink-0" />
                {formatStoreHours(store)}
              </span>
              {store.whatsapp && (
                <span className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#2E7D32]">
                  <MessageCircle size={13} className="shrink-0" />
                  WhatsApp {formatPhoneDisplay(store.whatsapp)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
