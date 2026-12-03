import {
  LayoutDashboard, Package, ShoppingCart, Users, Tag,
  BarChart3, Settings, LogOut, ChevronDown,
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

// Painel EXCLUSIVO do delivery: Dashboard, Definições, Pedidos,
// Produtos (com Categorias e Estoque), Cupons, Clientes e Relatórios.
// Sem KDS, sem a seção "Loja (e-commerce)" (Páginas do Site,
// Marketplaces, Uai Coin, Marketing, Emails, Configurações) e sem os
// submenus de Entregas e Pagamentos do e-commerce — o delivery usa
// Definições (Opções de Entrega e Formas de Pagamento, só Mercado
// Pago como status). Produtos e Categorias ficam porque o catálogo
// do delivery é o mesmo do Supabase e a vitrine lê dele.
const productSubItems = [
  { title: "Todos os produtos", url: "/painel/admin/produtos" },
  { title: "Categorias", url: "/painel/admin/produtos/categorias" },
  { title: "Estoque", url: "/painel/admin/produtos/estoque" },
];

type SimpleItem = { title: string; url: string; icon: React.ElementType };

const menuItems: SimpleItem[] = [
  { title: "Pedidos", url: "/painel/admin/pedidos", icon: ShoppingCart },
  { title: "Cupons", url: "/painel/admin/cupons", icon: Tag },
  { title: "Clientes", url: "/painel/admin/clientes", icon: Users },
  { title: "Relatórios", url: "/painel/admin/relatorios", icon: BarChart3 },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();
  const location = useLocation();
  const isProductsSection = location.pathname.startsWith("/painel/admin/produtos");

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

              {renderSimpleItems(menuItems.slice(0, 1))}
              <Collapsible defaultOpen={isProductsSection} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isProductsSection ? "bg-accent/10 text-accent font-medium" : ""}`}>
                      <Package className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">Produtos</span>
                          <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {productSubItems.map((item) => (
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
              {renderSimpleItems(menuItems.slice(1))}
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
