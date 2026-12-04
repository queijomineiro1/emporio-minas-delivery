import { ShoppingCart, CreditCard, ArrowRight, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { Product, SelectedAddon } from "@/types";

interface AddToCartModalProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  product: Product | null;
  observation?: string;
  addons?: SelectedAddon[];
}

const AddToCartModal = ({ open, onOpenChange, onClose, product, observation, addons }: AddToCartModalProps) => {
  const navigate = useNavigate();

  if (!product) return null;

  const handleClose = () => {
    onOpenChange?.(false);
    onClose?.();
  };

  const effectivePrice = (product.sale_price != null && Number(product.sale_price) > 0)
    ? Number(product.sale_price)
    : product.price;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) handleClose(); }}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-md sm:max-w-md p-0 overflow-hidden rounded-2xl border border-[#D9CFC0] bg-[#FAF7F2] shadow-2xl">
        <div className="p-5 sm:p-6 space-y-4 sm:space-y-5 min-w-0 w-full">
          {/* Header */}
          <div className="flex items-center gap-2.5 text-[#1A1613]">
            <div className="w-8 h-8 rounded-full bg-[#2E7D32]/10 text-[#2E7D32] flex items-center justify-center flex-shrink-0">
              <Check size={18} strokeWidth={2.5} />
            </div>
            <DialogTitle className="text-lg sm:text-xl font-bold text-foreground font-serif-display leading-tight">
              Produto adicionado!
            </DialogTitle>
          </div>

          {/* Product info box */}
          <div className="flex items-center gap-3.5 bg-white/90 border border-[#EAE2D5] rounded-xl p-3 min-w-0 w-full shadow-2xs">
            {product.image_url && (
              <div className="w-16 h-16 rounded-lg bg-[#FAF7F2] flex-shrink-0 overflow-hidden flex items-center justify-center border border-[#EAE2D5]/60 p-1">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="font-semibold text-foreground text-xs sm:text-sm leading-snug line-clamp-2 break-words">
                {product.name}
              </h4>
              {product.weight && (
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">{product.weight}</p>
              )}
              <p className="text-[#8B1E1E] text-sm sm:text-base font-bold mt-1">
                R$ {effectivePrice.toFixed(2).replace(".", ",")}
              </p>
            </div>
          </div>

          {observation?.trim() && (
            <p className="text-xs sm:text-sm text-muted-foreground bg-white/60 border border-[#EAE2D5] rounded-xl px-3 py-2">
              Observação: {observation.trim()}
            </p>
          )}

          {addons && addons.length > 0 && (
            <div className="text-xs sm:text-sm text-muted-foreground bg-white/60 border border-[#EAE2D5] rounded-xl px-3 py-2 space-y-0.5">
              {addons.map((a) => (
                <p key={a.itemId}>
                  + {a.quantity}x {a.name} — R$ {(a.price * a.quantity).toFixed(2).replace(".", ",")}
                </p>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col gap-2.5 w-full">
            <Button
              onClick={() => {
                handleClose();
                navigate("/carrinho");
                // Reforço do ScrollToTop global: garante o topo mesmo
                // com a restauração de scroll do fechamento do modal.
                window.scrollTo(0, 0);
              }}
              variant="outline"
              className="w-full justify-between rounded-xl h-11 px-4 text-xs sm:text-sm font-semibold border-[#D9CFC0] bg-white hover:bg-[#F5EFEB] text-[#1A1613] transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ShoppingCart size={17} className="flex-shrink-0 text-[#C98D1B]" />
                <span className="truncate">Ir para o carrinho</span>
              </span>
              <ArrowRight size={17} className="flex-shrink-0 ml-2 text-[#786C60]" />
            </Button>

            <Button
              onClick={() => {
                handleClose();
                // Checkout do delivery (sem login/CPF), não o
                // checkout antigo do e-commerce.
                navigate("/delivery/checkout");
                window.scrollTo(0, 0);
              }}
              className="w-full justify-between rounded-xl h-11 px-4 text-xs sm:text-sm font-semibold bg-[#341B0E] hover:bg-[#231209] text-white shadow-xs transition-colors"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <CreditCard size={17} className="flex-shrink-0 text-[#C98D1B]" />
                <span className="truncate">Finalizar compra</span>
              </span>
              <ArrowRight size={17} className="flex-shrink-0 ml-2 text-white/80" />
            </Button>

            <button
              onClick={handleClose}
              className="text-xs sm:text-sm text-muted-foreground hover:text-foreground transition-colors py-1.5 font-medium text-center"
            >
              Continuar comprando
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddToCartModal;
