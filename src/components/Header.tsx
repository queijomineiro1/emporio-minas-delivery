// Cabeçalho mínimo da vitrine do delivery (sem menus do e-commerce):
// logo, horário/status, seletor Entrega/Retirada e botão do carrinho.
// A navegação antiga (Início, Empório Completo, Queijos, Doces,
// Cachaças, Ofertas, Nossa História) e a busca do e-commerce foram
// removidas daqui: o cardápio fica na mesma página, filtrado pelas
// categorias. As rotas antigas (/loja, /produto, /sobre) continuam
// existindo no roteador, mas a vitrine não linka para elas.
import { Clock, ShoppingCart } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import logo from "@/assets/logo-emporio-oficial.png";
import DeliveryModeToggle from "@/components/DeliveryModeToggle";
import { useDelivery } from "@/contexts/DeliveryContext";
import { shortStoreName } from "@/config/delivery";

interface HeaderProps {
  cartCount: number;
  cartBounce: boolean;
}

const Header = ({ cartCount, cartBounce }: HeaderProps) => {
  const { settings, badgeStatus, badgeStore } = useDelivery();

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0c0c0c] border-b border-white/10 text-white shadow-md">
        <div className="mx-auto w-full max-w-[1200px] flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 py-2 sm:py-2.5 px-4 sm:px-6 lg:px-8">
          {/* Logo Oficial */}
          <Link
            to="/"
            aria-label="Empório Minas — Início"
            className="flex-shrink-0 flex items-center hover:opacity-95 transition-opacity"
          >
            <img
              src={logo}
              alt="Empório Minas — Delícias De Minas Gerais"
              className="h-[48px] sm:h-13 md:h-14 w-auto object-contain drop-shadow-md"
            />
          </Link>

          {/* Status / horário da loja do selo (Retirada: loja
              escolhida; Entrega: loja que atende a entrega) */}
          <span className="hidden sm:flex items-center gap-1.5 text-xs lg:text-sm font-medium text-white/90 min-w-0">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                badgeStatus.open ? "bg-[#2E7D32]" : "bg-[#C91F26]"
              }`}
              aria-hidden="true"
            />
            <Clock size={15} className="text-[#C98D1B] flex-shrink-0" />
            <span className="truncate">
              {badgeStore ? `${shortStoreName(badgeStore)} · ` : ""}
              {badgeStatus.label}
            </span>
            <span className="hidden md:inline text-white/50">· {settings.deliveryAreaLabel}</span>
          </span>

          {/* Carrinho */}
          <div className="flex items-center flex-shrink-0 ml-auto">
            <Link
              to="/carrinho"
              aria-label={`Carrinho com ${cartCount} itens`}
              className="relative p-1.5 sm:p-2 rounded-full hover:bg-white/10 transition-colors text-white"
              data-cart-icon
            >
              <motion.div
                animate={cartBounce ? { scale: [1, 1.3, 1] } : {}}
                transition={{ duration: 0.4 }}
              >
                <ShoppingCart size={22} />
              </motion.div>
              <span
                className={`absolute -top-0.5 -right-0.5 bg-[#C91F26] text-white text-[10px] font-bold w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border-2 border-[#0c0c0c] shadow-sm transition-transform ${
                  cartCount > 0 ? "scale-100" : "scale-90 opacity-90"
                }`}
              >
                {cartCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Barra do delivery: modo Entrega ou Retirada, sempre visível */}
      <div className="bg-[#FAF7F2] border-b border-[#EAE2D5]">
        <div className="mx-auto w-full max-w-[1200px] flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-2">
          <span className="text-xs sm:text-sm font-semibold text-[#1A1613]">
            Empório Minas Delivery
          </span>
          <DeliveryModeToggle variant="compact" />
        </div>
      </div>
    </>
  );
};

export default Header;
