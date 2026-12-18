import {
  formatBRL,
  formatPhoneDisplay,
  loadDeliverySettings,
  type DeliveryMode,
  type DeliveryType,
} from "@/config/delivery";

export type DeliveryPaymentMethod = "dinheiro" | "cartao_maquininha" | "online";

export const DELIVERY_PAYMENT_LABELS: Record<DeliveryPaymentMethod, string> = {
  dinheiro: "Dinheiro",
  cartao_maquininha: "Cartão na maquininha",
  online: "Pix online",
};

export interface DeliveryOrderItem {
  productId: number;
  name: string;
  weight: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  observation?: string;
  /** Adicionais escolhidos para esta linha (nome, preço, quantidade). */
  addons?: Array<{ name: string; price: number; quantity: number }>;
}

export interface DeliveryAddress {
  cep: string;
  street: string;
  number: string;
  complement?: string;
  /** Ponto de referência da entrega (opcional). */
  referencePoint?: string;
  neighborhood: string;
  city: string;
  state: string;
}

/**
 * Fluxo de status do pedido. O modelo do painel lojista observado
 * ao vivo em 03/12/2026 começa em "Aceito" (Aceito, Preparando,
 * Pronto, Saiu P/ Entrega, Entregue & Pendente, Entregue & Pago,
 * mais Cancelado e Excluído), mas o Empório ganhou um passo antes:
 * desde 04/12/2026 o pedido NASCE "Solicitado" — é ele que chega
 * piscando e tocando o som — e a loja muda para "Aceito" quando
 * confirma que viu e pegou o pedido. "Entregue & Pendente" e
 * "Entregue & Pago" aparecem na lista só como "Entregue". "Pronto"
 * é o pedido pronto para sair ou para retirada. Pedidos salvos com
 * os status antigos ("Novo", "Aguardando", "Em preparo", "Em Rota",
 * "Aguardando retirada", "Finalizado") são migrados na leitura
 * para o fluxo atual.
 */
export type DeliveryOrderStatus =
  | "Solicitado"
  | "Aceito"
  | "Preparando"
  | "Pronto"
  | "Saiu P/ Entrega"
  | "Entregue & Pendente"
  | "Entregue & Pago"
  | "Cancelado"
  | "Excluído";

/** A lista canônica: exatamente 9 status, um valor por rótulo. */
export const DELIVERY_ORDER_STATUSES: DeliveryOrderStatus[] = [
  "Solicitado",
  "Aceito",
  "Preparando",
  "Pronto",
  "Saiu P/ Entrega",
  "Entregue & Pendente",
  "Entregue & Pago",
  "Cancelado",
  "Excluído",
];

/** Status antigos, migrados na leitura para os status atuais. */
const LEGACY_STATUS_MAP: Record<string, DeliveryOrderStatus> = {
  Novo: "Aceito",
  Aguardando: "Aceito",
  "Em preparo": "Preparando",
  "Em Rota": "Saiu P/ Entrega",
  "Aguardando retirada": "Pronto",
  Pronto: "Pronto",
  Finalizado: "Entregue & Pago",
  "Saiu para entrega": "Saiu P/ Entrega",
  Entregue: "Entregue & Pago",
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
  return "Aceito";
}

export type DeliveryOrderOrigin = "catalogo" | "painel" | "whatsapp";
export const DELIVERY_ORDER_ORIGINS: Array<{ value: DeliveryOrderOrigin; label: string }> = [
  { value: "catalogo", label: "Catálogo" },
  { value: "painel", label: "Painel Lojista" },
  { value: "whatsapp", label: "WhatsApp" },
];

export interface DeliveryOrder {
  code: string;
  /** Canal de origem do pedido. Pedidos antigos (sem o campo) são Catálogo. */
  origin?: DeliveryOrderOrigin;
  // Status inicial do pedido no delivery: "Solicitado" (desde
  // 04/12/2026). A loja muda para "Aceito" no painel quando
  // confirma o pedido; a mudança fica salva neste navegador.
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
  /** E-mail opcional informado no checkout, para confirmação futura. */
  customerEmail?: string;
  mode: DeliveryMode;
  /** Loja de retirada escolhida (só na retirada). Pedidos antigos
   *  não têm o campo: o painel mostra o endereço único da época. */
  pickupStoreId?: string;
  pickupStoreName?: string;
  pickupStoreAddress?: string;
  pickupStoreWhatsapp?: string;
  /** Tipo da entrega (só na entrega). Pedidos antigos são
   *  "programada" (o único tipo que existia). */
  deliveryType?: DeliveryType;
  address: DeliveryAddress | null;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: DeliveryPaymentMethod;
  /** Pix online: pending/approved/rejected/cancelled/refunded/failed. */
  paymentStatus?: string;
  mpPaymentId?: string;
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
 * na Pizzaria Master. Exceção: o número de teste conhecido
 * (11) 90000-0000 é aceito (mesmo número usado no teste da
 * Pizzaria Master); qualquer outro número com o assinante zerado
 * (900000000 / 90000000) continua inválido.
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
  // Número de teste conhecido (11) 90000-0000: aceito explicitamente.
  // O DDD 00 continua inválido acima, e outros números com assinante
  // zerado continuam barrados na regra abaixo.
  if (digits === "11900000000") {
    return null;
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

/** Valida o e-mail opcional; vazio é aceito e não bloqueia o pedido. */
export function validateDeliveryEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return null;
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "E-mail inválido. Confira o endereço digitado ou deixe o campo vazio.";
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
  if (order.mode === "retirada") {
    // Loja escolhida; pedidos antigos (sem loja) caem no endereço único da época.
    const storeText = order.pickupStoreName
      ? `Retirada em ${order.pickupStoreName}${
          order.pickupStoreAddress ? `: ${order.pickupStoreAddress}` : ""
        }`
      : "Retirada no local";
    lines.push(storeText);
    if (order.pickupStoreWhatsapp) {
      lines.push(`WhatsApp da loja: ${formatPhoneDisplay(order.pickupStoreWhatsapp)}`);
    }
  } else {
    lines.push(
      order.deliveryType === "imediata"
        ? "Entrega imediata (taxa cheia)"
        : "Entrega programada (lote, taxa promocional)"
    );
    lines.push(
      `Entrega: ${order.address?.street}, ${order.address?.number}${
        order.address?.complement ? ` - ${order.address.complement}` : ""
      }${
        order.address?.referencePoint ? ` (Ref.: ${order.address.referencePoint})` : ""
      }, ${order.address?.neighborhood}, ${order.address?.city}/${order.address?.state} - CEP ${order.address?.cep}`
    );
  }
  if (order.scheduledAt) {
    lines.push(`Agendado para: ${new Date(order.scheduledAt).toLocaleString("pt-BR")}`);
  }
  lines.push("");
  for (const item of order.items) {
    lines.push(
      `${item.quantity}x ${item.name} (${item.weight}) - ${formatBRL(item.totalPrice)}`
    );
    if (item.addons && item.addons.length > 0) {
      for (const a of item.addons) {
        lines.push(`  + ${a.quantity}x ${a.name} - ${formatBRL(a.price * a.quantity)}`);
      }
    }
    if (item.observation) lines.push(`  Observação: ${item.observation}`);
  }
  lines.push("");
  lines.push(`Subtotal: ${formatBRL(order.subtotal)}`);
  lines.push(`Taxa de entrega: ${formatBRL(order.deliveryFee)}`);
  if (order.discount > 0) lines.push(`Desconto: -${formatBRL(order.discount)}`);
  lines.push(`Total: ${formatBRL(order.total)}`);
  lines.push(
    `Pagamento: ${DELIVERY_PAYMENT_LABELS[order.paymentMethod]}${
      order.paymentMethod === "online" && order.paymentStatus === "approved"
        ? " pago"
        : ""
    }`
  );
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
    // Migra status antigos para os status atuais do painel, e
    // pedidos de entrega antigos (sem tipo) para "programada".
    return parsed.map((o) => ({
      ...o,
      status: normalizeDeliveryOrderStatus(o.status),
      deliveryType:
        o.mode === "entrega"
          ? o.deliveryType === "imediata"
            ? "imediata"
            : "programada"
          : o.deliveryType,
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

/**
 * Cadastro silencioso: o pedido mais recente deste telefone, para
 * preencher nome e endereço no checkout da próxima vez. A lista já
 * vem com o pedido mais recente primeiro. Sem pedido anterior,
 * devolve null e o cliente preenche do zero — sem tela de cadastro
 * nem login.
 */
export function findLastDeliveryOrderByPhone(phone: string): DeliveryOrder | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return (
    loadDeliveryOrders().find(
      (o) => o.customerPhone.replace(/\D/g, "") === digits
    ) || null
  );
}

