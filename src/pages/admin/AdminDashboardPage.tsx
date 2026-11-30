import { useEffect, useState } from "react";
import { Package, ShoppingCart, DollarSign, AlertTriangle, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDashboardStats, getOrders } from "@/services/adminService";
import { supabase } from "@/integrations/supabase/client";
import type { DashboardStats } from "@/types";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);

  useEffect(() => {
    getDashboardStats().then((r) => r.data && setStats(r.data));
    getOrders().then((r) => setRecentOrders((r.data || []).slice(0, 5)));
    supabase.from("products").select("*").lt("stock", 15).order("stock").limit(5)
      .then(({ data }) => setLowStock(data || []));
  }, []);

  const statCards = stats ? [
    { label: "Produtos", value: stats.total_products, icon: Package, color: "text-accent", bg: "bg-accent/10" },
    { label: "Pedidos", value: stats.total_orders, icon: ShoppingCart, color: "text-secondary", bg: "bg-secondary/10" },
    { label: "Faturamento", value: `R$ ${stats.total_revenue.toFixed(2).replace(".", ",")}`, icon: DollarSign, color: "text-accent", bg: "bg-accent/10" },
    { label: "Estoque Baixo", value: stats.low_stock_count, icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
    { label: "Pendentes", value: stats.pending_orders, icon: Clock, color: "text-secondary", bg: "bg-secondary/10" },
  ] : [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-serif font-bold">Resumo da Loja</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`p-2 rounded-lg ${s.bg}`}><s.icon className={`h-5 w-5 ${s.color}`} /></div>
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-bold">{s.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Últimos Pedidos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {recentOrders.length === 0 && <p className="text-sm text-muted-foreground">Nenhum pedido ainda.</p>}
            {recentOrders.map((o: any) => (
              <div key={o.id} className="flex items-center justify-between text-sm">
                <span className="font-medium">{o.order_number}</span>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.status} />
                  <span className="font-medium">R$ {Number(o.total).toFixed(2).replace(".", ",")}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Produtos com Estoque Baixo</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {lowStock.length === 0 && <p className="text-sm text-muted-foreground">Nenhum produto com estoque baixo.</p>}
            {lowStock.map((p: any) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.name}</span>
                <span className={`font-medium ${p.stock < 10 ? "text-destructive" : "text-secondary"}`}>{p.stock} un.</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    pending: { label: "Pendente", cls: "bg-secondary/20 text-secondary" },
    confirmed: { label: "Confirmado", cls: "bg-accent/20 text-accent" },
    preparing: { label: "Preparando", cls: "bg-secondary/20 text-secondary" },
    shipped: { label: "Enviado", cls: "bg-accent/20 text-accent" },
    delivered: { label: "Entregue", cls: "bg-accent/20 text-accent" },
    cancelled: { label: "Cancelado", cls: "bg-destructive/20 text-destructive" },
  };
  const s = map[status] || { label: status, cls: "bg-muted text-muted-foreground" };
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span>;
}
