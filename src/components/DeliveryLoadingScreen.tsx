// Tela de carregamento da vitrine do delivery, no modelo mineiro
// do Empório: a logo da vaquinha, uma frase mineira sorteada a cada
// carregamento (configurável na aba Vitrine das Definições, até 10
// frases) e um indicador de carregamento. Cobre a tela enquanto os
// produtos carregam; some quando o catálogo chega.
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useDelivery } from "@/contexts/DeliveryContext";
import { randomLoadingPhrase } from "@/config/delivery";
import logo from "@/assets/logo-emporio-oficial.png";

const DeliveryLoadingScreen = () => {
  const { settings } = useDelivery();
  // Uma frase por carregamento: sorteada na montagem, não muda
  // enquanto a tela está visível.
  const [phrase] = useState(() => randomLoadingPhrase(settings.loadingPhrases));

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-6 bg-[#FAF7F2] px-6 text-center"
    >
      <div className="w-28 h-28 rounded-full bg-white border border-[#EAE2D5] shadow-sm flex items-center justify-center p-3">
        <img
          src={logo}
          alt="Empório Minas"
          className="max-w-full max-h-full w-auto h-auto object-contain"
        />
      </div>
      <p className="font-serif-display text-xl md:text-2xl font-bold text-[#1A1613] max-w-md leading-snug">
        {phrase}
      </p>
      <p className="flex items-center gap-2 text-sm text-[#786C60]">
        <Loader2 size={16} className="animate-spin text-[#C98D1B]" />
        Carregando o cardápio…
      </p>
    </div>
  );
};

export default DeliveryLoadingScreen;
