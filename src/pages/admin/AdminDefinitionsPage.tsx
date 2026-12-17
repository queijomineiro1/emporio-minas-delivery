// Definições — menu Definições do painel do delivery.
//
// Estrutura replicada do painel lojista observado ao vivo em
// 03/12/2026, com as ressalvas pedidas pelo Cristiano: abas Geral,
// Lojas (as 3 lojas de retirada, 03/12/2026 — a aba Endereço do
// endereço único foi substituída por ela), Opções de Entrega
// (taxa promocional, taxa cheia, corte do lote e aviso vermelho),
// Horário de Funcionamento (estilo Google Meu Negócio: um
// intervalo por dia, sem turnos), Redes Sociais, Formas de
// Pagamento (configuração do Mercado Pago) e Vitrine (seções da
// página inicial, que começam ocultas).
// NÃO existem aqui: Template, Imagens, Notificações, Totem,
// Segurança, APIs, SEO nem Lojas Filiais.
//
// Tudo é salvo neste navegador (localStorage, mesma chave das
// configurações do delivery). Os campos de lojas, taxas, corte e
// aviso mudam o comportamento da loja e do checkout; os outros
// valores novos são painel-only até serem ligados ao checkout —
// exceto os que o checkout já lia (taxa, frete grátis, pedido
// mínimo, WhatsApp e endereço de retirada). A rota antiga
// /painel/admin/entregas/delivery redireciona para cá.
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_REGIONS,
  composePickupAddress,
  composePickupAddressLabel,
  composeStoreAddress,
  defaultPickupStores,
  defaultRegionStores,
  formatStoreHours,
  maskPhoneDisplay,
  normalizeCep,
  normalizeCnpj,
  validateDeliverySettings,
  whatsappDigits,
  type DayHours,
  type DeliverySettings,
  type PickupStore,
  type RegionStore,
  type StoreHours,
} from "@/config/delivery";
import { maskCep } from "@/lib/masks";
import AdminMercadoPagoPage from "./AdminMercadoPagoPage";

const WEEK_DAY_LABELS: Array<{ key: string; label: string }> = [
  { key: "seg", label: "Segunda-feira" },
  { key: "ter", label: "Terça-feira" },
  { key: "qua", label: "Quarta-feira" },
  { key: "qui", label: "Quinta-feira" },
  { key: "sex", label: "Sexta-feira" },
  { key: "sab", label: "Sábado" },
  { key: "dom", label: "Domingo" },
];

type FormState = {
  storeName: string;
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
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  acceptScheduledOrders: boolean;
  serviceFeePercent: string;
  maxAcceptMinutes: string;
  prepTimeMinutes: string;
  avgDeliveryMinutes: string;
  avgPickupMinutes: string;
  maxDistanceKm: string;
  deliveryRadiusKm: string;
  maxOrderValue: string;
  minimumOrder: string;
  discountPixPercent: string;
  discountCardPercent: string;
  discountCashPercent: string;
  minCardValue: string;
  maxCardValue: string;
  minCashValue: string;
  maxCashValue: string;
  minPixValue: string;
  maxPixValue: string;
  minChangeValue: string;
  maxChangeValue: string;
  deliveryFee: string;
  deliveryFeeMode: "fixed" | "per_km";
  feePerKm: string;
  // Entrega em dois níveis (03/12/2026): taxa cheia (imediata) e
  // corte do lote, com o texto do aviso vermelho.
  expressDeliveryFee: string;
  cutoffHour: string;
  showCutoffNotice: boolean;
  cutoffNoticeText: string;
  freeDeliveryEnabled: boolean;
  freeDeliveryThreshold: string;
  acceptWithoutStock: boolean;
  deliveryAreaLabel: string;
  openingHoursLabel: string;
  hoursByDay: Record<string, DayHours>;
  // Lojas de retirada (aba Lojas). Os campos de endereço único
  // abaixo (addressStreet...) são legado da aba Endereço antiga:
  // continuam salvos por compatibilidade, mas quem vale agora são
  // as lojas — a migração já copiou o endereço antigo para a loja
  // SQSW 300.
  stores: PickupStore[];
  // Regiões do campo "Onde você está?" e o mapeamento região →
  // loja mais perto (aba Lojas). Lista e mapeamento PROVISÓRIOS,
  // a confirmar com a cliente.
  regions: string[];
  regionStores: RegionStore[];
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressNeighborhood: string;
  pickupCep: string;
  pickupCity: string;
  pickupState: string;
  whatsappNumber: string;
  socialFacebookEnabled: boolean;
  socialFacebookUrl: string;
  socialInstagramEnabled: boolean;
  socialInstagramUrl: string;
  socialTwitterEnabled: boolean;
  socialTwitterUrl: string;
  socialExternalEnabled: boolean;
  socialExternalUrl: string;
  // Vitrine: seções da página inicial que podem ser mostradas de
  // novo (as duas começam ocultas, 03/12/2026).
  showCategoriesSection: boolean;
  showStorySection: boolean;
  // Vitrine: frases da tela de carregamento (até 10, uma sorteada
  // a cada carregamento da vitrine).
  loadingPhrases: string[];
  // Vitrine: tempo mínimo da tela de carregamento, em segundos.
  loadingMinSeconds: string;
};

function money(v: number): string {
  return String(v).replace(".", ",");
}

function toForm(s: DeliverySettings): FormState {
  return {
    storeName: s.storeName,
    storeFantasyName: s.storeFantasyName,
    storeCnpj: s.storeCnpj,
    storeLegalName: s.storeLegalName,
    storeStateRegistration: s.storeStateRegistration,
    storeMunicipalRegistration: s.storeMunicipalRegistration,
    storeSite: s.storeSite,
    storeEmail: s.storeEmail,
    storePhone: s.storePhone,
    storeDescription: s.storeDescription,
    storeActive: s.storeActive,
    onlinePaymentEnabled: s.onlinePaymentEnabled,
    deliveryEnabled: s.deliveryEnabled,
    pickupEnabled: s.pickupEnabled,
    acceptScheduledOrders: s.acceptScheduledOrders,
    serviceFeePercent: money(s.serviceFeePercent),
    maxAcceptMinutes: String(s.maxAcceptMinutes),
    prepTimeMinutes: String(s.prepTimeMinutes),
    avgDeliveryMinutes: String(s.avgDeliveryMinutes),
    avgPickupMinutes: String(s.avgPickupMinutes),
    maxDistanceKm: money(s.maxDistanceKm),
    deliveryRadiusKm: money(s.deliveryRadiusKm),
    maxOrderValue: money(s.maxOrderValue),
    minimumOrder: money(s.minimumOrder),
    discountPixPercent: money(s.discountPixPercent),
    discountCardPercent: money(s.discountCardPercent),
    discountCashPercent: money(s.discountCashPercent),
    minCardValue: money(s.minCardValue),
    maxCardValue: money(s.maxCardValue),
    minCashValue: money(s.minCashValue),
    maxCashValue: money(s.maxCashValue),
    minPixValue: money(s.minPixValue),
    maxPixValue: money(s.maxPixValue),
    minChangeValue: money(s.minChangeValue),
    maxChangeValue: money(s.maxChangeValue),
    deliveryFee: money(s.deliveryFee),
    deliveryFeeMode: s.deliveryFeeMode,
    feePerKm: money(s.feePerKm),
    expressDeliveryFee: money(s.expressDeliveryFee),
    cutoffHour: String(s.cutoffHour),
    showCutoffNotice: s.showCutoffNotice,
    cutoffNoticeText: s.cutoffNoticeText,
    freeDeliveryEnabled: s.freeDeliveryEnabled,
    freeDeliveryThreshold: money(s.freeDeliveryThreshold),
    acceptWithoutStock: s.acceptWithoutStock,
    deliveryAreaLabel: s.deliveryAreaLabel,
    openingHoursLabel: s.openingHoursLabel,
    hoursByDay: { ...s.hoursByDay },
    stores: s.stores.map((store) => ({ ...store, hours: { ...store.hours } })),
    regions: [...s.regions],
    regionStores: s.regionStores.map((r) => ({ ...r })),
    addressStreet: s.addressStreet,
    addressNumber: s.addressNumber,
    addressComplement: s.addressComplement,
    addressNeighborhood: s.addressNeighborhood,
    pickupCep: s.pickupCep,
    pickupCity: s.pickupCity,
    pickupState: s.pickupState,
    whatsappNumber: s.whatsappNumber,
    socialFacebookEnabled: s.socialFacebookEnabled,
    socialFacebookUrl: s.socialFacebookUrl,
    socialInstagramEnabled: s.socialInstagramEnabled,
    socialInstagramUrl: s.socialInstagramUrl,
    socialTwitterEnabled: s.socialTwitterEnabled,
    socialTwitterUrl: s.socialTwitterUrl,
    socialExternalEnabled: s.socialExternalEnabled,
    socialExternalUrl: s.socialExternalUrl,
    showCategoriesSection: s.showCategoriesSection,
    showStorySection: s.showStorySection,
    loadingPhrases: [...s.loadingPhrases],
    loadingMinSeconds: String(s.loadingMinSeconds ?? 2),
  };
}

function parseMoney(value: string): number {
  const parsed = Number(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

function parseIntField(value: string): number {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) ? parsed : NaN;
}

function fieldError(errors: Record<string, string>, field: string) {
  return errors[field] ? <p className="text-xs text-destructive mt-1">{errors[field]}</p> : null;
}

export default function AdminDefinitionsPage() {
  const { toast } = useToast();
  const { settings, updateSettings, resetSettings } = useDelivery();
  const [form, setForm] = useState<FormState>(() => toForm(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const setField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const setBoolField = (field: keyof FormState, value: boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const setDayHours = (day: string, patch: Partial<DayHours>) => {
    setForm((prev) => ({
      ...prev,
      hoursByDay: { ...prev.hoursByDay, [day]: { ...prev.hoursByDay[day], ...patch } },
    }));
    setSaved(false);
  };

  // Frases da tela de carregamento (aba Vitrine): até 10 frases.
  const setLoadingPhrase = (index: number, value: string) => {
    setForm((prev) => ({
      ...prev,
      loadingPhrases: prev.loadingPhrases.map((p, i) => (i === index ? value : p)),
    }));
    setSaved(false);
  };

  const addLoadingPhrase = () => {
    setForm((prev) =>
      prev.loadingPhrases.length >= 10
        ? prev
        : { ...prev, loadingPhrases: [...prev.loadingPhrases, ""] }
    );
    setSaved(false);
  };

  const removeLoadingPhrase = (index: number) => {
    setForm((prev) => ({
      ...prev,
      loadingPhrases: prev.loadingPhrases.filter((_, i) => i !== index),
    }));
    setSaved(false);
  };

  // Lojas de retirada (aba Lojas): edita um campo de uma loja.
  const setStoreField = (index: number, field: keyof PickupStore, value: string) => {
    setForm((prev) => ({
      ...prev,
      stores: prev.stores.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));
    setSaved(false);
  };

  const setStoreBool = (index: number, field: "active", value: boolean) => {
    setForm((prev) => ({
      ...prev,
      stores: prev.stores.map((s, i) => (i === index ? { ...s, [field]: value } : s)),
    }));
    setSaved(false);
  };

  // Lojas de retirada (aba Lojas): edita o horário de uma loja
  // (segunda a sábado + domingo; domingo fechado = horários vazios).
  const setStoreHours = (index: number, patch: Partial<StoreHours>) => {
    setForm((prev) => ({
      ...prev,
      stores: prev.stores.map((s, i) =>
        i === index ? { ...s, hours: { ...s.hours, ...patch } } : s
      ),
    }));
    setSaved(false);
  };

  // Domingo da loja: liga/desliga. Ao ligar sem horário, começa
  // com 8h–14h (o horário de domingo da SQSW 105); ao desligar,
  // limpa os dois horários (domingo fechado).
  const setStoreSundayOpen = (index: number, open: boolean) => {
    setForm((prev) => ({
      ...prev,
      stores: prev.stores.map((s, i) => {
        if (i !== index) return s;
        if (!open) return { ...s, hours: { ...s.hours, sundayOpen: "", sundayClose: "" } };
        return {
          ...s,
          hours: {
            ...s.hours,
            sundayOpen: s.hours.sundayOpen || "08:00",
            sundayClose: s.hours.sundayClose || "14:00",
          },
        };
      }),
    }));
    setSaved(false);
  };

  const restoreDefaultStores = () => {
    setForm((prev) => ({ ...prev, stores: defaultPickupStores() }));
    setSaved(false);
    toast({
      title: "Lojas padrão restauradas",
      description: "Endereços, WhatsApps e horários voltaram aos valores padrão. Salve para valer.",
    });
  };

  // Regiões e loja mais perto (aba Lojas): troca a loja de uma
  // região, adiciona/remove região e restaura o padrão.
  const [newRegion, setNewRegion] = useState("");

  const setRegionStore = (region: string, storeId: string) => {
    setForm((prev) => ({
      ...prev,
      regionStores: prev.regionStores.map((r) =>
        r.region === region ? { ...r, storeId } : r
      ),
    }));
    setSaved(false);
  };

  const addRegion = () => {
    const name = newRegion.trim();
    if (!name) return;
    if (form.regions.some((r) => r.toLowerCase() === name.toLowerCase())) {
      toast({
        title: "Região já existe",
        description: `"${name}" já está na lista.`,
        variant: "destructive",
      });
      return;
    }
    setForm((prev) => ({
      ...prev,
      regions: [...prev.regions, name],
      regionStores: [...prev.regionStores, { region: name, storeId: "sqsw-300" }],
    }));
    setNewRegion("");
    setSaved(false);
  };

  const removeRegion = (region: string) => {
    setForm((prev) => ({
      ...prev,
      regions: prev.regions.filter((r) => r !== region),
      regionStores: prev.regionStores.filter((r) => r.region !== region),
    }));
    setSaved(false);
  };

  const restoreDefaultRegions = () => {
    setForm((prev) => ({
      ...prev,
      regions: [...DEFAULT_REGIONS],
      regionStores: defaultRegionStores(),
    }));
    setSaved(false);
    toast({
      title: "Regiões padrão restauradas",
      description: "A lista e o mapeamento voltaram aos valores padrão. Salve para valer.",
    });
  };

  const handleSave = () => {
    const base: DeliverySettings = {
      ...settings,
      storeName: form.storeName.trim() || settings.storeName,
      storeFantasyName: form.storeFantasyName.trim(),
      storeCnpj: normalizeCnpj(form.storeCnpj),
      storeLegalName: form.storeLegalName.trim(),
      storeStateRegistration: form.storeStateRegistration.trim(),
      storeMunicipalRegistration: form.storeMunicipalRegistration.trim(),
      storeSite: form.storeSite.trim(),
      storeEmail: form.storeEmail.trim(),
      storePhone: form.storePhone.trim(),
      storeDescription: form.storeDescription.trim(),
      storeActive: form.storeActive,
      onlinePaymentEnabled: form.onlinePaymentEnabled,
      deliveryEnabled: form.deliveryEnabled,
      pickupEnabled: form.pickupEnabled,
      acceptScheduledOrders: form.acceptScheduledOrders,
      serviceFeePercent: parseMoney(form.serviceFeePercent),
      maxAcceptMinutes: parseIntField(form.maxAcceptMinutes),
      prepTimeMinutes: parseIntField(form.prepTimeMinutes),
      avgDeliveryMinutes: parseIntField(form.avgDeliveryMinutes),
      avgPickupMinutes: parseIntField(form.avgPickupMinutes),
      maxDistanceKm: parseMoney(form.maxDistanceKm),
      deliveryRadiusKm: parseMoney(form.deliveryRadiusKm),
      maxOrderValue: parseMoney(form.maxOrderValue),
      minimumOrder: parseMoney(form.minimumOrder),
      discountPixPercent: parseMoney(form.discountPixPercent),
      discountCardPercent: parseMoney(form.discountCardPercent),
      discountCashPercent: parseMoney(form.discountCashPercent),
      minCardValue: parseMoney(form.minCardValue),
      maxCardValue: parseMoney(form.maxCardValue),
      minCashValue: parseMoney(form.minCashValue),
      maxCashValue: parseMoney(form.maxCashValue),
      minPixValue: parseMoney(form.minPixValue),
      maxPixValue: parseMoney(form.maxPixValue),
      minChangeValue: parseMoney(form.minChangeValue),
      maxChangeValue: parseMoney(form.maxChangeValue),
      deliveryFee: parseMoney(form.deliveryFee),
      deliveryFeeMode: form.deliveryFeeMode,
      feePerKm: parseMoney(form.feePerKm),
      expressDeliveryFee: parseMoney(form.expressDeliveryFee),
      cutoffHour: parseIntField(form.cutoffHour),
      showCutoffNotice: form.showCutoffNotice,
      cutoffNoticeText: form.cutoffNoticeText.trim(),
      freeDeliveryEnabled: form.freeDeliveryEnabled,
      freeDeliveryThreshold: parseMoney(form.freeDeliveryThreshold),
      acceptWithoutStock: form.acceptWithoutStock,
      deliveryAreaLabel: form.deliveryAreaLabel.trim(),
      openingHoursLabel: form.openingHoursLabel.trim(),
      hoursByDay: form.hoursByDay,
      addressStreet: form.addressStreet.trim(),
      addressNumber: form.addressNumber.trim(),
      addressComplement: form.addressComplement.trim(),
      addressNeighborhood: form.addressNeighborhood.trim(),
      pickupCep: normalizeCep(form.pickupCep),
      pickupCity: form.pickupCity.trim(),
      pickupState: form.pickupState.trim().toUpperCase(),
      stores: form.stores.map((s) => ({
        ...s,
        name: s.name.trim(),
        street: s.street.trim(),
        number: s.number.trim(),
        complement: s.complement.trim(),
        neighborhood: s.neighborhood.trim(),
        city: s.city.trim(),
        state: s.state.trim().toUpperCase(),
        cep: normalizeCep(s.cep),
        whatsapp: whatsappDigits(s.whatsapp),
      })),
      regions: form.regions,
      regionStores: form.regionStores.map((r) => ({
        region: r.region.trim(),
        storeId: r.storeId,
      })),
      whatsappNumber: whatsappDigits(form.whatsappNumber),
      socialFacebookEnabled: form.socialFacebookEnabled,
      socialFacebookUrl: form.socialFacebookUrl.trim(),
      socialInstagramEnabled: form.socialInstagramEnabled,
      socialInstagramUrl: form.socialInstagramUrl.trim(),
      socialTwitterEnabled: form.socialTwitterEnabled,
      socialTwitterUrl: form.socialTwitterUrl.trim(),
      socialExternalEnabled: form.socialExternalEnabled,
      socialExternalUrl: form.socialExternalUrl.trim(),
      showCategoriesSection: form.showCategoriesSection,
      showStorySection: form.showStorySection,
      loadingPhrases: form.loadingPhrases
        .map((p) => p.trim())
        .filter(Boolean)
        .slice(0, 10),
      loadingMinSeconds: Math.min(
        5,
        Math.max(0, parseIntField(form.loadingMinSeconds) || 0)
      ),
    };
    // O endereço de retirada exibido na loja é montado das lojas
    // (loja padrão, primeira ativa). O endereço único antigo não
    // vale mais: quem escolhe a loja é o cliente, na retirada.
    const next: DeliverySettings = {
      ...base,
      pickupAddress: composePickupAddress(base),
      pickupAddressLabel: composePickupAddressLabel(base),
    };
    const nextErrors = validateDeliverySettings(next);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({
        title: "Confira os campos",
        description: "Alguns campos das definições precisam ser corrigidos.",
        variant: "destructive",
      });
      return;
    }
    updateSettings(next);
    setSaved(true);
    toast({
      title: "Definições salvas!",
      description: "As alterações foram salvas.",
    });
  };

  const handleRestoreDefaults = () => {
    resetSettings();
    setForm(toForm(DEFAULT_DELIVERY_SETTINGS));
    setErrors({});
    setSaved(true);
    toast({
      title: "Padrões restaurados",
      description: "As definições voltaram aos valores padrão.",
    });
  };

  const switchRow = (
    label: string,
    hint: string,
    field: keyof FormState,
    extra?: React.ReactNode
  ) => (
    <div className="flex items-start justify-between gap-3 py-1">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
        {extra}
      </div>
      <Switch
        checked={Boolean(form[field])}
        onCheckedChange={(v) => setBoolField(field, v)}
      />
    </div>
  );

  const socialRow = (
    label: string,
    enabledField: keyof FormState,
    urlField: keyof FormState,
    placeholder: string
  ) => (
    <div className="space-y-2 border-b pb-4 last:border-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <Switch
          checked={Boolean(form[enabledField])}
          onCheckedChange={(v) => setBoolField(enabledField, v)}
        />
      </div>
      {Boolean(form[enabledField]) && (
        <div className="space-y-2">
          <Label htmlFor={`social-${String(urlField)}`}>URL do {label}</Label>
          <Input
            id={`social-${String(urlField)}`}
            value={String(form[urlField])}
            onChange={(e) => setField(urlField, e.target.value)}
            placeholder={placeholder}
          />
          {fieldError(errors, String(urlField))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-serif font-bold">Definições</h2>
        <p className="text-sm text-muted-foreground">
          Configurações da loja e do delivery. Lojas, taxas, corte e
          aviso valem na loja e no checkout.
        </p>
      </div>

      <Tabs defaultValue="geral" className="space-y-4">
        <TabsList className="flex-wrap h-auto p-1">
          <TabsTrigger value="geral">Geral</TabsTrigger>
          <TabsTrigger value="lojas">Lojas</TabsTrigger>
          <TabsTrigger value="entrega">Opções de Entrega</TabsTrigger>
          <TabsTrigger value="horario">Horário de Funcionamento</TabsTrigger>
          <TabsTrigger value="redes">Redes Sociais</TabsTrigger>
          <TabsTrigger value="pagamento">Formas de Pagamento</TabsTrigger>
          <TabsTrigger value="vitrine">Vitrine</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Identificação da loja</CardTitle>
              <CardDescription>
                Dados cadastrais da loja.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-store-name">Nome da Loja</Label>
                  <Input id="def-store-name" value={form.storeName} onChange={(e) => setField("storeName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-fantasy-name">Nome Fantasia</Label>
                  <Input id="def-fantasy-name" value={form.storeFantasyName} onChange={(e) => setField("storeFantasyName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-cnpj">CNPJ</Label>
                  <Input id="def-cnpj" value={form.storeCnpj} onChange={(e) => setField("storeCnpj", e.target.value)} placeholder="00.000.000/0001-00" inputMode="numeric" />
                  {fieldError(errors, "storeCnpj")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-legal-name">Razão Social</Label>
                  <Input id="def-legal-name" value={form.storeLegalName} onChange={(e) => setField("storeLegalName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-ie">Inscrição Estadual</Label>
                  <Input id="def-ie" value={form.storeStateRegistration} onChange={(e) => setField("storeStateRegistration", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-im">Inscrição Municipal</Label>
                  <Input id="def-im" value={form.storeMunicipalRegistration} onChange={(e) => setField("storeMunicipalRegistration", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-site">Site</Label>
                  <Input id="def-site" value={form.storeSite} onChange={(e) => setField("storeSite", e.target.value)} placeholder="https://..." />
                  {fieldError(errors, "storeSite")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-email">Email</Label>
                  <Input id="def-email" type="email" value={form.storeEmail} onChange={(e) => setField("storeEmail", e.target.value)} placeholder="loja@exemplo.com.br" />
                  {fieldError(errors, "storeEmail")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-phone">Telefone</Label>
                  <Input id="def-phone" value={form.storePhone} onChange={(e) => setField("storePhone", e.target.value)} placeholder="(61) 3333-3333" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-whatsapp">WhatsApp</Label>
                  <Input id="def-whatsapp" value={form.whatsappNumber} onChange={(e) => setField("whatsappNumber", e.target.value)} inputMode="tel" placeholder="5561981605565" />
                  {fieldError(errors, "whatsappNumber")}
                  <p className="text-xs text-muted-foreground">
                    Número que recebe o texto do pedido.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="def-description">Descrição</Label>
                <Textarea id="def-description" value={form.storeDescription} onChange={(e) => setField("storeDescription", e.target.value)} rows={3} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Funcionamento</CardTitle>
              <CardDescription>
                O que a loja oferece. O pagamento online só funciona depois
                que o Mercado Pago for conectado (aba Formas de Pagamento).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 divide-y">
              {switchRow("Loja ativa", "A loja aparece aberta para pedidos.", "storeActive")}
              {switchRow("Entrega", "Entrega em domicílio (delivery).", "deliveryEnabled")}
              {switchRow("Retirada", "Retirada no local.", "pickupEnabled")}
              {switchRow("Aceita agendamento", "O cliente pode agendar o pedido em até 7 dias.", "acceptScheduledOrders")}
              {switchRow("Pagamento online", "Pagamento online no checkout (Mercado Pago). Desligado até a conexão.", "onlinePaymentEnabled")}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Valores e tempos</CardTitle>
              <CardDescription>
                Zero significa não definido. O pedido mínimo já é
                verificado no checkout.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-service-fee">Taxa de serviço (%)</Label>
                  <Input id="def-service-fee" value={form.serviceFeePercent} onChange={(e) => setField("serviceFeePercent", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "serviceFeePercent")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-accept">Tempo máx. de aceitação (min)</Label>
                  <Input id="def-max-accept" type="number" value={form.maxAcceptMinutes} onChange={(e) => setField("maxAcceptMinutes", e.target.value)} inputMode="numeric" placeholder="0" />
                  {fieldError(errors, "maxAcceptMinutes")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-prep-time">Tempo de preparo (min)</Label>
                  <Input id="def-prep-time" type="number" value={form.prepTimeMinutes} onChange={(e) => setField("prepTimeMinutes", e.target.value)} inputMode="numeric" placeholder="0" />
                  {fieldError(errors, "prepTimeMinutes")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-avg-delivery">Tempo médio de entrega (min)</Label>
                  <Input id="def-avg-delivery" type="number" value={form.avgDeliveryMinutes} onChange={(e) => setField("avgDeliveryMinutes", e.target.value)} inputMode="numeric" placeholder="0" />
                  {fieldError(errors, "avgDeliveryMinutes")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-avg-pickup">Tempo médio de retirada (min)</Label>
                  <Input id="def-avg-pickup" type="number" value={form.avgPickupMinutes} onChange={(e) => setField("avgPickupMinutes", e.target.value)} inputMode="numeric" placeholder="0" />
                  {fieldError(errors, "avgPickupMinutes")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-distance">Distância máxima (km)</Label>
                  <Input id="def-max-distance" value={form.maxDistanceKm} onChange={(e) => setField("maxDistanceKm", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxDistanceKm")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-radius">Raio de entrega (km)</Label>
                  <Input id="def-radius" value={form.deliveryRadiusKm} onChange={(e) => setField("deliveryRadiusKm", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "deliveryRadiusKm")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-min-order">Pedido mínimo (R$)</Label>
                  <Input id="def-min-order" value={form.minimumOrder} onChange={(e) => setField("minimumOrder", e.target.value)} inputMode="decimal" placeholder="20,00" />
                  {fieldError(errors, "minimumOrder")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-order">Pedido máximo (R$)</Label>
                  <Input id="def-max-order" value={form.maxOrderValue} onChange={(e) => setField("maxOrderValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxOrderValue")}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Descontos e limites por forma de pagamento</CardTitle>
              <CardDescription>
                Desconto por forma e valores mínimo/máximo do pedido por
                forma. Zero significa sem desconto ou sem limite. O desconto
                por cupom continua na tela de Cupons.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-disc-pix">Desconto Pix (%)</Label>
                  <Input id="def-disc-pix" value={form.discountPixPercent} onChange={(e) => setField("discountPixPercent", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "discountPixPercent")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-disc-card">Desconto Cartão (%)</Label>
                  <Input id="def-disc-card" value={form.discountCardPercent} onChange={(e) => setField("discountCardPercent", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "discountCardPercent")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-disc-cash">Desconto Dinheiro (%)</Label>
                  <Input id="def-disc-cash" value={form.discountCashPercent} onChange={(e) => setField("discountCashPercent", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "discountCashPercent")}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-min-card">Cartão — valor mínimo (R$)</Label>
                  <Input id="def-min-card" value={form.minCardValue} onChange={(e) => setField("minCardValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "minCardValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-card">Cartão — valor máximo (R$)</Label>
                  <Input id="def-max-card" value={form.maxCardValue} onChange={(e) => setField("maxCardValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxCardValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-min-cash">Dinheiro — valor mínimo (R$)</Label>
                  <Input id="def-min-cash" value={form.minCashValue} onChange={(e) => setField("minCashValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "minCashValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-cash">Dinheiro — valor máximo (R$)</Label>
                  <Input id="def-max-cash" value={form.maxCashValue} onChange={(e) => setField("maxCashValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxCashValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-min-pix">Pix — valor mínimo (R$)</Label>
                  <Input id="def-min-pix" value={form.minPixValue} onChange={(e) => setField("minPixValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "minPixValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-pix">Pix — valor máximo (R$)</Label>
                  <Input id="def-max-pix" value={form.maxPixValue} onChange={(e) => setField("maxPixValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxPixValue")}
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-min-change">Troco — valor mínimo (R$)</Label>
                  <Input id="def-min-change" value={form.minChangeValue} onChange={(e) => setField("minChangeValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "minChangeValue")}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-max-change">Troco — valor máximo (R$)</Label>
                  <Input id="def-max-change" value={form.maxChangeValue} onChange={(e) => setField("maxChangeValue", e.target.value)} inputMode="decimal" placeholder="0" />
                  {fieldError(errors, "maxChangeValue")}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lojas" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Lojas de retirada</CardTitle>
              <CardDescription>
                As 3 lojas da Empório Minas. As lojas atendem só
                retirada: quem escolhe Retirada vê as 3 e escolhe uma.
                Só lojas ativas aparecem para o cliente.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {form.stores.map((store, i) => (
                <div key={store.id} className="rounded-xl border p-4 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold">{store.name || `Loja ${i + 1}`}</p>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <span className="text-muted-foreground">Ativa</span>
                      <Switch
                        checked={store.active}
                        onCheckedChange={(v) => setStoreBool(i, "active", v)}
                      />
                    </label>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-name`}>Nome da loja</Label>
                      <Input
                        id={`def-store-${i}-name`}
                        value={store.name}
                        onChange={(e) => setStoreField(i, "name", e.target.value)}
                        placeholder="Sudoeste • SQSW 300"
                      />
                      {fieldError(errors, `store-${i}-name`)}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-whatsapp`}>WhatsApp da loja</Label>
                      <Input
                        id={`def-store-${i}-whatsapp`}
                        value={maskPhoneDisplay(store.whatsapp)}
                        onChange={(e) => setStoreField(i, "whatsapp", e.target.value.replace(/\D/g, "").slice(0, 11))}
                        inputMode="tel"
                        placeholder="(61) 99999-9999"
                      />
                      {fieldError(errors, `store-${i}-whatsapp`)}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-street`}>Rua</Label>
                      <Input
                        id={`def-store-${i}-street`}
                        value={store.street}
                        onChange={(e) => setStoreField(i, "street", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-number`}>Número</Label>
                      <Input
                        id={`def-store-${i}-number`}
                        value={store.number}
                        onChange={(e) => setStoreField(i, "number", e.target.value)}
                        placeholder="Projeção 01"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-complement`}>Complemento</Label>
                      <Input
                        id={`def-store-${i}-complement`}
                        value={store.complement}
                        onChange={(e) => setStoreField(i, "complement", e.target.value)}
                        placeholder="Entrada da quadra residencial"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-neighborhood`}>Bairro</Label>
                      <Input
                        id={`def-store-${i}-neighborhood`}
                        value={store.neighborhood}
                        onChange={(e) => setStoreField(i, "neighborhood", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-city`}>Cidade</Label>
                      <Input
                        id={`def-store-${i}-city`}
                        value={store.city}
                        onChange={(e) => setStoreField(i, "city", e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-state`}>Estado</Label>
                      <Input
                        id={`def-store-${i}-state`}
                        value={store.state}
                        onChange={(e) => setStoreField(i, "state", e.target.value)}
                        placeholder="DF"
                        maxLength={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`def-store-${i}-cep`}>CEP</Label>
                      <Input
                        id={`def-store-${i}-cep`}
                        value={store.cep}
                        onChange={(e) => setStoreField(i, "cep", maskCep(e.target.value))}
                        placeholder="70673-020"
                        inputMode="numeric"
                      />
                    </div>
                  </div>
                  {fieldError(errors, `store-${i}-address`)}
                  <div className="space-y-3 rounded-lg border p-3">
                    <p className="text-sm font-medium">Horário da loja</p>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`def-store-${i}-weekday-open`}>Segunda a sábado</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            id={`def-store-${i}-weekday-open`}
                            type="time"
                            value={store.hours.weekdayOpen}
                            onChange={(e) => setStoreHours(i, { weekdayOpen: e.target.value })}
                            className="w-28"
                          />
                          <span className="text-sm text-muted-foreground">às</span>
                          <Input
                            id={`def-store-${i}-weekday-close`}
                            type="time"
                            value={store.hours.weekdayClose}
                            onChange={(e) => setStoreHours(i, { weekdayClose: e.target.value })}
                            className="w-28"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Label htmlFor={`def-store-${i}-sunday-open`}>Domingo</Label>
                          <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <span className="text-muted-foreground">Aberto</span>
                            <Switch
                              checked={Boolean(store.hours.sundayOpen || store.hours.sundayClose)}
                              onCheckedChange={(v) => setStoreSundayOpen(i, v)}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            id={`def-store-${i}-sunday-open`}
                            type="time"
                            value={store.hours.sundayOpen}
                            disabled={!store.hours.sundayOpen && !store.hours.sundayClose}
                            onChange={(e) => setStoreHours(i, { sundayOpen: e.target.value })}
                            className="w-28"
                          />
                          <span className="text-sm text-muted-foreground">às</span>
                          <Input
                            id={`def-store-${i}-sunday-close`}
                            type="time"
                            value={store.hours.sundayClose}
                            disabled={!store.hours.sundayOpen && !store.hours.sundayClose}
                            onChange={(e) => setStoreHours(i, { sundayClose: e.target.value })}
                            className="w-28"
                          />
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Na vitrine: {formatStoreHours(store)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-3 text-sm">
                    <p className="text-xs text-muted-foreground">Endereço da loja:</p>
                    <p className="font-medium">
                      {composeStoreAddress({
                        ...store,
                        cep: normalizeCep(store.cep),
                      }) || "—"}
                    </p>
                  </div>
                </div>
              ))}
              {fieldError(errors, "stores")}
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" onClick={restoreDefaultStores}>
                  Restaurar lojas padrão
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Restaurar volta as 3 lojas aos endereços, WhatsApps e
                horários padrão. Depois clique em "Salvar definições" para valer.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Regiões e loja mais perto</CardTitle>
              <CardDescription>
                Regiões do campo "Onde você está?" da vitrine e a loja
                de retirada mais perto de cada uma. Quando o cliente
                escolhe a região, a loja correspondente já vem
                selecionada na retirada (ele pode trocar). As taxas não
                variam por região.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {form.regions.map((region, i) => {
                const entry = form.regionStores.find((r) => r.region === region);
                return (
                  <div
                    key={region}
                    className="flex flex-wrap items-center gap-3 rounded-xl border p-3"
                  >
                    <p className="text-sm font-medium flex-1 min-w-32">{region}</p>
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`def-region-${i}`} className="text-xs text-muted-foreground">
                        Loja mais perto
                      </Label>
                      <select
                        id={`def-region-${i}`}
                        value={entry?.storeId ?? "sqsw-300"}
                        onChange={(e) => setRegionStore(region, e.target.value)}
                        className="h-9 rounded-xl border border-input bg-background px-3 text-sm outline-none"
                      >
                        {form.stores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name || s.id}
                          </option>
                        ))}
                      </select>
                      <Button type="button" variant="outline" size="sm" onClick={() => removeRegion(region)}>
                        Remover
                      </Button>
                    </div>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  placeholder="Nova região (ex.: Núcleo Bandeirante)"
                  className="max-w-xs"
                />
                <Button type="button" variant="outline" onClick={addRegion}>
                  Adicionar região
                </Button>
                <Button type="button" variant="outline" onClick={restoreDefaultRegions}>
                  Restaurar regiões padrão
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Depois de editar, clique em "Salvar definições" para valer.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="entrega" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Opções de entrega</CardTitle>
              <CardDescription>
                Taxa da entrega programada (em lote), frete grátis e taxa
                por km.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Taxa promocional (entrega em lote)</p>
                    <p className="text-xs text-muted-foreground">Um valor único por entrega programada, no lote do motoboy.</p>
                  </div>
                  <Switch
                    checked={form.deliveryFeeMode === "fixed"}
                    onCheckedChange={(v) => setField("deliveryFeeMode", v ? "fixed" : "per_km")}
                  />
                </div>
                {form.deliveryFeeMode === "fixed" && (
                  <div className="space-y-2 max-w-xs">
                    <Label htmlFor="def-delivery-fee">Taxa promocional (R$)</Label>
                    <Input id="def-delivery-fee" value={form.deliveryFee} onChange={(e) => setField("deliveryFee", e.target.value)} inputMode="decimal" placeholder="10,00" />
                    {fieldError(errors, "deliveryFee")}
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Taxa por KM</p>
                    <p className="text-xs text-muted-foreground">A taxa é calculada pela distância. Desligada por enquanto.</p>
                  </div>
                  <Switch
                    checked={form.deliveryFeeMode === "per_km"}
                    onCheckedChange={(v) => setField("deliveryFeeMode", v ? "per_km" : "fixed")}
                  />
                </div>
                {form.deliveryFeeMode === "per_km" && (
                  <div className="space-y-2 max-w-xs">
                    <Label htmlFor="def-fee-km">Taxa por KM (R$)</Label>
                    <Input id="def-fee-km" value={form.feePerKm} onChange={(e) => setField("feePerKm", e.target.value)} inputMode="decimal" placeholder="0" />
                    {fieldError(errors, "feePerKm")}
                    <p className="text-xs text-muted-foreground">
                      A taxa por km ainda não é calculada no checkout.
                    </p>
                  </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Frete grátis</p>
                    <p className="text-xs text-muted-foreground">Entrega grátis a partir de um valor de pedido.</p>
                  </div>
                  <Switch checked={form.freeDeliveryEnabled} onCheckedChange={(v) => setBoolField("freeDeliveryEnabled", v)} />
                </div>
                {form.freeDeliveryEnabled && (
                  <div className="space-y-2 max-w-xs">
                    <Label htmlFor="def-free-threshold">Frete grátis acima de (R$)</Label>
                    <Input id="def-free-threshold" value={form.freeDeliveryThreshold} onChange={(e) => setField("freeDeliveryThreshold", e.target.value)} inputMode="decimal" placeholder="150,00" />
                    {fieldError(errors, "freeDeliveryThreshold")}
                  </div>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-area">Área de entrega</Label>
                  <Input id="def-area" value={form.deliveryAreaLabel} onChange={(e) => setField("deliveryAreaLabel", e.target.value)} placeholder="Brasília inteiro" />
                  {fieldError(errors, "deliveryAreaLabel")}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={form.acceptWithoutStock} onCheckedChange={(v) => setBoolField("acceptWithoutStock", !!v)} />
                <span className="text-sm">Aceitar pedido sem estoque</span>
              </label>
              <p className="text-xs text-muted-foreground">
                Produto sem estoque aparece como esgotado na vitrine.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Entrega imediata e corte do lote</CardTitle>
              <CardDescription>
                Dois preços: o lote (taxa promocional) e a entrega
                imediata (taxa cheia, o motoboy busca só aquele pedido).
                Pedidos feitos até o corte entram no lote do dia e são
                entregues à tarde; depois do corte, só na manhã seguinte
                — salvo com taxa cheia.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="def-express-fee">Taxa cheia — entrega imediata (R$)</Label>
                  <Input
                    id="def-express-fee"
                    value={form.expressDeliveryFee}
                    onChange={(e) => setField("expressDeliveryFee", e.target.value)}
                    inputMode="decimal"
                    placeholder="25,00"
                  />
                  {fieldError(errors, "expressDeliveryFee")}
                  <p className="text-xs text-muted-foreground">
                    A taxa cheia é sempre cobrada (não tem frete grátis).
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="def-cutoff-hour">Horário de corte do lote (hora)</Label>
                  <Input
                    id="def-cutoff-hour"
                    type="number"
                    value={form.cutoffHour}
                    onChange={(e) => setField("cutoffHour", e.target.value)}
                    inputMode="numeric"
                    placeholder="12"
                    min={0}
                    max={23}
                  />
                  {fieldError(errors, "cutoffHour")}
                  <p className="text-xs text-muted-foreground">
                    Pedidos até as {form.cutoffHour || "12"}h entram no
                    lote do dia.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="def-cutoff-text">Texto do aviso vermelho</Label>
                <Textarea
                  id="def-cutoff-text"
                  value={form.cutoffNoticeText}
                  onChange={(e) => setField("cutoffNoticeText", e.target.value)}
                  rows={3}
                  placeholder="Atenção: pedidos feitos até as {hora} são entregues no mesmo dia, à tarde..."
                />
                {fieldError(errors, "cutoffNoticeText")}
                <p className="text-xs text-muted-foreground">
                  {"{hora}"} vira o horário de corte (ex.: 12h). O aviso
                  aparece em vermelho ao abrir a vitrine, acima do
                  cardápio.
                </p>
              </div>
              {switchRow(
                "Mostrar o aviso de corte",
                "O campo vermelho de atenção ao abrir o app. Desligue para ocultar.",
                "showCutoffNotice"
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Impressora</CardTitle>
              <CardDescription>
                Impressão dos pedidos do delivery. Modelo e conexão ainda
                não foram definidos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="def-printer-model">Modelo da impressora</Label>
                <Input id="def-printer-model" value="" disabled placeholder="A definir" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="def-printer-connection">Conexão</Label>
                <Input id="def-printer-connection" value="" disabled placeholder="A definir — USB, rede ou Bluetooth" />
              </div>
              <p className="text-xs text-muted-foreground">
                Status: não configurada.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="horario" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Horário de funcionamento</CardTitle>
              <CardDescription>
                Um intervalo por dia, como no Google Meu Negócio.
                Desligue um dia para fechá-lo ou mude só o horário dele.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {WEEK_DAY_LABELS.map((day) => {
                const h = form.hoursByDay[day.key] || { open: true, openTime: "00:00", closeTime: "23:59" };
                return (
                  <div key={day.key} className="flex flex-wrap items-center gap-3 border-b pb-3 last:border-0 last:pb-0">
                    <Switch
                      checked={h.open}
                      onCheckedChange={(v) => setDayHours(day.key, { open: v })}
                    />
                    <span className="w-28 text-sm font-medium">{day.label}</span>
                    {h.open ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          className="w-32"
                          value={h.openTime}
                          onChange={(e) => setDayHours(day.key, { openTime: e.target.value })}
                          aria-label={`Abertura de ${day.label}`}
                        />
                        <span className="text-sm text-muted-foreground">até</span>
                        <Input
                          type="time"
                          className="w-32"
                          value={h.closeTime}
                          onChange={(e) => setDayHours(day.key, { closeTime: e.target.value })}
                          aria-label={`Fechamento de ${day.label}`}
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">Fechado</span>
                    )}
                    {fieldError(errors, `hours-${day.key}`)}
                  </div>
                );
              })}
              <div className="space-y-2 pt-2">
                <Label htmlFor="def-hours-label">Texto de horário exibido na loja</Label>
                <Input
                  id="def-hours-label"
                  value={form.openingHoursLabel}
                  onChange={(e) => setField("openingHoursLabel", e.target.value)}
                  placeholder="Aberto 24 horas"
                />
                {fieldError(errors, "openingHoursLabel")}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="redes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Redes sociais</CardTitle>
              <CardDescription>
                Ligue a rede para mostrar o campo da URL.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {socialRow("Facebook", "socialFacebookEnabled", "socialFacebookUrl", "https://facebook.com/emporiominas")}
              {socialRow("Instagram", "socialInstagramEnabled", "socialInstagramUrl", "https://instagram.com/emporiominas")}
              {socialRow("Twitter / X", "socialTwitterEnabled", "socialTwitterUrl", "https://x.com/emporiominas")}
              {socialRow("Link Externo", "socialExternalEnabled", "socialExternalUrl", "https://...")}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pagamento" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Formas de pagamento do delivery</CardTitle>
              <CardDescription>
                Dinheiro (com troco) e cartão na maquininha funcionam no
                checkout do delivery. O pagamento online depende de configurar
                o Mercado Pago nesta aba e de liberar/testar o checkout depois.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>Dinheiro (com troco) — habilitado no checkout do delivery.</p>
              <p>Cartão na maquininha — habilitado no checkout do delivery.</p>
              <p>Online (Mercado Pago) — configure Public Key, Access Token e webhook abaixo.</p>
            </CardContent>
          </Card>
          <AdminMercadoPagoPage />
        </TabsContent>

        <TabsContent value="vitrine" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Seções da vitrine</CardTitle>
              <CardDescription>
                Mostra ou oculta seções da página inicial da loja. As duas
                começam ocultas; ligue para mostrar de novo. A faixa de
                confiança ("Compra 100% segura", "Entrega em Brasília"
                etc.) não tem interruptor: ela fica sempre visível, logo
                abaixo de "Quem experimenta recomenda".
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 divide-y">
              {switchRow("Descubra nossos sabores", "Os cards de categorias (Queijos, Doces, Charcutaria, Cachaças) no topo da página inicial.", "showCategoriesSection")}
              {switchRow("Tem mais que queijo, tem história", "O banner institucional sobre Minas, logo abaixo do cardápio.", "showStorySection")}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Frases da tela de carregamento</CardTitle>
              <CardDescription>
                Uma frase é sorteada a cada vez que a vitrine carrega,
                enquanto os produtos ainda não chegaram. Até 10 frases;
                frases vazias são ignoradas. Se apagar todas, voltam as
                frases-padrão mineiras.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {form.loadingPhrases.map((phrase, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={phrase}
                    onChange={(e) => setLoadingPhrase(i, e.target.value)}
                    placeholder={`Frase ${i + 1}`}
                    maxLength={120}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeLoadingPhrase(i)}
                    disabled={form.loadingPhrases.length <= 1}
                  >
                    Remover
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={addLoadingPhrase}
                disabled={form.loadingPhrases.length >= 10}
              >
                Adicionar frase
              </Button>
              <p className="text-xs text-muted-foreground">
                {form.loadingPhrases.filter((p) => p.trim()).length} de 10 frases.
              </p>
              <div className="space-y-2 pt-2">
                <Label htmlFor="def-loading-min">Tempo mínimo da tela de carregamento (segundos)</Label>
                <Input
                  id="def-loading-min"
                  type="number"
                  value={form.loadingMinSeconds}
                  onChange={(e) => setField("loadingMinSeconds", e.target.value)}
                  inputMode="numeric"
                  placeholder="2"
                  min={0}
                  max={5}
                  className="max-w-xs"
                />
                {fieldError(errors, "loadingMinSeconds")}
                <p className="text-xs text-muted-foreground">
                  A tela de carregamento fica visível por pelo menos esse
                  tempo, mesmo que a internet seja rápida. De 0 a 5 segundos.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleSave}>Salvar definições</Button>
        <Button type="button" variant="outline" onClick={handleRestoreDefaults}>
          Restaurar padrões
        </Button>
        {saved && (
          <span className="text-sm text-emerald-700">Salvo! As telas da loja já usam os novos valores.</span>
        )}
      </div>
    </div>
  );
}
