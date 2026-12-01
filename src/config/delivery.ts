// Configuração do delivery (v1).
// Os valores abaixo são os padrões de teste pedidos pelo Cristiano em
// 30/11/2026. Eles podem ser alterados no painel do admin, na página
// de Configurações do Delivery, sem editar código: os valores salvos
// no painel ficam no navegador (localStorage) e valem antes destes
// padrões. Nada aqui é salvo no Supabase ainda.
//
// Endereço de retirada: valor informado pelo Cristiano em 30/11/2026.
// Os outros valores (horário, taxa, pedido mínimo e área) foram
// definidos por ele só para os testes, e o número do WhatsApp é o
// número pessoal dele, só para testes. Veja os comentários abaixo.

export type DeliveryMode = "entrega" | "retirada";

export interface DeliverySettings {
  storeName: string;
  pickupAddressLabel: string;
  pickupAddress: string;
  pickupCep: string;
  pickupCity: string;
  pickupState: string;
  hoursConfirmed: boolean;
  openingHoursLabel: string;
  deliveryFeeConfirmed: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  minimumOrderConfirmed: boolean;
  minimumOrder: number;
  deliveryAreaLabel: string;
  whatsappNumber: string;
  whatsappNumberConfirmed: boolean;
  printerConfigured: boolean;
  // Definições do delivery, no modelo do painel lojista: valores
  // informativos do painel (0 = não definido). Não mudam o
  // comportamento do checkout até serem ligados a ele.
  avgDeliveryMinutes: number;
  avgPickupMinutes: number;
  maxDistanceKm: number;
  maxOrderValue: number;
  acceptScheduledOrders: boolean;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  scheduledEnabled: boolean;
  // Horário por dia da semana ("24h" reflete o funcionamento 24h
  // atual). Chaves: dom, seg, ter, qua, qui, sex, sab.
  hoursByDay: Record<string, string>;
}

export const DELIVERY_CONFIG: DeliverySettings = {
  // Nome apresentado nas telas do delivery.
  storeName: "Empório Minas Delivery",

  // Endereço de retirada informado pelo Cristiano em 30/11/2026.
  // Editável no painel do admin (Configurações do Delivery).
  pickupAddressLabel: "SQSW 300, Projeção 01, Setor Sudoeste, Brasília, DF",
  pickupAddress: "SQSW 300, Projeção 01, Setor Sudoeste, Brasília, DF, CEP 70673-020",
  pickupCep: "70673-020",
  pickupCity: "Brasília",
  pickupState: "DF",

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

  // Definições do painel (informativo até ligar ao checkout): sem
  // tempo médio, distância máxima ou pedido máximo definidos.
  avgDeliveryMinutes: 0,
  avgPickupMinutes: 0,
  maxDistanceKm: 0,
  maxOrderValue: 0,
  // Agendamento já existe no checkout do delivery (até 7 dias).
  acceptScheduledOrders: true,
  deliveryEnabled: true,
  pickupEnabled: true,
  scheduledEnabled: true,
  hoursByDay: {
    dom: "24h",
    seg: "24h",
    ter: "24h",
    qua: "24h",
    qui: "24h",
    sex: "24h",
    sab: "24h",
  },
};

/** Padrões usados quando nada foi salvo no painel do admin. */
export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = DELIVERY_CONFIG;

/** Chave do localStorage onde o painel do admin salva as configurações. */
export const DELIVERY_SETTINGS_STORAGE_KEY = "emporio-delivery-settings";

/** Evento disparado no navegador quando as configurações são salvas. */
export const DELIVERY_SETTINGS_CHANGED_EVENT = "emporio-delivery-settings-changed";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/** Normaliza um CEP para o formato 00000-000. Devolve "" se inválido. */
export function normalizeCep(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length !== 8) return "";
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

/** Só dígitos do número do WhatsApp, sem máscara ou "+". */
export function whatsappDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Valida as configurações do painel. Devolve um erro por campo
 * inválido; vazio quando tudo está válido.
 */
export function validateDeliverySettings(
  settings: Partial<DeliverySettings>
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!asText(settings.pickupAddressLabel, "")) {
    errors.pickupAddressLabel = "Informe o rótulo do endereço de retirada.";
  }
  if (!asText(settings.pickupAddress, "")) {
    errors.pickupAddress = "Informe o endereço de retirada.";
  }
  if (!normalizeCep(String(settings.pickupCep ?? ""))) {
    errors.pickupCep = "Informe um CEP válido, com 8 dígitos.";
  }
  if (!asText(settings.pickupCity, "")) {
    errors.pickupCity = "Informe a cidade da retirada.";
  }
  if (!asText(settings.pickupState, "")) {
    errors.pickupState = "Informe o estado da retirada.";
  }
  if (!asText(settings.openingHoursLabel, "")) {
    errors.openingHoursLabel = "Informe o horário de funcionamento.";
  }
  if (!Number.isFinite(Number(settings.deliveryFee)) || Number(settings.deliveryFee) < 0) {
    errors.deliveryFee = "Informe uma taxa de entrega válida, zero ou maior.";
  }
  if (
    !Number.isFinite(Number(settings.freeDeliveryThreshold)) ||
    Number(settings.freeDeliveryThreshold) < 0
  ) {
    errors.freeDeliveryThreshold = "Informe um valor válido para frete grátis.";
  }
  if (!Number.isFinite(Number(settings.minimumOrder)) || Number(settings.minimumOrder) < 0) {
    errors.minimumOrder = "Informe um pedido mínimo válido, zero ou maior.";
  }
  if (!asText(settings.deliveryAreaLabel, "")) {
    errors.deliveryAreaLabel = "Informe a área de entrega.";
  }
  const digits = whatsappDigits(String(settings.whatsappNumber ?? ""));
  if (digits.length < 10 || digits.length > 13) {
    errors.whatsappNumber = "Informe o número do WhatsApp com DDD, só dígitos.";
  }
  for (const field of ["avgDeliveryMinutes", "avgPickupMinutes", "maxDistanceKm", "maxOrderValue"] as const) {
    const value = Number(settings[field]);
    if (!Number.isFinite(value) || value < 0) {
      errors[field] = "Informe um valor válido, zero ou maior (zero = não definido).";
    }
  }
  return errors;
}

const WEEK_DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

function mergeHoursByDay(value: unknown): Record<string, string> {
  const fallback = DEFAULT_DELIVERY_SETTINGS.hoursByDay;
  if (!isRecord(value)) return { ...fallback };
  const merged: Record<string, string> = { ...fallback };
  for (const day of WEEK_DAYS) {
    const text = value[day];
    if (typeof text === "string" && text.trim()) merged[day] = text.trim();
  }
  return merged;
}

function mergeSettings(partial: Partial<DeliverySettings>): DeliverySettings {
  const cep = normalizeCep(String(partial.pickupCep ?? ""));
  return {
    ...DEFAULT_DELIVERY_SETTINGS,
    ...partial,
    storeName: asText(partial.storeName, DEFAULT_DELIVERY_SETTINGS.storeName),
    pickupAddressLabel: asText(
      partial.pickupAddressLabel,
      DEFAULT_DELIVERY_SETTINGS.pickupAddressLabel
    ),
    pickupAddress: asText(partial.pickupAddress, DEFAULT_DELIVERY_SETTINGS.pickupAddress),
    pickupCep: cep || DEFAULT_DELIVERY_SETTINGS.pickupCep,
    pickupCity: asText(partial.pickupCity, DEFAULT_DELIVERY_SETTINGS.pickupCity),
    pickupState: asText(partial.pickupState, DEFAULT_DELIVERY_SETTINGS.pickupState),
    openingHoursLabel: asText(
      partial.openingHoursLabel,
      DEFAULT_DELIVERY_SETTINGS.openingHoursLabel
    ),
    deliveryAreaLabel: asText(
      partial.deliveryAreaLabel,
      DEFAULT_DELIVERY_SETTINGS.deliveryAreaLabel
    ),
    whatsappNumber: whatsappDigits(String(partial.whatsappNumber ?? "")) || DEFAULT_DELIVERY_SETTINGS.whatsappNumber,
    hoursConfirmed: asBoolean(partial.hoursConfirmed, DEFAULT_DELIVERY_SETTINGS.hoursConfirmed),
    deliveryFeeConfirmed: asBoolean(
      partial.deliveryFeeConfirmed,
      DEFAULT_DELIVERY_SETTINGS.deliveryFeeConfirmed
    ),
    minimumOrderConfirmed: asBoolean(
      partial.minimumOrderConfirmed,
      DEFAULT_DELIVERY_SETTINGS.minimumOrderConfirmed
    ),
    whatsappNumberConfirmed: asBoolean(
      partial.whatsappNumberConfirmed,
      DEFAULT_DELIVERY_SETTINGS.whatsappNumberConfirmed
    ),
    printerConfigured: asBoolean(
      partial.printerConfigured,
      DEFAULT_DELIVERY_SETTINGS.printerConfigured
    ),
    deliveryFee: asNumber(partial.deliveryFee, DEFAULT_DELIVERY_SETTINGS.deliveryFee),
    freeDeliveryThreshold: asNumber(
      partial.freeDeliveryThreshold,
      DEFAULT_DELIVERY_SETTINGS.freeDeliveryThreshold
    ),
    minimumOrder: asNumber(partial.minimumOrder, DEFAULT_DELIVERY_SETTINGS.minimumOrder),
    avgDeliveryMinutes: asNumber(partial.avgDeliveryMinutes, DEFAULT_DELIVERY_SETTINGS.avgDeliveryMinutes),
    avgPickupMinutes: asNumber(partial.avgPickupMinutes, DEFAULT_DELIVERY_SETTINGS.avgPickupMinutes),
    maxDistanceKm: asNumber(partial.maxDistanceKm, DEFAULT_DELIVERY_SETTINGS.maxDistanceKm),
    maxOrderValue: asNumber(partial.maxOrderValue, DEFAULT_DELIVERY_SETTINGS.maxOrderValue),
    acceptScheduledOrders: asBoolean(partial.acceptScheduledOrders, DEFAULT_DELIVERY_SETTINGS.acceptScheduledOrders),
    deliveryEnabled: asBoolean(partial.deliveryEnabled, DEFAULT_DELIVERY_SETTINGS.deliveryEnabled),
    pickupEnabled: asBoolean(partial.pickupEnabled, DEFAULT_DELIVERY_SETTINGS.pickupEnabled),
    scheduledEnabled: asBoolean(partial.scheduledEnabled, DEFAULT_DELIVERY_SETTINGS.scheduledEnabled),
    hoursByDay: mergeHoursByDay(partial.hoursByDay),
  };
}

/**
 * Configurações em vigor: o que foi salvo no painel do admin, quando
 * houver, por cima dos padrões deste arquivo. Sem nada salvo, devolve
 * os padrões. Valores inválidos salvos caem para o padrão do campo.
 */
export function loadDeliverySettings(): DeliverySettings {
  if (typeof window === "undefined") return { ...DEFAULT_DELIVERY_SETTINGS };
  try {
    const raw = localStorage.getItem(DELIVERY_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DELIVERY_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return { ...DEFAULT_DELIVERY_SETTINGS };
    return mergeSettings(parsed as Partial<DeliverySettings>);
  } catch {
    return { ...DEFAULT_DELIVERY_SETTINGS };
  }
}

/** Salva as configurações do painel e avisa as telas abertas. */
export function saveDeliverySettings(settings: DeliverySettings): void {
  if (typeof window === "undefined") return;
  const merged = mergeSettings(settings);
  try {
    localStorage.setItem(DELIVERY_SETTINGS_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Armazenamento indisponível: a tela continua com os padrões.
  }
  window.dispatchEvent(new Event(DELIVERY_SETTINGS_CHANGED_EVENT));
}

/** Apaga o que foi salvo no painel e volta aos padrões deste arquivo. */
export function resetDeliverySettings(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DELIVERY_SETTINGS_STORAGE_KEY);
  } catch {
    // Armazenamento indisponível: ignora.
  }
  window.dispatchEvent(new Event(DELIVERY_SETTINGS_CHANGED_EVENT));
}

export function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

/** Taxa de entrega da v1. Retirada nunca tem taxa. */
export function deliveryFeeFor(
  subtotal: number,
  mode: DeliveryMode,
  settings: DeliverySettings = loadDeliverySettings()
): number {
  if (mode === "retirada") return 0;
  if (subtotal >= settings.freeDeliveryThreshold) return 0;
  return settings.deliveryFee;
}

/** Rótulo da taxa na interface. */
export function deliveryFeeLabel(
  subtotal: number,
  mode: DeliveryMode,
  settings: DeliverySettings = loadDeliverySettings()
): string {
  if (mode === "retirada") return "Retirada no local";
  if (subtotal >= settings.freeDeliveryThreshold) return "Grátis";
  if (!settings.deliveryFeeConfirmed) return "A confirmar";
  return formatBRL(settings.deliveryFee);
}
