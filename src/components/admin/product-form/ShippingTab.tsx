import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sparkles, Loader2 } from "lucide-react";
import { useState } from "react";
import type { ProductFormData } from "./types";
import { estimateShippingDimensions } from "@/services/aiService";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

interface Props {
  form: ProductFormData;
  onChange: (updates: Partial<ProductFormData>) => void;
}

export function ShippingTab({ form, onChange }: Props) {
  const [estimating, setEstimating] = useState(false);
  const { toast } = useToast();

  const handleEstimateDimensions = async () => {
    setEstimating(true);
    const prevValues = {
      weight: form.weight,
      length: form.length,
      width: form.width,
      height: form.height,
    };

    try {
      const res = await estimateShippingDimensions({
        productName: form.name,
        description: form.description,
        imageUrl: form.image_url,
      });

      onChange({
        weight: res.weight,
        length: res.length,
        width: res.width,
        height: res.height,
      });

      toast({
        title: "Dimensões estimadas com IA!",
        description: `Peso: ${res.weight}g · Embalagem: ${res.length} × ${res.width} × ${res.height} cm`,
        action: (
          <ToastAction altText="Desfazer" onClick={() => onChange(prevValues)}>
            Desfazer
          </ToastAction>
        ),
      });
    } catch (err: any) {
      toast({
        title: "Erro ao estimar dimensões",
        description: err?.message || "Verifique se a IA está conectada em Configurações.",
        variant: "destructive",
      });
    } finally {
      setEstimating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between pb-1.5">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Dimensões e peso</h3>
          <button
            type="button"
            onClick={handleEstimateDimensions}
            disabled={(!form.name?.trim() && !form.description?.trim() && !form.image_url) || estimating}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            title="Estimar peso e dimensões da embalagem com base na foto e descrição"
          >
            {estimating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Estimando com IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Preencher com IA (foto e descrição)</span>
              </>
            )}
          </button>
        </div>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label>Peso (g)</Label>
          <Input value={form.weight} onChange={(e) => onChange({ weight: e.target.value })} placeholder="Ex: 500" />
        </div>
        <div className="space-y-2">
          <Label>Comprimento (cm)</Label>
          <Input value={form.length} onChange={(e) => onChange({ length: e.target.value })} placeholder="0" />
        </div>
        <div className="space-y-2">
          <Label>Largura (cm)</Label>
          <Input value={form.width} onChange={(e) => onChange({ width: e.target.value })} placeholder="0" />
        </div>
        <div className="space-y-2">
          <Label>Altura (cm)</Label>
          <Input value={form.height} onChange={(e) => onChange({ height: e.target.value })} placeholder="0" />
        </div>
      </div>

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Configuração de frete</h3>
        <Separator />
      </div>
      <div className="space-y-2">
        <Label>Classe de envio / tipo de frete</Label>
        <Select value={form.shipping_class} onValueChange={(v) => onChange({ shipping_class: v })}>
          <SelectTrigger className="max-w-sm"><SelectValue placeholder="Selecione..." /></SelectTrigger>
          <SelectContent>
            <SelectItem value="standard">Padrão</SelectItem>
            <SelectItem value="refrigerated">Refrigerado</SelectItem>
            <SelectItem value="fragile">Frágil</SelectItem>
            <SelectItem value="heavy">Pesado</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <Checkbox checked={form.special_shipping} onCheckedChange={(v) => onChange({ special_shipping: !!v })} />
        <span className="text-sm">Produto com frete especial</span>
      </label>

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Observações internas</h3>
        <Separator />
      </div>
      <div className="space-y-2">
        <Label>Observações logísticas</Label>
        <Textarea value={form.logistics_notes} onChange={(e) => onChange({ logistics_notes: e.target.value })} rows={3} placeholder="Notas internas sobre embalagem, cuidados especiais..." />
      </div>
    </div>
  );
}
