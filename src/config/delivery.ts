// Configuração do delivery (v1).
// Os valores abaixo são os padrões de teste pedidos pelo Cristiano em
// 30/11/2026. Eles podem ser alterados no painel do admin, na página
// no menu Definições do painel, sem editar código: os valores salvos
// no painel ficam no navegador (localStorage) e valem antes destes
// padrões. Nada aqui é salvo no Supabase ainda.
//
// Endereço de retirada: valor informado pelo Cristiano em 30/11/2026.
// Os outros valores (horário, taxa, pedido mínimo e área) foram
// definidos por ele só para os testes, e o número do WhatsApp é o
// número pessoal dele, só para testes. Veja os comentários abaixo.

/** Horário de um dia, estilo Google Meu Negócio: aberto/fechado + um intervalo. */
export interface DayHours {
  open: boolean;
  openTime: string;
  closeTime: string;
}

export type DeliveryMode = "entrega" | "retirada";

/** Tipo da entrega: programada (lote, taxa promocional) ou imediata (taxa cheia). */
export type DeliveryType = "programada" | "imediata";

export const DELIVERY_TYPE_LABELS: Record<DeliveryType, string> = {
  programada: "Entrega programada",
  imediata: "Entrega imediata",
};

/**
 * Uma loja de retirada da Empório Minas. As 3 lojas atendem SÓ
 * retirada (confirmado pela proprietária Nila, áudios de
 * 01/12/2026): quem escolhe Retirada vê as 3 e escolhe uma; o
 * delivery é pedido no app e cai no telefone dela. O WhatsApp de
 * cada loja é o da arte "Visite nossas lojas".
 */
export interface PickupStore {
  id: string;
  /** Nome curto, ex.: "Sudoeste • SQSW 300". */
  name: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  cep: string;
  /** Só dígitos, com DDD, ex.: "61993723973". */
  whatsapp: string;
  active: boolean;
  /** Horário da loja (editável no painel, Definições > Lojas). */
  hours: StoreHours;
}

/**
 * Horário de uma loja de retirada, modelo compacto (04/12/2026):
 * um intervalo para segunda a sábado e outro para o domingo.
 * Intervalo vazio ("") = fechado naquele bloco. Fonte: post da
 * própria loja no Instagram (@emporio_minas300, 19/10/2026, arte
 * "Horário de Funcionamento"). O selo de aberto/fechado da vitrine
 * segue o horário DA LOJA (a escolhida na Retirada, a da entrega
 * no modo Entrega). O horário global do delivery (Definições >
 * Horário, hoje "Aberto 24 horas") não trava pedidos e não move
 * mais o selo.
 */
export interface StoreHours {
  /** Segunda a sábado, abertura ("HH:MM") ou "" quando fechado. */
  weekdayOpen: string;
  /** Segunda a sábado, fechamento ("HH:MM") ou "". */
  weekdayClose: string;
  /** Domingo, abertura ("HH:MM") ou "" quando fechado. */
  sundayOpen: string;
  /** Domingo, fechamento ("HH:MM") ou "". */
  sundayClose: string;
}

/**
 * As 3 lojas, da arte "Visite nossas lojas" (01/12/2026) e do post
 * de horários da própria loja no Instagram (19/10/2026).
 * WhatsApp da SQSW 105 confirmado como 99136-3395: na arte estava
 * com 8 dígitos ((61) 9136-3395), e a descrição do cadastro da
 * CLN 115 lista "61991363395". O CEP das lojas SQSW 105 e CLN 115
 * não foi informado; fica vazio.
 */
export function defaultPickupStores(): PickupStore[] {
  return [
    {
      id: "sqsw-105",
      name: "Sudoeste • SQSW 105",
      street: "SQSW 105",
      number: "Projeção 01",
      complement: "Entrada da quadra residencial",
      neighborhood: "Setor Sudoeste",
      city: "Brasília",
      state: "DF",
      cep: "",
      whatsapp: "61991363395",
      active: true,
      hours: {
        weekdayOpen: "08:00",
        weekdayClose: "20:00",
        sundayOpen: "08:00",
        sundayClose: "14:00",
      },
    },
    {
      id: "sqsw-300",
      name: "Sudoeste • SQSW 300",
      street: "SQSW 300",
      number: "Projeção 01",
      complement: "Entrada da quadra residencial",
      neighborhood: "Setor Sudoeste",
      city: "Brasília",
      state: "DF",
      cep: "70673-020",
      whatsapp: "61993723973",
      active: true,
      hours: {
        weekdayOpen: "09:00",
        weekdayClose: "21:00",
        sundayOpen: "",
        sundayClose: "",
      },
    },
    {
      id: "cln-115",
      name: "Asa Norte • CLN 115",
      street: "CLN 115",
      number: "Bloco D, Loja 60",
      complement: "Atrás do Dilô Gastronomia",
      neighborhood: "Asa Norte",
      city: "Brasília",
      state: "DF",
      cep: "",
      whatsapp: "61996677425",
      active: true,
      hours: {
        weekdayOpen: "08:00",
        weekdayClose: "20:00",
        sundayOpen: "",
        sundayClose: "",
      },
    },
  ];
}

/** "08:00" → "8h"; "08:30" → "8h30"; "" → "". */
function shortHour(time: string): string {
  if (!time) return "";
  const [h, m] = time.split(":");
  const hour = Number(h);
  if (!Number.isFinite(hour)) return "";
  return m && m !== "00" ? `${hour}h${m}` : `${hour}h`;
}

/**
 * Rótulo do horário de uma loja, ex.: "Seg–sáb 8h–20h · Dom 8h–14h"
 * ou "Seg–sáb 9h–21h · Dom fechado". Bloco sem horário = fechado.
 */
export function formatStoreHours(store: PickupStore): string {
  const h = store.hours;
  const weekday =
    h.weekdayOpen && h.weekdayClose
      ? `Seg–sáb ${shortHour(h.weekdayOpen)}–${shortHour(h.weekdayClose)}`
      : "Seg–sáb fechado";
  const sunday =
    h.sundayOpen && h.sundayClose
      ? `Dom ${shortHour(h.sundayOpen)}–${shortHour(h.sundayClose)}`
      : "Dom fechado";
  return `${weekday} · ${sunday}`;
}

/** "HH:MM" → minutos desde 00:00; inválido/vazio → null. */
function timeToMinutes(time: string): number | null {
  if (!time) return null;
  const [hh, mm] = time.split(":").map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

/** Intervalo de uma loja numa data: domingo usa o bloco de
 *  domingo, os demais dias usam o bloco de segunda a sábado.
 *  Intervalo incompleto (só abertura ou só fechamento) = fechado. */
function storeIntervalOnDate(
  store: PickupStore,
  date: Date
): { open: number; close: number } | null {
  const h = store.hours;
  const sunday = date.getDay() === 0;
  const open = timeToMinutes(sunday ? h.sundayOpen : h.weekdayOpen);
  const close = timeToMinutes(sunday ? h.sundayClose : h.weekdayClose);
  if (open === null || close === null) return null;
  return { open, close };
}

function storeTodayInterval(
  store: PickupStore,
  now: Date
): { open: number; close: number } | null {
  return storeIntervalOnDate(store, now);
}

function storeOpenTimeOnDate(store: PickupStore, date: Date): string {
  return date.getDay() === 0 ? store.hours.sundayOpen : store.hours.weekdayOpen;
}

function storeCloseTimeOnDate(store: PickupStore, date: Date): string {
  return date.getDay() === 0 ? store.hours.sundayClose : store.hours.weekdayClose;
}

/** Próxima abertura da loja nos próximos 7 dias, para o texto
 *  "Fechado · abre ..." não parar no "Fechado hoje" quando a
 *  próxima abertura é amanhã ou no próximo dia útil da loja. */
function nextStoreOpeningLabel(store: PickupStore, now: Date): string | null {
  const current = now.getHours() * 60 + now.getMinutes();
  for (let offset = 0; offset <= 7; offset++) {
    const day = new Date(now);
    day.setDate(day.getDate() + offset);
    const interval = storeIntervalOnDate(store, day);
    if (!interval) continue;
    if (offset === 0 && current >= interval.open) continue;
    const hour = shortHour(storeOpenTimeOnDate(store, day));
    if (!hour) continue;
    if (offset === 0) return `abre às ${hour}`;
    if (offset === 1) return `abre amanhã às ${hour}`;
    const weekday = day.toLocaleDateString("pt-BR", { weekday: "long" });
    return `abre ${weekday} às ${hour}`;
  }
  return null;
}

/** A loja está aberta agora, pelo horário DELA (não pelo horário
 *  global do delivery)? Intervalo vazio = fechado naquele dia. */
export function isStoreOpenAt(
  store: PickupStore,
  now: Date = new Date()
): boolean {
  const interval = storeTodayInterval(store, now);
  if (!interval) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= interval.open && current <= interval.close;
}

/** Horário de hoje de uma loja: "8h–20h" ou "Fechado hoje". */
export function storeTodayHoursLabel(
  store: PickupStore,
  now: Date = new Date()
): string {
  const interval = storeTodayInterval(store, now);
  if (!interval) return "Fechado hoje";
  return `${shortHour(
    (now.getDay() === 0 ? store.hours.sundayOpen : store.hours.weekdayOpen) ||
      ""
  )}–${shortHour(
    (now.getDay() === 0 ? store.hours.sundayClose : store.hours.weekdayClose) ||
      ""
  )}`;
}

/**
 * Texto do selo de aberto/fechado de uma loja, pelo horário dela:
 * aberto → "Aberto agora · fecha às 20h"; fechado → "Fechado ·
 * abre às 8h" / "Fechado · abre amanhã às 8h". É o mesmo texto
 * nos cartões de loja, no cabeçalho e em "Mais informações".
 */
export function storeBadgeStatus(
  store: PickupStore,
  now: Date = new Date()
): { open: boolean; label: string } {
  const interval = storeTodayInterval(store, now);
  const current = now.getHours() * 60 + now.getMinutes();
  if (interval && current >= interval.open && current <= interval.close) {
    const closeHour = shortHour(storeCloseTimeOnDate(store, now));
    return {
      open: true,
      label: closeHour ? `Aberto agora · fecha às ${closeHour}` : "Aberto agora",
    };
  }
  const nextOpening = nextStoreOpeningLabel(store, now);
  return {
    open: false,
    label: nextOpening ? `Fechado · ${nextOpening}` : "Fechado",
  };
}

/** Status curto de uma loja para cartões e listas. */
export function storeStatusLabel(
  store: PickupStore,
  now: Date = new Date()
): string {
  return storeBadgeStatus(store, now).label;
}

/** Nome curto da loja para botões e selos: "Asa Norte • CLN 115"
 *  vira "CLN 115"; sem separador, usa a rua ou o nome inteiro. */
export function shortStoreName(store: PickupStore): string {
  const parts = store.name.split("•").map((part) => part.trim()).filter(Boolean);
  return parts[parts.length - 1] || store.street || store.name;
}

/** Link de rota do Google Maps para um endereço de loja. Só usa o
 *  endereço cadastrado; não estima distância nem tempo. */
export function storeMapsUrl(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

/** Endereço completo de uma loja, montado dos campos estruturados. */
export function composeStoreAddress(store: PickupStore): string {
  const head = [store.street, store.number].filter(Boolean).join(", ");
  const headWithComplement = store.complement
    ? `${head} - ${store.complement}`
    : head;
  const mid = [store.neighborhood, store.city, store.state]
    .filter(Boolean)
    .join(", ");
  const tail = store.cep ? `CEP ${store.cep}` : "";
  return [headWithComplement, mid, tail].filter(Boolean).join(", ");
}

/** Rótulo curto do endereço de uma loja. */
export function composeStoreAddressLabel(store: PickupStore): string {
  return [
    store.street,
    store.number,
    store.neighborhood,
    `${store.city}, ${store.state}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Lojas ativas (aparecem para o cliente escolher na retirada). */
export function activePickupStores(settings: DeliverySettings): PickupStore[] {
  const list = Array.isArray(settings.stores) ? settings.stores : [];
  return list.filter((s) => s.active);
}

/** Uma loja pelo id, ou null quando não existe. */
export function pickupStoreById(
  settings: DeliverySettings,
  id: string | undefined | null
): PickupStore | null {
  if (!id) return null;
  const list = Array.isArray(settings.stores) ? settings.stores : [];
  return list.find((s) => s.id === id) || null;
}

/** Loja padrão da retirada: a SQSW 300 (loja original, do endereço
 *  único usado até aqui) quando ativa; senão, a primeira ativa. */
export function defaultPickupStore(settings: DeliverySettings): PickupStore | null {
  const active = activePickupStores(settings);
  return active.find((s) => s.id === "sqsw-300") || active[0] || null;
}

/**
 * Regiões do campo "Onde você está?" da vitrine (versão leve,
 * 04/12/2026): lista PROVISÓRIA, a confirmar com a cliente (Nila).
 * O campo é opcional e não trava a vitrine: sem escolher nada,
 * tudo funciona como antes.
 */
export const DEFAULT_REGIONS: string[] = [
  "Sudoeste",
  "Asa Norte",
  "Asa Sul",
  "Lago Sul",
  "Águas Claras",
  "Taguatinga",
  "Guará",
  "Outra região",
];

/** Uma região e a loja de retirada mais perto dela. */
export interface RegionStore {
  region: string;
  /** Id da loja em `stores` (ex.: "cln-115"). */
  storeId: string;
}

/**
 * Mapeamento região → loja mais perto, PROVISÓRIO (04/12/2026,
 * a confirmar com a cliente). Sudoeste → SQSW 300 e Asa Norte →
 * CLN 115; as demais regiões caem na SQSW 300 (loja original, de
 * onde o motoboy busca, conforme os áudios da Nila). Editável no
 * painel (Definições > Lojas).
 */
export function defaultRegionStores(): RegionStore[] {
  return DEFAULT_REGIONS.map((region) => ({
    region,
    storeId: region === "Asa Norte" ? "cln-115" : "sqsw-300",
  }));
}

/** A loja mais perto de uma região, ou null quando não há
 *  mapeamento ou a loja não está ativa. */
export function regionStore(
  settings: DeliverySettings,
  region: string | null | undefined
): PickupStore | null {
  if (!region) return null;
  const list = Array.isArray(settings.regionStores) ? settings.regionStores : [];
  const entry = list.find((r) => r.region === region);
  if (!entry) return null;
  const store = pickupStoreById(settings, entry.storeId);
  return store && store.active ? store : null;
}

/**
 * Bairro sugerido para pré-preencher o endereço no checkout de
 * Entrega, a partir da região escolhida. Só sugestão: o cliente
 * pode corrigir. "Outra região" não sugere nada.
 */
export function regionNeighborhood(region: string | null | undefined): string {
  switch (region) {
    case "Sudoeste":
      return "Setor Sudoeste";
    case "Asa Norte":
      return "Asa Norte";
    case "Asa Sul":
      return "Asa Sul";
    case "Lago Sul":
      return "Lago Sul";
    case "Águas Claras":
      return "Águas Claras";
    case "Taguatinga":
      return "Taguatinga";
    case "Guará":
      return "Guará";
    default:
      return "";
  }
}

/** Telefone com DDD, no formato (61) 99372-3973. Sem máscara válida, devolve os dígitos. */
export function formatPhoneDisplay(digits: string): string {
  const d = (digits || "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d;
}

/** Máscara progressiva de telefone com DDD, para digitação: (61) 99136-3395. */
export function maskPhoneDisplay(digits: string): string {
  const d = (digits || "").replace(/\D/g, "").slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export interface DeliverySettings {
  /** Versão das configurações salvas no navegador. A versão 2
   *  corrige horários antigos achatados das lojas (ver
   *  asPickupStores); edições novas do painel já nascem nela. */
  settingsVersion: number;
  storeName: string;
  /** Lojas de retirada (3, da arte "Visite nossas lojas"). A loja
   *  escolhida é a fonte da verdade do endereço de retirada; os
   *  campos pickupAddress e address* abaixo são legado da época do
   *  endereço único (SQSW 300) e só existem para migrar o que já
   *  foi salvo no painel — o endereço exibido agora vem das lojas. */
  stores: PickupStore[];
  /** Regiões do campo "Onde você está?" da vitrine e o mapeamento
   *  região → loja mais perto (aba Lojas das Definições). Lista e
   *  mapeamento PROVISÓRIOS, a confirmar com a cliente. As taxas
   *  hoje são ÚNICAS (não variam por região); quando a Nila passar
   *  a tabela por região, este campo vira o gancho das taxas por
   *  região no checkout. */
  regions: string[];
  regionStores: RegionStore[];
  pickupAddressLabel: string;
  pickupAddress: string;
  pickupCep: string;
  pickupCity: string;
  pickupState: string;
  hoursConfirmed: boolean;
  openingHoursLabel: string;
  /** Taxa promocional: entrega em lote (programada). */
  deliveryFee: number;
  /** Taxa cheia: entrega imediata, a qualquer hora. */
  expressDeliveryFee: number;
  /** Hora de corte do lote (0–23). Pedidos até essa hora entram no
   *  lote do dia (entregues à tarde); depois dela, só na manhã
   *  seguinte — salvo com taxa cheia (entrega imediata). */
  cutoffHour: number;
  /** Mostra o aviso vermelho de corte ao abrir a vitrine. */
  showCutoffNotice: boolean;
  /** Texto do aviso; {hora} vira o horário de corte ("12h"). */
  cutoffNoticeText: string;
  freeDeliveryThreshold: number;
  minimumOrderConfirmed: boolean;
  minimumOrder: number;
  deliveryAreaLabel: string;
  whatsappNumber: string;
  whatsappNumberConfirmed: boolean;
  printerConfigured: boolean;
  // ── Definições (menu Definições do painel), no modelo do painel
  // lojista observado ao vivo em 03/12/2026. Os campos novos são
  // informativos no painel até serem ligados ao checkout; 0 =
  // não definido. Nada aqui é salvo no Supabase ainda.
  storeFantasyName: string;
  storeCnpj: string;
  storeLegalName: string;
  storeStateRegistration: string;
  storeMunicipalRegistration: string;
  storeSite: string;
  storeEmail: string;
  storePhone: string;
  storeDescription: string;
  storeActive: boolean;
  onlinePaymentEnabled: boolean;
  serviceFeePercent: number;
  maxAcceptMinutes: number;
  prepTimeMinutes: number;
  deliveryRadiusKm: number;
  discountPixPercent: number;
  discountCardPercent: number;
  discountCashPercent: number;
  minCardValue: number;
  maxCardValue: number;
  minCashValue: number;
  maxCashValue: number;
  minPixValue: number;
  maxPixValue: number;
  minChangeValue: number;
  maxChangeValue: number;
  deliveryFeeMode: "fixed" | "per_km";
  feePerKm: number;
  freeDeliveryEnabled: boolean;
  acceptWithoutStock: boolean;
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressNeighborhood: string;
  socialFacebookEnabled: boolean;
  socialFacebookUrl: string;
  socialInstagramEnabled: boolean;
  socialInstagramUrl: string;
  socialTwitterEnabled: boolean;
  socialTwitterUrl: string;
  socialExternalEnabled: boolean;
  socialExternalUrl: string;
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
  // Horário por dia da semana, estilo Google Meu Negócio: um
  // intervalo por dia, sem turnos. Chaves: dom, seg, ter, qua,
  // qui, sex, sab.
  hoursByDay: Record<string, DayHours>;
  // Vitrine: seções que o painel pode ocultar e mostrar de novo
  // (aba Vitrine das Definições). Padrão: ocultas, até o Cristiano
  // reativar no painel.
  showCategoriesSection: boolean;
  showStorySection: boolean;
  // Vitrine: frases da tela de carregamento, mostradas uma por vez,
  // aleatoriamente, enquanto os produtos carregam (aba Vitrine das
  // Definições). Até 10 frases; vazias são ignoradas.
  loadingPhrases: string[];
  // Vitrine: tempo mínimo (em segundos, 0 a 5) que a tela de
  // carregamento fica visível, mesmo que os produtos carreguem
  // mais rápido (aba Vitrine das Definições).
  loadingMinSeconds: number;
}

/** Frases-padrão da tela de carregamento da vitrine (mineiras). */
export const DEFAULT_LOADING_PHRASES: string[] = [
  "Um pedacinho de Minas direto na sua mesa",
  "Queijo bom é queijo de Minas, uai",
  "Aqui tem mais que queijo, tem história",
  "Tá saindo do forno, sô… só um instantinho",
  "O trem tá quase pronto, uai",
  "Pão de queijo quentinho a caminho da sua mesa",
];

/** Uma frase da lista, sorteada a cada carregamento. */
export function randomLoadingPhrase(phrases: string[]): string {
  const list = phrases.length > 0 ? phrases : DEFAULT_LOADING_PHRASES;
  return list[Math.floor(Math.random() * list.length)];
}

export const DELIVERY_CONFIG: DeliverySettings = {
  settingsVersion: 2,

  // Nome apresentado nas telas do delivery.
  storeName: "Empório Minas Delivery",

  // Lojas de retirada (3, da arte "Visite nossas lojas", 01/12/2026).
  // Editáveis no painel (Definições > Lojas). A SQSW 300 é a loja
  // do endereço único usado até aqui; as outras duas entram agora.
  stores: defaultPickupStores(),
  regions: [...DEFAULT_REGIONS],
  regionStores: defaultRegionStores(),

  // Endereço de retirada informado pelo Cristiano em 30/11/2026.
  // Editável no painel do admin (menu Definições).
  pickupAddressLabel: "SQSW 300, Projeção 01, Setor Sudoeste, Brasília, DF",
  pickupAddress: "SQSW 300, Projeção 01, Setor Sudoeste, Brasília, DF, CEP 70673-020",
  pickupCep: "70673-020",
  pickupCity: "Brasília",
  pickupState: "DF",

  // TESTE: horário de 24 horas, pedido pelo Cristiano para os testes.
  // Nenhum horário de funcionamento foi encontrado no site.
  hoursConfirmed: true,
  openingHoursLabel: "Aberto 24 horas",

  // TESTE: taxa promocional de R$ 10,00 — valor FICTÍCIO DE
  // TESTE, um pouco acima para a loja não sair perdendo (as taxas
  // variam por distância). Vale para pedidos abaixo do limite de
  // frete grátis: a partir de R$ 150,00 de subtotal a entrega fica
  // grátis, regra já usada na página do carrinho do e-commerce e
  // mantida na v1. Desde 03/12/2026 esta é a TAXA PROMOCIONAL
  // (entrega em lote): pedidos até o corte entram no lote do
  // motoboy; o frete grátis acima de R$ 150 continua valendo só
  // para ela.
  deliveryFee: 10,
  freeDeliveryThreshold: 150,

  // FICTÍCIO DE TESTE, a confirmar com a cliente (Nila não passou
  // o valor; R$ 25,00 é um valor fictício, um pouco acima para a
  // loja não sair perdendo): taxa cheia da entrega imediata — o
  // motoboy se desloca só para aquele pedido, a qualquer hora. A
  // taxa cheia é sempre cobrada (não tem frete grátis).
  expressDeliveryFee: 25,

  // Corte do lote: pedidos feitos até as 12h entram no lote e são
  // entregues à tarde no mesmo dia; depois das 12h, só na manhã
  // seguinte (salvo com taxa cheia). Horário e texto do aviso são
  // editáveis no painel (Definições > Opções de Entrega).
  cutoffHour: 12,
  showCutoffNotice: true,
  cutoffNoticeText:
    "Atenção: pedidos feitos até as {hora} são entregues no mesmo dia, à tarde. Pedidos feitos após as {hora} são entregues na manhã do dia seguinte. Precisa receber hoje fora desse horário? Escolha a entrega imediata no checkout.",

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

  // Definições (menu Definições): identificação da loja. CNPJ,
  // razão social e inscrições ficam vazios até a cliente informar;
  // nada aqui é inventado. Site é o site da loja já conhecido.
  storeFantasyName: "Empório Minas",
  storeCnpj: "",
  storeLegalName: "",
  storeStateRegistration: "",
  storeMunicipalRegistration: "",
  storeSite: "https://emporiominas300.com.br/",
  storeEmail: "",
  storePhone: "",
  storeDescription: "Queijos artesanais e iguarias de Minas Gerais.",
  storeActive: true,
  // Pagamento online desligado até o Mercado Pago ser conectado
  // com a cliente; no painel da Pizzaria Master ele também aparece
  // sem conta conectada.
  onlinePaymentEnabled: false,
  serviceFeePercent: 0,
  maxAcceptMinutes: 0,
  prepTimeMinutes: 0,
  deliveryRadiusKm: 0,
  discountPixPercent: 0,
  discountCardPercent: 0,
  discountCashPercent: 0,
  minCardValue: 0,
  maxCardValue: 0,
  minCashValue: 0,
  maxCashValue: 0,
  minPixValue: 0,
  maxPixValue: 0,
  minChangeValue: 0,
  maxChangeValue: 0,
  deliveryFeeMode: "fixed",
  feePerKm: 0,
  freeDeliveryEnabled: true,
  acceptWithoutStock: false,
  // Endereço de retirada, estruturado (mesmo endereço já decidido).
  addressStreet: "SQSW 300",
  addressNumber: "Projeção 01",
  addressComplement: "",
  addressNeighborhood: "Setor Sudoeste",
  socialFacebookEnabled: false,
  socialFacebookUrl: "",
  socialInstagramEnabled: false,
  socialInstagramUrl: "",
  socialTwitterEnabled: false,
  socialTwitterUrl: "",
  socialExternalEnabled: false,
  socialExternalUrl: "",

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
    dom: { open: true, openTime: "00:00", closeTime: "23:59" },
    seg: { open: true, openTime: "00:00", closeTime: "23:59" },
    ter: { open: true, openTime: "00:00", closeTime: "23:59" },
    qua: { open: true, openTime: "00:00", closeTime: "23:59" },
    qui: { open: true, openTime: "00:00", closeTime: "23:59" },
    sex: { open: true, openTime: "00:00", closeTime: "23:59" },
    sab: { open: true, openTime: "00:00", closeTime: "23:59" },
  },
  // Vitrine: "Descubra nossos sabores" e o banner "Tem mais que
  // queijo, tem história" começam ocultos (03/12/2026, pedido do
  // Cristiano); o painel reativa cada um na aba Vitrine.
  showCategoriesSection: false,
  showStorySection: false,
  // Frases-padrão da tela de carregamento (editáveis na aba Vitrine).
  loadingPhrases: [...DEFAULT_LOADING_PHRASES],
  // Tempo mínimo da tela de carregamento, em segundos.
  loadingMinSeconds: 2,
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

/** URL ou endereço de site (com ou sem https://), sem espaços. */
export function isUrlLike(value: string): boolean {
  const v = value.trim();
  return /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v);
}

/** Só dígitos do CNPJ, até 14. */
export function normalizeCnpj(value: string): string {
  return value.replace(/\D/g, "").slice(0, 14);
}

/**
 * Endereço de retirada completo. LEGADO da época do endereço único:
 * agora é o endereço da loja padrão (primeira ativa); a loja
 * escolhida pelo cliente é a fonte da verdade e vem de
 * composeStoreAddress. Mantido para os pontos que ainda mostram
 * "o endereço de retirada" sem uma loja escolhida.
 */
export function composePickupAddress(s: DeliverySettings): string {
  const store = defaultPickupStore(s);
  if (store) return composeStoreAddress(store);
  const head = [s.addressStreet, s.addressNumber].filter(Boolean).join(", ");
  const headWithComplement = s.addressComplement
    ? `${head} - ${s.addressComplement}`
    : head;
  const mid = [s.addressNeighborhood, s.pickupCity, s.pickupState]
    .filter(Boolean)
    .join(", ");
  const tail = s.pickupCep ? `CEP ${s.pickupCep}` : "";
  return [headWithComplement, mid, tail].filter(Boolean).join(", ");
}

/** Rótulo curto do endereço de retirada (loja padrão, primeira ativa). */
export function composePickupAddressLabel(s: DeliverySettings): string {
  const store = defaultPickupStore(s);
  if (store) return composeStoreAddressLabel(store);
  return [
    s.addressStreet,
    s.addressNumber,
    s.addressNeighborhood,
    `${s.pickupCity}, ${s.pickupState}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** Horário de corte no formato "12h". */
export function cutoffHourLabel(settings: DeliverySettings): string {
  return `${settings.cutoffHour}h`;
}

/** Texto do aviso vermelho, com {hora} trocado pelo corte ("12h"). */
export function cutoffNoticeText(settings: DeliverySettings): string {
  const text = (settings.cutoffNoticeText || "").trim();
  if (!text) return "";
  return text.split("{hora}").join(cutoffHourLabel(settings));
}

/** Agora é antes do corte do lote? (Pedidos até o corte entram no lote do dia.) */
export function isBeforeCutoff(
  settings: DeliverySettings,
  now: Date = new Date()
): boolean {
  return now.getHours() < settings.cutoffHour;
}

/**
 * Janela da entrega programada da tarde, quando ela está escrita
 * no texto configurado do aviso de corte (ex.: "entregues hoje à
 * tarde, entre 14h e 18h"). Não há campo separado para essa
 * janela: ela só é exibida se existir nessa configuração, para
 * checkout e sucesso falarem a mesma coisa sem inventar horário.
 */
export function scheduledAfternoonWindowLabel(
  settings: DeliverySettings
): string | null {
  const text = cutoffNoticeText(settings);
  if (!text) return null;

  const windowPattern =
    /\b(?:entre|das|de)\s+(\d{1,2})(?:(?::|h)(\d{2}))?h?\s*(?:e|às|as|a|-|–|—)\s*(\d{1,2})(?:(?::|h)(\d{2}))?h?\b/i;
  const sentences = text
    .split(/[.!?;]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const candidates = sentences
    .map((sentence) => ({ sentence, match: sentence.match(windowPattern) }))
    .filter(
      (candidate): candidate is { sentence: string; match: RegExpMatchArray } =>
        candidate.match !== null
    );
  const chosen =
    candidates.find((candidate) => /tarde/i.test(candidate.sentence)) ||
    (candidates.length === 1 &&
    !/manhã|noite/i.test(candidates[0].sentence)
      ? candidates[0]
      : null);
  if (!chosen) return null;

  const [, startHourText, startMinuteText, endHourText, endMinuteText] =
    chosen.match;
  const startHour = Number(startHourText);
  const startMinute = Number(startMinuteText || "0");
  const endHour = Number(endHourText);
  const endMinute = Number(endMinuteText || "0");
  const valid =
    startHour >= 0 &&
    startHour <= 23 &&
    endHour >= 0 &&
    endHour <= 23 &&
    startMinute >= 0 &&
    startMinute <= 59 &&
    endMinute >= 0 &&
    endMinute <= 59 &&
    startHour * 60 + startMinute < endHour * 60 + endMinute;
  if (!valid) return null;

  const start = shortHour(
    `${startHour}:${String(startMinute).padStart(2, "0")}`
  );
  const end = shortHour(`${endHour}:${String(endMinute).padStart(2, "0")}`);
  return `entre ${start} e ${end}`;
}

/** "sexta-feira, 04/12": dia da semana por extenso + dia/mês. */
export function formatDayDate(date: Date): string {
  const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });
  const dayMonth = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${weekday}, ${dayMonth}`;
}

/** Soma dias a uma data, sem mudar a original. */
function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

/** Abertura ("HH:MM") de uma loja numa data (domingo usa o bloco de domingo). */
function openTimeOf(store: PickupStore, date: Date): string {
  return date.getDay() === 0 ? store.hours.sundayOpen : store.hours.weekdayOpen;
}

/** Fechamento ("HH:MM") de uma loja numa data. */
function closeTimeOf(store: PickupStore, date: Date): string {
  return date.getDay() === 0 ? store.hours.sundayClose : store.hours.weekdayClose;
}

/**
 * Quando o cliente pode retirar na loja, a partir de uma data de
 * referência (o pedido): aberta agora → "Retire hoje até {fecho}";
 * ainda abre hoje → "Retire hoje a partir das {abertura}"; senão,
 * a próxima abertura nos próximos 7 dias ("Retire amanhã a partir
 * das 8h (sábado, 05/12)"). Sem abertura em 7 dias → null.
 */
export function nextPickupLabel(
  store: PickupStore,
  ref: Date = new Date()
): string | null {
  for (let offset = 0; offset <= 7; offset++) {
    const day = addDays(ref, offset);
    const interval = storeTodayInterval(store, day);
    if (!interval) continue;
    if (offset === 0) {
      const current = day.getHours() * 60 + day.getMinutes();
      if (current < interval.open) {
        return `Retire hoje a partir das ${shortHour(openTimeOf(store, day))}`;
      }
      if (current <= interval.close) {
        return `Retire hoje até ${shortHour(closeTimeOf(store, day))}`;
      }
      continue;
    }
    const when =
      offset === 1
        ? "amanhã"
        : day.toLocaleDateString("pt-BR", { weekday: "long" });
    return `Retire ${when} a partir das ${shortHour(
      openTimeOf(store, day)
    )} (${formatDayDate(day)})`;
  }
  return null;
}

/**
 * Prazo estimado da entrega, conforme o tipo e o horário.
 * Programada: antes do corte, "hoje à tarde" (com a janela do
 * aviso de corte, quando configurada); depois, "amanhã de manhã".
 * Imediata: "hoje, a qualquer hora". Com agendamento, o prazo é a
 * data agendada. O dia vem por extenso ("sexta-feira, 04/12")
 * para não deixar dúvida sobre qual dia é. Checkout e sucesso
 * usam esta mesma função, então a previsão não muda entre telas.
 */
export function deliveryEstimateLabel(
  settings: DeliverySettings,
  type: DeliveryType,
  now: Date = new Date(),
  scheduled = false
): string {
  if (type === "imediata") {
    return scheduled
      ? "Entrega imediata na data agendada"
      : `Receba hoje, a qualquer hora (${formatDayDate(now)})`;
  }
  if (scheduled) return "Entrega na data agendada";
  if (!isBeforeCutoff(settings, now)) {
    return `Receba amanhã de manhã (${formatDayDate(addDays(now, 1))})`;
  }
  const windowLabel = scheduledAfternoonWindowLabel(settings);
  return `Receba hoje à tarde${windowLabel ? `, ${windowLabel}` : ""} (${formatDayDate(now)})`;
}

/**
 * Previsão de entrega/retirada de um pedido, para a tela de
 * sucesso. Calculada da data de criação do pedido (não da hora em
 * que a tela é vista), dos horários da loja e do corte do lote —
 * nada inventado. Sem dados para calcular → null (o bloco não
 * aparece).
 */
export function orderEstimateLabel(
  settings: DeliverySettings,
  order: {
    mode: DeliveryMode;
    pickupStoreId?: string;
    deliveryType?: DeliveryType;
    scheduledAt: string | null;
    createdAt: string;
  }
): string | null {
  const created = new Date(order.createdAt);
  const ref = Number.isNaN(created.getTime()) ? new Date() : created;
  if (order.scheduledAt) {
    const scheduled = new Date(order.scheduledAt);
    if (!Number.isNaN(scheduled.getTime())) {
      const when = `${formatDayDate(scheduled)} às ${scheduled.toLocaleTimeString(
        "pt-BR",
        { hour: "2-digit", minute: "2-digit" }
      )}`;
      return order.mode === "retirada"
        ? `Retirada agendada para ${when}`
        : `Entrega agendada para ${when}`;
    }
  }
  if (order.mode === "retirada") {
    const store =
      pickupStoreById(settings, order.pickupStoreId) ||
      defaultPickupStore(settings);
    if (!store) return null;
    return nextPickupLabel(store, ref);
  }
  return deliveryEstimateLabel(
    settings,
    order.deliveryType || "programada",
    ref,
    false
  );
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
    !Number.isFinite(Number(settings.expressDeliveryFee)) ||
    Number(settings.expressDeliveryFee) < 0
  ) {
    errors.expressDeliveryFee = "Informe uma taxa cheia válida, zero ou maior.";
  }
  const cutoff = Number(settings.cutoffHour);
  if (!Number.isInteger(cutoff) || cutoff < 0 || cutoff > 23) {
    errors.cutoffHour = "Informe o corte em horas, de 0 a 23 (ex.: 12).";
  }
  if (settings.showCutoffNotice && !asText(settings.cutoffNoticeText, "")) {
    errors.cutoffNoticeText = "Informe o texto do aviso de corte, ou desligue o aviso.";
  }
  // Lojas de retirada: ao menos uma ativa, e cada loja precisa de
  // nome e endereço mínimo (rua + cidade). O WhatsApp pode ficar
  // vazio, mas sem ele a loja aparece sem contato.
  if (Array.isArray((settings as any).stores)) {
    const stores = (settings as any).stores as PickupStore[];
    if (stores.length === 0) {
      errors.stores = "Cadastre ao menos uma loja de retirada.";
    } else {
      if (!stores.some((s) => s.active)) {
        errors.stores = "Ative ao menos uma loja para a retirada funcionar.";
      }
      stores.forEach((s, i) => {
        if (!asText(s.name, "")) errors[`store-${i}-name`] = "Informe o nome da loja.";
        if (!asText(s.street, "") || !asText(s.city, "")) {
          errors[`store-${i}-address`] = "Informe ao menos rua e cidade da loja.";
        }
        const digits = whatsappDigits(s.whatsapp || "");
        if (s.whatsapp && (digits.length < 10 || digits.length > 13)) {
          errors[`store-${i}-whatsapp`] = "WhatsApp inválido: use DDD + número, só dígitos.";
        }
      });
    }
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
  // Definições: identificação (tudo opcional, mas válido se preenchido).
  if (settings.storeCnpj && normalizeCnpj(String(settings.storeCnpj)).length !== 14) {
    errors.storeCnpj = "CNPJ inválido: use 14 dígitos.";
  }
  if (settings.storeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(settings.storeEmail))) {
    errors.storeEmail = "Informe um email válido.";
  }
  if (settings.storeSite && !isUrlLike(String(settings.storeSite))) {
    errors.storeSite = "Informe uma URL válida, ex.: https://emporiominas300.com.br/";
  }
  for (const field of ["socialFacebookUrl", "socialInstagramUrl", "socialTwitterUrl", "socialExternalUrl"] as const) {
    if (settings[field] && !isUrlLike(String(settings[field]))) {
      errors[field] = "Informe uma URL válida, ex.: https://...";
    }
  }
  // Definições: valores numéricos (0 = não definido / sem limite).
  for (const field of [
    "serviceFeePercent", "maxAcceptMinutes", "prepTimeMinutes", "deliveryRadiusKm",
    "discountPixPercent", "discountCardPercent", "discountCashPercent",
    "minCardValue", "maxCardValue", "minCashValue", "maxCashValue",
    "minPixValue", "maxPixValue", "minChangeValue", "maxChangeValue", "feePerKm",
  ] as const) {
    const value = Number(settings[field]);
    if (!Number.isFinite(value) || value < 0) {
      errors[field] = "Informe um valor válido, zero ou maior (zero = não definido).";
    }
  }
  // Mínimo não pode passar do máximo, quando os dois estão definidos.
  const minMaxPairs: Array<[string, string, string]> = [
    ["minCardValue", "maxCardValue", "cartão"],
    ["minCashValue", "maxCashValue", "dinheiro"],
    ["minPixValue", "maxPixValue", "Pix"],
    ["minChangeValue", "maxChangeValue", "troco"],
  ];
  for (const [minF, maxF, label] of minMaxPairs) {
    const min = Number((settings as any)[minF]);
    const max = Number((settings as any)[maxF]);
    if (min > 0 && max > 0 && min > max) {
      errors[maxF] = `O valor máximo no ${label} precisa ser maior ou igual ao mínimo.`;
    }
  }
  // Horário por dia: intervalo válido quando o dia está aberto.
  const hours = (settings as any).hoursByDay;
  if (hours && typeof hours === "object") {
    for (const day of WEEK_DAYS) {
      const h = hours[day];
      if (!h) continue;
      if (typeof h === "object" && h.open) {
        if (!/^\d{2}:\d{2}$/.test(String(h.openTime || "")) || !/^\d{2}:\d{2}$/.test(String(h.closeTime || ""))) {
          errors[`hours-${day}`] = "Informe abertura e fechamento no formato HH:MM.";
        }
      }
    }
  }
  return errors;
}

const WEEK_DAYS = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"] as const;

function normalizeTime(value: string): string {
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "00:00";
  const h = Math.min(23, Number(m[1]));
  const min = Math.min(59, Number(m[2]));
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Um dia de horário, aceitando o formato novo (objeto) ou o antigo (texto "24h"). */
function asDayHours(value: unknown, fallback: DayHours): DayHours {
  const fb = { ...fallback };
  if (typeof value === "string") {
    const text = value.trim().toLowerCase();
    if (text === "24h" || text === "24 horas") {
      return { open: true, openTime: "00:00", closeTime: "23:59" };
    }
    if (text === "fechado" || text === "") {
      return { open: false, openTime: "00:00", closeTime: "23:59" };
    }
    const m = text.match(/(\d{1,2}:\d{2})\s*(?:-|às|as)\s*(\d{1,2}:\d{2})/);
    if (m) {
      return { open: true, openTime: normalizeTime(m[1]), closeTime: normalizeTime(m[2]) };
    }
    return fb;
  }
  if (isRecord(value)) {
    return {
      open: asBoolean(value.open, fb.open),
      openTime: normalizeTime(String(value.openTime ?? fb.openTime)),
      closeTime: normalizeTime(String(value.closeTime ?? fb.closeTime)),
    };
  }
  return fb;
}

function mergeHoursByDay(value: unknown): Record<string, DayHours> {  const fallback = DEFAULT_DELIVERY_SETTINGS.hoursByDay;
  if (!isRecord(value)) return { ...fallback };
  const merged: Record<string, DayHours> = { ...fallback };
  for (const day of WEEK_DAYS) {
    merged[day] = asDayHours(value[day], fallback[day]);
  }
  return merged;
}

/** Frases da tela de carregamento: até 10 frases não vazias; sem
 *  nenhuma válida, volta às frases-padrão. */
function asLoadingPhrases(value: unknown): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_LOADING_PHRASES];
  const phrases = value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 10);
  return phrases.length > 0 ? phrases : [...DEFAULT_LOADING_PHRASES];
}

/** "HH:MM" normalizado, preservando "" (vazio = fechado). */
function normalizeTimeOrEmpty(value: string): string {
  const v = value.trim();
  if (v === "") return "";
  return normalizeTime(v);
}

/**
 * Horário de uma loja: lê o objeto salvo (ou o texto antigo
 * "8h–20h", aceito por compatibilidade) e preenche o que faltar
 * com o padrão da loja. Lojas salvas antes dos horários ganham
 * o horário-padrão da loja.
 */
function asStoreHours(value: unknown, fallback: StoreHours): StoreHours {
  const fb = { ...fallback };
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "") return fb;
    const m = text.match(/(\d{1,2}:\d{2})\s*(?:-|às|as)\s*(\d{1,2}:\d{2})/);
    if (m) {
      return {
        ...fb,
        weekdayOpen: normalizeTime(m[1]),
        weekdayClose: normalizeTime(m[2]),
      };
    }
    return fb;
  }
  if (isRecord(value)) {
    return {
      weekdayOpen: normalizeTimeOrEmpty(String(value.weekdayOpen ?? fb.weekdayOpen)),
      weekdayClose: normalizeTimeOrEmpty(String(value.weekdayClose ?? fb.weekdayClose)),
      sundayOpen: normalizeTimeOrEmpty(String(value.sundayOpen ?? fb.sundayOpen)),
      sundayClose: normalizeTimeOrEmpty(String(value.sundayClose ?? fb.sundayClose)),
    };
  }
  return fb;
}

/** Uma loja de retirada, com os campos validados e os padrões por campo. */
function asPickupStore(value: unknown, fallback: PickupStore): PickupStore {
  if (!isRecord(value)) return { ...fallback, hours: { ...fallback.hours } };
  return {
    id: asText(value.id, fallback.id) || fallback.id,
    name: asText(value.name, fallback.name),
    street: asText(value.street, fallback.street),
    number: asText(value.number, fallback.number),
    complement: asText(value.complement, fallback.complement),
    neighborhood: asText(value.neighborhood, fallback.neighborhood),
    city: asText(value.city, fallback.city),
    state: asText(value.state, fallback.state).toUpperCase(),
    cep: normalizeCep(String(value.cep ?? "")) || fallback.cep,
    whatsapp: whatsappDigits(String(value.whatsapp ?? "")) || fallback.whatsapp,
    active: asBoolean(value.active, fallback.active),
    hours: asStoreHours(value.hours, fallback.hours),
  };
}

function sameStoreHours(a: StoreHours, b: StoreHours): boolean {
  return (
    a.weekdayOpen === b.weekdayOpen &&
    a.weekdayClose === b.weekdayClose &&
    a.sundayOpen === b.sundayOpen &&
    a.sundayClose === b.sundayClose
  );
}

/**
 * As lojas de retirada. MIGRAÇÃO: quando ainda não há lojas salvas
 * (painel antigo, endereço único), a loja SQSW 300 nasce do
 * endereço estruturado já salvo (rua/número/bairro/cidade/estado/
 * CEP da aba Endereço antiga) — qualquer edição feita lá é
 * preservada — e as outras duas entram com os padrões da arte.
 * Depois que as lojas existem, o endereço antigo não vence mais
 * sobre a escolha: as lojas são a fonte da verdade.
 *
 * O padrão de cada loja salva é resolvido pelo ID (não pela
 * posição na lista). Configurações antigas, anteriores à versão
 * 2, podiam trazer as 3 lojas com o horário da SQSW 105 repetido;
 * nesse caso específico, os horários conhecidos voltam aos
 * padrões de cada loja. Edições salvas já na versão 2 são
 * respeitadas mesmo se o painel igualar os horários de propósito.
 */
function asPickupStores(
  value: unknown,
  partial: Partial<DeliverySettings>
): PickupStore[] {
  const defaults = defaultPickupStores();
  const defaultsById = new Map(defaults.map((store) => [store.id, store]));
  if (Array.isArray(value) && value.length > 0) {
    const parsed = value.map((v, i) => {
      const savedId =
        isRecord(v) && typeof v.id === "string" ? v.id.trim() : "";
      return asPickupStore(
        v,
        defaultsById.get(savedId) ||
          defaults[i] ||
          defaults[defaults.length - 1]
      );
    });

    const legacySettings = !(
      typeof partial.settingsVersion === "number" &&
      partial.settingsVersion >= 2
    );
    const sqsw105 = defaultsById.get("sqsw-105");
    const flattenedLegacyHours =
      legacySettings &&
      sqsw105 !== undefined &&
      defaults.every((fallback) => {
        const saved = parsed.find((store) => store.id === fallback.id);
        return saved !== undefined && sameStoreHours(saved.hours, sqsw105.hours);
      });

    if (flattenedLegacyHours) {
      return parsed.map((store) => {
        const fallback = defaultsById.get(store.id);
        return fallback
          ? { ...store, hours: { ...fallback.hours } }
          : store;
      });
    }
    return parsed;
  }
  return defaults.map((d) => {
    if (d.id !== "sqsw-300") return { ...d, hours: { ...d.hours } };
    return {
      ...d,
      hours: { ...d.hours },
      street: asText(partial.addressStreet, d.street),
      number: asText(partial.addressNumber, d.number),
      complement: asText(partial.addressComplement, d.complement),
      neighborhood: asText(partial.addressNeighborhood, d.neighborhood),
      city: asText(partial.pickupCity, d.city),
      state: asText(partial.pickupState, d.state).toUpperCase(),
      cep: normalizeCep(String(partial.pickupCep ?? "")) || d.cep,
    };
  });
}

/** Regiões do campo "Onde você está?": nomes não vazios (até 20);
 *  sem nenhuma válida, volta à lista-padrão. */
function asRegions(value: unknown): string[] {
  if (!Array.isArray(value)) return [...DEFAULT_REGIONS];
  const regions = value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 20);
  return regions.length > 0 ? regions : [...DEFAULT_REGIONS];
}

/**
 * Mapeamento região → loja mais perto. Montado a partir da lista
 * de regiões em vigor: cada região usa a loja salva no painel
 * quando houver; sem entrada salva, cai no mapeamento-padrão
 * (Asa Norte → CLN 115, demais → SQSW 300). A loja é resolvida
 * na hora do uso (regionStore): id inexistente ou loja inativa
 * devolve null e a retirada usa a loja-padrão.
 */
function asRegionStores(value: unknown, regions: string[]): RegionStore[] {
  const defaults = defaultRegionStores();
  const saved = Array.isArray(value) ? value : [];
  return regions.map((region) => {
    const entry = saved.find(
      (v): v is Record<string, unknown> =>
        isRecord(v) && typeof v.region === "string" && v.region.trim() === region
    );
    const savedStoreId =
      entry && typeof entry.storeId === "string" ? entry.storeId.trim() : "";
    const fallback =
      defaults.find((d) => d.region === region)?.storeId ?? "sqsw-300";
    return { region, storeId: savedStoreId || fallback };
  });
}

function mergeSettings(partial: Partial<DeliverySettings>): DeliverySettings {
  const cep = normalizeCep(String(partial.pickupCep ?? ""));
  const merged: DeliverySettings = {
    ...DEFAULT_DELIVERY_SETTINGS,
    ...partial,
    settingsVersion: 2,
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
    expressDeliveryFee: asNumber(
      partial.expressDeliveryFee,
      DEFAULT_DELIVERY_SETTINGS.expressDeliveryFee
    ),
    cutoffHour: (() => {
      const h = Number(partial.cutoffHour);
      return Number.isInteger(h) && h >= 0 && h <= 23
        ? h
        : DEFAULT_DELIVERY_SETTINGS.cutoffHour;
    })(),
    showCutoffNotice: asBoolean(
      partial.showCutoffNotice,
      DEFAULT_DELIVERY_SETTINGS.showCutoffNotice
    ),
    cutoffNoticeText: asText(
      partial.cutoffNoticeText,
      DEFAULT_DELIVERY_SETTINGS.cutoffNoticeText
    ),
    stores: asPickupStores(partial.stores, partial),
    regions: asRegions(partial.regions),
    regionStores: asRegionStores(
      partial.regionStores,
      asRegions(partial.regions)
    ),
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
    // Definições (menu Definições do painel).
    storeFantasyName: asText(partial.storeFantasyName, DEFAULT_DELIVERY_SETTINGS.storeFantasyName),
    storeCnpj: normalizeCnpj(String(partial.storeCnpj ?? "")),
    storeLegalName: asText(partial.storeLegalName, DEFAULT_DELIVERY_SETTINGS.storeLegalName),
    storeStateRegistration: asText(partial.storeStateRegistration, DEFAULT_DELIVERY_SETTINGS.storeStateRegistration),
    storeMunicipalRegistration: asText(partial.storeMunicipalRegistration, DEFAULT_DELIVERY_SETTINGS.storeMunicipalRegistration),
    storeSite: asText(partial.storeSite, DEFAULT_DELIVERY_SETTINGS.storeSite),
    storeEmail: asText(partial.storeEmail, DEFAULT_DELIVERY_SETTINGS.storeEmail),
    storePhone: asText(partial.storePhone, DEFAULT_DELIVERY_SETTINGS.storePhone),
    storeDescription: asText(partial.storeDescription, DEFAULT_DELIVERY_SETTINGS.storeDescription),
    storeActive: asBoolean(partial.storeActive, DEFAULT_DELIVERY_SETTINGS.storeActive),
    onlinePaymentEnabled: asBoolean(partial.onlinePaymentEnabled, DEFAULT_DELIVERY_SETTINGS.onlinePaymentEnabled),
    serviceFeePercent: asNumber(partial.serviceFeePercent, DEFAULT_DELIVERY_SETTINGS.serviceFeePercent),
    maxAcceptMinutes: asNumber(partial.maxAcceptMinutes, DEFAULT_DELIVERY_SETTINGS.maxAcceptMinutes),
    prepTimeMinutes: asNumber(partial.prepTimeMinutes, DEFAULT_DELIVERY_SETTINGS.prepTimeMinutes),
    deliveryRadiusKm: asNumber(partial.deliveryRadiusKm, DEFAULT_DELIVERY_SETTINGS.deliveryRadiusKm),
    discountPixPercent: asNumber(partial.discountPixPercent, DEFAULT_DELIVERY_SETTINGS.discountPixPercent),
    discountCardPercent: asNumber(partial.discountCardPercent, DEFAULT_DELIVERY_SETTINGS.discountCardPercent),
    discountCashPercent: asNumber(partial.discountCashPercent, DEFAULT_DELIVERY_SETTINGS.discountCashPercent),
    minCardValue: asNumber(partial.minCardValue, DEFAULT_DELIVERY_SETTINGS.minCardValue),
    maxCardValue: asNumber(partial.maxCardValue, DEFAULT_DELIVERY_SETTINGS.maxCardValue),
    minCashValue: asNumber(partial.minCashValue, DEFAULT_DELIVERY_SETTINGS.minCashValue),
    maxCashValue: asNumber(partial.maxCashValue, DEFAULT_DELIVERY_SETTINGS.maxCashValue),
    minPixValue: asNumber(partial.minPixValue, DEFAULT_DELIVERY_SETTINGS.minPixValue),
    maxPixValue: asNumber(partial.maxPixValue, DEFAULT_DELIVERY_SETTINGS.maxPixValue),
    minChangeValue: asNumber(partial.minChangeValue, DEFAULT_DELIVERY_SETTINGS.minChangeValue),
    maxChangeValue: asNumber(partial.maxChangeValue, DEFAULT_DELIVERY_SETTINGS.maxChangeValue),
    deliveryFeeMode: partial.deliveryFeeMode === "per_km" ? "per_km" : "fixed",
    feePerKm: asNumber(partial.feePerKm, DEFAULT_DELIVERY_SETTINGS.feePerKm),
    freeDeliveryEnabled: asBoolean(partial.freeDeliveryEnabled, DEFAULT_DELIVERY_SETTINGS.freeDeliveryEnabled),
    acceptWithoutStock: asBoolean(partial.acceptWithoutStock, DEFAULT_DELIVERY_SETTINGS.acceptWithoutStock),
    addressStreet: asText(partial.addressStreet, DEFAULT_DELIVERY_SETTINGS.addressStreet),
    addressNumber: asText(partial.addressNumber, DEFAULT_DELIVERY_SETTINGS.addressNumber),
    addressComplement: asText(partial.addressComplement, DEFAULT_DELIVERY_SETTINGS.addressComplement),
    addressNeighborhood: asText(partial.addressNeighborhood, DEFAULT_DELIVERY_SETTINGS.addressNeighborhood),
    socialFacebookEnabled: asBoolean(partial.socialFacebookEnabled, DEFAULT_DELIVERY_SETTINGS.socialFacebookEnabled),
    socialFacebookUrl: asText(partial.socialFacebookUrl, DEFAULT_DELIVERY_SETTINGS.socialFacebookUrl),
    socialInstagramEnabled: asBoolean(partial.socialInstagramEnabled, DEFAULT_DELIVERY_SETTINGS.socialInstagramEnabled),
    socialInstagramUrl: asText(partial.socialInstagramUrl, DEFAULT_DELIVERY_SETTINGS.socialInstagramUrl),
    socialTwitterEnabled: asBoolean(partial.socialTwitterEnabled, DEFAULT_DELIVERY_SETTINGS.socialTwitterEnabled),
    socialTwitterUrl: asText(partial.socialTwitterUrl, DEFAULT_DELIVERY_SETTINGS.socialTwitterUrl),
    socialExternalEnabled: asBoolean(partial.socialExternalEnabled, DEFAULT_DELIVERY_SETTINGS.socialExternalEnabled),
    socialExternalUrl: asText(partial.socialExternalUrl, DEFAULT_DELIVERY_SETTINGS.socialExternalUrl),
    hoursByDay: mergeHoursByDay(partial.hoursByDay),
    showCategoriesSection: asBoolean(partial.showCategoriesSection, DEFAULT_DELIVERY_SETTINGS.showCategoriesSection),
    showStorySection: asBoolean(partial.showStorySection, DEFAULT_DELIVERY_SETTINGS.showStorySection),
    loadingPhrases: asLoadingPhrases(partial.loadingPhrases),
    loadingMinSeconds: Math.min(
      5,
      Math.max(0, asNumber(partial.loadingMinSeconds, DEFAULT_DELIVERY_SETTINGS.loadingMinSeconds))
    ),
  };

  // Endereço de retirada (legado, época do endereço único): a
  // fonte agora são as lojas. O rótulo e o endereço completo são
  // recompostos da loja padrão (primeira ativa), e qualquer texto
  // livre salvo antes em outro formato é descartado. A loja
  // escolhida pelo cliente (não este campo) é o que vale no pedido.
  merged.pickupAddress =
    composePickupAddress(merged) || DEFAULT_DELIVERY_SETTINGS.pickupAddress;
  merged.pickupAddressLabel =
    composePickupAddressLabel(merged) ||
    DEFAULT_DELIVERY_SETTINGS.pickupAddressLabel;
  return merged;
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

/**
 * Taxa de entrega. Retirada nunca tem taxa. Entrega programada
 * (lote): taxa promocional, grátis acima do limite quando o frete
 * grátis está ativado nas Definições. Entrega imediata: taxa
 * cheia, sempre cobrada (sem frete grátis).
 */
export function deliveryFeeFor(
  subtotal: number,
  mode: DeliveryMode,
  settings: DeliverySettings = loadDeliverySettings(),
  deliveryType: DeliveryType = "programada"
): number {
  if (mode === "retirada") return 0;
  if (deliveryType === "imediata") return settings.expressDeliveryFee;
  if (settings.freeDeliveryEnabled && subtotal >= settings.freeDeliveryThreshold) return 0;
  return settings.deliveryFee;
}

/**
 * Rótulo da taxa na interface. Sempre mostra o valor realmente
 * cobrado (o mesmo de `deliveryFeeFor`): o cliente paga o valor
 * exibido, então o rótulo nunca diz "A confirmar".
 */
export function deliveryFeeLabel(
  subtotal: number,
  mode: DeliveryMode,
  settings: DeliverySettings = loadDeliverySettings(),
  deliveryType: DeliveryType = "programada"
): string {
  if (mode === "retirada") return formatBRL(0);
  const fee = deliveryFeeFor(subtotal, mode, settings, deliveryType);
  if (fee === 0) return "Grátis";
  return formatBRL(fee);
}

/**
 * Base do pedido mínimo: produtos depois do desconto, sem contar
 * a taxa de entrega. Carrinho, painel lateral e checkout usam a
 * mesma regra, então entrar direto no checkout não libera um
 * pedido que o carrinho bloquearia só porque a taxa empurrou o
 * total para cima do mínimo.
 */
export function minimumOrderBase(subtotal: number, discount = 0): number {
  return Math.max(subtotal - discount, 0);
}

export function minimumOrderShortfall(
  settings: DeliverySettings,
  subtotal: number,
  discount = 0
): number {
  if (settings.minimumOrder <= 0) return 0;
  return Math.max(settings.minimumOrder - minimumOrderBase(subtotal, discount), 0);
}

export function isBelowMinimumOrder(
  settings: DeliverySettings,
  subtotal: number,
  discount = 0
): boolean {
  return minimumOrderShortfall(settings, subtotal, discount) > 0;
}

export function minimumOrderMessage(
  settings: DeliverySettings,
  subtotal: number,
  discount = 0
): string | null {
  const shortfall = minimumOrderShortfall(settings, subtotal, discount);
  if (shortfall <= 0) return null;
  return `Pedido mínimo de ${formatBRL(settings.minimumOrder)} em produtos. Faltam ${formatBRL(shortfall)} para continuar.`;
}

/** A loja está aberta agora? Usa o horário do dia (aba Horário das
 *  Definições) e o interruptor "Ativa" da aba Geral. 00:00–23:59
 *  conta como o dia inteiro. */
export function isStoreOpenNow(
  settings: DeliverySettings,
  now: Date = new Date()
): boolean {
  if (!settings.storeActive) return false;
  const day = WEEK_DAYS[now.getDay()];
  const h = settings.hoursByDay?.[day];
  if (!h || !h.open) return false;
  const toMinutes = (t: string): number => {
    const [hh, mm] = t.split(":").map(Number);
    return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
  };
  const open = toMinutes(h.openTime);
  const close = toMinutes(h.closeTime);
  if (open === 0 && close === 23 * 60 + 59) return true;
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= open && current <= close;
}

/** Horário de hoje, no formato "00:00–23:59" ou "Fechado". */
export function todayHoursLabel(
  settings: DeliverySettings,
  now: Date = new Date()
): string {
  const day = WEEK_DAYS[now.getDay()];
  const h = settings.hoursByDay?.[day];
  if (!h || !h.open) return "Fechado hoje";
  return `${h.openTime}–${h.closeTime}`;
}
