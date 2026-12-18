// Regras puras do Pix online do delivery. As Edge Functions repetem
// estas constantes no servidor (fonte da verdade na cobrança):
// programada R$ 10, grátis a partir de R$ 150, imediata R$ 25,
// pedido mínimo R$ 20 em produtos após desconto.
export const DELIVERY_PIX_MINIMUM_ORDER = 20;
export const DELIVERY_PIX_SCHEDULED_FEE = 10;
export const DELIVERY_PIX_EXPRESS_FEE = 25;
export const DELIVERY_PIX_FREE_SCHEDULED_THRESHOLD = 150;

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function deliveryPixFee(
  mode: "entrega" | "retirada",
  deliveryType: "programada" | "imediata" | undefined,
  subtotal: number,
): number {
  if (mode === "retirada") return 0;
  if (deliveryType === "imediata") return DELIVERY_PIX_EXPRESS_FEE;
  return subtotal >= DELIVERY_PIX_FREE_SCHEDULED_THRESHOLD
    ? 0
    : DELIVERY_PIX_SCHEDULED_FEE;
}

export function couponDiscount(
  subtotal: number,
  coupon: { type: string; value: number } | null,
): number {
  if (!coupon) return 0;
  const raw =
    coupon.type === "percentage"
      ? subtotal * (Number(coupon.value) / 100)
      : Number(coupon.value);
  return roundMoney(Math.min(Math.max(raw, 0), subtotal));
}

export function isBelowPixMinimum(subtotal: number, discount: number): boolean {
  return roundMoney(subtotal - discount) < DELIVERY_PIX_MINIMUM_ORDER;
}

export function mapMercadoPagoPaymentStatus(status: string): string {
  switch (status) {
    case "approved":
      return "approved";
    case "rejected":
      return "rejected";
    case "cancelled":
      return "cancelled";
    case "refunded":
    case "charged_back":
      return "refunded";
    case "pending":
    case "in_process":
    case "in_mediation":
    case "authorized":
      return "pending";
    default:
      return "pending";
  }
}

export function generatePixAttemptCode(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => b.toString(36).padStart(2, "0"))
    .join("")
    .slice(0, 12)
    .toUpperCase();
  return `DLV-${Date.now().toString(36).toUpperCase()}${suffix}`;
}
