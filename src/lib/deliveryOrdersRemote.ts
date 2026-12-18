// ─────────────────────────────────────────────────────────────────
// Pedidos Pix online do delivery no painel (public.delivery_orders).
//
// O checkout guest grava o pedido no Supabase via Edge Function
// (service role) como "Aguardando pagamento" / payment_status
// "pending"; quando o Pix é aprovado, vira "Solicitado" /
// "approved". Este módulo é a leitura do painel: busca SOMENTE os
// aprovados (pedido pendente não é pedido a preparar), mapeia a
// linha para o mesmo DeliveryOrder dos pedidos locais e mescla com
// o localStorage deduplicando pelo código — o remoto prevalece,
// porque é a fonte da verdade do Pix (status avançado em outro
// aparelho não pode ser desfeito pela cópia local do cliente).
//
// A tabela ainda não existe no banco nem nos tipos gerados
// (migration 20261217220000_delivery_orders_pix.sql, com RLS de
// select/update só para admin): qualquer erro de tabela ausente ou
// sem permissão devolve lista vazia + erro, e o painel segue só com
// os pedidos locais, sem quebrar. Nenhum campo do Mercado Pago
// (mp_qr_code, token, copia e cola) é selecionado: o painel só
// recebe o necessário para preparar e entregar o pedido.
// ─────────────────────────────────────────────────────────────────
import { supabase } from "@/integrations/supabase/client";
import {
  DELIVERY_ORDER_STATUSES,
  type DeliveryAddress,
  type DeliveryOrder,
  type DeliveryOrderItem,
  type DeliveryOrderStatus,
  type DeliveryPaymentMethod,
} from "@/lib/deliveryOrder";

/** Colunas lidas pelo painel. Sem nenhum mp_* de propósito. */
export const REMOTE_DELIVERY_ORDER_COLUMNS = [
  "code",
  "status",
  "payment_status",
  "payment_method",
  "customer_name",
  "customer_phone",
  "customer_email",
  "mode",
  "pickup_store_id",
  "pickup_store_name",
  "pickup_store_address",
  "pickup_store_whatsapp",
  "delivery_type",
  "address",
  "items",
  "subtotal",
  "delivery_fee",
  "discount",
  "total",
  "coupon_code",
  "notes",
  "scheduled_at",
  "created_at",
].join(",");

/** Teto da leitura remota (o localStorage guarda no máximo 50). */
export const REMOTE_DELIVERY_ORDERS_LIMIT = 200;

const FETCH_TIMEOUT_MS = 8000;

// Cliente mínimo (a tabela não está nos tipos gerados). A interface
// estrutural evita `any` e deixa os testes injetarem um cliente falso.
interface QueryResult {
  data: unknown;
  error: { message?: string } | null;
}

interface DeliveryOrdersQuery extends PromiseLike<QueryResult> {
  select(columns: string): DeliveryOrdersQuery;
  eq(column: string, value: string): DeliveryOrdersQuery;
  order(column: string, options: { ascending: boolean }): DeliveryOrdersQuery;
  limit(count: number): DeliveryOrdersQuery;
  update(values: Record<string, unknown>): DeliveryOrdersQuery;
}

export interface DeliveryOrdersClient {
  from(table: string): DeliveryOrdersQuery;
}

const defaultClient = supabase as unknown as DeliveryOrdersClient;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asOptionalText(value: unknown): string | undefined {
  const text = asText(value).trim();
  return text ? text : undefined;
}

function asMoney(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Status remoto no vocabulário do painel. Só pedidos aprovados
 * chegam aqui: "Aguardando pagamento" (corrida entre aprovação e
 * troca de status) e qualquer status desconhecido viram
 * "Solicitado" — nunca "Aceito", que esconderia o alerta de pedido
 * novo. Status já avançado no servidor é respeitado como está.
 */
export function remoteOrderStatus(status: unknown): DeliveryOrderStatus {
  if (
    typeof status === "string" &&
    (DELIVERY_ORDER_STATUSES as string[]).includes(status)
  ) {
    return status as DeliveryOrderStatus;
  }
  return "Solicitado";
}

function mapItem(raw: unknown): DeliveryOrderItem | null {
  const item = asRecord(raw);
  if (!item) return null;
  const quantity = Math.trunc(Number(item.quantity));
  const unitPrice = asMoney(item.unitPrice);
  const addons = Array.isArray(item.addons)
    ? item.addons
        .map((rawAddon) => {
          const addon = asRecord(rawAddon);
          if (!addon) return null;
          const addonQuantity = Math.trunc(Number(addon.quantity));
          return {
            name: asText(addon.name),
            price: asMoney(addon.price),
            quantity: addonQuantity > 0 ? addonQuantity : 1,
          };
        })
        .filter((a): a is { name: string; price: number; quantity: number } => a !== null)
    : [];
  return {
    productId: Math.trunc(Number(item.productId)) || 0,
    name: asText(item.name) || "Item",
    weight: asText(item.weight),
    quantity: quantity > 0 ? quantity : 1,
    unitPrice,
    totalPrice:
      item.totalPrice != null
        ? asMoney(item.totalPrice)
        : unitPrice * (quantity > 0 ? quantity : 1),
    observation: asOptionalText(item.observation),
    addons,
  };
}

function mapAddress(raw: unknown): DeliveryAddress | null {
  const address = asRecord(raw);
  if (!address) return null;
  return {
    cep: asText(address.cep),
    street: asText(address.street),
    number: asText(address.number),
    complement: asOptionalText(address.complement),
    referencePoint: asOptionalText(address.referencePoint),
    neighborhood: asText(address.neighborhood),
    city: asText(address.city),
    state: asText(address.state),
  };
}

function mapPaymentMethod(value: unknown): DeliveryPaymentMethod {
  if (value === "dinheiro" || value === "cartao_maquininha") return value;
  // "pix_online" (o que a Edge Function grava) e qualquer outro
  // valor desta tabela são o Pix online do painel.
  return "online";
}

/**
 * Linha de delivery_orders -> DeliveryOrder do painel. Devolve null
 * para tudo que não deve aparecer como pedido a preparar: sem
 * código ou payment_status diferente de "approved" (pendente,
 * rejeitado, cancelado, estornado).
 */
export function mapRemoteDeliveryOrder(row: unknown): DeliveryOrder | null {
  const r = asRecord(row);
  if (!r) return null;
  const code = asText(r.code).trim();
  if (!code) return null;
  if (r.payment_status !== "approved") return null;

  const mode = r.mode === "retirada" ? "retirada" : "entrega";
  const items = Array.isArray(r.items)
    ? r.items
        .map(mapItem)
        .filter((i): i is DeliveryOrderItem => i !== null)
    : [];

  return {
    code,
    origin: "catalogo",
    status: remoteOrderStatus(r.status),
    couponCode: asOptionalText(r.coupon_code),
    items,
    customerName: asText(r.customer_name),
    customerPhone: asText(r.customer_phone),
    customerEmail: asOptionalText(r.customer_email),
    mode,
    pickupStoreId: mode === "retirada" ? asOptionalText(r.pickup_store_id) : undefined,
    pickupStoreName: mode === "retirada" ? asOptionalText(r.pickup_store_name) : undefined,
    pickupStoreAddress:
      mode === "retirada" ? asOptionalText(r.pickup_store_address) : undefined,
    pickupStoreWhatsapp:
      mode === "retirada" ? asOptionalText(r.pickup_store_whatsapp) : undefined,
    deliveryType:
      mode === "entrega"
        ? r.delivery_type === "imediata"
          ? "imediata"
          : "programada"
        : undefined,
    address: mode === "entrega" ? mapAddress(r.address) : null,
    subtotal: asMoney(r.subtotal),
    deliveryFee: asMoney(r.delivery_fee),
    discount: asMoney(r.discount),
    total: asMoney(r.total),
    paymentMethod: mapPaymentMethod(r.payment_method),
    paymentStatus: "approved",
    notes: asOptionalText(r.notes),
    scheduledAt: asOptionalText(r.scheduled_at) ?? null,
    sendViaWhatsApp: false,
    createdAt: asText(r.created_at) || new Date(0).toISOString(),
  };
}

/**
 * Mescla local + remoto deduplicando pelo código. O remoto
 * prevalece no mesmo código (é a fonte da verdade do Pix: valores
 * recalculados no servidor e status avançado em outro aparelho).
 * Pedido só local (dinheiro/maquininha, ou Pix ainda não visível no
 * servidor) continua na lista. Mais recentes primeiro.
 */
export function mergeDeliveryOrders(
  local: DeliveryOrder[],
  remote: DeliveryOrder[]
): DeliveryOrder[] {
  const byCode = new Map<string, DeliveryOrder>();
  for (const order of local) byCode.set(order.code, order);
  for (const order of remote) byCode.set(order.code, order);
  return Array.from(byCode.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export interface RemoteDeliveryOrdersResult {
  orders: DeliveryOrder[];
  /** Mensagem do erro (tabela ausente, sem permissão, rede...), ou null. */
  error: string | null;
}

/**
 * Busca os pedidos Pix aprovados. Nunca lança: tabela ainda não
 * criada, RLS sem permissão ou rede fora devolvem lista vazia com
 * o erro, e o painel segue com a lista local.
 */
export async function fetchRemoteDeliveryOrders(
  client: DeliveryOrdersClient = defaultClient
): Promise<RemoteDeliveryOrdersResult> {
  try {
    const query = client
      .from("delivery_orders")
      .select(REMOTE_DELIVERY_ORDER_COLUMNS)
      .eq("payment_status", "approved")
      .order("created_at", { ascending: false })
      .limit(REMOTE_DELIVERY_ORDERS_LIMIT);
    const result = await Promise.race<QueryResult>([
      Promise.resolve(query),
      new Promise<QueryResult>((resolve) =>
        setTimeout(
          () => resolve({ data: null, error: { message: "Tempo esgotado ao buscar pedidos Pix." } }),
          FETCH_TIMEOUT_MS
        )
      ),
    ]);
    if (result.error) {
      return { orders: [], error: result.error.message || "Erro ao buscar pedidos Pix." };
    }
    const rows = Array.isArray(result.data) ? result.data : [];
    return {
      orders: rows
        .map(mapRemoteDeliveryOrder)
        .filter((o): o is DeliveryOrder => o !== null),
      error: null,
    };
  } catch (err) {
    return {
      orders: [],
      error: err instanceof Error ? err.message : "Erro ao buscar pedidos Pix.",
    };
  }
}

export interface RemoteStatusUpdateResult {
  ok: boolean;
  error: string | null;
}

/**
 * Grava o novo status em delivery_orders (RLS: só admin). O
 * `.select("code")` no fim distingue "atualizou" de "nenhuma linha"
 * (sem permissão ou pedido inexistente), que o PostgREST devolveria
 * sem erro. Só deve ser chamado para códigos sabidamente remotos.
 */
export async function updateRemoteDeliveryOrderStatus(
  code: string,
  status: DeliveryOrderStatus,
  client: DeliveryOrdersClient = defaultClient
): Promise<RemoteStatusUpdateResult> {
  try {
    const { data, error } = await client
      .from("delivery_orders")
      .update({ status })
      .eq("code", code)
      .eq("payment_status", "approved")
      .select("code");
    if (error) {
      return { ok: false, error: error.message || "Erro ao atualizar o pedido no servidor." };
    }
    if (!Array.isArray(data) || data.length === 0) {
      return {
        ok: false,
        error: "O servidor não confirmou a mudança (sem permissão ou pedido não encontrado).",
      };
    }
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Erro ao atualizar o pedido no servidor.",
    };
  }
}
