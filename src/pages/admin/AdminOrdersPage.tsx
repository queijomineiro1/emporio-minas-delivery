// Ver Pedidos — gerenciamento de pedidos do delivery.
//
// Estrutura replicada do painel lojista observado (print "Ver
// Pedidos"): uma só tabela CÓDIGO / DATA / ORIGEM / CLIENTE / TOTAL /
// STATUS / AÇÃO, com filtros Todos / Hoje / 7 dias / 30 dias, busca,
// filtros avançados, status alterável na própria linha, botões de
// ação por pedido (ver, editar, imprimir, tempos, WhatsApp, copiar
// código, excluir), paginação e botão Monitor (KDS). Identidade
// Empório (dourado/creme/vermelho) no lugar do laranja do modelo.
// Sem Comandas/Mesas, sem Caixa: só delivery (Entrega/Retirada).
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search, Eye, Pencil, Printer, Clock, MessageCircle, Copy, Trash2,
  RefreshCw, List, LayoutGrid, Settings2, Monitor, ChevronLeft,
  ChevronRight, ChevronsLeft, ChevronsRight, CheckCircle2, XCircle,
  Hourglass, Truck, Package, ChefHat, BadgeCheck, SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getOrders, updateOrderStatus, deleteOrder, getCustomers } from "@/services/adminService";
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
import {
  STORE_STATUS_OPTIONS,
  byStatus,
  inPeriod,
  unifyOrders,
  type PeriodKey,
  type UnifiedOrder,
  type UnifiedOrderStatus,
} from "@/lib/adminOrders";
import { formatBRL } from "@/config/delivery";

const PAGE_SIZE = 10;

const statusMeta: Record<UnifiedOrderStatus, { label: string; cls: string; icon: React.ElementType }> = {
  "Novo": { label: "Novo", cls: "bg-amber-100 text-amber-800 border-amber-200", icon: Clock },
  "Aguardando": { label: "Aguardando", cls: "bg-amber-100 text-amber-800 border-amber-200", icon: Hourglass },
  "Em preparo": { label: "Em preparo", cls: "bg-orange-100 text-orange-800 border-orange-200", icon: ChefHat },
  "Em Rota": { label: "Em Rota", cls: "bg-sky-100 text-sky-800 border-sky-200", icon: Truck },
  "Aguardando retirada": { label: "Aguardando retirada", cls: "bg-violet-100 text-violet-800 border-violet-200", icon: Package },
  "Pronto": { label: "Pronto", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
  "Finalizado": { label: "Finalizado", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: BadgeCheck },
  "Cancelado": { label: "Cancelado", cls: "bg-red-100 text-red-800 border-red-200", icon: XCircle },
  "Excluído": { label: "Excluído", cls: "bg-zinc-100 text-zinc-600 border-zinc-200", icon: Trash2 },
};

const methodLabels: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  boleto: "Boleto",
};

const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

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

interface OrdersSettings {
  viewType: "table" | "cards";
  autoRefreshSeconds: number;
  showPhone: boolean;
  showClientName: boolean;
  sound: boolean;
  notifyNew: boolean;
}

const SETTINGS_KEY = "emporio-admin-orders-settings";
const DEFAULT_SETTINGS: OrdersSettings = {
  viewType: "table",
  autoRefreshSeconds: 30,
  showPhone: true,
  showClientName: true,
  sound: true,
  notifyNew: true,
};

function loadSettings(): OrdersSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function AdminOrdersPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodKey>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [originFilter, setOriginFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<OrdersSettings>(loadSettings);
  const [page, setPage] = useState(1);

  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [storeOrders, setStoreOrders] = useState<any[]>([]);
  const [profileNames, setProfileNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const [detailOrder, setDetailOrder] = useState<any | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [paymentTx, setPaymentTx] = useState<PaymentTx | null>(null);
  const [profileName, setProfileName] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [deliveryDetail, setDeliveryDetail] = useState<DeliveryOrder | null>(null);
  const [timesOrder, setTimesOrder] = useState<UnifiedOrder | null>(null);

  const reload = () => {
    setDeliveryOrders(loadDeliveryOrders());
    getOrders().then((r) => setStoreOrders(r.data || []));
    getCustomers().then((r) => {
      const map: Record<string, string> = {};
      (r.data || []).forEach((c: any) => {
        map[c.id] = c.full_name || c.email || "Cliente da loja";
      });
      setProfileNames(map);
    });
  };

  useEffect(() => {
    reload();
    setLoading(false);
  }, []);

  // Atualização automática da lista, no modelo do painel lojista (30s).
  useEffect(() => {
    if (!settings.autoRefreshSeconds || settings.autoRefreshSeconds <= 0) return;
    const id = setInterval(reload, settings.autoRefreshSeconds * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.autoRefreshSeconds]);

  // Link direto do KDS (?code=...): abre o detalhe do pedido.
  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) return;
    const found = loadDeliveryOrders().find((o) => o.code === code);
    if (found) setDeliveryDetail(found);
  }, [searchParams]);

  const saveSettings = (patch: Partial<OrdersSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // sem armazenamento: a preferência só vale nesta sessão
      }
      return next;
    });
  };

  const unified = useMemo(
    () => unifyOrders(deliveryOrders, storeOrders, profileNames),
    [deliveryOrders, storeOrders, profileNames]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return unified.filter((o) => {
      const matchSearch =
        !q ||
        o.code.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.replace(/\D/g, "").includes(q.replace(/\D/g, ""));
      const matchStatus = statusFilter === "all" || o.status === statusFilter;
      const matchOrigin =
        originFilter === "all" ||
        (originFilter === "catalogo" && o.source === "delivery") ||
        (originFilter === "loja" && o.source === "loja");
      const matchMode = modeFilter === "all" || o.mode === modeFilter;
      const matchPayment = paymentFilter === "all" || o.paymentKey === paymentFilter;
      return matchSearch && matchStatus && matchOrigin && matchMode && matchPayment && inPeriod(o.createdAt, period);
    });
  }, [unified, search, statusFilter, originFilter, modeFilter, paymentFilter, period]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const statusCounts = useMemo(() => byStatus(filtered), [filtered]);

  const handleStatusChange = (row: UnifiedOrder, newStatus: string) => {
    if (row.source === "delivery") {
      const s = newStatus as DeliveryOrderStatus;
      updateDeliveryOrderStatus(row.code, s);
      setDeliveryOrders((prev) =>
        prev.map((o) => (o.code === row.code ? { ...o, status: s } : o))
      );
      setDeliveryDetail((prev) => (prev?.code === row.code ? { ...prev, status: s } : prev));
    } else {
      updateOrderStatus(row.storeOrder.id, newStatus).then(({ error }) => {
        if (error) {
          toast({ title: "Erro", description: error, variant: "destructive" });
          return;
        }
        toast({ title: "Status atualizado!" });
      });
      setStoreOrders((prev) =>
        prev.map((o) => (o.id === row.storeOrder.id ? { ...o, status: newStatus } : o))
      );
      if (detailOrder?.id === row.storeOrder.id) {
        setDetailOrder({ ...detailOrder, status: newStatus });
      }
      return;
    }
    toast({ title: "Status atualizado!" });
  };

  const handleDelete = (row: UnifiedOrder) => {
    if (row.source === "delivery") {
      if (!confirm(`Excluir o pedido ${row.code}? Ele ficará com o status Excluído.`)) return;
      deleteDeliveryOrder(row.code);
      setDeliveryOrders((prev) =>
        prev.map((o) => (o.code === row.code ? { ...o, status: "Excluído" as DeliveryOrderStatus } : o))
      );
      setDeliveryDetail((prev) => (prev?.code === row.code ? { ...prev, status: "Excluído" as DeliveryOrderStatus } : prev));
      toast({ title: "Pedido excluído!" });
      return;
    }
    deleteOrder(row.storeOrder.id).then(({ error }) => {
      if (error) {
        toast({ title: "Erro ao excluir", description: error, variant: "destructive" });
        return;
      }
      setStoreOrders((prev) => prev.filter((x) => x.id !== row.storeOrder.id));
      toast({ title: "Pedido excluído!" });
    });
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    toast({ title: "Código copiado!", description: code });
  };

  const handlePrint = () => {
    toast({
      title: "Impressão não configurada",
      description: "A impressora do delivery ainda está a definir; nada foi impresso.",
    });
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

  const openStoreDetail = async (row: UnifiedOrder) => {
    const order = row.storeOrder;
    setDetailOrder(order);
    setLoadingDetail(true);
    setOrderItems([]);
    setPaymentTx(null);
    setProfileName("");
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

  const openRowDetail = (row: UnifiedOrder) => {
    if (row.source === "delivery" && row.deliveryOrder) setDeliveryDetail(row.deliveryOrder);
    else openStoreDetail(row);
  };

  const statusOptions = (row: UnifiedOrder) =>
    row.source === "delivery"
      ? DELIVERY_ORDER_STATUSES.map((s) => ({ value: s, label: s }))
      : STORE_STATUS_OPTIONS;

  const renderStatusSelect = (row: UnifiedOrder) => {
    const meta = statusMeta[row.status];
    const Icon = meta.icon;
    return (
      <Select
        value={row.source === "delivery" ? row.status : row.rawStatus}
        onValueChange={(v) => handleStatusChange(row, v)}
      >
        <SelectTrigger
          className={`h-8 w-auto gap-1.5 rounded-full border text-xs font-semibold ${meta.cls}`}
        >
          <Icon className="h-3.5 w-3.5" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {statusOptions(row).map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  const renderActions = (row: UnifiedOrder) => {
    const waUrl =
      row.source === "delivery" && row.deliveryOrder
        ? buildWhatsAppUrl(row.deliveryOrder)
        : null;
    return (
      <div className="flex items-center gap-1">
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-cyan-500 hover:bg-cyan-600 text-white"
          title="Ver pedido"
          onClick={() => openRowDetail(row)}
        >
          <Eye className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white"
          title="Editar pedido"
          onClick={() => openRowDetail(row)}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-green-600 hover:bg-green-700 text-white"
          title="Imprimir pedido"
          onClick={handlePrint}
        >
          <Printer className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-slate-800 hover:bg-slate-900 text-white"
          title="Tempos do pedido"
          onClick={() => setTimesOrder(row)}
        >
          <Clock className="h-3.5 w-3.5" />
        </Button>
        {waUrl ? (
          <Button
            size="icon"
            className="h-8 w-8 rounded-md bg-green-500 hover:bg-green-600 text-white"
            title="Enviar no WhatsApp"
            asChild
          >
            <a href={waUrl} target="_blank" rel="noreferrer">
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          </Button>
        ) : (
          <Button
            size="icon"
            className="h-8 w-8 rounded-md bg-green-500/40 text-white"
            title="WhatsApp indisponível: telefone do cliente não está nesta lista"
            onClick={() =>
              toast({ title: "WhatsApp indisponível", description: "O telefone deste cliente não está nesta lista. Abra o detalhe do pedido para ver os dados." })
            }
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-amber-600 hover:bg-amber-700 text-white"
          title="Copiar código do pedido"
          onClick={() => handleCopyCode(row.code)}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-red-600 hover:bg-red-700 text-white"
          title="Excluir pedido"
          onClick={() => handleDelete(row)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  };

  const periodPills: Array<{ value: PeriodKey; label: string }> = [
    { value: "all", label: "Todos" },
    { value: "today", label: "Hoje" },
    { value: "7d", label: "7 dias" },
    { value: "30d", label: "30 dias" },
  ];

  return (
    <div className="space-y-4">
      {/* Abas: só Pedidos (sem Comandas/Mesas, fora do escopo do delivery). */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button className="rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white">
            Pedidos
          </Button>
          <span className="text-sm text-muted-foreground">
            {filtered.length} pedido{filtered.length === 1 ? "" : "s"} · {formatBRL(filtered.reduce((s, o) => s + o.total, 0))}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
          <Settings2 className="h-4 w-4 mr-1.5" /> Definições
        </Button>
      </div>

      {/* Filtros de período, no modelo do painel lojista. */}
      <div className="flex flex-wrap items-center gap-2">
        {periodPills.map((p) => (
          <Button
            key={p.value}
            type="button"
            size="sm"
            onClick={() => {
              setPeriod(p.value);
              setPage(1);
            }}
            className={
              period === p.value
                ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white"
                : "rounded-full bg-white border border-[#E5DDCF] text-[#1A1613] hover:bg-[#FAF7F2]"
            }
          >
            {p.label}
          </Button>
        ))}
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            placeholder="Buscar pedido, cliente ou telefone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="max-w-xs bg-white"
          />
        </div>
        <Button
          variant="outline"
          size="icon"
          title="Filtros avançados"
          onClick={() => setShowFilters((v) => !v)}
          className={showFilters ? "bg-[#FAF7F2]" : ""}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" title="Atualizar página" onClick={reload}>
          <RefreshCw className="h-4 w-4" />
        </Button>
        <div className="flex rounded-md border overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            title="Ver como tabela"
            className={settings.viewType === "table" ? "bg-[#C98D1B] text-white hover:bg-[#B07D18] hover:text-white rounded-none" : "rounded-none"}
            onClick={() => saveSettings({ viewType: "table" })}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Ver como cartões"
            className={settings.viewType === "cards" ? "bg-[#C98D1B] text-white hover:bg-[#B07D18] hover:text-white rounded-none" : "rounded-none"}
            onClick={() => saveSettings({ viewType: "cards" })}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {showFilters && (
        <Card>
          <CardContent className="p-4 flex flex-wrap gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  {DELIVERY_ORDER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{statusMeta[s].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Origem</Label>
              <Select value={originFilter} onValueChange={(v) => { setOriginFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as origens</SelectItem>
                  <SelectItem value="catalogo">Catálogo (delivery)</SelectItem>
                  <SelectItem value="loja">Loja</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tipo de entrega</Label>
              <Select value={modeFilter} onValueChange={(v) => { setModeFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Entrega e retirada</SelectItem>
                  <SelectItem value="entrega">Entrega</SelectItem>
                  <SelectItem value="retirada">Retirada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Pagamento</Label>
              <Select value={paymentFilter} onValueChange={(v) => { setPaymentFilter(v); setPage(1); }}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os pagamentos</SelectItem>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao_maquininha">Cartão na maquininha</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="pix">Pix</SelectItem>
                  <SelectItem value="credit_card">Cartão de Crédito</SelectItem>
                  <SelectItem value="debit_card">Cartão de Débito</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Resumo por status</Label>
              <p className="text-xs text-muted-foreground pt-2">
                {statusCounts.map((r) => `${r.status}: ${r.count}`).join(" · ") || "Sem pedidos no filtro."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando pedidos...</p>
      ) : settings.viewType === "cards" ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {pageRows.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-full py-8 text-center">Nenhum pedido encontrado.</p>
          )}
          {pageRows.map((row) => (
            <Card key={row.key}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold">{row.code}</p>
                    <p className="text-xs text-muted-foreground">{fmtDateTime(row.createdAt)} · {row.origin}</p>
                  </div>
                  {renderStatusSelect(row)}
                </div>
                {settings.showClientName && (
                  <p className="text-sm font-medium">{row.customerName}</p>
                )}
                {settings.showPhone && row.customerPhone && (
                  <p className="text-xs text-muted-foreground">{row.customerPhone}</p>
                )}
                <p className="text-xs text-muted-foreground">{row.modeLabel} · {row.payment}</p>
                <div className="flex items-center justify-between">
                  <span className="font-bold">{formatBRL(row.total)}</span>
                  {renderActions(row)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#1A1613] hover:bg-[#1A1613]">
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Código</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Data</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Origem</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Cliente</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Total</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      Nenhum pedido encontrado.
                    </TableCell>
                  </TableRow>
                )}
                {pageRows.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="font-mono text-sm font-medium">{row.code}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap">{fmtDateTime(row.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.origin}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {settings.showClientName ? row.customerName : "—"}
                      {settings.showPhone && row.customerPhone && (
                        <span className="block text-xs text-muted-foreground">{row.customerPhone}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-bold whitespace-nowrap">{formatBRL(row.total)}</TableCell>
                    <TableCell>{renderStatusSelect(row)}</TableCell>
                    <TableCell>{renderActions(row)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Paginação + Monitor, no modelo do painel lojista. */}
      <div className="flex items-center justify-center gap-1 pt-1">
        <Button variant="ghost" size="icon" disabled={currentPage <= 1} onClick={() => setPage(1)} title="Primeira página">
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} title="Página anterior">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => Math.abs(p - currentPage) <= 2 || p === 1 || p === totalPages)
          .map((p) => (
            <Button
              key={p}
              size="sm"
              onClick={() => setPage(p)}
              className={p === currentPage ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white" : "rounded-full"}
              variant={p === currentPage ? "default" : "ghost"}
            >
              {p}
            </Button>
          ))}
        <Button variant="ghost" size="icon" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} title="Próxima página">
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" disabled={currentPage >= totalPages} onClick={() => setPage(totalPages)} title="Última página">
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex justify-center">
        <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => navigate("/painel/admin/kds")}>
          <Monitor className="h-4 w-4 mr-2" /> Monitor
        </Button>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Pedidos do delivery ficam salvos neste navegador; pedidos da loja vêm do Supabase.
        A mudança de status do delivery não vai ao Supabase nem à impressora.
      </p>

      {/* Detalhe do pedido da loja (Supabase) */}
      <Dialog open={!!detailOrder} onOpenChange={(open) => !open && setDetailOrder(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedido {detailOrder?.order_number}</DialogTitle>
          </DialogHeader>
          {detailOrder && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Detail label="Cliente" value={profileName || "—"} />
                <Detail label="Data" value={new Date(detailOrder.created_at).toLocaleString("pt-BR")} />
                <Detail label="Status">
                  <Select
                    value={detailOrder.status}
                    onValueChange={(v) => {
                      updateOrderStatus(detailOrder.id, v).then(({ error }) => {
                        if (error) {
                          toast({ title: "Erro", description: error, variant: "destructive" });
                          return;
                        }
                        toast({ title: "Status atualizado!" });
                      });
                      setStoreOrders((prev) => prev.map((o) => (o.id === detailOrder.id ? { ...o, status: v } : o)));
                      setDetailOrder({ ...detailOrder, status: v });
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STORE_STATUS_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Detail>
              </div>
              <Separator />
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
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Pagamento</p>
                {paymentTx ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-muted/30 rounded-lg p-3">
                    <Detail label="Gateway" value={paymentTx.gateway === "mercado_pago" ? "Mercado Pago" : paymentTx.gateway} />
                    <Detail label="Método" value={methodLabels[paymentTx.method] || paymentTx.method} />
                    <Detail label="Status Pgto">
                      <Badge variant={paymentTx.status === "approved" ? "default" : paymentTx.status === "rejected" || paymentTx.status === "cancelled" ? "destructive" : "secondary"}>
                        {paymentTx.status === "approved" ? "Aprovado" : paymentTx.status === "pending" ? "Pendente" : paymentTx.status === "rejected" ? "Recusado" : paymentTx.status}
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
                  <Select
                    value={deliveryDetail.status}
                    onValueChange={(v) => {
                      const s = v as DeliveryOrderStatus;
                      updateDeliveryOrderStatus(deliveryDetail.code, s);
                      setDeliveryOrders((prev) => prev.map((o) => (o.code === deliveryDetail.code ? { ...o, status: s } : o)));
                      setDeliveryDetail({ ...deliveryDetail, status: s });
                      toast({ title: "Status atualizado!" });
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{statusMeta[s].label}</SelectItem>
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
                <Button size="sm" variant="outline" onClick={handlePrint}>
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

      {/* Tempos do pedido */}
      <Dialog open={!!timesOrder} onOpenChange={(open) => !open && setTimesOrder(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tempos do pedido {timesOrder?.code}</DialogTitle>
          </DialogHeader>
          {timesOrder && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Criado em</span><span>{new Date(timesOrder.createdAt).toLocaleString("pt-BR")}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tempo desde o pedido</span><span>{Math.max(0, Math.round((Date.now() - new Date(timesOrder.createdAt).getTime()) / 60000))} min</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Tempo de preparo</span><span>{timesOrder.prepTimeMinutes ? `${timesOrder.prepTimeMinutes} min` : "Não registrado"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Agendado para</span><span>{timesOrder.scheduledAt ? new Date(timesOrder.scheduledAt).toLocaleString("pt-BR") : "Sem agendamento"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Modo</span><span>{timesOrder.modeLabel}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span>{statusMeta[timesOrder.status].label}</span></div>
              <p className="text-xs text-muted-foreground pt-2">
                Tempo de espera e tempo de entrega ainda não são registrados
                automaticamente; o tempo de preparo vem do campo editável no
                detalhe do pedido.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Definições da tela de pedidos, no modelo do painel lojista. */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Definições da tela de pedidos</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-sm">
            <div className="space-y-1.5">
              <Label>Tipo de visualização</Label>
              <div className="flex gap-2">
                <Button variant={settings.viewType === "table" ? "default" : "outline"} size="sm" onClick={() => saveSettings({ viewType: "table" })}>Tabela</Button>
                <Button variant={settings.viewType === "cards" ? "default" : "outline"} size="sm" onClick={() => saveSettings({ viewType: "cards" })}>Cartões</Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Tempo para atualização dos pedidos</Label>
              <Select
                value={String(settings.autoRefreshSeconds)}
                onValueChange={(v) => saveSettings({ autoRefreshSeconds: Number(v) })}
              >
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Desligado</SelectItem>
                  <SelectItem value="15">15 segundos</SelectItem>
                  <SelectItem value="30">30 segundos</SelectItem>
                  <SelectItem value="60">60 segundos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Modo de impressão</Label>
              <p className="text-xs text-muted-foreground">
                Manual. A impressão automática depende da impressora, que
                ainda está a definir; nada é impresso por enquanto.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Exibir o telefone do cliente</Label>
              <Switch checked={settings.showPhone} onCheckedChange={(v) => saveSettings({ showPhone: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Exibir o nome do cliente</Label>
              <Switch checked={settings.showClientName} onCheckedChange={(v) => saveSettings({ showClientName: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Som de notificação</Label>
              <Switch checked={settings.sound} onCheckedChange={(v) => saveSettings({ sound: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Notificação de novos pedidos</Label>
              <Switch checked={settings.notifyNew} onCheckedChange={(v) => saveSettings({ notifyNew: v })} />
            </div>
            <p className="text-xs text-muted-foreground">
              As preferências ficam salvas neste navegador.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSettingsOpen(false)}>Fechar</Button>
            </div>
          </div>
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
