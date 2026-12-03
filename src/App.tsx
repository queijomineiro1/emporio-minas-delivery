import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "@/contexts/CartContext";
import { DeliveryProvider } from "@/contexts/DeliveryContext";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import ProductDetail from "./pages/ProductDetail";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import DeliveryCheckoutPage from "./pages/DeliveryCheckoutPage";
import DeliverySuccessPage from "./pages/DeliverySuccessPage";
import CheckoutSuccessPage from "./pages/CheckoutSuccessPage";
import ShopPage from "./pages/ShopPage";
import AccountLayout from "./pages/account/AccountLayout";
import PainelPage from "./pages/account/PainelPage";
import PedidosPage from "./pages/account/PedidosPage";
import EnderecosPage from "./pages/account/EnderecosPage";
import DetalhesContaPage from "./pages/account/DetalhesContaPage";
import UaiCoinPage from "./pages/account/UaiCoinPage";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import SobrePage from "./pages/SobrePage";
import PoliticaTrocaPage from "./pages/PoliticaTrocaPage";
import TermosPage from "./pages/TermosPage";
import ContatoPage from "./pages/ContatoPage";
import CookieBanner from "@/components/CookieBanner";

// Admin
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import AdminCategoriesPage from "./pages/admin/AdminCategoriesPage";
import AdminStockPage from "./pages/admin/AdminStockPage";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminKDSPage from "./pages/admin/AdminKDSPage";
import AdminCustomersPage from "./pages/admin/AdminCustomersPage";
import AdminCouponsPage from "./pages/admin/AdminCouponsPage";
import AdminUaiCoinPage from "./pages/admin/AdminUaiCoinPage";
import AdminMarketingPage from "./pages/admin/AdminMarketingPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";
import AdminMarketplaceLinksPage from "./pages/admin/AdminMarketplaceLinksPage";
import AdminMarketplaceCouponsPage from "./pages/admin/AdminMarketplaceCouponsPage";
import AdminMarketplaceClicksPage from "./pages/admin/AdminMarketplaceClicksPage";
import AdminPaymentMethodsPage from "./pages/admin/AdminPaymentMethodsPage";
import AdminMercadoPagoPage from "./pages/admin/AdminMercadoPagoPage";
import AdminTransactionsPage from "./pages/admin/AdminTransactionsPage";
import AdminShippingMethodsPage from "./pages/admin/AdminShippingMethodsPage";
import AdminMelhorEnvioPage from "./pages/admin/AdminMelhorEnvioPage";
import AdminShippingRulesPage from "./pages/admin/AdminShippingRulesPage";
import AdminDeliverySettingsPage from "./pages/admin/AdminDeliverySettingsPage";
import AdminDefinitionsPage from "./pages/admin/AdminDefinitionsPage";
import AdminEmailsPage from "./pages/admin/AdminEmailsPage";
import AdminEmailTemplateEditPage from "./pages/admin/AdminEmailTemplateEditPage";
import AdminNossaHistoriaPage from "./pages/admin/AdminNossaHistoriaPage";

import ErrorBoundary from "@/components/ErrorBoundary";
import ScrollToTop from "@/components/ScrollToTop";

const queryClient = new QueryClient();

// Capture referral code from URL on first load
if (typeof window !== "undefined") {
  const ref = new URLSearchParams(window.location.search).get("ref");
  if (ref) localStorage.setItem("referral_code", ref);
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <ScrollToTop />
          <AuthProvider>
          <DeliveryProvider>
          <CartProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/produto/:slug" element={<ProductDetail />} />
            <Route path="/carrinho" element={<CartPage />} />
            <Route path="/delivery/checkout" element={<DeliveryCheckoutPage />} />
            <Route path="/delivery/sucesso" element={<DeliverySuccessPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/checkout/sucesso" element={<CheckoutSuccessPage />} />
            <Route path="/loja" element={<ShopPage />} />
            <Route path="/entrar" element={<LoginPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/sobre" element={<SobrePage />} />
            <Route path="/politica-troca" element={<PoliticaTrocaPage />} />
            <Route path="/termos" element={<TermosPage />} />
            <Route path="/contato" element={<ContatoPage />} />
            <Route path="/minha-conta" element={<AccountLayout />}>
              <Route index element={<PainelPage />} />
              <Route path="pedidos" element={<PedidosPage />} />
              <Route path="enderecos" element={<EnderecosPage />} />
              <Route path="detalhes" element={<DetalhesContaPage />} />
              <Route path="uai-coin" element={<UaiCoinPage />} />
            </Route>
            {/* Admin Panel */}
            <Route path="/painel/admin" element={<AdminLoginPage />} />
            <Route path="/painel/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="produtos" element={<AdminProductsPage />} />
              <Route path="produtos/categorias" element={<AdminCategoriesPage />} />
              <Route path="produtos/estoque" element={<AdminStockPage />} />
              <Route path="pedidos" element={<AdminOrdersPage />} />
              <Route path="definicoes" element={<AdminDefinitionsPage />} />
              <Route path="kds" element={<AdminKDSPage />} />
              <Route path="clientes" element={<AdminCustomersPage />} />
              <Route path="cupons" element={<AdminCouponsPage />} />
              <Route path="uai-coin" element={<AdminUaiCoinPage />} />
              <Route path="marketing" element={<AdminMarketingPage />} />
              <Route path="paginas/nossa-historia" element={<AdminNossaHistoriaPage />} />
              <Route path="emails" element={<AdminEmailsPage />} />
              <Route path="emails/:type" element={<AdminEmailTemplateEditPage />} />
              <Route path="relatorios" element={<AdminReportsPage />} />
              <Route path="configuracoes" element={<AdminSettingsPage />} />
              <Route path="marketplaces/links" element={<AdminMarketplaceLinksPage />} />
              <Route path="marketplaces/cupons" element={<AdminMarketplaceCouponsPage />} />
              <Route path="marketplaces/cliques" element={<AdminMarketplaceClicksPage />} />
              <Route path="pagamentos/metodos" element={<AdminPaymentMethodsPage />} />
              <Route path="pagamentos/mercado-pago" element={<AdminMercadoPagoPage />} />
              <Route path="pagamentos/transacoes" element={<AdminTransactionsPage />} />
              <Route path="entregas/metodos" element={<AdminShippingMethodsPage />} />
              <Route path="entregas/melhor-envio" element={<AdminMelhorEnvioPage />} />
              <Route path="entregas/regras" element={<AdminShippingRulesPage />} />
              <Route path="entregas/delivery" element={<AdminDeliverySettingsPage />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <CookieBanner />
        </CartProvider>
        </DeliveryProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
