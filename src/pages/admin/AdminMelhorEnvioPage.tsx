import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { Save, Wifi, WifiOff, TestTube, Info, Eye, EyeOff } from "lucide-react";

interface ShippingGatewayConfig {
  id: string;
  client_id: string;
  client_secret: string;
  access_token: string;
  refresh_token: string;
  environment: string;
  origin_zip_code: string;
  sender_name: string;
  sender_phone: string;
  is_configured: boolean;
}

export default function AdminMelhorEnvioPage() {
  const [config, setConfig] = useState<ShippingGatewayConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    const { data } = await supabase
      .from("shipping_gateway_config")
      .select("*")
      .eq("id", "melhor_envio")
      .single();
    if (data) setConfig(data as ShippingGatewayConfig);
    setLoading(false);
  };

  const updateField = (field: keyof ShippingGatewayConfig, value: string) => {
    if (!config) return;
    setConfig({ ...config, [field]: value });
  };

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    const { error } = await supabase
      .from("shipping_gateway_config")
      .update({
        client_id: config.client_id,
        client_secret: config.client_secret,
        environment: config.environment,
        origin_zip_code: config.origin_zip_code,
        sender_name: config.sender_name,
        sender_phone: config.sender_phone,
        is_configured: !!(config.client_id && config.client_secret && config.origin_zip_code),
        updated_at: new Date().toISOString(),
      })
      .eq("id", "melhor_envio");

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Configurações salvas!" });
      fetchConfig();
    }
    setSaving(false);
  };

  const handleTest = async () => {
    if (!config?.client_id || !config?.client_secret) {
      toast({ title: "Preencha Client ID e Client Secret", variant: "destructive" });
      return;
    }
    if (!config?.origin_zip_code) {
      toast({ title: "Preencha o CEP de origem", variant: "destructive" });
      return;
    }
    setTesting(true);
    try {
      const { data, error } = await supabase.functions.invoke("melhor-envio-auth", {
        body: { action: "test" },
      });
      if (error) throw error;
      if (data?.success) {
        toast({ title: "Conexão OK", description: "Autenticação com Melhor Envio realizada com sucesso." });
      } else {
        toast({ title: "Erro na conexão", description: data?.error || "Verifique suas credenciais.", variant: "destructive" });
      }
    } catch (err: any) {
      toast({ title: "Erro ao testar", description: err.message || "Tente novamente.", variant: "destructive" });
    }
    setTesting(false);
  };

  if (loading || !config) return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando...</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Melhor Envio</h2>
          <p className="text-sm text-muted-foreground">Configure a integração para cálculo de frete em tempo real</p>
        </div>
        <Badge variant={config.is_configured ? "default" : "secondary"} className="gap-1">
          {config.is_configured ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {config.is_configured ? "Conectado" : "Não configurado"}
        </Badge>
      </div>

      {/* Info card */}
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="flex gap-3 py-4">
          <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Como funciona a integração</p>
            <p>Cadastre o Client ID e Client Secret do aplicativo criado no Melhor Envio. Os tokens de acesso são obtidos automaticamente pelo backend e não precisam ser preenchidos manualmente.</p>
          </div>
        </CardContent>
      </Card>

      {/* Credentials */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Credenciais da API</CardTitle>
              <CardDescription>Obtenha em melhorenvio.com.br → Configurações → Aplicativos</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setShowSecrets(!showSecrets)}>
              {showSecrets ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Client ID *</label>
              <Input
                type={showSecrets ? "text" : "password"}
                value={config.client_id}
                onChange={(e) => updateField("client_id", e.target.value)}
                placeholder="Seu Client ID"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Client Secret *</label>
              <Input
                type={showSecrets ? "text" : "password"}
                value={config.client_secret}
                onChange={(e) => updateField("client_secret", e.target.value)}
                placeholder="Seu Client Secret"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Ambiente</label>
            <Select value={config.environment} onValueChange={(v) => updateField("environment", v)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sandbox">Sandbox</SelectItem>
                <SelectItem value="production">Produção</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Os tokens de acesso são obtidos e renovados automaticamente pelo servidor.</p>
        </CardContent>
      </Card>

      {/* Sender info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dados do Remetente</CardTitle>
          <CardDescription>Informações da loja usadas no cálculo e etiqueta de envio</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">CEP de Origem *</label>
              <Input
                value={config.origin_zip_code}
                onChange={(e) => updateField("origin_zip_code", e.target.value)}
                placeholder="00000-000"
                maxLength={9}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Nome do Remetente</label>
              <Input
                value={config.sender_name}
                onChange={(e) => updateField("sender_name", e.target.value)}
                placeholder="Empório Queijo Mineiro"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Telefone</label>
              <Input
                value={config.sender_phone}
                onChange={(e) => updateField("sender_phone", e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button onClick={handleSave} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Salvando..." : "Salvar Configurações"}
        </Button>
        <Button variant="outline" onClick={handleTest} disabled={testing}>
          <TestTube className="h-4 w-4 mr-2" />
          {testing ? "Testando..." : "Testar Conexão"}
        </Button>
      </div>
    </div>
  );
}
