import { useState, useEffect, useMemo } from "react";
import { MousePointerClick, TrendingUp, BarChart3, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { PlatformBadge, PlatformIcon, PLATFORM_COLORS } from "@/components/admin/marketplace/PlatformConfig";

interface ClickRow {
  product_id: number;
  platform: string;
  clicked_at: string;
}

interface Product {
  id: number;
  name: string;
}

const PLATFORM_LABELS: Record<string, string> = {
  shopee: "Shopee",
  mercado_livre: "Mercado Livre",
  amazon: "Amazon",
  magalu: "Magalu",
};

export default function AdminMarketplaceClicksPage() {
  const [clicks, setClicks] = useState<ClickRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [clicksRes, prodsRes] = await Promise.all([
        supabase.from("marketplace_clicks").select("product_id, platform, clicked_at").order("clicked_at", { ascending: false }),
        supabase.from("products").select("id, name").order("name"),
      ]);
      setClicks((clicksRes.data as ClickRow[]) || []);
      setProducts(prodsRes.data || []);
      setLoading(false);
    };
    load();
  }, []);

  const productMap = useMemo(() => {
    const m: Record<number, string> = {};
    products.forEach((p) => (m[p.id] = p.name));
    return m;
  }, [products]);

  // Aggregated data per product+platform
  const aggregated = useMemo(() => {
    const map: Record<string, { product_id: number; platform: string; count: number; lastClick: string }> = {};
    clicks.forEach((c) => {
      const key = `${c.product_id}-${c.platform}`;
      if (!map[key]) {
        map[key] = { product_id: c.product_id, platform: c.platform, count: 0, lastClick: c.clicked_at };
      }
      map[key].count++;
      if (c.clicked_at > map[key].lastClick) map[key].lastClick = c.clicked_at;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [clicks]);

  const filtered = useMemo(() => {
    let result = aggregated;
    if (platformFilter !== "all") result = result.filter((r) => r.platform === platformFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((r) => (productMap[r.product_id] || "").toLowerCase().includes(q));
    }
    return result;
  }, [aggregated, platformFilter, search, productMap]);

  // Chart data: clicks by platform
  const platformChartData = useMemo(() => {
    const map: Record<string, number> = {};
    clicks.forEach((c) => {
      map[c.platform] = (map[c.platform] || 0) + 1;
    });
    return Object.entries(map).map(([platform, count]) => ({
      name: PLATFORM_LABELS[platform] || platform,
      value: count,
      fill: PLATFORM_COLORS[platform] || "#888",
    }));
  }, [clicks]);

  // Chart data: top 8 products by clicks
  const productChartData = useMemo(() => {
    const map: Record<number, number> = {};
    clicks.forEach((c) => {
      map[c.product_id] = (map[c.product_id] || 0) + 1;
    });
    return Object.entries(map)
      .map(([id, count]) => ({ name: (productMap[Number(id)] || `#${id}`).slice(0, 20), clicks: count }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 8);
  }, [clicks, productMap]);

  const totalClicks = clicks.length;
  const uniqueProducts = new Set(clicks.map((c) => c.product_id)).size;

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  };
  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  };

  const platformChartConfig = Object.fromEntries(
    Object.entries(PLATFORM_LABELS).map(([key, label]) => [label, { label, color: PLATFORM_COLORS[key] }])
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold">Relatórios de Cliques</h2>
        <p className="text-sm text-muted-foreground">Acompanhe o desempenho dos links de marketplace</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MousePointerClick className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalClicks}</p>
                <p className="text-xs text-muted-foreground">Cliques totais</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold">{uniqueProducts}</p>
                <p className="text-xs text-muted-foreground">Produtos com cliques</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-secondary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{platformChartData.length}</p>
                <p className="text-xs text-muted-foreground">Plataformas ativas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Clicks by Platform */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cliques por Marketplace</CardTitle>
          </CardHeader>
          <CardContent>
            {platformChartData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado ainda.</p>
            ) : (
              <ChartContainer config={platformChartConfig} className="h-[260px] w-full">
                <PieChart>
                  <Pie
                    data={platformChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    innerRadius={45}
                    paddingAngle={3}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {platformChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        {/* Clicks by Product */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cliques por Produto (Top 8)</CardTitle>
          </CardHeader>
          <CardContent>
            {productChartData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado ainda.</p>
            ) : (
              <ChartContainer config={{ clicks: { label: "Cliques", color: "hsl(var(--primary))" } }} className="h-[260px] w-full">
                <BarChart data={productChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Bar dataKey="clicks" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <CardTitle className="text-lg">Detalhamento por Produto</CardTitle>
            <div className="flex gap-2">
              <div className="relative w-48">
                <Input
                  placeholder="Buscar produto..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-3"
                />
              </div>
              <Select value={platformFilter} onValueChange={setPlatformFilter}>
                <SelectTrigger className="w-40 h-9">
                  <SelectValue placeholder="Plataforma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {Object.entries(PLATFORM_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum clique registrado ainda.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Plataforma</TableHead>
                  <TableHead className="text-center">Cliques totais</TableHead>
                  <TableHead className="text-center">Último clique</TableHead>
                  <TableHead className="text-center">Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((row) => (
                  <TableRow key={`${row.product_id}-${row.platform}`}>
                    <TableCell className="font-medium">
                      {productMap[row.product_id] || `Produto #${row.product_id}`}
                    </TableCell>
                    <TableCell>
                      <PlatformBadge platform={row.platform} />
                    </TableCell>
                    <TableCell className="text-center font-bold text-lg">{row.count}</TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">{formatTime(row.lastClick)}</TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">{formatDate(row.lastClick)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
