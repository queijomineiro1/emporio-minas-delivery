// Configuração do delivery (v1).
// Todos os valores marcados como PLACEHOLDER precisam ser confirmados
// com o Cristiano antes de o delivery ir ao ar. Nenhum deles foi
// inventado como dado real da Empório Minas: os padrões abaixo só
// existem para a primeira versão abrir sem travar.

export type DeliveryMode = "entrega" | "retirada";

export const DELIVERY_CONFIG = {
  // Nome apresentado nas telas do delivery.
  storeName: "Empório Minas Delivery",

  // PLACEHOLDER: endereço de retirada a confirmar com o Cristiano.
  pickupAddressLabel: "Endereço de retirada a confirmar",
  pickupAddress: "",

  // PLACEHOLDER: horário de funcionamento do delivery a confirmar.
  // Enquanto hoursConfirmed for false, a interface mostra
  // "Horário a confirmar" e nunca afirma que a loja está aberta
  // ou fechada.
  hoursConfirmed: false,
  openingHoursLabel: "Horário a confirmar",

  // PLACEHOLDER: taxa de entrega a confirmar. Valor zero aqui significa
  // "a calcular", e não entrega grátis.
  deliveryFeeConfirmed: false,
  deliveryFee: 0,
  // Limite já usado na página do carrinho do e-commerce: acima dele
  // o frete aparece como grátis. Mantido na v1 e a confirmar.
  freeDeliveryThreshold: 150,

  // PLACEHOLDER: pedido mínimo a confirmar.
  minimumOrderConfirmed: false,
  minimumOrder: 0,

  // PLACEHOLDER: área de entrega a confirmar.
  deliveryAreaLabel: "Área de entrega a confirmar",

  // Número já usado na página de sucesso do e-commerce
  // (CheckoutSuccessPage.tsx) para o link de WhatsApp de suporte.
  // PLACEHOLDER: confirmar se é o número que recebe os pedidos
  // do delivery antes de divulgar o botão de WhatsApp.
  whatsappNumber: "5561991227441",
  whatsappNumberConfirmed: false,

  // TODO impressora: modelo e conexão (USB, rede ou Bluetooth) ainda
  // não foram informados. Nenhuma integração com impressora foi
  // implementada na v1. Quando o modelo for confirmado, a impressão
  // deve ser decidida aqui, em um único lugar.
  printerConfigured: false,
} as const;

export function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

/** Taxa de entrega da v1. Retirada nunca tem taxa. */
export function deliveryFeeFor(subtotal: number, mode: DeliveryMode): number {
  if (mode === "retirada") return 0;
  if (subtotal >= DELIVERY_CONFIG.freeDeliveryThreshold) return 0;
  return DELIVERY_CONFIG.deliveryFee;
}

/** Rótulo da taxa na interface, sem afirmar um valor não confirmado. */
export function deliveryFeeLabel(subtotal: number, mode: DeliveryMode): string {
  if (mode === "retirada") return "Retirada no local";
  if (subtotal >= DELIVERY_CONFIG.freeDeliveryThreshold) return "Grátis";
  if (!DELIVERY_CONFIG.deliveryFeeConfirmed) return "A confirmar";
  return formatBRL(DELIVERY_CONFIG.deliveryFee);
}
