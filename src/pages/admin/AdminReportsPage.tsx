// Relatórios — estrutura replicada do painel lojista observado
// (print "Relatórios"): Visão Geral, Resumo do Dia, Atalhos,
// Relatórios Detalhados (Pedidos, Categorias, Produtos, Tempo de
// Entrega, Descontos e Cupons, Vendas), Gráficos e Destaques.
// Identidade Empório (dourado/creme/vermelho). Sem Histórico de
// Caixa, Movimentações de Caixa, Lançamentos Manuais, Entregadores,
// Funcionários, Parceiros e Fidelidade: fora do escopo do delivery
// (sem fechamento de caixa, por decisão do Cristiano). Tudo com
// dados reais da lista unificada de pedidos; onde não há dado,
// mostra "—" ou estado vazio, sem inventar número.
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Download, TrendingUp, TrendingDown, BarChart3, LineChart as LineChartIcon, Eye, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getOrders, getCustomers } from "@/services/adminService";
import { getCategories, getProducts } from "@/services/productsService";
import { loadDeliveryOrders } from "@/lib/deliveryOrder";
import {
  avgPrepTime, byCategory, byDay, byDayOfMonth, byMode, byMonth,
  byProduct, byStatus, deltaPercent, downloadCsv, inPeriod,
  monthOrders, overviewStats, previousPeriodRange, todayOrders,
  topConsumers, unifyOrders, type PeriodKey, type UnifiedOrder,
} from "@/lib/adminOrders";
import { formatBRL } from "@/config/delivery";

const DONUT_COLORS = ["#C98D1B", "#2E7D32", "#C91F26", "#0284C7", "#7C3AED", "#EA580C", "#78716C", "#0F766E"];
const MONTHS_PT = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type HeaderPeriod = "all" | "today" | "7d" | "30d";
const HEADER_PERIODS: Array<{ value: HeaderPeriod; label: string }> = [
  { value: "all", label: "Total" },
  { value: "today", label: "Dia" },
  { value: "7d", label: "Semana" },
  { value: "30d", label: "Mês" },
];

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">sem período anterior</span>;
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-emerald-600" : "text-red-600"}`}>
      <Icon className="h-3.5 w-3.5" />
      {up ? "+" : ""}{value.toFixed(1).replace(".", ",")}% vs período anterior
    </span>
  );
}

export default function AdminReportsPage() {
  const [headerPeriod, setHeaderPeriod] = useState<HeaderPeriod>("all");
  const [tab, setTab] = useState("pedidos");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [originFilter, setOriginFilter] = useState("all");
  const [chartMonth, setChartMonth] = useState(new Date().getMonth());
  const [orders, setOrders] = useState<UnifiedOrder[]>([]);
  const [productCategory, setProductCategory] = useState<Record<number, string>>({});
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [productCost, setProductCost] = useState<Record<string, number>>({});
  const [productPrice, setProductPrice] = useState<Record<string, { price: number; salePrice: number | null }>>({});

  useEffect(() => {
    const delivery = loadDeliveryOrders();
    Promise.all([
      getOrders(),
      getCustomers(),
      getProducts({ perPage: 100 }),
      getCategories(),
    ]).then(([ordersRes, customersRes, productsRes, categoriesRes]) => {
      const profileNames: Record<string, string> = {};
      (customersRes.data || []).forEach((c: any) => {
        profileNames[c.id] = c.full_name || c.email || "Cliente da loja";
      });
      const store = ordersRes.data || [];
      const unified = unifyOrders(delivery, store, profileNames);
      setOrders(unified);
      const catMap: Record<number, string> = {};
      const costMap: Record<string, number> = {};
      const priceMap: Record<string, { price: number; salePrice: number | null }> = {};
      (productsRes.data?.data || []).forEach((p: any) => {
        catMap[p.id] = p.category_id;
        if (typeof p.cost_price === "number" && p.cost_price > 0) costMap[p.name] = p.cost_price;
        priceMap[p.name] = {
          price: Number(p.price) || 0,
          salePrice: p.sale_price != null ? Number(p.sale_price) : null,
        };
      });
      setProductCategory(catMap);
      setProductCost(costMap);
      setProductPrice(priceMap);
      const names: Record<string, string> = {};
      (categoriesRes.data || []).forEach((c: any) => {
        names[c.slug] = c.name;
      });
      setCategoryNames(names);
      // Itens dos pedidos da loja: entram nas estatísticas por produto/categoria.
      const storeIds = store.map((o: any) => o.id);
      if (storeIds.length > 0) {
        supabase.from("order_items").select("*").in("order_id", storeIds).then(({ data }) => {
          if (!data || data.length === 0) return;
          setOrders((prev) =>
            prev.map((o) => {
              if (o.source !== "loja") return o;
              const items = (data as any[])
                .filter((i) => i.order_id === o.storeOrder.id)
                .map((i) => ({
                  name: i.product_name,
                  quantity: Number(i.quantity) || 0,
                  unitPrice: Number(i.unit_price) || 0,
                  totalPrice: Number(i.total_price) || 0,
                  productId: i.product_id,
                }));
              return items.length ? { ...o, items } : o;
            })
          );
        });
      }
    });
  }, []);

  const period: PeriodKey = headerPeriod === "all" ? "all" : headerPeriod;

  const effectivePeriod: PeriodKey =
    customStart || customEnd ? "custom" : period;
  const filtered = useMemo(
    () =>
      orders.filter(
        (o) =>
          inPeriod(o.createdAt, effectivePeriod, customStart, customEnd) &&
          (originFilter === "all" ||
            (originFilter === "catalogo" && o.source === "delivery") ||
            (originFilter === "loja" && o.source === "loja"))
      ),
    [orders, effectivePeriod, customStart, customEnd, originFilter]
  );

  const overview = useMemo(() => overviewStats(filtered), [filtered]);
  const today = useMemo(() => todayOrders(orders), [orders]);
  const todayStats = useMemo(() => overviewStats(today), [today]);
  const month = useMemo(() => monthOrders(orders), [orders]);
  const todayPrep = useMemo(() => avgPrepTime(today), [today]);
  const monthPrep = useMemo(() => avgPrepTime(month), [month]);

  const prevRange = useMemo(
    () => previousPeriodRange(effectivePeriod, customStart, customEnd),
    [effectivePeriod, customStart, customEnd]
  );
  const prevOrders = useMemo(() => {
    if (!prevRange) return [];
    return orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= prevRange.start && t < prevRange.end;
    });
  }, [orders, prevRange]);
  const prevStats = useMemo(() => overviewStats(prevOrders), [prevOrders]);
  const ordersDelta = useMemo(
    () => (prevRange ? deltaPercent(overview.total, prevStats.total) : null),
    [overview, prevStats, prevRange]
  );
  const revenueDelta = useMemo(
    () => (prevRange ? deltaPercent(overview.revenue, prevStats.revenue) : null),
    [overview, prevStats, prevRange]
  );

  const statusRows = useMemo(() => byStatus(filtered), [filtered]);
  const categoryRows = useMemo(
    () => byCategory(filtered, productCategory, categoryNames),
    [filtered, productCategory, categoryNames]
  );
  const productRows = useMemo(() => byProduct(filtered), [filtered]);
  const daySeries = useMemo(() => byDay(filtered), [filtered]);
  const monthSeries = useMemo(() => byMonth(orders, new Date().getFullYear()), [orders]);
  const dayOfMonthSeries = useMemo(
    () => byDayOfMonth(orders, chartMonth, new Date().getFullYear()),
    [orders, chartMonth]
  );
  const consumers = useMemo(() => topConsumers(filtered, 5), [filtered]);
  const topItems = useMemo(() => productRows.slice(0, 5), [productRows]);
  const modeRows = useMemo(() => byMode(filtered), [filtered]);
  const discountOrders = useMemo(
    () => filtered.filter((o) => o.discount > 0 || o.couponCode),
    [filtered]
  );
  const totalDiscount = useMemo(
    () => discountOrders.reduce((s, o) => s + o.discount, 0),
    [discountOrders]
  );

  const costRows = useMemo(() => {
    return productRows
      .map((r) => {
        const cost = productCost[r.name];
        const price = productPrice[r.name]?.salePrice ?? productPrice[r.name]?.price ?? r.avg;
        if (cost === undefined) return null;
        const margin = price - cost;
        return { ...r, cost, price, margin, marginPct: price > 0 ? (margin / price) * 100 : 0 };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.margin - a.margin);
  }, [productRows, productCost, productPrice]);

  const totalCost = useMemo(
    () =>
      filtered.reduce((sum, o) => {
        return (
          sum +
          o.items.reduce((s, i) => s + (productCost[i.name] || 0) * i.quantity, 0)
        );
      }, 0),
    [filtered, productCost]
  );
  const hasCostData = Object.keys(productCost).length > 0;

  const exportAll = () => {
    downloadCsv(
      "relatorio-pedidos.csv",
      ["Código", "Data", "Origem", "Cliente", "Modo", "Pagamento", "Status", "Total"],
      filtered.map((o) => [
        o.code,
        new Date(o.createdAt).toLocaleString("pt-BR"),
        o.origin,
        o.customerName,
        o.modeLabel,
        o.payment,
        o.status,
        o.total.toFixed(2).replace(".", ","),
      ])
    );
  };

  const todayLabel = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-serif font-bold">Relatórios</h2>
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

      {/* VISÃO GERAL */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Visão geral</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Total de pedidos</p><p className="text-2xl font-bold">{overview.total}</p><p className="text-xs text-muted-foreground">Ticket médio {formatBRL(overview.avgTicket)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Pedidos realizados</p><p className="text-2xl font-bold text-emerald-600">{overview.completed}</p><p className="text-xs text-muted-foreground">Finalizados no período</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Pedidos cancelados</p><p className="text-2xl font-bold text-red-600">{overview.cancelled}</p><p className="text-xs text-muted-foreground">Cancelados ou excluídos</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground uppercase">Valor total</p><p className="text-2xl font-bold">{formatBRL(overview.revenue)}</p><Delta value={revenueDelta} /></CardContent></Card>
        </div>
      </section>

      {/* RESUMO DO DIA */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resumo do dia</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Pedidos realizados hoje</p><p className="text-2xl font-bold">{todayStats.completed}</p><p className="text-xs text-muted-foreground">{today.length} pedido{today.length === 1 ? "" : "s"} hoje no total</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Receita de hoje</p><p className="text-2xl font-bold">{formatBRL(todayStats.revenue)}</p><p className="text-xs text-muted-foreground">Só pedidos não cancelados</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tempo médio</p><p className="text-2xl font-bold">{todayPrep !== null ? `${todayPrep} min` : "—"}</p><p className="text-xs text-muted-foreground">Da atribuição à conclusão</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Tempo médio no mês</p><p className="text-2xl font-bold">{monthPrep !== null ? `${monthPrep} min` : "—"}</p><p className="text-xs text-muted-foreground">{monthPrep === null ? "Nenhum tempo registrado no período." : "Média dos tempos de preparo registrados"}</p></CardContent></Card>
        </div>
      </section>

      {/* ATALHOS */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Atalhos</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <Card className="cursor-pointer hover:border-[#C98D1B]" onClick={() => { setTab("produtos"); document.getElementById("relatorios-detalhados")?.scrollIntoView({ behavior: "smooth" }); }}>
            <CardContent className="p-4 flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-[#C98D1B]" />
              <div>
                <p className="font-semibold text-[#C98D1B]">Custo / Rentabilidade</p>
                <p className="text-xs text-muted-foreground">Análise de custo dos produtos e margem de lucro por produto.</p>
              </div>
            </CardContent>
          </Card>
          <Card className="cursor-pointer hover:border-[#C98D1B]" onClick={() => document.getElementById("destaques")?.scrollIntoView({ behavior: "smooth" })}>
            <CardContent className="p-4 flex items-center gap-3">
              <LineChartIcon className="h-5 w-5 text-[#C98D1B]" />
              <div>
                <p className="font-semibold text-[#C98D1B]">Análise &amp; Insights</p>
                <p className="text-xs text-muted-foreground">Top consumidores, top itens e tendências do período.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* RELATÓRIOS DETALHADOS */}
      <section id="relatorios-detalhados" className="space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relatórios detalhados</h3>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 bg-transparent p-0">
            {[
              { value: "pedidos", label: "Pedidos" },
              { value: "categorias", label: "Categorias" },
              { value: "produtos", label: "Produtos" },
              { value: "tempo", label: "Tempo de Entrega" },
              { value: "cupons", label: "Descontos e Cupons" },
              { value: "vendas", label: "Vendas" },
            ].map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="rounded-full data-[state=active]:bg-[#C98D1B] data-[state=active]:text-white"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="flex flex-wrap items-end gap-3 pt-2">
            <div className="space-y-1.5">
              <Label>Escolha um período</Label>
              <div className="flex items-center gap-2">
                <Input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
                <span className="text-muted-foreground">~</span>
                <Input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
                {(customStart || customEnd) && (
                  <Button variant="ghost" size="sm" onClick={() => { setCustomStart(""); setCustomEnd(""); }}>Limpar</Button>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Origem do pedido</Label>
              <div className="flex gap-1.5">
                {[
                  { value: "all", label: "Todas" },
                  { value: "catalogo", label: "Catálogo" },
                  { value: "loja", label: "Loja" },
                ].map((o) => (
                  <Button
                    key={o.value}
                    size="sm"
                    onClick={() => setOriginFilter(o.value)}
                    className={originFilter === o.value ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white" : "rounded-full"}
                    variant={originFilter === o.value ? "default" : "outline"}
                  >
                    {o.label}
                  </Button>
                ))}
              </div>
            </div>
            <Button className="bg-emerald-700 hover:bg-emerald-800 text-white" size="sm" onClick={exportAll}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> Exportar Tudo
            </Button>
          </div>

          <TabsContent value="pedidos" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              {modeRows.map((m) => (
                <Card key={m.mode}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">{m.mode === "entrega" ? "Entrega" : "Retirada"}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Pedidos</span><span className="font-medium">{m.orders}</span></div>
                    {m.byPayment.map((p) => (
                      <div key={p.method} className="flex justify-between"><span className="text-muted-foreground">{p.method}</span><span>{formatBRL(p.revenue)}</span></div>
                    ))}
                    <div className="flex justify-between font-semibold border-t pt-1"><span>Total</span><span>{formatBRL(m.revenue)}</span></div>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Comparação com o período anterior</CardTitle></CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Pedidos</p>
                  <p className="text-2xl font-bold">{overview.total}</p>
                  <Delta value={ordersDelta} />
                </div>
                <div className="rounded-lg border p-4">
                  <p className="text-xs text-muted-foreground uppercase">Faturamento</p>
                  <p className="text-2xl font-bold">{formatBRL(overview.revenue)}</p>
                  <Delta value={revenueDelta} />
                </div>
              </CardContent>
            </Card>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">Total de Pedidos: {overview.total}</Badge>
              <Badge variant="secondary">Total Faturado: {formatBRL(overview.revenue)}</Badge>
              <Badge variant="secondary">Total de Lucro: {hasCostData ? formatBRL(overview.revenue - totalCost) : "—"}</Badge>
              <Badge variant="secondary">Total de Custo: {hasCostData ? formatBRL(totalCost) : "—"}</Badge>
            </div>
            {!hasCostData && (
              <p className="text-xs text-muted-foreground">Lucro e custo aparecem quando há preço de custo cadastrado nos produtos.</p>
            )}
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Status</TableHead><TableHead>Pedidos</TableHead><TableHead>Faturamento</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {statusRows.length === 0 && (
                      <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Nenhum pedido no período.</TableCell></TableRow>
                    )}
                    {statusRows.map((r) => (
                      <TableRow key={r.status}>
                        <TableCell className="font-medium">{r.status}</TableCell>
                        <TableCell>{r.count}</TableCell>
                        <TableCell>{formatBRL(r.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="categorias" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">Estatísticas das Categorias</CardTitle></CardHeader>
                <CardContent>
                  {categoryRows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma venda no período.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={categoryRows} dataKey="revenue" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                          {categoryRows.map((_, i) => (
                            <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => [formatBRL(v), "Faturamento"]} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  <div className="flex flex-wrap gap-3 pt-2">
                    {categoryRows.map((r, i) => (
                      <span key={r.name} className="text-xs flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                        {r.name}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Categoria</TableHead><TableHead>Itens vendidos</TableHead><TableHead>Faturamento</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {categoryRows.length === 0 && (
                        <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Nenhuma venda no período.</TableCell></TableRow>
                      )}
                      {categoryRows.map((r) => (
                        <TableRow key={r.name}>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          <TableCell>{r.items}</TableCell>
                          <TableCell>{formatBRL(r.revenue)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
            <p className="text-xs text-muted-foreground">A categoria vem do cadastro do produto; itens sem produto identificado ficam em "Sem categoria".</p>
          </TabsContent>

          <TabsContent value="produtos" className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">Estatísticas dos Itens</CardTitle></CardHeader>
                <CardContent>
                  {productRows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhuma venda no período.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={productRows.slice(0, 8)} dataKey="revenue" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                          {productRows.slice(0, 8).map((_, i) => (
                            <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => [formatBRL(v), "Faturamento"]} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead>Quantidade</TableHead><TableHead>Faturamento</TableHead><TableHead className="hidden md:table-cell">Preço médio</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {productRows.length === 0 && (
                        <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">Nenhuma venda no período.</TableCell></TableRow>
                      )}
                      {productRows.map((r) => (
                        <TableRow key={r.name}>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          <TableCell>{r.items}</TableCell>
                          <TableCell>{formatBRL(r.revenue)}</TableCell>
                          <TableCell className="hidden md:table-cell">{formatBRL(r.avg)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
            <Card id="custo">
              <CardHeader className="pb-2"><CardTitle className="text-base">Custo / Rentabilidade</CardTitle></CardHeader>
              <CardContent>
                {costRows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum produto vendido no período tem preço de custo cadastrado. Cadastre o preço de custo no produto para ver a margem de lucro.</p>
                ) : (
                  <Table>
                    <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead>Preço</TableHead><TableHead>Custo</TableHead><TableHead>Margem</TableHead><TableHead>Margem %</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {costRows.map((r) => (
                        <TableRow key={r.name}>
                          <TableCell className="font-medium">{r.name}</TableCell>
                          <TableCell>{formatBRL(r.price)}</TableCell>
                          <TableCell>{formatBRL(r.cost)}</TableCell>
                          <TableCell className={r.margin >= 0 ? "text-emerald-600 font-medium" : "text-red-600 font-medium"}>{formatBRL(r.margin)}</TableCell>
                          <TableCell>{r.marginPct.toFixed(1).replace(".", ",")}%</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tempo" className="space-y-4">
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Pedido</TableHead><TableHead>Cliente</TableHead><TableHead>Tempo médio de espera</TableHead><TableHead>Tempo médio de preparo</TableHead><TableHead>Tempo médio de entrega</TableHead><TableHead>Total</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {filtered.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Nenhum pedido encontrado no período.</TableCell></TableRow>
                    )}
                    {filtered.map((o) => (
                      <TableRow key={o.key}>
                        <TableCell className="font-mono text-sm">{o.code}</TableCell>
                        <TableCell>{o.customerName}</TableCell>
                        <TableCell>—</TableCell>
                        <TableCell>{o.prepTimeMinutes ? `${o.prepTimeMinutes} min` : "—"}</TableCell>
                        <TableCell>—</TableCell>
                        <TableCell className="font-medium">{formatBRL(o.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
            <p className="text-xs text-muted-foreground">
              Tempo de espera e tempo de entrega ainda não são registrados automaticamente.
              O tempo de preparo vem do campo editável no detalhe do pedido.
            </p>
          </TabsContent>

          <TabsContent value="cupons" className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">Pedidos com desconto: {discountOrders.length}</Badge>
              <Badge variant="secondary">Total em desconto: {formatBRL(totalDiscount)}</Badge>
              <Badge variant="secondary">Cupons utilizados: {discountOrders.filter((o) => o.couponCode).length}</Badge>
            </div>
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow><TableHead>Pedido</TableHead><TableHead>Cliente</TableHead><TableHead>Cupom</TableHead><TableHead>Desconto</TableHead><TableHead>Total</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {discountOrders.length === 0 && (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Nenhum desconto ou cupom no período.</TableCell></TableRow>
                    )}
                    {discountOrders.map((o) => (
                      <TableRow key={o.key}>
                        <TableCell className="font-mono text-sm">{o.code}</TableCell>
                        <TableCell>{o.customerName}</TableCell>
                        <TableCell>{o.couponCode || "—"}</TableCell>
                        <TableCell>{formatBRL(o.discount)}</TableCell>
                        <TableCell className="font-medium">{formatBRL(o.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="vendas" className="space-y-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Faturamento por dia</CardTitle></CardHeader>
              <CardContent>
                {daySeries.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum pedido no período.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={daySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                      <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v: number) => [formatBRL(v), "Faturamento"]} />
                      <Bar dataKey="revenue" fill="#C98D1B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Pedidos por mês</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={monthSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" height={50} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number, name: string) => [v, name === "orders" ? "Pedidos" : name]} />
                    <Bar dataKey="orders" fill="#2E7D32" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </section>

      {/* GRÁFICOS */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Gráficos</h3>
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <CardTitle className="text-base">Pedidos do Dia</CardTitle>
              <Select value={String(chartMonth)} onValueChange={(v) => setChartMonth(Number(v))}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS_PT.map((m, i) => (
                    <SelectItem key={m} value={String(i)}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-sm font-medium mb-2">Pedidos do Dia - {MONTHS_PT[chartMonth]}</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dayOfMonthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip formatter={(v: number) => [`${v}`, "Pedidos"]} />
                  <Line type="monotone" dataKey="orders" stroke="#2E7D32" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Total do Dia - {MONTHS_PT[chartMonth]}</p>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={dayOfMonthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v: number) => `R$ ${v}`} />
                  <Tooltip formatter={(v: number) => [formatBRL(v), "Total"]} />
                  <Line type="monotone" dataKey="revenue" stroke="#EA580C" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Pedidos por Mês</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip formatter={(v: number) => [`${v}`, "Pedidos"]} />
                <Bar dataKey="orders" fill="#EA580C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </section>

      {/* DESTAQUES */}
      <section id="destaques" className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Destaques</h3>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Top 5 Consumidores</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {consumers.length === 0 && <p className="text-sm text-muted-foreground">Sem consumidores no período.</p>}
              {consumers.map((c, i) => (
                <div key={c.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C98D1B]/15 text-[#C98D1B] text-xs font-bold">{i + 1}</span>
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="text-right shrink-0"><span className="font-semibold text-[#C98D1B]">{formatBRL(c.total)}</span><span className="block text-xs text-muted-foreground">{c.orders} pedido{c.orders === 1 ? "" : "s"}</span></span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Top 5 Itens</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {topItems.length === 0 && <p className="text-sm text-muted-foreground">Sem itens vendidos no período.</p>}
              {topItems.map((p, i) => (
                <div key={p.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700 text-xs font-bold">{i + 1}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="text-right shrink-0"><span className="font-semibold text-emerald-700">{formatBRL(p.revenue)}</span><span className="block text-xs text-muted-foreground">{p.items} un.</span></span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Eye className="h-4 w-4" /> Top 5 Acessos</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground text-center py-6">Não há acessos registrados.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Star className="h-4 w-4" /> Últimas 5 Avaliações</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground text-center py-6">Não há avaliações.</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Os pedidos do delivery são os salvos neste navegador; em outro
        aparelho, os números do delivery podem diferir. Pagamentos e
        origem consideram pedidos do delivery e da loja no período.
      </p>
    </div>
  );
}
