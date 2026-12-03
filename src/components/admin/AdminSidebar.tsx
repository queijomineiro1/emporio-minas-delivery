import {
  LayoutDashboard, Package, ShoppingCart, Users, Tag, Coins,
  BarChart3, Settings, LogOut, Megaphone, ChevronDown,
  Store, CreditCard, Truck, Mail, Globe, LayoutGrid,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { NavLink } from "@/components/NavLink";
import { supabase } from "@/integrations/supabase/client";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel,
  SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarFooter, useSidebar, SidebarMenuSub, SidebarMenuSubItem, SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Menu do dia a dia do delivery primeiro (Pedidos, Produtos, Cupons,
// Clientes, Entregas, Pagamentos, Relatórios); as seções do e-commerce
// herdado ficam por último, sem nenhuma seção nova no menu.
const productSubItems = [
  { title: "Todos os produtos", url: "/painel/admin/produtos" },
  { title: "Categorias", url: "/painel/admin/produtos/categorias" },
  { title: "Estoque", url: "/painel/admin/produtos/estoque" },
];

const pagesSubItems = [
  { title: "Nossa História", url: "/painel/admin/paginas/nossa-historia" },
];

const marketplaceSubItems = [
  { title: "Links de Produtos", url: "/painel/admin/marketplaces/links" },
  { title: "Cupons de Afiliado", url: "/painel/admin/marketplaces/cupons" },
  { title: "Relatórios de Cliques", url: "/painel/admin/marketplaces/cliques" },
];

const paymentSubItems = [
  { title: "Métodos de Pagamento", url: "/painel/admin/pagamentos/metodos" },
  { title: "Mercado Pago", url: "/painel/admin/pagamentos/mercado-pago" },
  { title: "Transações", url: "/painel/admin/pagamentos/transacoes" },
];

const shippingSubItems = [
  { title: "Métodos de Entrega", url: "/painel/admin/entregas/metodos" },
  { title: "Melhor Envio", url: "/painel/admin/entregas/melhor-envio" },
  { title: "Faixas e Regras", url: "/painel/admin/entregas/regras" },
];

type SimpleItem = { title: string; url: string; icon: React.ElementType };

const primaryItems: SimpleItem[] = [
  { title: "Pedidos", url: "/painel/admin/pedidos", icon: ShoppingCart },
  { title: "KDS", url: "/painel/admin/kds", icon: LayoutGrid },
  { title: "Cupons", url: "/painel/admin/cupons", icon: Tag },
  { title: "Clientes", url: "/painel/admin/clientes", icon: Users },
  { title: "Relatórios", url: "/painel/admin/relatorios", icon: BarChart3 },
  { title: "Configurações", url: "/painel/admin/configuracoes", icon: Settings },
];

const secondaryItems: SimpleItem[] = [
  { title: "Uai Coin", url: "/painel/admin/uai-coin", icon: Coins },
  { title: "Marketing", url: "/painel/admin/marketing", icon: Megaphone },
  { title: "Emails", url: "/painel/admin/emails", icon: Mail },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();
  const location = useLocation();
  const isProductsSection = location.pathname.startsWith("/painel/admin/produtos");
  const isPagesSection = location.pathname.startsWith("/painel/admin/paginas");
  const isMarketplacesSection = location.pathname.startsWith("/painel/admin/marketplaces");
  const isPaymentsSection = location.pathname.startsWith("/painel/admin/pagamentos");
  const isShippingSection = location.pathname.startsWith("/painel/admin/entregas");

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/painel/admin");
  };

  const renderSimpleItems = (items: SimpleItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <SidebarMenuItem key={item.title}>
          <SidebarMenuButton asChild>
            <NavLink to={item.url} className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
              <Icon className="mr-2 h-4 w-4" />
              {!collapsed && <span>{item.title}</span>}
            </NavLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  const renderSubmenu = (
    title: string,
    icon: React.ElementType,
    isActive: boolean,
    subItems: { title: string; url: string }[],
    groupClass: string,
  ) => {
    const Icon = icon;
    return (
      <Collapsible defaultOpen={isActive} className={`group/${groupClass}`}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isActive ? "bg-accent/10 text-accent font-medium" : ""}`}>
              <Icon className="mr-2 h-4 w-4" />
              {!collapsed && (
                <>
                  <span className="flex-1 text-left">{title}</span>
                  <ChevronDown className={`h-4 w-4 transition-transform group-data-[state=open]/${groupClass}:rotate-180`} />
                </>
              )}
            </SidebarMenuButton>
          </CollapsibleTrigger>
          {!collapsed && (
            <CollapsibleContent>
              <SidebarMenuSub>
                {subItems.map((item) => (
                  <SidebarMenuSubItem key={item.url}>
                    <SidebarMenuSubButton asChild isActive={location.pathname === item.url}>
                      <NavLink to={item.url} className="hover:bg-muted/50" activeClassName="text-accent font-medium">
                        {item.title}
                      </NavLink>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                ))}
              </SidebarMenuSub>
            </CollapsibleContent>
          )}
        </SidebarMenuItem>
      </Collapsible>
    );
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/painel/admin/dashboard" className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    {!collapsed && <span>Dashboard</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/painel/admin/definicoes" className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
                    <Settings className="mr-2 h-4 w-4" />
                    {!collapsed && <span>Definições</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {renderSimpleItems(primaryItems.slice(0, 2))}
              {renderSubmenu("Produtos", Package, isProductsSection, productSubItems, "collapsible")}
              {renderSimpleItems(primaryItems.slice(2, 4))}
              {renderSubmenu("Entregas", Truck, isShippingSection, shippingSubItems, "collapsible-ship")}
              {renderSubmenu("Pagamentos", CreditCard, isPaymentsSection, paymentSubItems, "collapsible-pay")}
              {renderSimpleItems(primaryItems.slice(4))}
            </SidebarMenu>
          </SidebarGroupContent>
          <SidebarGroupLabel>Loja (e-commerce)</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {renderSubmenu("Páginas do Site", Globe, isPagesSection, pagesSubItems, "collapsible-pages")}
              {renderSubmenu("Marketplaces", Store, isMarketplacesSection, marketplaceSubItems, "collapsible-mp")}
              {renderSimpleItems(secondaryItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2">
        <Button variant="ghost" className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-2" />
          {!collapsed && "Sair"}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
