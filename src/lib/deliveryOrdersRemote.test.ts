import { describe, expect, it } from "vitest";
import {
  REMOTE_DELIVERY_ORDER_COLUMNS,
  fetchRemoteDeliveryOrders,
  mapRemoteDeliveryOrder,
  mergeDeliveryOrders,
  updateRemoteDeliveryOrderStatus,
  type DeliveryOrdersClient,
} from "./deliveryOrdersRemote";
import type { DeliveryOrder } from "./deliveryOrder";

const approvedRow = {
  code: "DLV-ABC123",
  status: "Aguardando pagamento",
  payment_status: "approved",
  payment_method: "pix_online",
  customer_name: "Maria",
  customer_phone: "(61) 99999-0000",
  customer_email: "maria@example.com",
  mode: "entrega",
  pickup_store_id: null,
  pickup_store_name: null,
  pickup_store_address: null,
  pickup_store_whatsapp: null,
  delivery_type: "imediata",
  address: {
    cep: "70673-020",
    street: "SQSW 300",
    number: "01",
    complement: "Bloco A",
    referencePoint: "Perto da praça",
    neighborhood: "Sudoeste",
    city: "Brasília",
    state: "DF",
  },
  items: [
    {
      productId: 7,
      name: "Queijo Minas",
      weight: "500g",
      quantity: 2,
      unitPrice: 40,
      totalPrice: 80,
      observation: "Sem casca",
      addons: [{ name: "Goiabada", price: 5, quantity: 1 }],
    },
  ],
  subtotal: "80.00",
  delivery_fee: 25,
  discount: 0,
  total: "105.00",
  coupon_code: null,
  notes: "Entregar na portaria",
  scheduled_at: null,
  created_at: "2026-12-18T10:00:00.000Z",
  // Campos que o painel nunca deve selecionar nem expor:
  mp_qr_code: "segredo-qr",
  mp_copy_paste: "segredo-copia-e-cola",
};

function localOrder(patch: Partial<DeliveryOrder>): DeliveryOrder {
  return {
    code: "DLV-LOCAL",
    status: "Solicitado",
    items: [],
    customerName: "Local",
    customerPhone: "(61) 90000-0000",
    mode: "retirada",
    address: null,
    subtotal: 10,
    deliveryFee: 0,
    discount: 0,
    total: 10,
    paymentMethod: "dinheiro",
    scheduledAt: null,
    sendViaWhatsApp: false,
    createdAt: "2026-12-18T09:00:00.000Z",
    ...patch,
  };
}

describe("mapRemoteDeliveryOrder", () => {
  it("aprovado ainda 'Aguardando pagamento' entra como Solicitado, sem dados do MP", () => {
    const order = mapRemoteDeliveryOrder(approvedRow);
    expect(order).not.toBeNull();
    expect(order?.status).toBe("Solicitado");
    expect(order?.paymentMethod).toBe("online");
    expect(order?.paymentStatus).toBe("approved");
    expect(order?.total).toBe(105);
    expect(order?.deliveryFee).toBe(25);
    expect(order?.deliveryType).toBe("imediata");
    expect(order?.address?.street).toBe("SQSW 300");
    expect(order?.items[0].addons).toEqual([{ name: "Goiabada", price: 5, quantity: 1 }]);
    expect(JSON.stringify(order)).not.toContain("segredo");
    expect(order).not.toHaveProperty("mpPaymentId");
  });

  it("não mostra pendente/rejeitado/cancelado/estornado como pedido a preparar", () => {
    for (const payment_status of ["pending", "rejected", "cancelled", "refunded", "failed"]) {
      expect(mapRemoteDeliveryOrder({ ...approvedRow, payment_status })).toBeNull();
    }
    expect(mapRemoteDeliveryOrder({ ...approvedRow, code: "" })).toBeNull();
    expect(mapRemoteDeliveryOrder(null)).toBeNull();
  });

  it("respeita status remoto já avançado e mapeia retirada/loja", () => {
    const order = mapRemoteDeliveryOrder({
      ...approvedRow,
      status: "Preparando",
      mode: "retirada",
      delivery_type: null,
      address: null,
      pickup_store_id: "sqsw-300",
      pickup_store_name: "Sudoeste • SQSW 300",
      pickup_store_address: "SQSW 300, Projeção 01",
      pickup_store_whatsapp: "61993723973",
    });
    expect(order?.status).toBe("Preparando");
    expect(order?.pickupStoreName).toBe("Sudoeste • SQSW 300");
    expect(order?.address).toBeNull();
    expect(order?.deliveryType).toBeUndefined();
  });
});

describe("mergeDeliveryOrders", () => {
  it("deduplica por código com o remoto prevalecendo e mantém só-local", () => {
    const remote = mapRemoteDeliveryOrder({ ...approvedRow, status: "Aceito" })!;
    const localCopy = localOrder({
      code: "DLV-ABC123",
      status: "Solicitado",
      paymentMethod: "online",
      total: 999,
      createdAt: "2026-12-18T10:00:00.000Z",
    });
    const onlyLocal = localOrder({ code: "DLV-DINHEIRO" });
    const merged = mergeDeliveryOrders([localCopy, onlyLocal], [remote]);
    expect(merged.map((o) => o.code)).toEqual(["DLV-ABC123", "DLV-DINHEIRO"]);
    expect(merged[0].status).toBe("Aceito");
    expect(merged[0].total).toBe(105);
  });
});

// Cliente falso que registra a cadeia e devolve o resultado dado.
function fakeClient(result: { data: unknown; error: { message: string } | null }) {
  const calls: Array<[string, ...unknown[]]> = [];
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order", "limit", "update"]) {
    query[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return query;
    };
  }
  query.then = (resolve: (v: typeof result) => void) => resolve(result);
  const client = {
    from: (table: string) => {
      calls.push(["from", table]);
      return query;
    },
  } as unknown as DeliveryOrdersClient;
  return { client, calls };
}

describe("fetchRemoteDeliveryOrders", () => {
  it("busca só aprovados, sem colunas mp_*, e mapeia as linhas", async () => {
    const { client, calls } = fakeClient({ data: [approvedRow], error: null });
    const { orders, error } = await fetchRemoteDeliveryOrders(client);
    expect(error).toBeNull();
    expect(orders.map((o) => o.code)).toEqual(["DLV-ABC123"]);
    expect(calls).toContainEqual(["from", "delivery_orders"]);
    expect(calls).toContainEqual(["eq", "payment_status", "approved"]);
    expect(REMOTE_DELIVERY_ORDER_COLUMNS).not.toContain("mp_");
  });

  it("tabela ausente/sem permissão devolve vazio com erro, sem lançar", async () => {
    const { client } = fakeClient({
      data: null,
      error: { message: "relation \"public.delivery_orders\" does not exist" },
    });
    const { orders, error } = await fetchRemoteDeliveryOrders(client);
    expect(orders).toEqual([]);
    expect(error).toContain("does not exist");
  });
});

describe("updateRemoteDeliveryOrderStatus", () => {
  it("atualiza por código + aprovado e confirma a linha", async () => {
    const { client, calls } = fakeClient({ data: [{ code: "DLV-ABC123" }], error: null });
    const result = await updateRemoteDeliveryOrderStatus("DLV-ABC123", "Aceito", client);
    expect(result.ok).toBe(true);
    expect(calls).toContainEqual(["update", { status: "Aceito" }]);
    expect(calls).toContainEqual(["eq", "code", "DLV-ABC123"]);
    expect(calls).toContainEqual(["eq", "payment_status", "approved"]);
  });

  it("nenhuma linha atualizada (RLS) é falha, não sucesso silencioso", async () => {
    const { client } = fakeClient({ data: [], error: null });
    const result = await updateRemoteDeliveryOrderStatus("DLV-ABC123", "Aceito", client);
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });
});
