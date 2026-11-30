import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import PageSEO from "@/components/PageSEO";

const NotFound = () => {
  const location = useLocation();
  const { cartCount, cartBounce } = useCart();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col">
      <PageSEO title="Página não encontrada" description="A página que você procura não existe. Volte para a loja e descubra os sabores de Minas." />
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <div className="text-center max-w-md">
          <p className="text-6xl mb-4">🧀</p>
          <h1 className="text-4xl font-bold text-foreground font-serif-display mb-3">
            Ué, cadê a página?
          </h1>
          <p className="text-muted-foreground font-sans-body mb-8">
            Parece que esse queijo ainda não maturou… A página que você procura não foi encontrada.
          </p>
          <Link
            to="/loja"
            className="inline-block px-8 py-3.5 bg-primary text-primary-foreground font-semibold rounded-full hover:bg-wood-light transition-colors font-sans-body text-sm"
          >
            Voltar para a Loja
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default NotFound;
