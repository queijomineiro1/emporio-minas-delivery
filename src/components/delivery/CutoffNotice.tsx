// Aviso vermelho de corte do lote, bem visível ao abrir o app:
// pedidos até o corte entram no lote do dia (entregues à tarde);
// depois do corte, só na manhã seguinte — salvo com taxa cheia
// (entrega imediata). Fica no fluxo da página, abaixo do cartão
// da loja e acima do cardápio; não é pop-up. Texto e corte são
// editáveis no painel (Definições > Opções de Entrega); o painel
// pode ocultar o aviso.
import { AlertTriangle } from "lucide-react";
import { useDelivery } from "@/contexts/DeliveryContext";
import { cutoffNoticeText } from "@/config/delivery";

export default function CutoffNotice() {
  const { settings, mode } = useDelivery();
  // Quem vai retirar não precisa do aviso do lote de entrega.
  if (mode === "retirada") return null;
  if (!settings.showCutoffNotice) return null;
  const text = cutoffNoticeText(settings);
  if (!text) return null;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 mt-4">
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border-2 border-[#C91F26] bg-[#FDECEC] px-4 py-3 sm:px-5"
      >
        <AlertTriangle size={20} className="mt-0.5 shrink-0 text-[#C91F26]" />
        <p className="text-sm font-semibold leading-relaxed text-[#7C1D1D]">
          {text}
        </p>
      </div>
    </div>
  );
}
