import { formatBRL, loadDeliverySettings, type DeliveryMode } from "@/config/delivery";

export type DeliveryPaymentMethod = "dinheiro" | "cartao_maquininha" | "online";

export const DELIVERY_PAYMENT_LABELS: Record<DeliveryPaymentMethod, string> = {
  dinheiro: "Dinheiro",
  cartao_maquininha: "Cartão na maquininha",
  online: "Online",
};

export interface DeliveryOrderItem {
  productId: number;
  name: string;
  weight: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  observation?: string;
}

export interface DeliveryAddress {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

/**
 * Status do pedido no dia a dia do delivery, no modelo do painel
 * lojista observado: Novos, Aguardando, Em Preparo, Em Rota,
 * Aguardando Retirada, Pronto, Finalizado, Cancelado e Excluído.
 * "Pronto" é o status da retirada pronta; "Finalizado" é o pedido
 * concluído (entregue ou retirado). Pedidos salvos com os status
 * antigos ("Saiu para entrega", "Entregue") são migrados na leitura
 * para "Em Rota" e "Finalizado".
 */
export type DeliveryOrderStatus =
  | "Novo"
  | "Aguardando"
  | "Em preparo"
  | "Em Rota"
  | "Aguardando retirada"
  | "Pronto"
  | "Finalizado"
  | "Cancelado"
  | "Excluído";

export const DELIVERY_ORDER_STATUSES: DeliveryOrderStatus[] = [
  "Novo",
  "Aguardando",
  "Em preparo",
  "Em Rota",
  "Aguardando retirada",
  "Pronto",
  "Finalizado",
  "Cancelado",
  "Excluído",
];

/** Status antigos, migrados na leitura para os status atuais. */
const LEGACY_STATUS_MAP: Record<string, DeliveryOrderStatus> = {
  "Saiu para entrega": "Em Rota",
  Entregue: "Finalizado",
};

export function normalizeDeliveryOrderStatus(status: unknown): DeliveryOrderStatus {
  if (typeof status === "string" && status in LEGACY_STATUS_MAP) {
    return LEGACY_STATUS_MAP[status];
  }
  if (
    typeof status === "string" &&
    (DELIVERY_ORDER_STATUSES as string[]).includes(status)
  ) {
    return status as DeliveryOrderStatus;
  }
  return "Novo";
}

export interface DeliveryOrder {
  code: string;
  // Status inicial do pedido no delivery, igual ao status "Novo"
  // do fluxo testado na Pizzaria Master. O status pode avançar no
  // painel do admin; a mudança fica salva neste navegador.
  status: DeliveryOrderStatus;
  /** Código do cupom usado, quando houver (só exibição no painel). */
  couponCode?: string;
  /** Tempo de preparo do pedido em minutos, definido no painel. */
  prepTimeMinutes?: number;
  /** Funcionário responsável pelo pedido, definido no painel. */
  employeeName?: string;
  items: DeliveryOrderItem[];
  customerName: string;
  customerPhone: string;
  mode: DeliveryMode;
  address: DeliveryAddress | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: DeliveryPaymentMethod;
  changeFor?: string;
  notes?: string;
  scheduledAt: string | null;
  sendViaWhatsApp: boolean;
  createdAt: string;
}

const STORAGE_KEY = "emporio-delivery-orders";

export function generateDeliveryOrderCode(): string {
  return `DLV-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Valida o telefone do pedido. Rejeita DDD 00 e telefones
 * placeholder como (00) 90000-0000, que o fluxo de teste rejeitou
 * na Pizzaria Master.
 */
export function validateDeliveryPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 11) {
    return "Telefone inválido. Use DDD mais número, ex: (61) 99999-9999.";
  }
  const ddd = digits.slice(0, 2);
  if (ddd === "00") {
    return "DDD inválido. Confira o DDD da sua cidade.";
  }
  if (/^(\d)\1+$/.test(digits)) {
    return "Telefone inválido. Confira o número digitado.";
  }
  const subscriber = digits.slice(2);
  if (/^0+$/.test(subscriber) || subscriber === "900000000" || subscriber === "90000000") {
    return "Telefone inválido. Confira o número digitado.";
  }
  return null;
}

/** Agendamento precisa ser no futuro e em até 7 dias. */
export function validateSchedule(scheduledAt: string, now: Date = new Date()): string | null {
  if (!scheduledAt) return "Escolha a data e a hora do agendamento.";
  const chosen = new Date(scheduledAt);
  if (Number.isNaN(chosen.getTime())) return "Data e hora inválidas.";
  if (chosen.getTime() <= now.getTime()) {
    return "O agendamento precisa ser para um horário futuro.";
  }
  const maxDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  if (chosen.getTime() > maxDate.getTime()) {
    return "O agendamento pode ser feito em até 7 dias.";
  }
  return null;
}

export function buildDeliveryOrderText(order: DeliveryOrder): string {
  const lines: string[] = [];
  lines.push(`Pedido ${order.code} - Empório Minas Delivery`);
  lines.push(`Status: ${order.status}`);
  lines.push(`Cliente: ${order.customerName} - ${order.customerPhone}`);
  lines.push(
    order.mode === "retirada"
      ? "Retirada no local"
      : `Entrega: ${order.address?.street}, ${order.address?.number}${
          order.address?.complement ? ` - ${order.address.complement}` : ""
        }, ${order.address?.neighborhood}, ${order.address?.city}/${order.address?.state} - CEP ${order.address?.cep}`
  );
  if (order.scheduledAt) {
    lines.push(`Agendado para: ${new Date(order.scheduledAt).toLocaleString("pt-BR")}`);
  }
  lines.push("");
  for (const item of order.items) {
    lines.push(
      `${item.quantity}x ${item.name} (${item.weight}) - ${formatBRL(item.totalPrice)}`
    );
    if (item.observation) lines.push(`  Observação: ${item.observation}`);
  }
  lines.push("");
  lines.push(`Subtotal: ${formatBRL(order.subtotal)}`);
  lines.push(`Taxa de entrega: ${formatBRL(order.deliveryFee)}`);
  if (order.discount > 0) lines.push(`Desconto: -${formatBRL(order.discount)}`);
  lines.push(`Total: ${formatBRL(order.total)}`);
  lines.push(`Pagamento: ${DELIVERY_PAYMENT_LABELS[order.paymentMethod]}`);
  if (order.paymentMethod === "dinheiro" && order.changeFor) {
    lines.push(`Troco para: ${order.changeFor}`);
  }
  if (order.notes) lines.push(`Observação do pedido: ${order.notes}`);
  return lines.join("\n");
}

/** Link do WhatsApp com o texto do pedido. Nulo se o número não estiver configurado. */
export function buildWhatsAppUrl(order: DeliveryOrder): string | null {
  const number = loadDeliverySettings().whatsappNumber.replace(/\D/g, "");
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(buildDeliveryOrderText(order))}`;
}

export function saveDeliveryOrder(order: DeliveryOrder): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as DeliveryOrder[]) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    list.unshift(order);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Armazenamento indisponível: o pedido continua na tela de sucesso
    // desta sessão, mas não fica salvo para consulta posterior.
  }
}

/** Todos os pedidos do delivery salvos neste navegador (localStorage). */
export function loadDeliveryOrders(): DeliveryOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DeliveryOrder[];
    if (!Array.isArray(parsed)) return [];
    // Migra status antigos para os status atuais do painel.
    return parsed.map((o) => ({
      ...o,
      status: normalizeDeliveryOrderStatus(o.status),
    }));
  } catch {
    return [];
  }
}

/** Atualiza campos de um pedido do delivery neste navegador. */
export function updateDeliveryOrder(
  code: string,
  patch: Partial<DeliveryOrder>
): void {
  try {
    const list = loadDeliveryOrders().map((o) =>
      o.code === code ? { ...o, ...patch, code: o.code } : o
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // Armazenamento indisponível: a mudança não fica salva.
  }
}

/** Atualiza o status de um pedido do delivery neste navegador. */
export function updateDeliveryOrderStatus(
  code: string,
  status: DeliveryOrderStatus
): void {
  updateDeliveryOrder(code, { status });
}

/** Marca um pedido do delivery como Excluído (sem apagar o registro). */
export function deleteDeliveryOrder(code: string): void {
  updateDeliveryOrder(code, { status: "Excluído" });
}

export function loadDeliveryOrderByCode(code: string): DeliveryOrder | null {
  return loadDeliveryOrders().find((o) => o.code === code) || null;
}

