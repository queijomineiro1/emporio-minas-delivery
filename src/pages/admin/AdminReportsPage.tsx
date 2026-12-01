import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Download } from "lucide-react";
import { getOrders } from "@/services/adminService";
import { getCategories, getProducts } from "@/services/productsService";
import { loadDeliveryOrders, type DeliveryOrder } from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";

// Relatórios com dados reais: pedidos do delivery salvos neste
// navegador (localStorage) e pedidos da loja (Supabase). Sem dados
// mockados. Só existem as abas Pedidos, Categorias e Produtos.
type Period = "today" | "7d" | "30d" | "custom";

function inPeriod(dateIso: string, period: Period, customStart: string, customEnd: string): boolean {
  const t = new Date(dateIso).getTime();
  if (Number.isNaN(t)) return false;
  const now = Date.now();
  if (period === "today") return t >= new Date(new Date().toDateString()).getTime();
  if (period === "7d") return t >= now - 7 * 24 * 60 * 60 * 1000;
  if (period === "30d") return t >= now - 30 * 24 * 60 * 60 * 1000;
  if (customStart) {
    const start = new Date(`${customStart}T00:00:00`).getTime();
    if (t < start) return false;
  }
  if (customEnd) {
    const end = new Date(`${customEnd}T23:59:59`).getTime();
    if (t > end) return false;
  }
  return true;
}

function downloadCsv(filename: string, header: string[], rows: Array<Array<string | number>>) {
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(escape).join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState<Period>("7d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [tab, setTab] = useState("pedidos");
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [storeOrders, setStoreOrders] = useState<any[]>([]);
  const [productCategory, setProductCategory] = useState<Record<number, string>>({});
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});

  useEffect(() => {
    setDeliveryOrders(loadDeliveryOrders());
    getOrders().then((r) => setStoreOrders(r.data || []));
    getProducts({ perPage: 100 }).then((r) => {
      const list = r.data?.data || [];
      const map: Record<number, string> = {};
      list.forEach((p: any) => { map[p.id] = p.category_id; });
      setProductCategory(map);
    });
    getCategories().then((r) => {
      const map: Record<string, string> = {};
      (r.data || []).forEach((c: any) => { map[c.slug] = c.name; });
      setCategoryNames(map);
    });
  }, []);

  const filteredDelivery = useMemo(
    () => deliveryOrders.filter((o) => inPeriod(o.createdAt, period, customStart, customEnd)),
    [deliveryOrders, period, customStart, customEnd]
  );
  const filteredStore = useMemo(
    () => storeOrders.filter((o: any) => inPeriod(o.created_at, period, customStart, customEnd)),
    [storeOrders, period, customStart, customEnd]
  );

  const deliveryRevenue = filteredDelivery.reduce((s, o) => s + o.total, 0);
  const storeRevenue = filteredStore.reduce((s, o: any) => s + (Number(o.total) || 0), 0);

  const byStatus = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    filteredDelivery.forEach((o) => {
      const cur = map.get(o.status) || { count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += o.total;
      map.set(o.status, cur);
    });
    return Array.from(map.entries()).map(([status, v]) => ({ status, ...v }));
  }, [filteredDelivery]);

  const byDay = useMemo(() => {
    const map = new Map<string, number>();
    filteredDelivery.forEach((o) => {
      const day = new Date(o.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      map.set(day, (map.get(day) || 0) + o.total);
    });
    return Array.from(map.entries())
      .map(([day, value]) => ({ day, value: Number(value.toFixed(2)) }))
      .sort((a, b) => a.day.localeCompare(b.day));
  }, [filteredDelivery]);

  const byCategory = useMemo(() => {
    const map = new Map<string, { items: number; revenue: number }>();
    filteredDelivery.forEach((o) => {
      o.items.forEach((item) => {
        const slug = productCategory[item.productId];
        const name = (slug && categoryNames[slug]) || "Sem categoria (não identificado)";
        const cur = map.get(name) || { items: 0, revenue: 0 };
        cur.items += item.quantity;
        cur.revenue += item.totalPrice;
        map.set(name, cur);
      });
    });
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredDelivery, productCategory, categoryNames]);

  const byProduct = useMemo(() => {
    const map = new Map<string, { items: number; revenue: number }>();
    filteredDelivery.forEach((o) => {
      o.items.forEach((item) => {
        const cur = map.get(item.name) || { items: 0, revenue: 0 };
        cur.items += item.quantity;
        cur.revenue += item.totalPrice;
        map.set(item.name, cur);
      });
    });
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v, avg: v.items ? v.revenue / v.items : 0 }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filteredDelivery]);

  const exportCurrent = () => {
    if (tab === "pedidos") {
      downloadCsv("relatorio-pedidos.csv", ["Status", "Pedidos", "Faturamento"],
        byStatus.map((r) => [r.status, r.count, r.revenue.toFixed(2).replace(".", ",")]));
    } else if (tab === "categorias") {
      downloadCsv("relatorio-categorias.csv", ["Categoria", "Itens vendidos", "Faturamento"],
        byCategory.map((r) => [r.name, r.items, r.revenue.toFixed(2).replace(".", ",")]));
    } else {
      downloadCsv("relatorio-produtos.csv", ["Produto", "Quantidade", "Faturamento", "Preço médio"],
        byProduct.map((r) => [r.name, r.items, r.revenue.toFixed(2).replace(".", ","), r.avg.toFixed(2).replace(".", ",")]));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-serif font-bold">Relatórios</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <TabsList>
              <TabsTrigger value="today">Hoje</TabsTrigger>
              <TabsTrigger value="7d">7 dias</TabsTrigger>
              <TabsTrigger value="30d">30 dias</TabsTrigger>
              <TabsTrigger value="custom">Personalizado</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="sm" onClick={exportCurrent}>
            <Download className="h-3.5 w-3.5 mr-1.5" /> Exportar CSV
          </Button>
        </div>
      </div>

      {period === "custom" && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label>De</Label>
            <Input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Até</Label>
            <Input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Pedidos do delivery</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{filteredDelivery.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Faturamento do delivery</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{formatBRL(deliveryRevenue)}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Pedidos da loja</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{filteredStore.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Faturamento da loja</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{formatBRL(storeRevenue)}</p></CardContent></Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="pedidos">Pedidos</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="produtos">Produtos</TabsTrigger>
        </TabsList>

        <TabsContent value="pedidos" className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Faturamento do delivery por dia</CardTitle></CardHeader>
            <CardContent>
              {byDay.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum pedido do delivery no período neste navegador.</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={byDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip formatter={(v: number) => [`R$ ${v.toFixed(2)}`, "Faturamento"]} />
                    <Bar dataKey="value" fill="hsl(155,26%,28%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow><TableHead>Status</TableHead><TableHead>Pedidos</TableHead><TableHead>Faturamento</TableHead></TableRow></TableHeader>
                <TableBody>
                  {byStatus.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Nenhum pedido no período.</TableCell></TableRow>
                  )}
                  {byStatus.map((r) => (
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

        <TabsContent value="categorias">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow><TableHead>Categoria</TableHead><TableHead>Itens vendidos</TableHead><TableHead>Faturamento</TableHead></TableRow></TableHeader>
                <TableBody>
                  {byCategory.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Nenhuma venda no período.</TableCell></TableRow>
                  )}
                  {byCategory.map((r) => (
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
          <p className="text-xs text-muted-foreground">A categoria vem do cadastro do produto; itens sem produto identificado ficam em "Sem categoria".</p>
        </TabsContent>

        <TabsContent value="produtos">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow><TableHead>Produto</TableHead><TableHead>Quantidade</TableHead><TableHead>Faturamento</TableHead><TableHead className="hidden md:table-cell">Preço médio</TableHead></TableRow></TableHeader>
                <TableBody>
                  {byProduct.length === 0 && (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">Nenhuma venda no período.</TableCell></TableRow>
                  )}
                  {byProduct.map((r) => (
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
        </TabsContent>
      </Tabs>
      <p className="text-xs text-muted-foreground">
        Os pedidos do delivery são os salvos neste navegador; em outro
        aparelho, os números do delivery podem diferir.
      </p>
    </div>
  );
}
