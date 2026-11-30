import {
  LayoutDashboard, Package, ShoppingCart, Users, Tag, Coins,
  BarChart3, Settings, LogOut, Megaphone, ChevronDown, Layers, BarChart,
  Store, CreditCard, Truck, Mail, Globe,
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

const menuItems = [
  { title: "Dashboard", url: "/painel/admin/dashboard", icon: LayoutDashboard },
  { title: "Pedidos", url: "/painel/admin/pedidos", icon: ShoppingCart },
  { title: "Clientes", url: "/painel/admin/clientes", icon: Users },
  { title: "Cupons", url: "/painel/admin/cupons", icon: Tag },
  { title: "Uai Coin", url: "/painel/admin/uai-coin", icon: Coins },
  { title: "Marketing", url: "/painel/admin/marketing", icon: Megaphone },
  { title: "Emails", url: "/painel/admin/emails", icon: Mail },
  { title: "Relatórios", url: "/painel/admin/relatorios", icon: BarChart3 },
  { title: "Configurações", url: "/painel/admin/configuracoes", icon: Settings },
];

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
  { title: "Configurações do Delivery", url: "/painel/admin/entregas/delivery" },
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

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Dashboard first */}
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <NavLink to="/painel/admin/dashboard" className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    {!collapsed && <span>Dashboard</span>}
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Produtos with submenu */}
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

              {/* Páginas do Site with submenu */}
              <Collapsible defaultOpen={isPagesSection} className="group/collapsible-pages">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isPagesSection ? "bg-accent/10 text-accent font-medium" : ""}`}>
                      <Globe className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">Páginas do Site</span>
                          <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible-pages:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {pagesSubItems.map((item) => (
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

              {/* Marketplaces with submenu */}
              <Collapsible defaultOpen={isMarketplacesSection} className="group/collapsible-mp">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isMarketplacesSection ? "bg-accent/10 text-accent font-medium" : ""}`}>
                      <Store className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">Marketplaces</span>
                          <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible-mp:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {marketplaceSubItems.map((item) => (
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

              {/* Pagamentos with submenu */}
              <Collapsible defaultOpen={isPaymentsSection} className="group/collapsible-pay">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isPaymentsSection ? "bg-accent/10 text-accent font-medium" : ""}`}>
                      <CreditCard className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">Pagamentos</span>
                          <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible-pay:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {paymentSubItems.map((item) => (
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

              {/* Entregas with submenu */}
              <Collapsible defaultOpen={isShippingSection} className="group/collapsible-ship">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton className={`hover:bg-muted/50 cursor-pointer ${isShippingSection ? "bg-accent/10 text-accent font-medium" : ""}`}>
                      <Truck className="mr-2 h-4 w-4" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 text-left">Entregas</span>
                          <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible-ship:rotate-180" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {!collapsed && (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {shippingSubItems.map((item) => (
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

              {/* Rest of menu items (skip Dashboard and Produtos) */}
              {menuItems.slice(1).map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} className="hover:bg-muted/50" activeClassName="bg-accent/10 text-accent font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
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
