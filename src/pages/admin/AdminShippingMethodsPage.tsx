import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Package, Zap, Truck, MapPin, DollarSign, Gift, GripVertical, Save } from "lucide-react";

const iconMap: Record<string, React.ElementType> = {
  Package, Zap, Truck, MapPin, DollarSign, Gift,
};

interface ShippingMethod {
  id: string;
  title: string;
  description: string;
  icon: string;
  is_enabled: boolean;
  sort_order: number;
  gateway: string;
}

export default function AdminShippingMethodsPage() {
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMethods();
  }, []);

  const fetchMethods = async () => {
    const { data } = await supabase
      .from("shipping_methods")
      .select("*")
      .order("sort_order");
    if (data) setMethods(data as ShippingMethod[]);
    setLoading(false);
  };

  const updateMethod = (id: string, field: keyof ShippingMethod, value: string | boolean | number) => {
    setMethods((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      for (const m of methods) {
        await supabase
          .from("shipping_methods")
          .update({
            title: m.title,
            description: m.description,
            is_enabled: m.is_enabled,
            sort_order: m.sort_order,
            updated_at: new Date().toISOString(),
          })
          .eq("id", m.id);
      }
      toast({ title: "Métodos salvos com sucesso!" });
    } catch {
      toast({ title: "Erro ao salvar", variant: "destructive" });
    }
    setSaving(false);
  };

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Métodos de Entrega</h2>
          <p className="text-sm text-muted-foreground">Configure como os métodos de frete aparecem no checkout</p>
        </div>
        <Button onClick={handleSaveAll} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          {saving ? "Salvando..." : "Salvar Tudo"}
        </Button>
      </div>

      <div className="space-y-4">
        {methods.map((method) => {
          const IconComp = iconMap[method.icon] || Package;
          return (
            <Card key={method.id} className={`transition-all ${method.is_enabled ? "border-primary/30 shadow-sm" : "opacity-70"}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <GripVertical className="h-4 w-4" />
                    </div>
                    <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${method.is_enabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      <IconComp className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{method.title}</CardTitle>
                      <CardDescription className="text-xs">
                        {method.gateway === "melhor_envio" ? "Via Melhor Envio" : "Configuração manual"}
                      </CardDescription>
                    </div>
                  </div>
                  <Switch
                    checked={method.is_enabled}
                    onCheckedChange={(v) => updateMethod(method.id, "is_enabled", v)}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Nome no checkout</label>
                    <Input
                      value={method.title}
                      onChange={(e) => updateMethod(method.id, "title", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Ordem de exibição</label>
                    <Input
                      type="number"
                      value={method.sort_order}
                      onChange={(e) => updateMethod(method.id, "sort_order", parseInt(e.target.value) || 0)}
                      className="w-24"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Descrição no checkout</label>
                  <Textarea
                    value={method.description}
                    onChange={(e) => updateMethod(method.id, "description", e.target.value)}
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
