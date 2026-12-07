// Página inicial do delivery: cartão da loja -> aviso de corte ->
// região e escolha da loja de retirada -> hero (vídeo) ->
// cardápio com o painel "Seu Pedido" fixo à direita no desktop.
// "Descubra nossos sabores" e o banner "Tem mais que queijo, tem
// história" começam ocultos e voltam pelo painel (aba Vitrine das
// Definições). A faixa de confiança fica logo abaixo de "Quem
// experimenta recomenda". O pop-up de ofertas abre sozinho na
// primeira visita da sessão.
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import PageSEO from "@/components/PageSEO";
import CategoriesSection from "@/components/CategoriesSection";
import ProductGrid from "@/components/ProductGrid";
import StorySection from "@/components/StorySection";
import TrustSection from "@/components/TrustSection";
import NewArrivalsSection from "@/components/NewArrivalsSection";
import SocialProofSection from "@/components/SocialProofSection";
import Footer from "@/components/Footer";
import StoreCard from "@/components/StoreCard";
import OffersPopup from "@/components/OffersPopup";
import DeliverySideCart from "@/components/DeliverySideCart";
import DeliveryLoadingScreen from "@/components/DeliveryLoadingScreen";
import CutoffNotice from "@/components/delivery/CutoffNotice";
import MobileCartButton from "@/components/delivery/MobileCartButton";
import RegionSelector from "@/components/delivery/RegionSelector";
import PickupStoreSelector from "@/components/delivery/PickupStoreSelector";
import ProductDetailModal from "@/components/delivery/ProductDetailModal";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import { useProducts } from "@/hooks/useProducts";
import { getOfferProducts } from "@/lib/offers";
import type { Product } from "@/types";

const Index = () => {
  const { cartCount, cartBounce } = useCart();
  const { settings, mode } = useDelivery();
  // Categoria selecionada no cardápio, compartilhada entre os cards
  // de categorias e a lista de produtos (tudo na mesma página).
  const [selectedCategory, setSelectedCategory] = useState("todas");
  // Produto escolhido no pop-up de ofertas (abre o modal de detalhe).
  const [offerProduct, setOfferProduct] = useState<Product | null>(null);
  const { data: allProductsData, isLoading: productsLoading } = useProducts({ perPage: 100 });
  // Tempo mínimo da tela de carregamento (Definições > Vitrine):
  // a tela fica visível por pelo menos esse tempo, mesmo que os
  // produtos carreguem mais rápido.
  const [minLoadingElapsed, setMinLoadingElapsed] = useState(false);
  useEffect(() => {
    const ms = Math.min(5, Math.max(0, settings.loadingMinSeconds ?? 2)) * 1000;
    const t = setTimeout(() => setMinLoadingElapsed(true), ms);
    return () => clearTimeout(t);
  }, []);
  const offers = useMemo(
    () => getOfferProducts(allProductsData?.data ?? []),
    [allProductsData],
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1613]">
      <PageSEO
        title="Início"
        description="Empório Minas — Queijos artesanais da Serra da Canastra, doces tradicionais, cachaças de alambique e o melhor de Minas Gerais entregue na sua mesa em Brasília."
      />

      {/* 1. Official Black Premium Header (mínimo, estilo delivery) */}
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main>
        {/* 2. Cartão da loja logo abaixo do seletor
            Entrega/Retirada do cabeçalho. O respiro compensa a
            margem negativa do cartão, pensada para sobrepor o
            hero quando ele vinha antes. */}
        <div className="pt-10 md:pt-12">
          <StoreCard />
        </div>

        {/* 2.1. Aviso vermelho de corte do lote (pedidos até as 12h
            entram no lote do dia; depois, só na manhã seguinte).
            Editável no painel (Definições > Opções de Entrega). */}
        <CutoffNotice />

        {/* 2.2. "Onde você está?" (versão leve, 04/12/2026): campo
            opcional de região, sem travar a vitrine. Fica acima do
            hero para a escolha aparecer sem rolar a página. Ajuda a
            pré-selecionar a loja mais perto e a preencher o
            endereço no checkout. Editável no painel
            (Definições > Lojas). */}
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 mt-4">
          <RegionSelector />
        </div>

        {/* 2.3. Escolha da loja de retirada, quando o modo é
            Retirada: as 3 lojas ativas como cartões, também acima
            do hero e da dobra. */}
        {mode === "retirada" && (
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 mt-4">
            <PickupStoreSelector />
          </div>
        )}

        {/* 2.4. Hero (vídeo), depois da escolha de região/loja. */}
        <div className="mt-6">
          <HeroSection />
        </div>

        {/* 3. Categories: Descubra nossos sabores (filtra o cardápio).
            Oculto por padrão; volta na aba Vitrine das Definições. */}
        {settings.showCategoriesSection && (
          <CategoriesSection
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
          />
        )}

        {/* 4. Cardápio do delivery + painel "Seu Pedido" à direita
            no desktop (produtos agrupados por categoria). O flex
            usa o alinhamento padrão (stretch) para o painel ter a
            altura da coluna do cardápio e o sticky funcionar: com
            items-start o painel só tinha a própria altura e subia
            junto com a rolagem. */}
        <div className="mx-auto w-full max-w-[1200px] lg:flex lg:gap-8">
          <div className="flex-1 min-w-0">
            <ProductGrid
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
            />
          </div>
          <DeliverySideCart />
        </div>

        {/* 5. Institutional & Story: Minas não é só um lugar. É um sabor.
            Oculto por padrão; volta na aba Vitrine das Definições. */}
        {settings.showStorySection && <StorySection />}

        {/* 7. Testimonials & Affective Polaroid: Quem experimenta, recomenda. */}
        <SocialProofSection />

        {/* 6. Benefits & Security Bar (4 pillars), agora logo abaixo
            de "Quem experimenta recomenda" */}
        <TrustSection />

        {/* 6.1. New Arrivals: Novidades do Empório */}
        <NewArrivalsSection />
      </main>

      {/* 8. Official Black Espresso Footer */}
      <Footer />

      {/* Respiro no fim da página para o botão fixo do carrinho
          não tapar o rodapé no mobile. */}
      <div className="h-24 bg-[#0c0c0c] md:hidden" aria-hidden="true" />

      {/* Carrinho fixo no rodapé, centralizado e só no mobile. */}
      <MobileCartButton cartCount={cartCount} cartBounce={cartBounce} />

      {/* Pop-up de ofertas (primeira visita da sessão) */}
      <OffersPopup offers={offers} onSelect={setOfferProduct} />

      {/* Tela de loading mineira: cobre a vitrine enquanto os
          produtos carregam (mesma consulta do cardápio) e por pelo
          menos o tempo mínimo configurado em Definições > Vitrine. */}
      {((productsLoading && !allProductsData) || !minLoadingElapsed) && <DeliveryLoadingScreen />}
      <ProductDetailModal
        product={offerProduct}
        open={!!offerProduct}
        onOpenChange={(open) => {
          if (!open) setOfferProduct(null);
        }}
      />
    </div>
  );
};

export default Index;
