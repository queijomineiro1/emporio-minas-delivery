import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Gift, MapPin, Weight, Ban, Clock, Save, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type ShippingRule = {
  id: string;
  rule_type: string;
  title: string;
  description: string;
  is_enabled: boolean;
  config: Record<string, any>;
  sort_order: number;
};

const ruleIcons: Record<string, { icon: React.ElementType; color: string; bg: string }> = {
  free_above: { icon: Gift, color: "text-green-700", bg: "bg-green-100" },
  free_cep: { icon: MapPin, color: "text-blue-700", bg: "bg-blue-100" },
  fixed_region: { icon: Weight, color: "text-amber-700", bg: "bg-amber-100" },
  block_region: { icon: Ban, color: "text-red-700", bg: "bg-red-100" },
  handling_days: { icon: Clock, color: "text-purple-700", bg: "bg-purple-100" },
};

export default function AdminShippingRulesPage() {
  const { toast } = useToast();
  const [rules, setRules] = useState<ShippingRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    const { data } = await supabase
      .from("shipping_rules")
      .select("*")
      .order("sort_order");
    if (data) setRules(data as unknown as ShippingRule[]);
    setLoading(false);
  };

  const updateRule = (id: string, updates: Partial<ShippingRule>) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const updateConfig = (id: string, key: string, value: any) => {
    setRules((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, config: { ...r.config, [key]: value } } : r
      )
    );
  };

  const saveRule = async (rule: ShippingRule) => {
    setSaving(rule.id);
    const { error } = await supabase
      .from("shipping_rules")
      .update({
        is_enabled: rule.is_enabled,
        config: rule.config as any,
        updated_at: new Date().toISOString(),
      })
      .eq("id", rule.id);

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Regra salva com sucesso!" });
    }
    setSaving(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold">Faixas e Regras de Frete</h2>
        <p className="text-sm text-muted-foreground">
          Configure regras especiais de frete para a loja. As regras são aplicadas automaticamente no checkout.
        </p>
      </div>

      <div className="space-y-4">
        {rules.map((rule) => {
          const visual = ruleIcons[rule.id] || ruleIcons.handling_days;
          const IconComp = visual.icon;

          return (
            <Card key={rule.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-lg ${visual.bg} ${visual.color} flex items-center justify-center`}>
                      <IconComp className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{rule.title}</CardTitle>
                      <CardDescription>{rule.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={rule.is_enabled ? "default" : "secondary"}>
                      {rule.is_enabled ? "Ativo" : "Inativo"}
                    </Badge>
                    <Switch
                      checked={rule.is_enabled}
                      onCheckedChange={(checked) => updateRule(rule.id, { is_enabled: checked })}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Separator />

                {/* Free shipping threshold */}
                {rule.id === "free_above" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Valor mínimo do pedido (R$)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={rule.config.min_value ?? 150}
                        onChange={(e) => updateConfig(rule.id, "min_value", parseFloat(e.target.value) || 0)}
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Pedidos acima deste valor recebem frete grátis automaticamente.
                      </p>
                    </div>
                  </div>
                )}

                {/* Free shipping by CEP */}
                {rule.id === "free_cep" && (
                  <div>
                    <Label className="text-xs">Faixas de CEP com frete grátis (uma por linha, formato: 30000000-39999999)</Label>
                    <Textarea
                      value={(rule.config.cep_ranges || []).join("\n")}
                      onChange={(e) =>
                        updateConfig(rule.id, "cep_ranges", e.target.value.split("\n").filter(Boolean))
                      }
                      placeholder="30000000-39999999&#10;01000000-05999999"
                      rows={4}
                      className="mt-1 font-mono text-xs"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Formato: CEP_INICIO-CEP_FIM. Clientes com CEP nessas faixas terão frete grátis.
                    </p>
                  </div>
                )}

                {/* Fixed by region */}
                {rule.id === "fixed_region" && (
                  <div>
                    <Label className="text-xs">Configuração por estado (JSON: UF → valor)</Label>
                    <Textarea
                      value={JSON.stringify(rule.config.regions || {}, null, 2)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          updateConfig(rule.id, "regions", parsed);
                        } catch { /* ignore invalid JSON while typing */ }
                      }}
                      placeholder='{"MG": 15.90, "SP": 25.00, "RJ": 28.00}'
                      rows={4}
                      className="mt-1 font-mono text-xs"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Defina valores fixos de frete por estado. Ex: {`{"MG": 15.90, "SP": 25.00}`}
                    </p>
                  </div>
                )}

                {/* Block region */}
                {rule.id === "block_region" && (
                  <div className="space-y-3">
                    <div>
                      <Label className="text-xs">Estados bloqueados (separados por vírgula)</Label>
                      <Input
                        value={(rule.config.blocked_states || []).join(", ")}
                        onChange={(e) =>
                          updateConfig(
                            rule.id,
                            "blocked_states",
                            e.target.value.split(",").map((s: string) => s.trim().toUpperCase()).filter(Boolean)
                          )
                        }
                        placeholder="AC, AM, RR, AP"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Faixas de CEP bloqueadas (uma por linha)</Label>
                      <Textarea
                        value={(rule.config.blocked_cep_ranges || []).join("\n")}
                        onChange={(e) =>
                          updateConfig(rule.id, "blocked_cep_ranges", e.target.value.split("\n").filter(Boolean))
                        }
                        placeholder="69000000-69999999"
                        rows={3}
                        className="mt-1 font-mono text-xs"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Clientes dessas regiões verão a mensagem "Envio não disponível para sua região".
                    </p>
                  </div>
                )}

                {/* Handling time */}
                {rule.id === "handling_days" && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Dias adicionais de separação</Label>
                      <Input
                        type="number"
                        min="0"
                        max="30"
                        value={rule.config.extra_days ?? 2}
                        onChange={(e) => updateConfig(rule.id, "extra_days", parseInt(e.target.value) || 0)}
                        className="mt-1"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Esse prazo será somado ao prazo da transportadora. Ex: 2 dias de separação + 5 dias PAC = 7 dias úteis.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <Button
                    size="sm"
                    onClick={() => saveRule(rule)}
                    disabled={saving === rule.id}
                  >
                    {saving === rule.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                    ) : (
                      <Save className="h-3.5 w-3.5 mr-1" />
                    )}
                    Salvar
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
