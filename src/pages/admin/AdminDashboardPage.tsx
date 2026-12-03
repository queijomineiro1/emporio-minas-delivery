// Dashboard — Visão Geral do delivery, no formato da tela inicial do
// painel lojista observado: Visão Geral, Resumo do Dia, Atalhos,
// Últimos Pedidos e Produtos com Estoque Baixo. Tudo com dados reais
// da lista unificada de pedidos (delivery + loja).
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart3, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getOrders, getCustomers } from "@/services/adminService";
import { loadDeliveryOrders } from "@/lib/deliveryOrder";
import {
  avgPrepTime, monthOrders, overviewStats, todayOrders, unifyOrders,
  type UnifiedOrder,
} from "@/lib/adminOrders";
import { formatBRL } from "@/config/delivery";

type HeaderPeriod = "all" | "today" | "7d" | "30d";
const HEADER_PERIODS: Array<{ value: HeaderPeriod; label: string }> = [
  { value: "all", label: "Total" },
  { value: "today", label: "Dia" },
  { value: "7d", label: "Semana" },
  { value: "30d", label: "Mês" },
];

function inHeaderPeriod(iso: string, period: HeaderPeriod): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const now = Date.now();
  if (period === "today") return t >= new Date(new Date().toDateString()).getTime();
  if (period === "7d") return t >= now - 7 * 24 * 60 * 60 * 1000;
  if (period === "30d") return t >= now - 30 * 24 * 60 * 60 * 1000;
  return true;
}

// Fluxo de status do painel lojista observado ao vivo em 03/12/2026.
// "Entregue & Pendente" e "Entregue & Pago" aparecem como "Entregue".
const statusCls: Record<string, string> = {
  "Aceito": "bg-emerald-100 text-emerald-800",
  "Preparando": "bg-amber-100 text-amber-800",
  "Pronto": "bg-emerald-100 text-emerald-800",
  "Saiu P/ Entrega": "bg-sky-100 text-sky-800",
  "Entregue": "bg-emerald-100 text-emerald-800",
  "Entregue & Pendente": "bg-amber-100 text-amber-800",
  "Entregue & Pago": "bg-emerald-100 text-emerald-800",
  "Cancelado": "bg-red-100 text-red-800",
  "Excluído": "bg-zinc-100 text-zinc-600",
};

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [headerPeriod, setHeaderPeriod] = useState<HeaderPeriod>("all");
  const [orders, setOrders] = useState<UnifiedOrder[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);

  useEffect(() => {
    const delivery = loadDeliveryOrders();
    Promise.all([getOrders(), getCustomers()]).then(([ordersRes, customersRes]) => {
      const profileNames: Record<string, string> = {};
      (customersRes.data || []).forEach((c: any) => {
        profileNames[c.id] = c.full_name || c.email || "Cliente da loja";
      });
      setOrders(unifyOrders(delivery, ordersRes.data || [], profileNames));
    });
    supabase.from("products").select("*").lt("stock", 15).order("stock").limit(5)
      .then(({ data }) => setLowStock(data || []));
  }, []);

  const filtered = useMemo(
    () => orders.filter((o) => inHeaderPeriod(o.createdAt, headerPeriod)),
    [orders, headerPeriod]
  );
  const overview = useMemo(() => overviewStats(filtered), [filtered]);
  const today = useMemo(() => todayOrders(orders), [orders]);
  const todayStats = useMemo(() => overviewStats(today), [today]);
  const month = useMemo(() => monthOrders(orders), [orders]);
  const todayPrep = useMemo(() => avgPrepTime(today), [today]);
  const monthPrep = useMemo(() => avgPrepTime(month), [month]);
  const recent = useMemo(() => filtered.slice(0, 5), [filtered]);

  const todayLabel = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-serif font-bold">Visão Geral</h2>
          <p className="text-sm text-muted-foreground">{todayLabel}</p>
        </div>
        <div className="flex rounded-full border bg-white overflow-hidden self-start">
          {HEADER_PERIODS.map((p) => (
            <Button
              key={p.value}
              size="sm"
              onClick={() => setHeaderPeriod(p.value)}
              className={
                headerPeriod === p.value
                  ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white"
                  : "rounded-full bg-transparent text-foreground hover:bg-[#FAF7F2] shadow-none"
              }
            >
              {p.label}
            </Button>
          ))}
        </div>
      </div>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Visão geral</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Total de pedidos</p><p className="text-2xl font-bold">{overview.total}</p><p className="text-xs text-muted-foreground">Ticket médio {formatBRL(overview.avgTicket)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Pedidos realizados</p><p className="text-2xl font-bold text-emerald-600">{overview.completed}</p><p className="text-xs text-muted-foreground">Entregues no período</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Pedidos cancelados</p><p className="text-2xl font-bold text-red-600">{overview.cancelled}</p><p className="text-xs text-muted-foreground">Cancelados ou excluídos</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Valor total</p><p className="text-2xl font-bold">{formatBRL(overview.revenue)}</p><p className="text-xs text-muted-foreground">{filtered.length} pedido{filtered.length === 1 ? "" : "s"} no período</p></CardContent></Card>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resumo do dia</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Pedidos realizados hoje</p><p className="text-2xl font-bold">{todayStats.completed}</p><p className="text-xs text-muted-foreground">{today.length} pedido{today.length === 1 ? "" : "s"} hoje no total</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Receita de hoje</p><p className="text-2xl font-bold">{formatBRL(todayStats.revenue)}</p><p className="text-xs text-muted-foreground">Só pedidos não cancelados</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tempo médio</p><p className="text-2xl font-bold">{todayPrep !== null ? `${todayPrep} min` : "—"}</p><p className="text-xs text-muted-foreground">Da atribuição à conclusão</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tempo médio no mês</p><p className="text-2xl font-bold">{monthPrep !== null ? `${monthPrep} min` : "—"}</p><p className="text-xs text-muted-foreground">{monthPrep === null ? "Nenhum tempo registrado no período." : "Média dos tempos de preparo registrados"}</p></CardContent></Card>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Atalhos</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="cursor-pointer hover:border-[#C98D1B]" onClick={() => navigate("/painel/admin/pedidos")}>
            <CardContent className="p-4 flex items-center gap-3">
              <ShoppingCart className="h-5 w-5 text-[#C98D1B]" />
              <div>
                <p className="font-semibold text-[#C98D1B]">Ver Pedidos</p>
                <p className="text-xs text-muted-foreground">Gerenciar pedidos, mudar status e acompanhar a entrega.</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-[#C98D1B]" onClick={() => navigate("/painel/admin/relatorios")}>
            <CardContent className="p-4 flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-[#C98D1B]" />
              <div>
                <p className="font-semibold text-[#C98D1B]">Análise &amp; Insights</p>
                <p className="text-xs text-muted-foreground">Relatórios, gráficos e destaques do período.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              Últimos Pedidos
              <Button variant="link" size="sm" onClick={() => navigate("/painel/admin/pedidos")}>Ver todos</Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recent.length === 0 && <p className="text-sm text-muted-foreground">Nenhum pedido no período.</p>}
            {recent.map((o) => (
              <button
                key={o.key}
                type="button"
                onClick={() => navigate("/painel/admin/pedidos")}
                className="w-full flex items-center justify-between text-sm hover:bg-muted/50 rounded-md px-2 py-1.5 text-left"
              >
                <span className="font-mono font-medium">{o.code}</span>
                <span className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusCls[o.status] || "bg-muted text-muted-foreground"}`}>{o.status}</span>
                  <span className="font-medium">{formatBRL(o.total)}</span>
                </span>
              </button>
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
      <p className="text-xs text-muted-foreground">
        Os pedidos do delivery são os salvos neste navegador; em outro
        aparelho, os números do delivery podem diferir.
      </p>
    </div>
  );
}
