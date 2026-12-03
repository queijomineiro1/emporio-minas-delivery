import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { ProductFormData, ValidationErrors } from "./types";

interface Props {
  form: ProductFormData;
  onChange: (updates: Partial<ProductFormData>) => void;
  errors: ValidationErrors;
}

function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="text-xs text-destructive mt-1">{error}</p>;
}

export function StockTab({ form, onChange, errors }: Props) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Identificação</h3>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>SKU</Label>
          <Input value={form.sku} onChange={(e) => onChange({ sku: e.target.value })} placeholder="Ex: QJC-001" />
        </div>
        <div className="space-y-2">
          <Label>Unidade de medida</Label>
          <Select value={form.sale_unit === "kg" ? "kg" : "unit"} onValueChange={(v: any) => onChange({ sale_unit: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="unit">Normal (unidade)</SelectItem>
              <SelectItem value="kg">KG</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Vale junto com o campo peso/volume do cadastro (ex.: 620g, 720ml).</p>
        </div>
      </div>

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Gerenciamento de estoque</h3>
        <Separator />
      </div>
      <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
        <Checkbox checked={form.manage_stock} onCheckedChange={(v) => onChange({ manage_stock: !!v })} />
        <div><span className="text-sm font-medium">Gerenciar estoque para este produto</span><p className="text-xs text-muted-foreground">Controlar quantidade automaticamente</p></div>
      </label>

      {form.manage_stock && (
        <div className="space-y-4 pl-4 border-l-2 border-accent/30">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Quantidade em estoque <span className="text-destructive">*</span></Label>
              <Input type="number" value={form.stock} onChange={(e) => onChange({ stock: e.target.value })} placeholder="Ex: 50" className={errors.stock ? "border-destructive" : ""} />
              <FieldError error={errors.stock} />
              <p className="text-xs text-muted-foreground">
                Quantidade -1 (ilimitado) ainda não é suportada pela vitrine,
                que trata zero ou menos como esgotado. Use um número alto ou
                desative o gerenciamento de estoque.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Quantidade mínima de alerta</Label>
              <Input type="number" value={form.low_stock_threshold} onChange={(e) => onChange({ low_stock_threshold: e.target.value })} placeholder="Alerta quando atingir este número" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Status do estoque</Label>
            <Select value={form.stock_status} onValueChange={(v: any) => onChange({ stock_status: v })}>
              <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="in_stock">✅ Em estoque</SelectItem>
                <SelectItem value="low">⚠️ Estoque baixo</SelectItem>
                <SelectItem value="out_of_stock">❌ Esgotado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
            <Checkbox checked={form.allow_backorder} onCheckedChange={(v) => onChange({ allow_backorder: !!v })} />
            <div><span className="text-sm font-medium">Permitir venda sem estoque</span><p className="text-xs text-muted-foreground">Aceitar pedidos sob encomenda</p></div>
          </label>
        </div>
      )}

      {!form.manage_stock && (
        <div className="space-y-2">
          <Label>Status do estoque <span className="text-destructive">*</span></Label>
          <Select value={form.stock_status} onValueChange={(v: any) => onChange({ stock_status: v })}>
            <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="in_stock">✅ Em estoque</SelectItem>
              <SelectItem value="low">⚠️ Estoque baixo</SelectItem>
              <SelectItem value="out_of_stock">❌ Esgotado</SelectItem>
            </SelectContent>
          </Select>
          <FieldError error={errors.stock_status} />
        </div>
      )}
    </div>
  );
}
