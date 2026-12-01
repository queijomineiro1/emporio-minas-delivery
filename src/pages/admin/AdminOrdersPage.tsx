import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Eye, CreditCard, Trash2, Printer, MessageCircle } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { getOrders, updateOrderStatus, deleteOrder } from "@/services/adminService";
import { useToast } from "@/hooks/use-toast";
import {
  DELIVERY_ORDER_STATUSES,
  DELIVERY_PAYMENT_LABELS,
  buildWhatsAppUrl,
  deleteDeliveryOrder,
  loadDeliveryOrders,
  updateDeliveryOrder,
  updateDeliveryOrderStatus,
  type DeliveryOrder,
  type DeliveryOrderStatus,
} from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const statusMap: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pendente", cls: "bg-secondary/20 text-secondary" },
  pending_payment: { label: "Aguardando Pgto", cls: "bg-secondary/20 text-secondary" },
  paid: { label: "Pago", cls: "bg-accent/20 text-accent" },
  confirmed: { label: "Confirmado", cls: "bg-accent/20 text-accent" },
  preparing: { label: "Preparando", cls: "bg-secondary/20 text-secondary" },
  shipped: { label: "Enviado", cls: "bg-accent/20 text-accent" },
  delivered: { label: "Entregue", cls: "bg-accent/20 text-accent" },
  payment_failed: { label: "Pgto Falhou", cls: "bg-destructive/20 text-destructive" },
  cancelled: { label: "Cancelado", cls: "bg-destructive/20 text-destructive" },
  refunded: { label: "Estornado", cls: "bg-muted text-muted-foreground" },
};

const methodLabels: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  boleto: "Boleto",
};

const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

// Status do delivery, no modelo do painel lojista observado. Os
// pedidos do delivery ficam salvos neste navegador (localStorage); a
// mudança de status aqui não vai ao Supabase nem à impressora.
const deliveryStatusMap: Record<DeliveryOrderStatus, { label: string; cls: string }> = {
  "Novo": { label: "Novo", cls: "bg-secondary/20 text-secondary" },
  "Aguardando": { label: "Aguardando", cls: "bg-secondary/20 text-secondary" },
  "Em preparo": { label: "Em preparo", cls: "bg-secondary/20 text-secondary" },
  "Em Rota": { label: "Em Rota", cls: "bg-accent/20 text-accent" },
  "Aguardando retirada": { label: "Aguardando retirada", cls: "bg-secondary/20 text-secondary" },
  "Pronto": { label: "Pronto", cls: "bg-accent/20 text-accent" },
  "Finalizado": { label: "Finalizado", cls: "bg-accent/20 text-accent" },
  "Cancelado": { label: "Cancelado", cls: "bg-destructive/20 text-destructive" },
  "Excluído": { label: "Excluído", cls: "bg-muted text-muted-foreground" },
};

type OrderItem = {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

type PaymentTx = {
  external_id: string;
  gateway: string;
  method: string;
  status: string;
  amount: number;
  created_at: string;
};

export default function AdminOrdersPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [orders, setOrders] = useState<any[]>([]);
  const [detailOrder, setDetailOrder] = useState<any | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [paymentTx, setPaymentTx] = useState<PaymentTx | null>(null);
  const [profileName, setProfileName] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);
  // Pedidos do delivery: origem local (localStorage deste navegador),
  // separados dos pedidos da loja (Supabase) abaixo.
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [deliverySearch, setDeliverySearch] = useState("");
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState("all");
  const [deliveryModeFilter, setDeliveryModeFilter] = useState("all");
  const [deliveryPaymentFilter, setDeliveryPaymentFilter] = useState("all");
  const [deliveryPeriodFilter, setDeliveryPeriodFilter] = useState("all");
  const [deliveryDetail, setDeliveryDetail] = useState<DeliveryOrder | null>(null);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    getOrders().then((r) => setOrders(r.data || []));
    setDeliveryOrders(loadDeliveryOrders());
  }, []);

  // Link direto do KDS (?code=...): abre o detalhe do pedido.
  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) return;
    const found = loadDeliveryOrders().find((o) => o.code === code);
    if (found) setDeliveryDetail(found);
  }, [searchParams]);

  const handleDeliveryStatusChange = (code: string, newStatus: DeliveryOrderStatus) => {
    updateDeliveryOrderStatus(code, newStatus);
    setDeliveryOrders((prev) =>
      prev.map((o) => (o.code === code ? { ...o, status: newStatus } : o))
    );
    setDeliveryDetail((prev) => (prev?.code === code ? { ...prev, status: newStatus } : prev));
    toast({ title: "Status do pedido do delivery atualizado!" });
  };

  const deliveryCounts = (status: string) =>
    status === "all"
      ? deliveryOrders.length
      : deliveryOrders.filter((o) => o.status === status).length;

  const handleDeleteDeliveryOrder = (code: string) => {
    if (!confirm(`Excluir o pedido ${code}? Ele ficará com o status Excluído.`)) return;
    deleteDeliveryOrder(code);
    setDeliveryOrders((prev) =>
      prev.map((o) => (o.code === code ? { ...o, status: "Excluído" as DeliveryOrderStatus } : o))
    );
    setDeliveryDetail((prev) => (prev?.code === code ? { ...prev, status: "Excluído" as DeliveryOrderStatus } : prev));
    toast({ title: "Pedido excluído!" });
  };

  const handleSaveDeliveryDetail = () => {
    if (!deliveryDetail) return;
    updateDeliveryOrder(deliveryDetail.code, {
      employeeName: deliveryDetail.employeeName,
      prepTimeMinutes: deliveryDetail.prepTimeMinutes,
    });
    setDeliveryOrders((prev) =>
      prev.map((o) => (o.code === deliveryDetail.code ? deliveryDetail : o))
    );
    toast({ title: "Detalhes do pedido salvos!" });
  };

  const filteredDelivery = deliveryOrders.filter((o) => {
    const q = deliverySearch.toLowerCase();
    const matchSearch =
      !q ||
      o.code.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.replace(/\D/g, "").includes(q.replace(/\D/g, ""));
    const matchStatus = deliveryStatusFilter === "all" || o.status === deliveryStatusFilter;
    const matchMode = deliveryModeFilter === "all" || o.mode === deliveryModeFilter;
    const matchPayment = deliveryPaymentFilter === "all" || o.paymentMethod === deliveryPaymentFilter;
    const created = new Date(o.createdAt).getTime();
    const now = Date.now();
    const matchPeriod =
      deliveryPeriodFilter === "all" ||
      (deliveryPeriodFilter === "today" && created >= new Date(new Date().toDateString()).getTime()) ||
      (deliveryPeriodFilter === "7d" && created >= now - 7 * 24 * 60 * 60 * 1000) ||
      (deliveryPeriodFilter === "30d" && created >= now - 30 * 24 * 60 * 60 * 1000);
    return matchSearch && matchStatus && matchMode && matchPayment && matchPeriod;
  });

  const openDetail = async (order: any) => {
    setDetailOrder(order);
    setLoadingDetail(true);
    setOrderItems([]);
    setPaymentTx(null);
    setProfileName("");

    // Fetch items, transaction, profile in parallel
    const [itemsRes, txRes, profileRes] = await Promise.all([
      supabase.from("order_items").select("*").eq("order_id", order.id),
      supabase.from("payment_transactions").select("*").eq("order_id", order.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      order.user_id
        ? supabase.from("profiles").select("full_name, email, phone").eq("id", order.user_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    if (itemsRes.data) setOrderItems(itemsRes.data as OrderItem[]);
    if (txRes.data) setPaymentTx(txRes.data as PaymentTx);
    if (profileRes.data) setProfileName((profileRes.data as any).full_name || (profileRes.data as any).email || "—");
    setLoadingDetail(false);
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    const { error } = await updateOrderStatus(orderId, newStatus);
    if (error) {
      toast({ title: "Erro", description: error, variant: "destructive" });
      return;
    }
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
    if (detailOrder?.id === orderId) setDetailOrder({ ...detailOrder, status: newStatus });
    toast({ title: "Status atualizado!" });
  };

  const filtered = orders.filter((o: any) => {
    const matchSearch =
      (o.order_number || "").toLowerCase().includes(search.toLowerCase()) ||
      String(o.id).includes(search);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-serif font-bold">Pedidos</h2>

      {/* Pedidos do delivery: salvos neste navegador pelo checkout do delivery. */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">Pedidos do delivery</h3>
            <Badge variant="outline">Origem: este navegador</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Pedidos feitos pelo checkout do delivery, com status Novo no
            início. Ficam salvos neste navegador e não vão ao Supabase.
          </p>
          {/* Contadores por status, no modelo do painel lojista. */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[{ value: "all", label: "Todos" }, ...DELIVERY_ORDER_STATUSES.map((s) => ({ value: s, label: deliveryStatusMap[s].label }))].map((c) => (
              <Button
                key={c.value}
                type="button"
                variant={deliveryStatusFilter === c.value ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setDeliveryStatusFilter(c.value)}
              >
                {c.label} ({deliveryCounts(c.value)})
              </Button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-1 flex-wrap">
            <div className="flex items-center gap-2 flex-1">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por pedido, cliente ou telefone..." value={deliverySearch} onChange={(e) => setDeliverySearch(e.target.value)} className="max-w-xs" />
            </div>
            <Select value={deliveryStatusFilter} onValueChange={setDeliveryStatusFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {DELIVERY_ORDER_STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{deliveryStatusMap[s].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={deliveryModeFilter} onValueChange={setDeliveryModeFilter}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Entrega e retirada</SelectItem>
                <SelectItem value="entrega">Entrega</SelectItem>
                <SelectItem value="retirada">Retirada</SelectItem>
              </SelectContent>
            </Select>
            <Select value={deliveryPaymentFilter} onValueChange={setDeliveryPaymentFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os pagamentos</SelectItem>
                {(Object.keys(DELIVERY_PAYMENT_LABELS) as Array<keyof typeof DELIVERY_PAYMENT_LABELS>).map((m) => (
                  <SelectItem key={m} value={m}>{DELIVERY_PAYMENT_LABELS[m]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={deliveryPeriodFilter} onValueChange={setDeliveryPeriodFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todo o período</SelectItem>
                <SelectItem value="today">Hoje</SelectItem>
                <SelectItem value="7d">Últimos 7 dias</SelectItem>
                <SelectItem value="30d">Últimos 30 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hora</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden lg:table-cell">Entrega</TableHead>
                <TableHead className="hidden md:table-cell">Pagamento</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDelivery.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum pedido do delivery neste navegador.</TableCell></TableRow>
              )}
              {filteredDelivery.map((o) => {
                const s = deliveryStatusMap[o.status];
                return (
                  <TableRow key={o.code}>
                    <TableCell className="text-sm">
                      {new Date(o.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      <span className="block text-xs text-muted-foreground">{o.code}</span>
                    </TableCell>
                    <TableCell><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span></TableCell>
                    <TableCell className="text-sm">{o.customerName}<span className="block text-xs text-muted-foreground">{o.customerPhone}</span></TableCell>
                    <TableCell className="hidden lg:table-cell text-sm">{o.mode === "entrega" ? "Entrega" : "Retirada"}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{DELIVERY_PAYMENT_LABELS[o.paymentMethod]}</TableCell>
                    <TableCell className="font-medium">{formatBRL(o.total)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeliveryDetail(o)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {o.status !== "Excluído" && (
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteDeliveryOrder(o.code)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-sm font-medium text-muted-foreground pt-2">Pedidos da loja (Supabase)</p>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex items-center gap-2 flex-1">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input placeholder="Buscar por nº do pedido..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="pending_payment">Aguardando Pgto</SelectItem>
                <SelectItem value="paid">Pago</SelectItem>
                <SelectItem value="confirmed">Confirmado</SelectItem>
                <SelectItem value="preparing">Preparando</SelectItem>
                <SelectItem value="shipped">Enviado</SelectItem>
                <SelectItem value="delivered">Entregue</SelectItem>
                <SelectItem value="payment_failed">Pgto Falhou</SelectItem>
                <SelectItem value="cancelled">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead className="hidden md:table-cell">Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">Pagamento</TableHead>
                <TableHead className="hidden xl:table-cell">Entrega</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum pedido encontrado.</TableCell></TableRow>
              )}
              {filtered.map((o: any) => {
                const s = statusMap[o.status] || { label: o.status, cls: "bg-muted text-muted-foreground" };
                return (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.order_number}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{new Date(o.created_at).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.cls}`}>{s.label}</span></TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {o.payment_method ? (
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{methodLabels[o.payment_method] || o.payment_method}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {o.shipping_method_name ? (
                        <span className="text-xs text-muted-foreground">{o.shipping_method_name}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{formatPrice(Number(o.total))}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetail(o)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir pedido?</AlertDialogTitle>
                              <AlertDialogDescription>
                                O pedido {o.order_number} será excluído permanentemente, incluindo itens e transações vinculadas.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={async () => {
                                  const { error } = await deleteOrder(o.id);
                                  if (error) {
                                    toast({ title: "Erro ao excluir", description: error, variant: "destructive" });
                                  } else {
                                    setOrders((prev) => prev.filter((x) => x.id !== o.id));
                                    toast({ title: "Pedido excluído!" });
                                  }
                                }}
                              >
                                Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Order Detail Modal */}
      <Dialog open={!!detailOrder} onOpenChange={(open) => !open && setDetailOrder(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedido {detailOrder?.order_number}</DialogTitle>
          </DialogHeader>
          {detailOrder && (
            <div className="space-y-5 text-sm">
              {/* Order info */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Detail label="Cliente" value={profileName || "—"} />
                <Detail label="Data" value={new Date(detailOrder.created_at).toLocaleString("pt-BR")} />
                <Detail label="Status">
                  <Select value={detailOrder.status} onValueChange={(v) => handleStatusChange(detailOrder.id, v)}>
                    <SelectTrigger className="h-8 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(statusMap).map(([key, val]) => (
                        <SelectItem key={key} value={key}>{val.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Detail>
              </div>

              <Separator />

              {/* Items */}
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Itens do Pedido</p>
                {loadingDetail ? (
                  <p className="text-muted-foreground text-xs">Carregando...</p>
                ) : orderItems.length === 0 ? (
                  <p className="text-muted-foreground text-xs">Nenhum item.</p>
                ) : (
                  <div className="space-y-2">
                    {orderItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                        <div>
                          <p className="font-medium text-sm">{item.product_name}</p>
                          <p className="text-xs text-muted-foreground">Qtd: {item.quantity} × {formatPrice(Number(item.unit_price))}</p>
                        </div>
                        <span className="font-medium">{formatPrice(Number(item.total_price))}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Totals */}
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatPrice(Number(detailOrder.subtotal))}</span>
                </div>
                {Number(detailOrder.discount) > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Desconto</span>
                    <span className="text-accent">-{formatPrice(Number(detailOrder.discount))}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Frete</span>
                  <span>{Number(detailOrder.delivery_fee) > 0 ? formatPrice(Number(detailOrder.delivery_fee)) : "Grátis"}</span>
                </div>
                <div className="flex justify-between font-semibold text-base pt-1 border-t">
                  <span>Total</span>
                  <span>{formatPrice(Number(detailOrder.total))}</span>
                </div>
              </div>

              <Separator />

              {/* Shipping info */}
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Entrega</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-muted/30 rounded-lg p-3">
                  <Detail label="Método" value={detailOrder.shipping_method_name || methodLabels[detailOrder.payment_method] || "—"} />
                  <Detail label="Transportadora" value={detailOrder.shipping_carrier || "—"} />
                  <Detail label="Prazo estimado" value={detailOrder.shipping_estimated_days ? `${detailOrder.shipping_estimated_days} dias úteis` : "—"} />
                  <Detail label="Frete" value={Number(detailOrder.delivery_fee) > 0 ? formatPrice(Number(detailOrder.delivery_fee)) : "Grátis"} />
                  <Detail label="CEP destino" value={detailOrder.shipping_cep || "—"} mono />
                  <Detail label="Código serviço" value={detailOrder.shipping_service_code || "—"} mono />
                </div>

                {/* Endereço completo de entrega */}
                {(detailOrder.shipping_street || detailOrder.shipping_city) && (
                  <div className="mt-3 bg-accent/5 border border-accent/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-accent mb-1.5 uppercase tracking-wider">📦 Endereço para Postagem</p>
                    <p className="text-sm font-medium text-foreground">
                      {[
                        detailOrder.shipping_street,
                        detailOrder.shipping_number && `nº ${detailOrder.shipping_number}`,
                        detailOrder.shipping_complement,
                      ].filter(Boolean).join(", ")}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {[detailOrder.shipping_neighborhood, detailOrder.shipping_city, detailOrder.shipping_state].filter(Boolean).join(" — ")}
                      {detailOrder.shipping_cep ? ` · CEP ${detailOrder.shipping_cep}` : ""}
                    </p>
                  </div>
                )}
              </div>

              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Pagamento</p>
                {paymentTx ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-muted/30 rounded-lg p-3">
                    <Detail label="Gateway" value={paymentTx.gateway === "mercado_pago" ? "Mercado Pago" : paymentTx.gateway} />
                    <Detail label="Método" value={methodLabels[paymentTx.method] || paymentTx.method} />
                    <Detail label="Status Pgto">
                      <Badge variant={
                        paymentTx.status === "approved" ? "default" :
                        paymentTx.status === "rejected" || paymentTx.status === "cancelled" ? "destructive" : "secondary"
                      }>
                        {paymentTx.status === "approved" ? "Aprovado" :
                         paymentTx.status === "pending" ? "Pendente" :
                         paymentTx.status === "rejected" ? "Recusado" :
                         paymentTx.status}
                      </Badge>
                    </Detail>
                    <Detail label="Valor Pago" value={formatPrice(Number(paymentTx.amount))} />
                    <Detail label="ID Transação" value={paymentTx.external_id || "—"} mono />
                    <Detail label="Data Pgto" value={new Date(paymentTx.created_at).toLocaleString("pt-BR")} />
                  </div>
                ) : (
                  <div className="bg-muted/30 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground">
                      {detailOrder.payment_method
                        ? `Método: ${methodLabels[detailOrder.payment_method] || detailOrder.payment_method} — Sem transação registrada`
                        : "Nenhuma informação de pagamento disponível."}
                    </p>
                  </div>
                )}
              </div>

              {detailOrder.notes && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Observações</p>
                    <p className="text-sm">{detailOrder.notes}</p>
                  </div>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Detalhe do pedido do delivery (origem: este navegador) */}
      <Dialog open={!!deliveryDetail} onOpenChange={(open) => !open && setDeliveryDetail(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedido do delivery {deliveryDetail?.code}</DialogTitle>
          </DialogHeader>
          {deliveryDetail && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Detail label="Cliente" value={deliveryDetail.customerName} />
                <Detail label="Telefone" value={deliveryDetail.customerPhone} mono />
                <Detail label="Data" value={new Date(deliveryDetail.createdAt).toLocaleString("pt-BR")} />
                <Detail label="Modo" value={deliveryDetail.mode === "entrega" ? "Entrega" : "Retirada no local"} />
                <Detail label="Pagamento" value={DELIVERY_PAYMENT_LABELS[deliveryDetail.paymentMethod]} />
                <Detail label="Status">
                  <Select value={deliveryDetail.status} onValueChange={(v) => handleDeliveryStatusChange(deliveryDetail.code, v as DeliveryOrderStatus)}>
                    <SelectTrigger className="h-8 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{deliveryStatusMap[s].label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Detail>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Funcionário responsável</p>
                  <Input
                    value={deliveryDetail.employeeName || ""}
                    onChange={(e) => setDeliveryDetail({ ...deliveryDetail, employeeName: e.target.value })}
                    placeholder="A definir"
                  />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground">Tempo de preparo (min)</p>
                  <Input
                    type="number"
                    value={deliveryDetail.prepTimeMinutes ?? ""}
                    onChange={(e) => setDeliveryDetail({ ...deliveryDetail, prepTimeMinutes: e.target.value === "" ? undefined : Number(e.target.value) })}
                    placeholder="Ex.: 30"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleSaveDeliveryDetail}>Salvar responsável e tempo</Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toast({ title: "Impressão não configurada", description: "A impressora do delivery ainda está a definir; nada foi impresso." })}
                >
                  <Printer className="h-3.5 w-3.5 mr-1.5" /> Imprimir
                </Button>
                {buildWhatsAppUrl(deliveryDetail) ? (
                  <Button size="sm" variant="outline" asChild>
                    <a href={buildWhatsAppUrl(deliveryDetail) as string} target="_blank" rel="noreferrer">
                      <MessageCircle className="h-3.5 w-3.5 mr-1.5" /> WhatsApp
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled>WhatsApp</Button>
                )}
              </div>
              {deliveryDetail.mode === "entrega" && deliveryDetail.address && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Endereço de entrega</p>
                  <p className="text-sm">
                    {deliveryDetail.address.street}, {deliveryDetail.address.number}
                    {deliveryDetail.address.complement ? ` - ${deliveryDetail.address.complement}` : ""}, {deliveryDetail.address.neighborhood}, {deliveryDetail.address.city}/{deliveryDetail.address.state} - CEP {deliveryDetail.address.cep}
                  </p>
                </div>
              )}
              {deliveryDetail.scheduledAt && (
                <p className="text-sm text-muted-foreground">Agendado para: {new Date(deliveryDetail.scheduledAt).toLocaleString("pt-BR")}</p>
              )}
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Itens do pedido</p>
                <div className="space-y-2">
                  {deliveryDetail.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.quantity}x {item.weight} × {formatBRL(item.unitPrice)}
                        </p>
                        {item.observation && (
                          <p className="text-xs text-muted-foreground">Observação: {item.observation}</p>
                        )}
                      </div>
                      <span className="font-medium">{formatBRL(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Separator />
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBRL(deliveryDetail.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Taxa de entrega</span>
                  <span>{deliveryDetail.deliveryFee > 0 ? formatBRL(deliveryDetail.deliveryFee) : "Grátis"}</span>
                </div>
                {deliveryDetail.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Desconto</span>
                    <span className="text-accent">-{formatBRL(deliveryDetail.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-base pt-1 border-t">
                  <span>Total</span>
                  <span>{formatBRL(deliveryDetail.total)}</span>
                </div>
                {deliveryDetail.paymentMethod === "dinheiro" && deliveryDetail.changeFor && (
                  <p className="text-sm text-muted-foreground">Troco para: {deliveryDetail.changeFor}</p>
                )}
                {deliveryDetail.notes && (
                  <p className="text-sm text-muted-foreground">Observação do pedido: {deliveryDetail.notes}</p>
                )}
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Resumo</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Total de itens</span><span>{deliveryDetail.items.reduce((sum, item) => sum + item.quantity, 0)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Taxa de entrega</span><span>{deliveryDetail.deliveryFee > 0 ? formatBRL(deliveryDetail.deliveryFee) : "Grátis"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Cupom</span><span>{deliveryDetail.couponCode || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Desconto</span><span>{deliveryDetail.discount > 0 ? `-${formatBRL(deliveryDetail.discount)}` : formatBRL(0)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatBRL(deliveryDetail.subtotal)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{formatBRL(deliveryDetail.total)}</span></div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Origem: este navegador. A mudança de status fica salva aqui e
                não vai ao Supabase nem à impressora.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, mono, children }: { label: string; value?: string; mono?: boolean; children?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      {children || <p className={`font-medium ${mono ? "font-mono text-xs" : ""}`}>{value}</p>}
    </div>
  );
}

