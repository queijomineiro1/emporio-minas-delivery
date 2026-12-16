// Campo "Onde você está?" da vitrine (versão leve, 04/12/2026):
// uma barra discreta e OPCIONAL logo abaixo do cartão da loja. Não
// trava a vitrine, não é modal e não é obrigatório: sem escolher
// nada, tudo funciona como antes. A região escolhida é lembrada
// neste navegador e serve só para ajudar: pré-seleciona a loja de
// retirada mais perto (o cliente pode trocar para qualquer uma das
// 3) e pré-preenche o bairro no checkout de Entrega. As taxas hoje
// são ÚNICAS (não variam por região); quando a Nila passar a tabela
// por região, este campo vira o gancho das taxas por região.
import { MapPin, X } from "lucide-react";
import { useDelivery } from "@/contexts/DeliveryContext";
import { regionStore, shortStoreName } from "@/config/delivery";

export default function RegionSelector() {
  const { settings, mode, region, setRegion, pickupStore, setPickupStoreId } =
    useDelivery();
  const mappedStore = regionStore(settings, region);
  const regions = settings.regions ?? [];

  const handleChange = (value: string) => {
    const next = value || null;
    setRegion(next);
    // Em Retirada, a loja mais perto da região já vem
    // pré-selecionada nos cartões (o cliente pode trocar depois).
    if (next && mode === "retirada") {
      const mapped = regionStore(settings, next);
      if (mapped) setPickupStoreId(mapped.id);
    }
  };

  return (
    <div className="rounded-2xl border border-[#EAE2D5] bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1A1613]">
          <MapPin size={16} className="shrink-0 text-[#C98D1B]" />
          Onde você está?
        </span>
        <select
          value={region ?? ""}
          onChange={(e) => handleChange(e.target.value)}
          aria-label="Sua região (opcional)"
          className="h-9 min-w-0 flex-1 rounded-xl border border-[#EAE2D5] bg-[#FAF7F2] px-3 text-sm text-[#1A1613] outline-none focus:border-[#C98D1B] sm:max-w-xs"
        >
          <option value="">Escolha sua região (opcional)</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        {region && (
          <button
            type="button"
            onClick={() => handleChange("")}
            aria-label="Limpar região"
            title="Limpar região"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EAE2D5] text-[#52463C] transition-colors hover:border-[#D9CFC0] hover:bg-[#FAF7F2]"
          >
            <X size={16} />
          </button>
        )}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#52463C]">
        Na retirada, você escolhe onde buscar. Na entrega, sua região
        ajuda a separar na loja mais perto e preencher o endereço.
      </p>
      {region && mappedStore && (
        <p className="mt-1 text-xs font-medium text-[#52463C]">
          {mode === "retirada"
            ? pickupStore?.id === mappedStore.id
              ? `Loja mais perto da sua região selecionada: ${mappedStore.name}. Pode trocar abaixo.`
              : `Você escolheu ${pickupStore?.name || "outra loja"}. A mais perto da sua região é ${mappedStore.name}; pode manter sua escolha ou trocar abaixo.`
            : `Seu pedido sai da loja ${mappedStore.name}, a mais perto da sua região.`}
        </p>
      )}
      {region && !mappedStore && (
        <p className="mt-1 text-xs font-medium text-[#52463C]">
          {mode === "retirada"
            ? `Você pode retirar em ${pickupStore ? shortStoreName(pickupStore) : "uma das lojas"} ou trocar abaixo.`
            : "Vamos usar sua região para preencher o endereço no checkout."}
        </p>
      )}
    </div>
  );
}
