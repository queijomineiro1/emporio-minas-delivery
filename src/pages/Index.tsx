import { useState } from "react";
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
import { useCart } from "@/contexts/CartContext";

const Index = () => {
  const { cartCount, cartBounce } = useCart();
  // Categoria selecionada no cardápio, compartilhada entre os cards
  // de categorias e a lista de produtos (tudo na mesma página).
  const [selectedCategory, setSelectedCategory] = useState("todas");

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1A1613]">
      <PageSEO
        title="Início"
        description="Empório Minas — Queijos artesanais da Serra da Canastra, doces tradicionais, cachaças de alambique e o melhor de Minas Gerais entregue na sua mesa em Brasília."
      />

      {/* 1. Official Black Premium Header (mínimo, estilo delivery) */}
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main>
        {/* 2. Responsive Hero Section (ANEXO 02 Desktop / ANEXO 03 Mobile) */}
        <HeroSection />

        {/* 3. Categories: Descubra nossos sabores (filtra o cardápio) */}
        <CategoriesSection
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* 4. Cardápio do delivery: produtos agrupados por categoria */}
        <ProductGrid
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* 5. Institutional & Story: Minas não é só um lugar. É um sabor. */}
        <StorySection />

        {/* 6. Benefits & Security Bar (4 pillars) */}
        <TrustSection />

        {/* 6.1. New Arrivals: Novidades do Empório */}
        <NewArrivalsSection />

        {/* 7. Testimonials & Affective Polaroid: Quem experimenta, recomenda. */}
        <SocialProofSection />
      </main>

      {/* 8. Official Black Espresso Footer */}
      <Footer />
    </div>
  );
};

export default Index;
