import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, ExternalLink, AlertTriangle, CheckCircle2, Loader2, Wifi, WifiOff, KeyRound, Eye, EyeOff, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type GatewayConfig = {
  public_key: string;
  access_token: string;
  webhook_secret?: string;
  environment: string;
  webhook_enabled: boolean;
  is_configured: boolean;
};

export default function AdminMercadoPagoPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [environment, setEnvironment] = useState("sandbox");
  const [publicKey, setPublicKey] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from("payment_gateway_config")
        .select("*")
        .eq("id", "mercado_pago")
        .single();
      if (!error && data) {
        setPublicKey((data as any).public_key || "");
        setAccessToken((data as any).access_token || "");
        setWebhookSecret((data as any).webhook_secret || "");
        setEnvironment((data as any).environment || "sandbox");
        setWebhookEnabled((data as any).webhook_enabled || false);
        setIsConfigured((data as any).is_configured || false);
      }
      setLoading(false);
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    const configured = publicKey.length > 0 && accessToken.length > 0;
    const { error } = await supabase
      .from("payment_gateway_config")
      .update({
        public_key: publicKey,
        access_token: accessToken,
        webhook_secret: webhookSecret,
        environment,
        webhook_enabled: webhookEnabled,
        is_configured: configured,
        updated_at: new Date().toISOString(),
      } as any)
      .eq("id", "mercado_pago");

    setSaving(false);
    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
      return;
    }
    setIsConfigured(configured);
    toast({ title: "Configurações salvas!" });
  };

  const handleTest = async () => {
    if (!accessToken) {
      setTestResult({ success: false, message: "Preencha o Access Token antes de testar." });
      return;
    }
    setTesting(true);
    setTestResult(null);

    try {
      const { data, error } = await supabase.functions.invoke("mercadopago-test", {
        body: { public_key: publicKey, access_token: accessToken, environment },
      });

      if (error) {
        setTestResult({ success: false, message: error.message });
      } else if (data?.success) {
        setTestResult({ success: true, message: data.message });
      } else {
        setTestResult({ success: false, message: data?.error || "Erro desconhecido" });
      }
    } catch (err) {
      setTestResult({ success: false, message: "Erro de rede ao testar conexão." });
    }
    setTesting(false);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Mercado Pago</h2>
        <p className="text-sm text-muted-foreground">
          Configure a integração com o Mercado Pago para processar pagamentos.
        </p>
      </div>

      {/* Status Card */}
      <Card>
        <CardContent className="p-4 flex items-center gap-4">
          <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${isConfigured ? "bg-accent/10" : "bg-muted"}`}>
            {isConfigured ? (
              <CheckCircle2 className="h-5 w-5 text-accent" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">Status da Integração</span>
              <Badge variant={isConfigured ? "default" : "secondary"}>
                {isConfigured ? "Configurado" : "Não configurado"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {isConfigured
                ? `Ambiente: ${environment === "sandbox" ? "Testes (Sandbox)" : "Produção"}`
                : "Preencha as credenciais abaixo para ativar os pagamentos."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Credentials */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Credenciais
          </CardTitle>
          <CardDescription>
            Obtenha as credenciais no{" "}
            <a
              href="https://www.mercadopago.com.br/developers/panel/app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline inline-flex items-center gap-1"
            >
              Painel de Desenvolvedores <ExternalLink className="h-3 w-3" />
            </a>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Ambiente</Label>
            <Select value={environment} onValueChange={setEnvironment}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sandbox">🧪 Sandbox (Testes)</SelectItem>
                <SelectItem value="production">🚀 Produção</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Public Key</Label>
            <Input
              type="text"
              placeholder="APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Chave pública para tokenização no frontend (cartão de crédito).</p>
          </div>

          <div className="space-y-2">
            <Label>Access Token</Label>
            <Input
              type="password"
              placeholder="APP_USR-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">Token privado — processado apenas no servidor (edge function).</p>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <strong className="block font-medium">Requisito obrigatório para Pix no Mercado Pago:</strong>
              <p>
                Para gerar QR Codes Pix sem erros, a conta do Mercado Pago associada a este Access Token precisa ter ao menos uma <strong>Chave Pix cadastrada</strong> (CPF, CNPJ, e-mail, telefone ou chave aleatória). Se nenhuma chave estiver registrada na conta Mercado Pago, a API recusa a emissão do QR Code.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Test Connection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wifi className="h-4 w-4" />}
            Testar Conexão
          </CardTitle>
          <CardDescription>Valide as credenciais antes de salvar.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            variant="outline"
            onClick={handleTest}
            disabled={testing || !accessToken}
            className="w-full sm:w-auto"
          >
            {testing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Testando...
              </>
            ) : (
              "Testar Conexão"
            )}
          </Button>

          {testResult && (
            <div className={`flex items-start gap-2 p-3 rounded-lg border ${
              testResult.success
                ? "bg-accent/5 border-accent/20"
                : "bg-destructive/5 border-destructive/20"
            }`}>
              {testResult.success ? (
                <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              ) : (
                <WifiOff className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              )}
              <p className={`text-sm ${testResult.success ? "text-accent" : "text-destructive"}`}>
                {testResult.message}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Webhook */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Webhook (IPN)</CardTitle>
          <CardDescription>Receba notificações automáticas sobre o status dos pagamentos.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Ativar Webhook</p>
              <p className="text-xs text-muted-foreground">Atualizações automáticas de pagamento</p>
            </div>
            <Switch checked={webhookEnabled} onCheckedChange={setWebhookEnabled} />
          </div>
          {webhookEnabled && (
            <>
              <div className="space-y-2">
                <Label>URL do Webhook</Label>
                <Input
                  readOnly
                  value="https://daoallmgzkikyzjvupij.supabase.co/functions/v1/mercadopago-webhook"
                  className="bg-muted text-xs font-mono cursor-pointer hover:bg-muted/80 transition-colors"
                  onClick={(e) => {
                    (e.target as HTMLInputElement).select();
                    navigator.clipboard.writeText("https://daoallmgzkikyzjvupij.supabase.co/functions/v1/mercadopago-webhook");
                    toast({ title: "URL copiada!" });
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  Configure esta URL no painel do Mercado Pago → Seu Negócio / Suas Integrações → Webhooks. Clique para copiar.
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    Chave Secreta do Webhook (Secret)
                  </Label>
                  {webhookSecret ? (
                    <Badge variant="outline" className="text-xs text-emerald-600 border-emerald-300 bg-emerald-50">
                      <Lock className="h-3 w-3 mr-1" /> Assinatura Ativa
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs text-amber-600 border-amber-300 bg-amber-50">
                      Opcional mas recomendado
                    </Badge>
                  )}
                </div>
                <div className="relative">
                  <Input
                    type={showWebhookSecret ? "text" : "password"}
                    placeholder="Ex: d1f6d04575d9f54f2550528fb23c6a4648833b2d1128a6e3ff7395af3c5bfa26"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    className="font-mono text-xs pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent text-muted-foreground hover:text-foreground"
                    onClick={() => setShowWebhookSecret(!showWebhookSecret)}
                  >
                    {showWebhookSecret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Chave secreta de assinatura HMAC gerada pelo Mercado Pago ao cadastrar o Webhook. Ela garante que apenas requisições autênticas enviadas pelo Mercado Pago possam atualizar o status dos pedidos.
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={handleTest} disabled={testing || !accessToken}>
          Testar Conexão
        </Button>
        <Button onClick={handleSave} disabled={saving} className="min-w-[160px]">
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Salvando...
            </>
          ) : (
            "Salvar Configurações"
          )}
        </Button>
      </div>
    </div>
  );
}
