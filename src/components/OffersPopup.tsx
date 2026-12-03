// Pop-up de ofertas da vitrine, no modelo do delivery digital:
// abre sozinho na primeira visita da sessão, uma oferta por vez,
// foto grande, selo vermelho "OFERTA", preço antigo riscado,
// preço novo em verde grande e botão "Quero este!". Setas
// circulares brancas nas laterais navegam entre as ofertas.
// Fechar com o X (ou clicando fora). Não é uma seção fixa da página.
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { offerDiscountPercent, offerImageUrl } from "@/lib/offers";
import type { Product } from "@/types";

const SEEN_KEY = "emporio-offers-seen";

interface OffersPopupProps {
  offers: Product[];
  /** Chamado ao clicar em "Quero este!": o pai abre o modal do produto. */
  onSelect: (product: Product) => void;
}

export default function OffersPopup({ offers, onSelect }: OffersPopupProps) {
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (offers.length === 0) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // Armazenamento indisponível: mostra mesmo assim.
    }
    const t = setTimeout(() => {
      setVisible(true);
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        // Armazenamento indisponível: ignora.
      }
    }, 600);
    return () => clearTimeout(t);
  }, [offers.length]);

  if (!visible || offers.length === 0) return null;

  const current = offers[Math.min(index, offers.length - 1)];
  const oldPrice = current.price;
  const newPrice = Number(current.sale_price);
  const discount = offerDiscountPercent(current);
  const prev = () => setIndex((i) => (i - 1 + offers.length) % offers.length);
  const next = () => setIndex((i) => (i + 1) % offers.length);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ofertas Imperdíveis"
      onClick={() => setVisible(false)}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Fechar ofertas"
          className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 shadow flex items-center justify-center text-[#1A1613] hover:bg-white transition-colors"
        >
          <X size={17} />
        </button>

        <div className="px-5 pt-5 pb-3 text-center">
          <h2 className="font-serif-display text-2xl font-bold text-[#1A1613]">
            Ofertas <span className="text-[#C91F26]">Imperdíveis</span>
          </h2>
        </div>

        <div className="relative w-full aspect-[370/220] bg-[#FAF7F2]">
          <img
            src={offerImageUrl(current)}
            alt={current.name}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-3 left-3 bg-[#C91F26] text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">
            OFERTA{discount > 0 ? ` −${discount}%` : ""}
          </span>
          {offers.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Oferta anterior"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white shadow-lg flex items-center justify-center text-[#1A1613] hover:bg-[#FAF7F2] transition-colors"
              >
                <ChevronLeft size={19} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Próxima oferta"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white shadow-lg flex items-center justify-center text-[#1A1613] hover:bg-[#FAF7F2] transition-colors"
              >
                <ChevronRight size={19} />
              </button>
            </>
          )}
        </div>

        <div className="px-5 py-4 text-center">
          <h3 className="font-serif-display text-lg font-bold text-[#1A1613] leading-snug">
            {current.name}
          </h3>
          {current.weight && (
            <p className="text-xs text-[#786C60] mt-0.5">{current.weight}</p>
          )}
          <div className="flex items-baseline justify-center gap-2 mt-2">
            <span className="text-sm text-[#786C60] line-through">
              R$ {oldPrice.toFixed(2).replace(".", ",")}
            </span>
            <span className="text-2xl font-bold text-[#2E7D32]">
              R$ {newPrice.toFixed(2).replace(".", ",")}
            </span>
          </div>
          <Button
            onClick={() => {
              setVisible(false);
              onSelect(current);
            }}
            className="w-full mt-4 rounded-full bg-[#C98D1B] hover:bg-[#b57d15] text-white font-bold uppercase tracking-wider text-sm py-6"
          >
            Quero este!
          </Button>
          {offers.length > 1 && (
            <div className="flex justify-center gap-1.5 mt-3">
              {offers.map((o, i) => (
                <button
                  key={o.id}
                  type="button"
                  aria-label={`Ver oferta ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    i === index ? "bg-[#C98D1B]" : "bg-[#D9CFC0]"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
