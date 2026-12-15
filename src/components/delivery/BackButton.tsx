// Botão de voltar em todas as páginas do cliente (pedido da
// Nila): flutuante no canto superior esquerdo, logo abaixo do
// cabeçalho fixo. Essa posição evita cobrir ações do conteúdo
// durante a rolagem (como "EXPLORAR PRODUTOS" na home) e também
// fica longe do botão circular do carrinho no rodapé mobile.
// Volta de verdade no histórico quando o
// cliente navegou dentro do delivery; se a página foi aberta
// direto (link compartilhado, por exemplo), vai para um destino
// seguro daquela página. O painel administrativo fica de fora:
// é área interna, com navegação própria.
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

function fallbackPath(pathname: string): string {
  if (pathname === "/delivery/checkout" || pathname === "/checkout") {
    return "/carrinho";
  }
  return "/";
}

const BackButton = () => {
  const location = useLocation();
  const navigate = useNavigate();

  if (location.pathname.startsWith("/painel")) return null;

  const handleBack = () => {
    // A primeira entrada da sessão tem key "default" no
    // react-router: sem navegação interna anterior, voltar no
    // histórico sairia do delivery, então usa o destino seguro.
    if (location.key !== "default") {
      navigate(-1);
      return;
    }
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate(fallbackPath(location.pathname));
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Voltar para a página anterior"
      className="fixed left-3 top-[calc(env(safe-area-inset-top)+4.75rem)] z-40 inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D9CFC0] bg-white/95 px-3.5 text-sm font-bold text-[#1A1613] shadow-lg backdrop-blur transition-colors hover:bg-[#1A1613] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C98D1B] sm:left-4 md:left-6 md:top-24 md:px-4"
    >
      <ArrowLeft size={16} aria-hidden="true" />
      Voltar
    </button>
  );
};

export default BackButton;
