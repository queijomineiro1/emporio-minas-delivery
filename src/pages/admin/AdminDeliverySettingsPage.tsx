import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useDelivery } from "@/contexts/DeliveryContext";
import {
  DEFAULT_DELIVERY_SETTINGS,
  DELIVERY_SETTINGS_STORAGE_KEY,
  normalizeCep,
  validateDeliverySettings,
  whatsappDigits,
  type DeliverySettings,
} from "@/config/delivery";
import { maskCep } from "@/lib/masks";

type FormState = {
  pickupAddressLabel: string;
  pickupAddress: string;
  pickupCep: string;
  pickupCity: string;
  pickupState: string;
  openingHoursLabel: string;
  deliveryFee: string;
  freeDeliveryThreshold: string;
  minimumOrder: string;
  deliveryAreaLabel: string;
  whatsappNumber: string;
};

function toForm(settings: DeliverySettings): FormState {
  return {
    pickupAddressLabel: settings.pickupAddressLabel,
    pickupAddress: settings.pickupAddress,
    pickupCep: settings.pickupCep,
    pickupCity: settings.pickupCity,
    pickupState: settings.pickupState,
    openingHoursLabel: settings.openingHoursLabel,
    deliveryFee: String(settings.deliveryFee).replace(".", ","),
    freeDeliveryThreshold: String(settings.freeDeliveryThreshold).replace(".", ","),
    minimumOrder: String(settings.minimumOrder).replace(".", ","),
    deliveryAreaLabel: settings.deliveryAreaLabel,
    whatsappNumber: settings.whatsappNumber,
  };
}

function parseMoney(value: string): number {
  const parsed = Number(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

function fieldError(errors: Record<string, string>, field: string) {
  return errors[field] ? <p className="text-xs text-destructive mt-1">{errors[field]}</p> : null;
}

export default function AdminDeliverySettingsPage() {
  const { toast } = useToast();
  const { settings, updateSettings, resetSettings } = useDelivery();
  const [form, setForm] = useState<FormState>(() => toForm(settings));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  const setField = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const handleSave = () => {
    const next: DeliverySettings = {
      ...settings,
      pickupAddressLabel: form.pickupAddressLabel.trim(),
      pickupAddress: form.pickupAddress.trim(),
      pickupCep: normalizeCep(form.pickupCep),
      pickupCity: form.pickupCity.trim(),
      pickupState: form.pickupState.trim().toUpperCase(),
      openingHoursLabel: form.openingHoursLabel.trim(),
      deliveryFee: parseMoney(form.deliveryFee),
      freeDeliveryThreshold: parseMoney(form.freeDeliveryThreshold),
      minimumOrder: parseMoney(form.minimumOrder),
      deliveryAreaLabel: form.deliveryAreaLabel.trim(),
      whatsappNumber: whatsappDigits(form.whatsappNumber),
    };
    const nextErrors = validateDeliverySettings(next);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({
        title: "Confira os campos",
        description: "Alguns campos das configurações do delivery precisam ser corrigidos.",
        variant: "destructive",
      });
      return;
    }
    updateSettings(next);
    setSaved(true);
    toast({
      title: "Configurações do delivery salvas!",
      description: "As telas da loja passam a usar os novos valores.",
    });
  };

  const handleRestoreDefaults = () => {
    resetSettings();
    setForm(toForm(DEFAULT_DELIVERY_SETTINGS));
    setErrors({});
    setSaved(true);
    toast({
      title: "Padrões restaurados",
      description: "As configurações voltaram aos valores padrão do código.",
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-serif font-bold">Configurações do Delivery</h2>
        <p className="text-sm text-muted-foreground">
          Endereço de retirada, horário, taxa, pedido mínimo, área e
          WhatsApp de pedidos. As alterações valem na hora, sem editar
          código, e ficam salvas neste navegador.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Retirada no local</CardTitle>
          <CardDescription>
            Endereço mostrado ao cliente quando ele escolhe Retirada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="delivery-pickup-label">Rótulo do endereço de retirada</Label>
            <Input
              id="delivery-pickup-label"
              value={form.pickupAddressLabel}
              onChange={(e) => setField("pickupAddressLabel", e.target.value)}
            />
            {fieldError(errors, "pickupAddressLabel")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="delivery-pickup-address">Endereço de retirada</Label>
            <Input
              id="delivery-pickup-address"
              value={form.pickupAddress}
              onChange={(e) => setField("pickupAddress", e.target.value)}
              placeholder="SQSW 300, Projeção 01, Setor Sudoeste, Brasília, DF, CEP 70673-020"
            />
            {fieldError(errors, "pickupAddress")}
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delivery-pickup-cep">CEP</Label>
              <Input
                id="delivery-pickup-cep"
                value={form.pickupCep}
                onChange={(e) => setField("pickupCep", maskCep(e.target.value))}
                placeholder="70673-020"
                inputMode="numeric"
              />
              {fieldError(errors, "pickupCep")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-pickup-city">Cidade</Label>
              <Input
                id="delivery-pickup-city"
                value={form.pickupCity}
                onChange={(e) => setField("pickupCity", e.target.value)}
              />
              {fieldError(errors, "pickupCity")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-pickup-state">Estado</Label>
              <Input
                id="delivery-pickup-state"
                value={form.pickupState}
                onChange={(e) => setField("pickupState", e.target.value)}
                placeholder="DF"
                maxLength={2}
              />
              {fieldError(errors, "pickupState")}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Funcionamento e entrega</CardTitle>
          <CardDescription>
            Horário exibido na loja, taxa, pedido mínimo e área de entrega.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delivery-hours">Horário de funcionamento</Label>
              <Input
                id="delivery-hours"
                value={form.openingHoursLabel}
                onChange={(e) => setField("openingHoursLabel", e.target.value)}
                placeholder="Aberto 24 horas"
              />
              {fieldError(errors, "openingHoursLabel")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-area">Área de entrega</Label>
              <Input
                id="delivery-area"
                value={form.deliveryAreaLabel}
                onChange={(e) => setField("deliveryAreaLabel", e.target.value)}
                placeholder="Brasília inteiro"
              />
              {fieldError(errors, "deliveryAreaLabel")}
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="delivery-fee">Taxa de entrega (R$)</Label>
              <Input
                id="delivery-fee"
                value={form.deliveryFee}
                onChange={(e) => setField("deliveryFee", e.target.value)}
                inputMode="decimal"
                placeholder="5,00"
              />
              {fieldError(errors, "deliveryFee")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-free-threshold">Frete grátis acima de (R$)</Label>
              <Input
                id="delivery-free-threshold"
                value={form.freeDeliveryThreshold}
                onChange={(e) => setField("freeDeliveryThreshold", e.target.value)}
                inputMode="decimal"
                placeholder="150,00"
              />
              {fieldError(errors, "freeDeliveryThreshold")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="delivery-minimum">Pedido mínimo (R$)</Label>
              <Input
                id="delivery-minimum"
                value={form.minimumOrder}
                onChange={(e) => setField("minimumOrder", e.target.value)}
                inputMode="decimal"
                placeholder="20,00"
              />
              {fieldError(errors, "minimumOrder")}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">WhatsApp de pedidos</CardTitle>
          <CardDescription>
            Número que recebe o texto do pedido gerado na tela de sucesso.
            Só dígitos, com código do país e DDD.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="delivery-whatsapp">Número do WhatsApp</Label>
          <Input
            id="delivery-whatsapp"
            value={form.whatsappNumber}
            onChange={(e) => setField("whatsappNumber", e.target.value)}
            inputMode="tel"
            placeholder="5561981605565"
          />
          {fieldError(errors, "whatsappNumber")}
          <p className="text-xs text-muted-foreground">
            O número atual é o número de teste informado pelo Cristiano.
            Troque pelo número da loja antes de o delivery ir ao ar.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Impressora</CardTitle>
          <CardDescription>
            Impressão dos pedidos do delivery. Modelo e conexão ainda não
            foram definidos, por isso os campos abaixo estão desativados
            e nenhuma impressão é feita ou simulada.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="delivery-printer-model">Modelo da impressora</Label>
            <Input
              id="delivery-printer-model"
              value=""
              disabled
              placeholder="A definir"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="delivery-printer-connection">Conexão</Label>
            <Input
              id="delivery-printer-connection"
              value=""
              disabled
              placeholder="A definir — USB, rede ou Bluetooth"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Status: não configurada. Quando o modelo e a conexão forem
            confirmados, a impressão será ligada aqui, sem mudar as outras
            configurações desta página.
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleSave}>Salvar configurações do delivery</Button>
        <Button type="button" variant="outline" onClick={handleRestoreDefaults}>
          Restaurar padrões de teste
        </Button>
        {saved && (
          <span className="text-sm text-emerald-700">Salvo! As telas da loja já usam os novos valores.</span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Salvo neste navegador, na chave {DELIVERY_SETTINGS_STORAGE_KEY}. As
        configurações ainda não vão para o Supabase.
      </p>
    </div>
  );
}

