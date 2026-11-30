// Configuração do delivery (v1).
// Valores de TESTE pedidos pelo Cristiano em 30/11/2026 para testar
// o delivery. Eles não são dados confirmados da Empório Minas para
// ir ao ar: horário, taxa, pedido mínimo e área foram definidos por
// ele só para os testes, e o endereço completo de retirada e o número
// da loja ainda precisam ser confirmados. Veja os comentários abaixo.

export type DeliveryMode = "entrega" | "retirada";

export const DELIVERY_CONFIG = {
  // Nome apresentado nas telas do delivery.
  storeName: "Empório Minas Delivery",

  // Endereço de retirada: o endereço completo (rua, número e CEP)
  // NÃO foi encontrado no site. O site só diz "Minas Gerais, Brasil"
  // na página Contato e "Sediados no Setor Sudoeste em Brasília" na
  // página Nossa História. Por isso o rótulo usa só o bairro e a
  // cidade, e pickupAddress fica vazio. O Cristiano precisa informar
  // rua, número e CEP antes de o delivery ir ao ar. Não inventar.
  pickupAddressLabel: "Setor Sudoeste, Brasília, DF",
  pickupAddress: "",

  // TESTE: horário de 24 horas, pedido pelo Cristiano para os testes.
  // Nenhum horário de funcionamento foi encontrado no site.
  hoursConfirmed: true,
  openingHoursLabel: "Aberto 24 horas",

  // TESTE: taxa de entrega de R$ 5,00, pedida pelo Cristiano para
  // os testes. Vale para pedidos abaixo do limite de frete grátis:
  // a partir de R$ 150,00 de subtotal a entrega fica grátis, regra
  // já usada na página do carrinho do e-commerce e mantida na v1.
  deliveryFeeConfirmed: true,
  deliveryFee: 5,
  freeDeliveryThreshold: 150,

  // TESTE: pedido mínimo de R$ 20,00, pedido pelo Cristiano para
  // os testes. Já é verificado no checkout do delivery.
  minimumOrderConfirmed: true,
  minimumOrder: 20,

  // TESTE: área de entrega "Brasília inteiro", pedida pelo Cristiano
  // para os testes.
  deliveryAreaLabel: "Brasília inteiro",

  // TESTE: número do WhatsApp de pedidos é o número pessoal do
  // Cristiano, informado por ele só para os testes. Ele NÃO é o
  // número da loja e precisa ser substituído pelo número da loja
  // antes de o delivery ir ao ar. Por isso whatsappNumberConfirmed
  // fica false. Não divulgar este número como número da loja.
  whatsappNumber: "5561981605565",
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

/** Rótulo da taxa na interface. */
export function deliveryFeeLabel(subtotal: number, mode: DeliveryMode): string {
  if (mode === "retirada") return "Retirada no local";
  if (subtotal >= DELIVERY_CONFIG.freeDeliveryThreshold) return "Grátis";
  if (!DELIVERY_CONFIG.deliveryFeeConfirmed) return "A confirmar";
  return formatBRL(DELIVERY_CONFIG.deliveryFee);
}
