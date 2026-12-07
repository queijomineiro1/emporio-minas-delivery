// Atalho do carrinho fixo no rodapé, só no mobile, no modelo do
// delivery digital. O ícone do cabeçalho continua existindo; este
// fica centralizado embaixo para o cliente finalizar sem voltar ao
// topo da vitrine.
import { motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";

interface MobileCartButtonProps {
  cartCount: number;
  cartBounce: boolean;
}

const MobileCartButton = ({ cartCount, cartBounce }: MobileCartButtonProps) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center md:hidden">
    <Link
      to="/carrinho"
      aria-label={
        cartCount === 1
          ? "Carrinho com 1 item"
          : `Carrinho com ${cartCount} itens`
      }
      className="pointer-events-auto relative flex h-16 w-16 items-center justify-center rounded-full border border-[#C98D1B]/70 bg-[#0c0c0c] text-white shadow-[0_10px_30px_rgba(12,12,12,0.35)] transition-transform active:scale-95"
      data-mobile-cart-button
    >
      <motion.span
        animate={cartBounce ? { scale: [1, 1.25, 1] } : {}}
        transition={{ duration: 0.4 }}
        className="flex items-center justify-center"
      >
        <ShoppingCart size={28} strokeWidth={2.2} />
      </motion.span>
      {cartCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-[#FAF7F2] bg-[#C91F26] px-1 text-xs font-bold leading-none text-white shadow-sm">
          {cartCount}
        </span>
      )}
    </Link>
  </div>
);

export default MobileCartButton;
