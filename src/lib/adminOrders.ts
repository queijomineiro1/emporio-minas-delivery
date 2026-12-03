// ─────────────────────────────────────────────────────────────────
// Modelo unificado de pedidos do painel do delivery.
//
// Estrutura primeiro: os pedidos do delivery (localStorage, checkout
// do delivery) e os pedidos da loja (Supabase, e-commerce) viram uma
// só lista, no formato da tabela "Ver Pedidos" do painel lojista
// observado (CÓDIGO / DATA / ORIGEM / CLIENTE / TOTAL / STATUS /
// AÇÃO). O fluxo de status é o do painel lojista observado ao vivo
// em 03/12/2026: Aceito, Preparando, Pronto, Saiu P/ Entrega,
// Entregue (& Pendente / & Pago), Cancelado e Excluído. Nada aqui
// inventa dado: só normaliza e agrega o que já existe nas duas fontes.
// ─────────────────────────────────────────────────────────────────
import {
  DELIVERY_PAYMENT_LABELS,
  loadDeliveryOrders,
  type DeliveryOrder,
  type DeliveryOrderStatus,
} from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";

export type OrderSource = "delivery" | "loja";

export type UnifiedOrderStatus =
  | "Aceito"
  | "Preparando"
  | "Pronto"
  | "Saiu P/ Entrega"
  | "Entregue"
  | "Entregue & Pendente"
  | "Entregue & Pago"
  | "Cancelado"
  | "Excluído";

export interface UnifiedOrderItem {
  name: string;
  weight?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  productId?: number;
  observation?: string;
}

export interface UnifiedOrder {
  /** Chave estável da linha: delivery usa o código, loja usa "loja-<id>". */
  key: string;
  code: string;
  source: OrderSource;
  /** Origem exibida na tabela: Catálogo (delivery) ou Loja. */
  origin: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  mode: "entrega" | "retirada";
  modeLabel: string;
  payment: string;
  paymentKey: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  couponCode?: string;
  notes?: string;
  /** Status normalizado, no vocabulário do delivery. */
  status: UnifiedOrderStatus;
  /** Status cru da fonte, para gravar de volta. */
  rawStatus: string;
  items: UnifiedOrderItem[];
  prepTimeMinutes?: number;
  employeeName?: string;
  scheduledAt: string | null;
  addressText: string;
  /** Pedido cru do delivery (só quando source = delivery). */
  deliveryOrder?: DeliveryOrder;
  /** Pedido cru da loja (só quando source = loja). */
  storeOrder?: any;
}

// ── Mapeamento de status da loja (Supabase) para o vocabulário do delivery ──
export const STORE_STATUS_MAP: Record<string, UnifiedOrderStatus> = {
  pending: "Aceito",
  pending_payment: "Aceito",
  paid: "Aceito",
  confirmed: "Aceito",
  preparing: "Preparando",
  shipped: "Saiu P/ Entrega",
  delivered: "Entregue & Pago",
  cancelled: "Cancelado",
  payment_failed: "Cancelado",
  refunded: "Excluído",
};

export const STORE_STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "pending", label: "Aceito" },
  { value: "pending_payment", label: "Aceito" },
  { value: "paid", label: "Aceito" },
  { value: "confirmed", label: "Aceito" },
  { value: "preparing", label: "Preparando" },
  { value: "shipped", label: "Saiu P/ Entrega" },
  { value: "delivered", label: "Entregue & Pago" },
  { value: "cancelled", label: "Cancelado" },
];

const STORE_PAYMENT_LABELS: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  boleto: "Boleto",
  dinheiro: "Dinheiro",
};

export function unifyDeliveryOrder(o: DeliveryOrder): UnifiedOrder {
  const addressText =
    o.mode === "retirada"
      ? "Retirada no local"
      : o.address
        ? `${o.address.street}, ${o.address.number}${
            o.address.complement ? ` - ${o.address.complement}` : ""
          }, ${o.address.neighborhood}, ${o.address.city}/${o.address.state} - CEP ${o.address.cep}`
        : "Endereço não informado";
  return {
    key: o.code,
    code: o.code,
    source: "delivery",
    origin: "Catálogo",
    createdAt: o.createdAt,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    mode: o.mode,
    modeLabel: o.mode === "entrega" ? "Entrega" : "Retirada",
    payment: DELIVERY_PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod,
    paymentKey: o.paymentMethod,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    discount: o.discount,
    total: o.total,
    couponCode: o.couponCode,
    notes: o.notes,
    status: o.status as UnifiedOrderStatus,
    rawStatus: o.status,
    items: o.items.map((i) => ({
      name: i.name,
      weight: i.weight,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      totalPrice: i.totalPrice,
      productId: i.productId,
      observation: i.observation,
    })),
    prepTimeMinutes: o.prepTimeMinutes,
    employeeName: o.employeeName,
    scheduledAt: o.scheduledAt,
    addressText,
    deliveryOrder: o,
  };
}

export function unifyStoreOrder(o: any, profileName?: string): UnifiedOrder {
  const rawStatus = String(o.status || "pending");
  const mode: "entrega" | "retirada" =
    o.shipping_method_name && /retirada|balc[oã]o/i.test(o.shipping_method_name)
      ? "retirada"
      : "entrega";
  const addressText =
    o.shipping_street || o.shipping_city
      ? [
          o.shipping_street,
          o.shipping_number && `nº ${o.shipping_number}`,
          o.shipping_complement,
        ]
          .filter(Boolean)
          .join(", ") +
        " — " +
        [o.shipping_neighborhood, o.shipping_city, o.shipping_state]
          .filter(Boolean)
          .join(" — ") +
        (o.shipping_cep ? ` · CEP ${o.shipping_cep}` : "")
      : "Endereço não informado";
  return {
    key: `loja-${o.id}`,
    code: o.order_number || `Pedido #${o.id}`,
    source: "loja",
    origin: "Loja",
    createdAt: o.created_at,
    customerName: profileName || "Cliente da loja",
    customerPhone: "",
    mode,
    modeLabel: mode === "entrega" ? "Entrega" : "Retirada",
    payment: STORE_PAYMENT_LABELS[o.payment_method] || o.payment_method || "—",
    paymentKey: o.payment_method || "",
    subtotal: Number(o.subtotal) || 0,
    deliveryFee: Number(o.delivery_fee) || 0,
    discount: Number(o.discount) || 0,
    total: Number(o.total) || 0,
    notes: o.notes,
    status: STORE_STATUS_MAP[rawStatus] || "Aceito",
    rawStatus,
    items: [],
    scheduledAt: null,
    addressText,
    storeOrder: o,
  };
}

/** Junta as duas fontes numa só lista, mais recentes primeiro. */
export function unifyOrders(
  delivery: DeliveryOrder[],
  store: any[],
  profileNames: Record<string, string> = {}
): UnifiedOrder[] {
  const list: UnifiedOrder[] = [
    ...delivery.map(unifyDeliveryOrder),
    ...store.map((o) => unifyStoreOrder(o, profileNames[o.user_id])),
  ];
  return list.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function loadUnifiedDeliveryOrders(): UnifiedOrder[] {
  return loadDeliveryOrders().map(unifyDeliveryOrder);
}

// ── Filtros ────────────────────────────────────────────────────────
export type PeriodKey = "all" | "today" | "7d" | "30d" | "custom";

export function inPeriod(
  dateIso: string,
  period: PeriodKey,
  customStart = "",
  customEnd = ""
): boolean {
  const t = new Date(dateIso).getTime();
  if (Number.isNaN(t)) return false;
  const now = Date.now();
  if (period === "today")
    return t >= new Date(new Date().toDateString()).getTime();
  if (period === "7d") return t >= now - 7 * 24 * 60 * 60 * 1000;
  if (period === "30d") return t >= now - 30 * 24 * 60 * 60 * 1000;
  if (period === "custom") {
    if (customStart) {
      const start = new Date(`${customStart}T00:00:00`).getTime();
      if (t < start) return false;
    }
    if (customEnd) {
      const end = new Date(`${customEnd}T23:59:59`).getTime();
      if (t > end) return false;
    }
  }
  return true;
}

/** Início/fim do período anterior, de mesmo tamanho, para comparação. */
export function previousPeriodRange(
  period: PeriodKey,
  customStart = "",
  customEnd = ""
): { start: number; end: number } | null {
  const now = Date.now();
  const todayStart = new Date(new Date().toDateString()).getTime();
  if (period === "today") return { start: todayStart - 86400000, end: todayStart };
  if (period === "7d")
    return { start: now - 14 * 86400000, end: now - 7 * 86400000 };
  if (period === "30d")
    return { start: now - 60 * 86400000, end: now - 30 * 86400000 };
  if (period === "custom" && customStart && customEnd) {
    const start = new Date(`${customStart}T00:00:00`).getTime();
    const end = new Date(`${customEnd}T23:59:59`).getTime();
    const len = end - start;
    return { start: start - len, end: start };
  }
  return null;
}

export function deltaPercent(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : null;
  return ((current - previous) / previous) * 100;
}

// ── Agregações (tudo a partir da lista unificada) ──────────────────
export interface OverviewStats {
  total: number;
  completed: number;
  cancelled: number;
  revenue: number;
  avgTicket: number;
}

export function overviewStats(orders: UnifiedOrder[]): OverviewStats {
  const completed = orders.filter(
    (o) => o.status === "Entregue" || o.status === "Entregue & Pendente" || o.status === "Entregue & Pago"
  );
  const cancelled = orders.filter(
    (o) => o.status === "Cancelado" || o.status === "Excluído"
  );
  const revenue = orders
    .filter((o) => o.status !== "Cancelado" && o.status !== "Excluído")
    .reduce((s, o) => s + o.total, 0);
  return {
    total: orders.length,
    completed: completed.length,
    cancelled: cancelled.length,
    revenue,
    avgTicket: orders.length ? revenue / orders.length : 0,
  };
}

export function todayOrders(orders: UnifiedOrder[]): UnifiedOrder[] {
  const start = new Date(new Date().toDateString()).getTime();
  return orders.filter((o) => new Date(o.createdAt).getTime() >= start);
}

export function monthOrders(orders: UnifiedOrder[]): UnifiedOrder[] {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  return orders.filter((o) => new Date(o.createdAt).getTime() >= start);
}

/** Tempo médio de preparo em minutos, só dos pedidos que têm o tempo registrado. */
export function avgPrepTime(orders: UnifiedOrder[]): number | null {
  const withTime = orders.filter(
    (o) => typeof o.prepTimeMinutes === "number" && o.prepTimeMinutes > 0
  );
  if (withTime.length === 0) return null;
  const sum = withTime.reduce((s, o) => s + (o.prepTimeMinutes || 0), 0);
  return Math.round(sum / withTime.length);
}

export interface StatusRow {
  status: string;
  count: number;
  revenue: number;
}

export function byStatus(orders: UnifiedOrder[]): StatusRow[] {
  const map = new Map<string, { count: number; revenue: number }>();
  orders.forEach((o) => {
    const cur = map.get(o.status) || { count: 0, revenue: 0 };
    cur.count += 1;
    cur.revenue += o.total;
    map.set(o.status, cur);
  });
  return Array.from(map.entries())
    .map(([status, v]) => ({ status, ...v }))
    .sort((a, b) => b.count - a.count);
}

export interface CategoryRow {
  name: string;
  items: number;
  revenue: number;
}

export function byCategory(
  orders: UnifiedOrder[],
  productCategory: Record<number, string>,
  categoryNames: Record<string, string>
): CategoryRow[] {
  const map = new Map<string, { items: number; revenue: number }>();
  orders.forEach((o) => {
    o.items.forEach((item) => {
      const slug = item.productId ? productCategory[item.productId] : undefined;
      const name =
        (slug && categoryNames[slug]) || "Sem categoria (não identificado)";
      const cur = map.get(name) || { items: 0, revenue: 0 };
      cur.items += item.quantity;
      cur.revenue += item.totalPrice;
      map.set(name, cur);
    });
  });
  return Array.from(map.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface ProductRow {
  name: string;
  items: number;
  revenue: number;
  avg: number;
}

export function byProduct(orders: UnifiedOrder[]): ProductRow[] {
  const map = new Map<string, { items: number; revenue: number }>();
  orders.forEach((o) => {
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
}

export interface DayPoint {
  day: string;
  label: string;
  orders: number;
  revenue: number;
}

export function byDay(orders: UnifiedOrder[]): DayPoint[] {
  const map = new Map<string, { orders: number; revenue: number }>();
  orders.forEach((o) => {
    const d = new Date(o.createdAt);
    const key = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    const cur = map.get(key) || { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total;
    map.set(key, cur);
  });
  return Array.from(map.entries())
    .map(([day, v]) => ({
      day,
      label: day,
      orders: v.orders,
      revenue: Number(v.revenue.toFixed(2)),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/** Série por dia do mês (1..31) para o gráfico "Pedidos do Dia". */
export function byDayOfMonth(orders: UnifiedOrder[], month: number, year: number) {
  const days: Array<{ day: number; orders: number; revenue: number }> = [];
  for (let d = 1; d <= 31; d++) days.push({ day: d, orders: 0, revenue: 0 });
  orders.forEach((o) => {
    const dt = new Date(o.createdAt);
    if (dt.getMonth() === month && dt.getFullYear() === year) {
      const slot = days[dt.getDate() - 1];
      if (slot) {
        slot.orders += 1;
        slot.revenue = Number((slot.revenue + o.total).toFixed(2));
      }
    }
  });
  return days;
}

/** Série por mês (jan..dez) para o gráfico "Pedidos por Mês". */
export function byMonth(orders: UnifiedOrder[], year: number) {
  const months = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];
  const data = months.map((label, i) => ({ month: label, index: i, orders: 0, revenue: 0 }));
  orders.forEach((o) => {
    const dt = new Date(o.createdAt);
    if (dt.getFullYear() === year) {
      data[dt.getMonth()].orders += 1;
      data[dt.getMonth()].revenue = Number(
        (data[dt.getMonth()].revenue + o.total).toFixed(2)
      );
    }
  });
  return data;
}

export interface TopConsumer {
  name: string;
  orders: number;
  total: number;
}

export function topConsumers(orders: UnifiedOrder[], limit = 5): TopConsumer[] {
  const map = new Map<string, { orders: number; total: number }>();
  orders.forEach((o) => {
    const cur = map.get(o.customerName) || { orders: 0, total: 0 };
    cur.orders += 1;
    cur.total += o.total;
    map.set(o.customerName, cur);
  });
  return Array.from(map.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export interface PaymentBreakdown {
  method: string;
  orders: number;
  revenue: number;
}

export function byPayment(orders: UnifiedOrder[]): PaymentBreakdown[] {
  const map = new Map<string, { orders: number; revenue: number }>();
  orders.forEach((o) => {
    const cur = map.get(o.payment) || { orders: 0, revenue: 0 };
    cur.orders += 1;
    cur.revenue += o.total;
    map.set(o.payment, cur);
  });
  return Array.from(map.entries())
    .map(([method, v]) => ({ method, ...v }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface ModeBreakdown {
  mode: "entrega" | "retirada";
  orders: number;
  revenue: number;
  byPayment: PaymentBreakdown[];
}

export function byMode(orders: UnifiedOrder[]): ModeBreakdown[] {
  return (["entrega", "retirada"] as const).map((mode) => {
    const list = orders.filter((o) => o.mode === mode);
    return {
      mode,
      orders: list.length,
      revenue: list.reduce((s, o) => s + o.total, 0),
      byPayment: byPayment(list),
    };
  });
}

export function formatBRLShort(value: number): string {
  return formatBRL(value);
}

/** Exporta CSV (separador ;, com BOM para abrir certo no Excel). */
export function downloadCsv(
  filename: string,
  header: string[],
  rows: Array<Array<string | number>>
) {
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
