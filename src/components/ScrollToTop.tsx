// Volta ao topo em toda troca de rota da vitrine.
//
// Causa do defeito relatado (30/11/2026): o React Router não
// restaura o scroll sozinho. Quem vinha da página inicial rolada
// (cardápio lá embaixo) e navegava para /carrinho continuava com
// a mesma posição de scroll e caía no rodapé do carrinho. Este
// componente, montado uma vez dentro do BrowserRouter, resolve
// na causa, para todas as rotas, em vez de um paliativo por botão.
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const ScrollToTop = () => {
  const { pathname, search } = useLocation();

  // Não deixa o navegador restaurar a posição antiga de scroll
  // ao voltar/avançar no histórico da vitrine.
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
};

export default ScrollToTop;
