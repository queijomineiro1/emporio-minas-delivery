import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  PlugZap,
  Save,
  ShieldCheck,
  Trash2,
  Webhook,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { SUPABASE_URL, supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Configuração do Mercado Pago no painel do delivery.
//
// Segurança: esta tela NUNCA seleciona access_token nem
// webhook_secret do banco. Os campos secretos começam vazios,
// servem só para colar um valor novo e são limpos depois de
// salvar. Deixar um campo secreto em branco mantém o valor já
// salvo. Nada é guardado em localStorage nem registrado em log.
//
// Salvar aqui configura a integração, mas NÃO libera sozinho o
// pagamento online no checkout do delivery. Essa liberação e o
// teste de pagamento são uma etapa separada.
type GatewayEnvironment = "sandbox" | "production";

type GatewayStatus = {
  is_configured: boolean;
  environment: GatewayEnvironment;
  webhook_enabled: boolean;
  public_key: string;
  updated_at: string | null;
};

type TestResult = {
  ok: boolean;
  message: string;
};

type GatewayConfigInsert =
  Database["public"]["Tables"]["payment_gateway_config"]["Insert"];

const WEBHOOK_URL = `${SUPABASE_URL.replace(/\/$/, "")}/functions/v1/mercadopago-webhook`;

function normalizeEnvironment(value: unknown): GatewayEnvironment {
  return value === "production" ? "production" : "sandbox";
}

function formatUpdatedAt(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminMercadoPagoPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<GatewayStatus | null>(null);

  const [environment, setEnvironment] = useState<GatewayEnvironment>("sandbox");
  const [publicKey, setPublicKey] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [showAccessToken, setShowAccessToken] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    // Somente campos seguros de status e a Public Key. Nunca
    // selecionar access_token ou webhook_secret nesta tela.
    const { data, error } = await supabase
      .from("payment_gateway_config")
      .select("is_configured, environment, webhook_enabled, public_key, updated_at")
      .eq("id", "mercado_pago")
      .maybeSingle();

    if (error) {
      setLoadError(
        "Não foi possível carregar a configuração atual. Confira sua sessão de administrador e recarregue a página.",
      );
      setLoading(false);
      return;
    }

    const nextStatus: GatewayStatus = {
      is_configured: Boolean(data?.is_configured),
      environment: normalizeEnvironment(data?.environment),
      webhook_enabled: Boolean(data?.webhook_enabled),
      public_key: data?.public_key ?? "",
      updated_at: data?.updated_at ?? null,
    };

    setStatus(nextStatus);
    setEnvironment(nextStatus.environment);
    setPublicKey(nextStatus.public_key);
    setWebhookEnabled(nextStatus.webhook_enabled);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const isConfigured = status?.is_configured ?? false;
  const updatedAt = formatUpdatedAt(status?.updated_at ?? null);
  const busy = testing || saving || disconnecting;

  const validateForSave = (): string | null => {
    if (!publicKey.trim()) {
      return "Cole a Public Key do Mercado Pago antes de salvar.";
    }
    if (!isConfigured && !accessToken.trim()) {
      return "Cole o Access Token do Mercado Pago. Ele é obrigatório na primeira configuração.";
    }
    return null;
  };

  const handleTestConnection = async () => {
    setFormError(null);
    setTestResult(null);

    if (!publicKey.trim()) {
      setTestResult({
        ok: false,
        message: "Cole a Public Key antes de testar a conexão.",
      });
      return;
    }

    if (!accessToken.trim()) {
      setTestResult({
        ok: false,
        message: isConfigured
          ? "Para testar, cole o Access Token novamente. O token já salvo não é exibido nesta tela por segurança."
          : "Cole o Access Token para testar a conexão.",
      });
      return;
    }

    setTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("mercadopago-test", {
        body: {
          public_key: publicKey.trim(),
          access_token: accessToken.trim(),
          environment,
        },
      });

      if (error) {
        setTestResult({
          ok: false,
          message:
            "Não foi possível concluir o teste de conexão. Confira se você está logado como administrador e tente novamente.",
        });
        return;
      }

      if (data?.success) {
        const count = Number(data.payment_methods_count);
        setTestResult({
          ok: true,
          message: Number.isFinite(count)
            ? `Conexão estabelecida com sucesso. O Mercado Pago respondeu com ${count} meios de pagamento disponíveis.`
            : "Conexão estabelecida com sucesso. O Mercado Pago aceitou as credenciais informadas.",
        });
        return;
      }

      const httpMatch = String(data?.error ?? "").match(/HTTP\s+(\d{3})/i);
      setTestResult({
        ok: false,
        message: httpMatch
          ? `O Mercado Pago recusou as credenciais informadas (HTTP ${httpMatch[1]}). Confira ambiente, Public Key e Access Token.`
          : "O Mercado Pago recusou as credenciais informadas. Confira ambiente, Public Key e Access Token.",
      });
    } catch {
      setTestResult({
        ok: false,
        message:
          "Não foi possível concluir o teste de conexão. Confira sua conexão e tente novamente.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setFormError(null);
    setTestResult(null);

    const validationError = validateForSave();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload: GatewayConfigInsert = {
      id: "mercado_pago",
      public_key: publicKey.trim(),
      environment,
      webhook_enabled: webhookEnabled,
      is_configured: true,
      updated_at: new Date().toISOString(),
    };

    // Campo secreto em branco é omitido do upsert para manter o
    // valor que já está salvo no banco.
    if (accessToken.trim()) {
      payload.access_token = accessToken.trim();
    }
    if (webhookSecret.trim()) {
      payload.webhook_secret = webhookSecret.trim();
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("payment_gateway_config")
        .upsert(payload, { onConflict: "id" });

      if (error) {
        setFormError(
          "Não foi possível salvar a configuração. Confira sua sessão de administrador e tente novamente.",
        );
        toast({
          title: "Erro ao salvar",
          description: "A configuração do Mercado Pago não foi salva.",
          variant: "destructive",
        });
        return;
      }

      setAccessToken("");
      setWebhookSecret("");
      setShowAccessToken(false);
      setShowWebhookSecret(false);
      await loadStatus();
      toast({
        title: "Mercado Pago configurado",
        description:
          "Configuração salva. O pagamento online do checkout ainda será ligado e testado em etapa separada.",
      });
    } catch {
      setFormError(
        "Não foi possível salvar a configuração. Confira sua conexão e tente novamente.",
      );
      toast({
        title: "Erro ao salvar",
        description: "A configuração do Mercado Pago não foi salva.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    setFormError(null);
    setTestResult(null);
    setDisconnecting(true);

    try {
      const { error } = await supabase
        .from("payment_gateway_config")
        .upsert(
          {
            id: "mercado_pago",
            public_key: "",
            access_token: "",
            webhook_secret: "",
            environment,
            webhook_enabled: false,
            is_configured: false,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" },
        );

      if (error) {
        setFormError(
          "Não foi possível desconectar. Confira sua sessão de administrador e tente novamente.",
        );
        toast({
          title: "Erro ao desconectar",
          description: "A configuração atual foi mantida.",
          variant: "destructive",
        });
        return;
      }

      setPublicKey("");
      setAccessToken("");
      setWebhookSecret("");
      setWebhookEnabled(false);
      setShowAccessToken(false);
      setShowWebhookSecret(false);
      await loadStatus();
      toast({
        title: "Mercado Pago desconectado",
        description: "Public Key, Access Token e Webhook Secret foram apagados.",
      });
    } catch {
      setFormError(
        "Não foi possível desconectar. Confira sua conexão e tente novamente.",
      );
    } finally {
      setDisconnecting(false);
    }
  };

  const handleCopyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(WEBHOOK_URL);
      toast({
        title: "URL do webhook copiada",
        description: "Cole essa URL na configuração de webhooks do Mercado Pago.",
      });
    } catch {
      toast({
        title: "Não foi possível copiar",
        description: "Selecione a URL do webhook e copie manualmente.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        Carregando configuração do Mercado Pago...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Mercado Pago</h2>
        <p className="text-sm text-muted-foreground">
          Configure aqui as credenciais e o webhook da conta do Mercado Pago da loja.
        </p>
      </div>

      {loadError && (
        <div className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{loadError}</p>
        </div>
      )}

      <Card>
        <CardContent className="flex items-start gap-4 p-4">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              isConfigured ? "bg-accent/10" : "bg-muted"
            }`}
          >
            {isConfigured ? (
              <CheckCircle2 className="h-5 w-5 text-accent" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">Status da integração</span>
              <Badge variant={isConfigured ? "default" : "secondary"}>
                {isConfigured ? "Configurado" : "Não configurado"}
              </Badge>
              <Badge variant="outline">
                {status?.environment === "production" ? "Produção" : "Testes (sandbox)"}
              </Badge>
              <Badge variant="outline">
                Webhook {status?.webhook_enabled ? "ativado" : "desativado"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isConfigured
                ? "As credenciais estão salvas. Por segurança, Access Token e Webhook Secret não voltam a aparecer."
                : "Cole a Public Key e o Access Token abaixo, teste a conexão e salve."}
              {updatedAt ? ` Última atualização: ${updatedAt}.` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Salvar esta configuração ainda não libera o pagamento online no checkout
              do delivery. Essa liberação será feita e testada depois.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4" />
            Credenciais
          </CardTitle>
          <CardDescription>
            Use as credenciais da mesma aplicação e do mesmo ambiente no Mercado Pago.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              Cole os tokens <strong>somente nesta tela</strong>. Nunca envie Access
              Token ou Webhook Secret por WhatsApp, chat ou e-mail. Depois de salvar,
              eles não voltam a aparecer.
            </p>
          </div>

          {isConfigured && (
            <div className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <p>
                <strong>Configuração salva.</strong> Ver o Access Token em branco
                depois de salvar é esperado: o valor fica oculto por segurança.
                Só cole novamente para trocar o token ou testar a conexão.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="mercadopago-environment">Ambiente</Label>
            <Select
              value={environment}
              onValueChange={(value) => {
                setEnvironment(normalizeEnvironment(value));
                setTestResult(null);
              }}
              disabled={busy}
            >
              <SelectTrigger id="mercadopago-environment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sandbox">Testes (sandbox)</SelectItem>
                <SelectItem value="production">Produção</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Credenciais de teste devem ficar em Testes. Credenciais reais da loja
              devem ficar em Produção.
            </p>
          </div>

          {environment === "production" && (
            <div className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                <strong>Ambiente de produção selecionado.</strong> Confira se a Public
                Key e o Access Token são as credenciais reais da conta da loja antes
                de testar e salvar.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="mercadopago-public-key">Public Key</Label>
            <Input
              id="mercadopago-public-key"
              value={publicKey}
              onChange={(event) => {
                setPublicKey(event.target.value);
                setTestResult(null);
              }}
              placeholder="APP_USR-... ou TEST-..."
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={busy}
            />
            <p className="text-xs text-muted-foreground">
              É a chave pública da aplicação no Mercado Pago.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="mercadopago-access-token">Access Token</Label>
              {isConfigured && (
                <Badge className="border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                  Salvo
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                id="mercadopago-access-token"
                type={showAccessToken ? "text" : "password"}
                value={accessToken}
                onChange={(event) => {
                  setAccessToken(event.target.value);
                  setTestResult(null);
                }}
                placeholder={
                  isConfigured
                    ? "Token salvo e oculto. Em branco mantém o atual"
                    : "Cole o Access Token"
                }
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={busy}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowAccessToken((current) => !current)}
                disabled={busy || !accessToken}
                aria-label={showAccessToken ? "Ocultar Access Token digitado" : "Mostrar Access Token digitado"}
                title={showAccessToken ? "Ocultar" : "Mostrar"}
              >
                {showAccessToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {isConfigured
                ? "Campo em branco é esperado: o token salvo fica oculto. Só cole novamente para trocar ou testar."
                : "Token secreto da aplicação. Ele não será exibido depois de salvar."}
            </p>
          </div>

          {testResult && (
            <div
              className={`flex gap-3 rounded-xl border p-4 text-sm ${
                testResult.ok
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                  : "border-destructive/30 bg-destructive/5 text-destructive"
              }`}
              role="status"
            >
              {testResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <p>{testResult.message}</p>
            </div>
          )}

          {formError && (
            <div className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive" role="alert">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{formError}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleTestConnection}
              disabled={busy}
            >
              {testing ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <PlugZap className="mr-2 h-4 w-4" />
              )}
              {testing ? "Testando..." : "Testar conexão"}
            </Button>
            <Button type="button" onClick={handleSave} disabled={busy}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {saving ? "Salvando..." : "Salvar configuração"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            O teste de conexão valida o Access Token junto ao Mercado Pago. Ele não
            cria pagamento e não testa o webhook.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Webhook className="h-4 w-4" />
            Webhook
          </CardTitle>
          <CardDescription>
            O webhook avisa o sistema quando um pagamento muda de status.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="mercadopago-webhook-url">URL do webhook</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="mercadopago-webhook-url"
                value={WEBHOOK_URL}
                readOnly
                autoComplete="off"
                className="font-mono text-xs sm:text-sm"
                onFocus={(event) => event.currentTarget.select()}
              />
              <Button type="button" variant="outline" onClick={handleCopyWebhookUrl}>
                <Copy className="mr-2 h-4 w-4" />
                Copiar URL
              </Button>
            </div>
          </div>

          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
            <li>Copie a URL acima.</li>
            <li>
              No painel do Mercado Pago, abra a aplicação e a configuração de
              Webhooks/Notificações.
            </li>
            <li>
              Cole a URL e selecione o evento de pagamentos, normalmente chamado{" "}
              <strong className="text-foreground">payment</strong> ou{" "}
              <strong className="text-foreground">Pagamentos</strong>.
            </li>
            <li>
              Salve no Mercado Pago. Se ele mostrar uma assinatura secreta, copie e
              cole no campo Webhook Secret abaixo.
            </li>
            <li>Ative o webhook nesta tela e clique em Salvar configuração.</li>
          </ol>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="mercadopago-webhook-secret">Webhook Secret</Label>
              {(isConfigured || status?.webhook_enabled) && (
                <Badge variant="outline">
                  <Lock className="mr-1 h-3.5 w-3.5" />
                  Oculto por segurança
                </Badge>
              )}
            </div>
            <div className="flex gap-2">
              <Input
                id="mercadopago-webhook-secret"
                type={showWebhookSecret ? "text" : "password"}
                value={webhookSecret}
                onChange={(event) => setWebhookSecret(event.target.value)}
                placeholder={
                  isConfigured || status?.webhook_enabled
                    ? "Secret salvo fica oculto. Em branco mantém o atual"
                    : "Cole a assinatura secreta do webhook, se o Mercado Pago gerar"
                }
                autoComplete="new-password"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                disabled={busy}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => setShowWebhookSecret((current) => !current)}
                disabled={busy || !webhookSecret}
                aria-label={
                  showWebhookSecret
                    ? "Ocultar Webhook Secret digitado"
                    : "Mostrar Webhook Secret digitado"
                }
                title={showWebhookSecret ? "Ocultar" : "Mostrar"}
              >
                {showWebhookSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Campo opcional. É a assinatura secreta usada para confirmar que a
              notificação veio mesmo do Mercado Pago. Depois de salvar, ver este
              campo em branco é esperado: o secret fica oculto e deixar em branco
              mantém o atual. Só cole novamente para trocar.
            </p>
          </div>

          <div className="flex items-start justify-between gap-4 rounded-xl border p-4">
            <div>
              <Label htmlFor="mercadopago-webhook-enabled" className="text-sm font-medium">
                Webhook ativado
              </Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Status salvo atualmente: {status?.webhook_enabled ? "ativado" : "desativado"}.
                A alteração vale depois de salvar a configuração.
              </p>
            </div>
            <Switch
              id="mercadopago-webhook-enabled"
              checked={webhookEnabled}
              onCheckedChange={setWebhookEnabled}
              disabled={busy}
            />
          </div>

          <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Como testar o webhook</p>
            <p className="mt-1">
              Não dá para testar o webhook de verdade nesta tela sem um evento do
              Mercado Pago, e o botão Testar conexão não simula esse envio. Depois de
              cadastrar a URL e o secret, use o envio de teste do próprio Mercado Pago,
              quando ele estiver disponível, e confira a resposta. A confirmação final
              vem quando um evento real de pagamento for recebido.
            </p>
          </div>

          <Button type="button" onClick={handleSave} disabled={busy}>
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {saving ? "Salvando..." : "Salvar configuração"}
          </Button>
        </CardContent>
      </Card>

      {isConfigured && (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-base">Desconectar Mercado Pago</CardTitle>
            <CardDescription>
              Apaga Public Key, Access Token e Webhook Secret salvos e desativa o webhook.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive" disabled={busy}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Desconectar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Desconectar o Mercado Pago?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Public Key, Access Token e Webhook Secret serão apagados. Para
                    conectar de novo, será preciso colar as credenciais novamente.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={disconnecting}>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={(event) => {
                      event.preventDefault();
                      void handleDisconnect();
                    }}
                    disabled={disconnecting}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {disconnecting ? "Desconectando..." : "Sim, desconectar"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
