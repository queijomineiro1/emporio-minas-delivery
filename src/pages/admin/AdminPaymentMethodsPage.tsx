import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { CreditCard, QrCode, Banknote, Receipt, Pencil, GripVertical, Info } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type PaymentMethod = {
  id: string;
  title: string;
  description: string;
  icon: string;
  is_enabled: boolean;
  sort_order: number;
  gateway: string;
};

const iconMap: Record<string, React.ElementType> = {
  "qr-code": QrCode,
  "credit-card": CreditCard,
  "banknote": Banknote,
  "receipt": Receipt,
};

function getIcon(iconName: string) {
  return iconMap[iconName] || CreditCard;
}

export default function AdminPaymentMethodsPage() {
  const { toast } = useToast();
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [editMethod, setEditMethod] = useState<PaymentMethod | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchMethods = async () => {
    const { data, error } = await supabase
      .from("payment_methods")
      .select("*")
      .order("sort_order");
    if (!error && data) setMethods(data as PaymentMethod[]);
    setLoading(false);
  };

  useEffect(() => { fetchMethods(); }, []);

  const handleToggle = async (method: PaymentMethod) => {
    const newEnabled = !method.is_enabled;
    const { error } = await supabase
      .from("payment_methods")
      .update({ is_enabled: newEnabled, updated_at: new Date().toISOString() })
      .eq("id", method.id);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    setMethods((prev) => prev.map((m) => m.id === method.id ? { ...m, is_enabled: newEnabled } : m));
    toast({ title: newEnabled ? "Método ativado" : "Método desativado" });
  };

  const openEdit = (method: PaymentMethod) => {
    setEditMethod(method);
    setEditTitle(method.title);
    setEditDescription(method.description);
  };

  const handleSave = async () => {
    if (!editMethod) return;
    setSaving(true);
    const { error } = await supabase
      .from("payment_methods")
      .update({ title: editTitle, description: editDescription, updated_at: new Date().toISOString() })
      .eq("id", editMethod.id);
    setSaving(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
      return;
    }
    setMethods((prev) =>
      prev.map((m) => m.id === editMethod.id ? { ...m, title: editTitle, description: editDescription } : m)
    );
    setEditMethod(null);
    toast({ title: "Método atualizado!" });
  };

  const moveMethod = async (index: number, direction: "up" | "down") => {
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= methods.length) return;

    const updated = [...methods];
    [updated[index], updated[swapIndex]] = [updated[swapIndex], updated[index]];
    const withOrder = updated.map((m, i) => ({ ...m, sort_order: i + 1 }));
    setMethods(withOrder);

    // Persist both
    await Promise.all(
      withOrder.map((m) =>
        supabase.from("payment_methods").update({ sort_order: m.sort_order, updated_at: new Date().toISOString() }).eq("id", m.id)
      )
    );
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Métodos de Pagamento</h2>
        <p className="text-sm text-muted-foreground">
          Configure quais formas de pagamento estarão disponíveis no checkout e como serão exibidas.
        </p>
      </div>

      <Card className="border-border/50 bg-accent/5">
        <CardContent className="p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-accent mt-0.5 shrink-0" />
          <p className="text-sm text-muted-foreground">
            Todos os métodos são processados via <strong>Mercado Pago</strong>. Configure as credenciais em{" "}
            <span className="font-medium text-foreground">Pagamentos → Mercado Pago</span> para que os métodos funcionem no checkout.
          </p>
        </CardContent>
      </Card>

      {/* Header labels */}
      <div className="hidden md:grid grid-cols-[40px_1fr_200px_100px_80px_60px] gap-4 px-4 text-xs font-medium text-muted-foreground uppercase tracking-wider">
        <span />
        <span>Método</span>
        <span>Descrição no Checkout</span>
        <span className="text-center">Gateway</span>
        <span className="text-center">Status</span>
        <span className="text-center">Ações</span>
      </div>

      <div className="space-y-3">
        {methods.map((method, index) => {
          const IconComp = getIcon(method.icon);
          return (
            <Card key={method.id} className={`transition-colors ${method.is_enabled ? "" : "opacity-60"}`}>
              <CardContent className="p-4">
                {/* Desktop */}
                <div className="hidden md:grid grid-cols-[40px_1fr_200px_100px_80px_60px] gap-4 items-center">
                  <div className="flex flex-col items-center gap-1">
                    <button
                      onClick={() => moveMethod(index, "up")}
                      disabled={index === 0}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => moveMethod(index, "down")}
                      disabled={index === methods.length - 1}
                      className="text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                    >
                      ▼
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <IconComp className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <span className="font-medium text-sm">{method.title}</span>
                      <p className="text-xs text-muted-foreground truncate max-w-[240px]">{method.description}</p>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2">{method.description}</p>

                  <div className="text-center">
                    <Badge variant="outline" className="text-xs">Mercado Pago</Badge>
                  </div>

                  <div className="flex justify-center">
                    <Switch checked={method.is_enabled} onCheckedChange={() => handleToggle(method)} />
                  </div>

                  <div className="flex justify-center">
                    <Button variant="ghost" size="icon" onClick={() => openEdit(method)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Mobile */}
                <div className="md:hidden space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      <IconComp className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{method.title}</span>
                        <Badge variant="outline" className="text-xs">Mercado Pago</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{method.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button onClick={() => moveMethod(index, "up")} disabled={index === 0} className="text-xs text-muted-foreground disabled:opacity-30">▲</button>
                      <button onClick={() => moveMethod(index, "down")} disabled={index === methods.length - 1} className="text-xs text-muted-foreground disabled:opacity-30">▼</button>
                      <span className="text-xs text-muted-foreground">Ordem: {method.sort_order}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch checked={method.is_enabled} onCheckedChange={() => handleToggle(method)} />
                      <Button variant="ghost" size="icon" onClick={() => openEdit(method)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Preview section */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <h3 className="text-sm font-semibold">Preview no Checkout</h3>
          <p className="text-xs text-muted-foreground mb-3">Como os métodos ativos aparecerão para o cliente:</p>
          <div className="space-y-2 max-w-md">
            {methods.filter((m) => m.is_enabled).length === 0 && (
              <p className="text-sm text-muted-foreground italic">Nenhum método ativo.</p>
            )}
            {methods.filter((m) => m.is_enabled).map((method) => {
              const IconComp = getIcon(method.icon);
              return (
                <div key={method.id} className="flex items-center gap-3 p-3 border rounded-lg bg-background">
                  <IconComp className="h-5 w-5 text-muted-foreground shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{method.title}</p>
                    <p className="text-xs text-muted-foreground">{method.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <Dialog open={!!editMethod} onOpenChange={(open) => !open && setEditMethod(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Método de Pagamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Título exibido no checkout</Label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Ex: Pix" />
            </div>
            <div className="space-y-2">
              <Label>Descrição exibida no checkout</Label>
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Ex: Pague com Pix e receba a confirmação rapidamente"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">{editDescription.length}/120 caracteres</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMethod(null)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving || !editTitle.trim()}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
