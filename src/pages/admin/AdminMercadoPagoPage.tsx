import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// Tela SOMENTE de status do Mercado Pago, no modelo do delivery.
// Nenhuma chave, token ou segredo é exibido, editado ou enviado
// por esta tela: a conexão do gateway é feita com a cliente
// (dona da loja), fora do painel. A consulta ao banco lê apenas
// os campos de status (is_configured, environment, webhook_enabled),
// nunca as credenciais.
type GatewayStatus = {
  is_configured: boolean;
  environment: string;
  webhook_enabled: boolean;
};

export default function AdminMercadoPagoPage() {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<GatewayStatus | null>(null);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from("payment_gateway_config")
        .select("is_configured, environment, webhook_enabled")
        .eq("id", "mercado_pago")
        .maybeSingle();
      if (!error && data) {
        setStatus({
          is_configured: Boolean((data as any).is_configured),
          environment: String((data as any).environment || "sandbox"),
          webhook_enabled: Boolean((data as any).webhook_enabled),
        });
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Carregando...</div>;
  }

  const isConfigured = status?.is_configured ?? false;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Mercado Pago</h2>
        <p className="text-sm text-muted-foreground">
          Status da integração de pagamento online do delivery.
        </p>
      </div>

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
                ? `Ambiente: ${status?.environment === "production" ? "Produção" : "Testes (Sandbox)"}`
                : "O pagamento Online fica bloqueado no checkout do delivery até a conexão ser feita."}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Conexão com a cliente
          </CardTitle>
          <CardDescription>
            Webhook: {status?.webhook_enabled ? "ativado" : "desativado"}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            As chaves e os segredos do Mercado Pago <strong>não aparecem
            e não podem ser editados nesta tela</strong>. A conexão é feita
            com a cliente, dona da conta do Mercado Pago da loja, e o
            pagamento Online só é liberado no checkout do delivery depois
            que essa conexão estiver configurada.
          </p>
          <p className="text-muted-foreground">
            No delivery, os pagamentos presenciais continuam funcionando
            sem o Mercado Pago: Dinheiro (com troco) e Cartão na
            maquininha.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
