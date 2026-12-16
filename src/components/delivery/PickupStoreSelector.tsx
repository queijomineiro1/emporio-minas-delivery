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
  regionStore,
  storeBadgeStatus,
} from "@/config/delivery";

export default function PickupStoreSelector() {
  const { settings, pickupStore, region, setPickupStoreId } = useDelivery();
  const nearestStore = regionStore(settings, region);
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
          const nearest = nearestStore?.id === store.id;
          const status = storeBadgeStatus(store);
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
              <span className="flex items-start gap-2 text-sm font-bold text-[#1A1613]">
                <Store size={16} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                <span className="min-w-0 flex-1">{store.name}</span>
              </span>
              {(selected || nearest) && (
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {selected && (
                    <span className="rounded-full bg-[#2E7D32] px-2 py-0.5 text-[11px] font-bold text-white">
                      Selecionada
                    </span>
                  )}
                  {nearest && (
                    <span className="rounded-full bg-[#FFF3D6] px-2 py-0.5 text-[11px] font-bold text-[#8B5E00] ring-1 ring-[#E7DCC6]">
                      Mais perto de você
                    </span>
                  )}
                </span>
              )}
              <span className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[#52463C]">
                <MapPin size={13} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                {composeStoreAddress(store)}
              </span>
              <span
                className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                  status.open ? "text-[#2E7D32]" : "text-[#C91F26]"
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    status.open ? "bg-[#2E7D32]" : "bg-[#C91F26]"
                  }`}
                  aria-hidden="true"
                />
                {status.label}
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
