import { useEffect, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { supabase } from "@/integrations/supabase/client";
import { checkIsAdmin } from "@/services/adminService";
import logoEmporio from "@/assets/logo-emporio.png";

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/painel/admin", { replace: true });
        return;
      }
      const isAdmin = await checkIsAdmin(session.user.id);
      if (!isAdmin) {
        navigate("/painel/admin", { replace: true });
        return;
      }
      setReady(true);
    };
    check();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) navigate("/painel/admin", { replace: true });
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes("dashboard")) return "Dashboard";
    if (path.includes("paginas/nossa-historia")) return "Página Nossa História";
    if (path.includes("marketplaces/links")) return "Links de Produtos";
    if (path.includes("marketplaces/cupons")) return "Cupons de Afiliado";
    if (path.includes("marketplaces/cliques")) return "Relatórios de Cliques";
    if (path.includes("pagamentos/metodos")) return "Métodos de Pagamento";
    if (path.includes("pagamentos/mercado-pago")) return "Mercado Pago";
    if (path.includes("pagamentos/transacoes")) return "Transações";
    if (path.includes("entregas/metodos")) return "Métodos de Entrega";
    if (path.includes("entregas/melhor-envio")) return "Melhor Envio";
    if (path.includes("definicoes")) return "Definições";
    if (path.includes("entregas/delivery")) return "Definições";
    if (path.includes("entregas/regras")) return "Faixas e Regras";
    if (path.includes("produtos/categorias")) return "Categorias";
    if (path.includes("produtos/estoque")) return "Estoque";
    if (path.includes("produtos")) return "Produtos";
    if (path.includes("pedidos")) return "Pedidos";
    if (path.includes("clientes")) return "Clientes";
    if (path.includes("cupons")) return "Cupons";
    if (path.includes("uai-coin")) return "Uai Coin";
    if (path.includes("marketing")) return "Marketing";
    if (path.includes("emails")) return "Emails";
    if (path.includes("relatorios")) return "Relatórios";
    if (path.includes("configuracoes")) return "Configurações";
    return "Painel Admin";
  };

  if (!ready) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-muted">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center gap-3 border-b border-border/50 bg-card px-4 sticky top-0 z-30">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <img src={logoEmporio} alt="" className="h-7 object-contain" />
              <span className="text-sm font-medium text-muted-foreground">/</span>
              <h1 className="text-sm font-semibold">{getPageTitle()}</h1>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
