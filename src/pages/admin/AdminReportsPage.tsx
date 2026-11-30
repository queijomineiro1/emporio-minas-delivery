import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";

const revenueData = [
  { day: "Seg", value: 1200 },
  { day: "Ter", value: 980 },
  { day: "Qua", value: 1450 },
  { day: "Qui", value: 890 },
  { day: "Sex", value: 1780 },
  { day: "Sáb", value: 2100 },
  { day: "Dom", value: 1650 },
];

const ordersData = [
  { day: "Seg", value: 8 },
  { day: "Ter", value: 6 },
  { day: "Qua", value: 10 },
  { day: "Qui", value: 5 },
  { day: "Sex", value: 12 },
  { day: "Sáb", value: 15 },
  { day: "Dom", value: 11 },
];

const topProducts = [
  { name: "Queijo Canastra", value: 45 },
  { name: "Doce de Leite", value: 38 },
  { name: "Cachaça Ouro", value: 25 },
  { name: "Kit Café", value: 20 },
  { name: "Goiabada", value: 18 },
];

const COLORS = ["hsl(18,47%,28%)", "hsl(43,72%,46%)", "hsl(155,26%,28%)", "hsl(18,35%,40%)", "hsl(40,60%,70%)"];

export default function AdminReportsPage() {
  const [period, setPeriod] = useState("7d");

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-serif font-bold">Relatórios</h2>
        <Tabs value={period} onValueChange={setPeriod}>
          <TabsList>
            <TabsTrigger value="today">Hoje</TabsTrigger>
            <TabsTrigger value="7d">7 dias</TabsTrigger>
            <TabsTrigger value="30d">30 dias</TabsTrigger>
            <TabsTrigger value="custom">Personalizado</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Faturamento</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v: number) => [`R$ ${v.toFixed(2)}`, "Faturamento"]} />
                <Bar dataKey="value" fill="hsl(155,26%,28%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Pedidos</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={ordersData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(28,20%,85%)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="hsl(43,72%,46%)" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Produtos Mais Vendidos</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={topProducts} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {topProducts.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Clientes Recorrentes</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[250px] text-muted-foreground">
            <p className="font-medium">67%</p>
            <p className="text-sm">dos clientes compraram mais de 1 vez</p>
            <p className="text-xs mt-2">Dados mockados — integração pendente</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
