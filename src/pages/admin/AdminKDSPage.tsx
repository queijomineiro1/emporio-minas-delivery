import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye } from "lucide-react";
import {
  DELIVERY_PAYMENT_LABELS,
  loadDeliveryOrders,
  updateDeliveryOrderStatus,
  type DeliveryOrder,
  type DeliveryOrderStatus,
} from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";
import { useToast } from "@/hooks/use-toast";

// KDS — quadro da cozinha, no modelo do painel lojista observado ao
// vivo em 03/12/2026: colunas Aceito, Preparando, Pronto, Saiu P/
// Entrega e Entregue, com abas Entrega e Retirada (sem aba Mesa). Só
// leitura e mudança de status, igual à tela de pedidos; sem
// impressão real. Os pedidos ficam salvos neste navegador (localStorage).
const COLUMNS: Array<{ id: string; title: string; statuses: DeliveryOrderStatus[] }> = [
  { id: "aceitos", title: "Aceitos", statuses: ["Aceito"] },
  { id: "preparo", title: "Preparando", statuses: ["Preparando"] },
  { id: "pronto", title: "Pronto", statuses: ["Pronto"] },
  { id: "rota", title: "Saiu P/ Entrega", statuses: ["Saiu P/ Entrega"] },
  { id: "entregues", title: "Entregues", statuses: ["Entregue", "Entregue & Pendente", "Entregue & Pago"] },
];

const NEXT_STATUS: Record<string, { label: string; status: DeliveryOrderStatus }> = {
  Aceito: { label: "Iniciar preparo", status: "Preparando" },
  Preparando: { label: "Marcar pronto", status: "Pronto" },
  Pronto: { label: "Saiu para entrega", status: "Saiu P/ Entrega" },
  "Saiu P/ Entrega": { label: "Marcar entregue", status: "Entregue & Pago" },
};

export default function AdminKDSPage() {
  const { toast } = useToast();
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [tab, setTab] = useState<"entrega" | "retirada">("entrega");

  useEffect(() => {
    setOrders(loadDeliveryOrders());
  }, []);

  const handleAdvance = (order: DeliveryOrder) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    // Retirada não vai para "Saiu P/ Entrega": vai direto para entregue.
    const target: DeliveryOrderStatus =
      order.mode === "retirada" && next.status === "Saiu P/ Entrega" ? "Entregue & Pago" : next.status;
    updateDeliveryOrderStatus(order.code, target);
    setOrders((prev) => prev.map((o) => (o.code === order.code ? { ...o, status: target } : o)));
    toast({ title: `Pedido ${order.code} atualizado para ${target}!` });
  };

  const visibleColumns = tab === "retirada" ? COLUMNS.filter((c) => c.id !== "rota") : COLUMNS;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-serif font-bold">KDS — Quadro da cozinha</h2>
          <p className="text-sm text-muted-foreground">
            Pedidos do delivery deste navegador, por etapa. Sem impressão real.
          </p>
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as "entrega" | "retirada")}>
          <TabsList>
            <TabsTrigger value="entrega">Entrega</TabsTrigger>
            <TabsTrigger value="retirada">Retirada</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {visibleColumns.map((col) => {
          const colOrders = orders.filter(
            (o) => o.mode === tab && col.statuses.includes(o.status)
          );
          return (
            <Card key={col.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  {col.title}
                  <Badge variant="outline">{colOrders.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {colOrders.length === 0 && (
                  <p className="text-xs text-muted-foreground">Nenhum pedido nesta etapa.</p>
                )}
                {colOrders.map((o) => (
                  <div key={o.code} className="rounded-lg border p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium">{o.code}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(o.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{o.customerName}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.mode === "entrega" ? "Entrega" : "Retirada"} · {o.items.reduce((s, i) => s + i.quantity, 0)} itens · {formatBRL(o.total)}
                    </p>
                    <p className="text-xs text-muted-foreground">{DELIVERY_PAYMENT_LABELS[o.paymentMethod]}</p>
                    <div className="flex gap-1.5 pt-1">
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/painel/admin/pedidos?code=${o.code}`}>
                          <Eye className="h-3.5 w-3.5 mr-1" /> Ver Detalhes
                        </Link>
                      </Button>
                      {NEXT_STATUS[o.status] && (
                        <Button size="sm" onClick={() => handleAdvance(o)}>
                          {o.mode === "retirada" && o.status === "Pronto" ? "Finalizar" : NEXT_STATUS[o.status].label}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Cancelados e excluídos não aparecem no quadro. A mudança de status aqui
        é a mesma da tela de pedidos e fica salva neste navegador.
      </p>
    </div>
  );
}
