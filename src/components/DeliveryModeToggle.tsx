import { Store, Truck } from "lucide-react";
import { useDelivery } from "@/contexts/DeliveryContext";
import { composeStoreAddressLabel, shortStoreName } from "@/config/delivery";

interface Props {
  variant?: "compact" | "full";
}

/**
 * Seletor de modo do delivery: Entrega ou Retirada no local.
 * O modo fica salvo no navegador e aparece no cabeçalho, no
 * carrinho e no checkout do delivery.
 */
const DeliveryModeToggle = ({ variant = "compact" }: Props) => {
  const { mode, setMode, settings, badgeStatus, badgeStore, pickupStore } = useDelivery();

  const options = [
    { value: "entrega" as const, label: "Entrega", icon: Truck },
    { value: "retirada" as const, label: "Retirada", icon: Store },
  ];

  if (variant === "full") {
    return (
      <div>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Modo de entrega">
          {options.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition-colors ${
                mode === value
                  ? "border-[#C98D1B] bg-[#C98D1B]/10 text-[#1A1613]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {mode === "retirada"
            ? pickupStore
              ? `Retirada em ${pickupStore.name} · ${composeStoreAddressLabel(pickupStore)}`
              : settings.pickupAddressLabel
            : settings.deliveryAreaLabel}
        </p>
      </div>
    );
  }

  // Variante compacta: vive na barra clara (#FAF7F2) do Header, por isso
  // usa texto escuro. Texto branco aqui ficava invisível sobre o fundo
  // claro (a opção não selecionada sumia). A selecionada mantém o fundo
  // dourado, mas com texto escuro, que é o que tem contraste sobre ele.
  return (
    <div
      className="flex items-center gap-1 rounded-full bg-white border border-[#EAE2D5] shadow-xs p-1"
      role="group"
      aria-label="Modo de entrega"
    >
      {options.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => setMode(value)}
          aria-pressed={mode === value}
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
            mode === value ? "bg-[#C98D1B] text-[#1A1613]" : "text-[#786C60] hover:text-[#1A1613]"
          }`}
        >
          <Icon size={13} />
          {label}
        </button>
      ))}
      <span className="hidden md:inline pl-1 pr-2 text-[11px] text-[#786C60]">
        {badgeStore ? `${shortStoreName(badgeStore)} · ` : ""}
        {badgeStatus.label}
      </span>
    </div>
  );
};

export default DeliveryModeToggle;
