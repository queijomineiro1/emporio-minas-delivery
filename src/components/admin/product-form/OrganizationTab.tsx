import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Sparkles, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { ProductFormData, ValidationErrors } from "./types";
import { generateProductTags } from "@/services/aiService";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

interface Props {
  form: ProductFormData;
  onChange: (updates: Partial<ProductFormData>) => void;
  errors: ValidationErrors;
}

function FieldError({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="text-xs text-destructive mt-1">{error}</p>;
}

export function OrganizationTab({ form, onChange, errors }: Props) {
  const [categories, setCategories] = useState<any[]>([]);
  const [generatingTags, setGeneratingTags] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    supabase.from("categories").select("*").order("sort_order").then(({ data }) => {
      setCategories(data || []);
    });
  }, []);

  const toggleCategory = (slug: string) => {
    const current = form.categories;
    const updated = current.includes(slug) ? current.filter((c) => c !== slug) : [...current, slug];
    onChange({ categories: updated, category_id: updated[0] || "" });
  };

  const handleGenerateTags = async () => {
    if (!form.name?.trim()) return;
    setGeneratingTags(true);
    const oldTags = form.tags;
    try {
      const generated = await generateProductTags({
        productName: form.name,
        category: form.category_id,
        description: form.description,
      });

      if (generated) {
        onChange({ tags: generated });
        toast({
          title: "Tags geradas com IA!",
          description: generated,
          action: (
            <ToastAction altText="Desfazer" onClick={() => onChange({ tags: oldTags })}>
              Desfazer
            </ToastAction>
          ),
        });
      }
    } catch (err: any) {
      toast({
        title: "Erro ao gerar tags",
        description: err?.message || "Verifique a conexão de IA.",
        variant: "destructive",
      });
    } finally {
      setGeneratingTags(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Categorias <span className="text-destructive">*</span></h3>
        <Separator />
      </div>
      <div className={`border rounded-lg p-3 max-h-48 overflow-y-auto space-y-1 ${errors.categories ? "border-destructive" : "border-border"}`}>
        {categories.map((c: any) => (
          <label key={c.slug} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 rounded px-2 py-1.5 transition-colors">
            <Checkbox checked={form.categories.includes(c.slug)} onCheckedChange={() => toggleCategory(c.slug)} />
            <span className="text-sm">{c.emoji} {c.name}</span>
          </label>
        ))}
        {categories.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma categoria encontrada.</p>}
      </div>
      <FieldError error={errors.categories} />

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Classificação</h3>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Tags</Label>
            <button
              type="button"
              onClick={handleGenerateTags}
              disabled={!form.name?.trim() || generatingTags}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              title={form.name?.trim() ? "Gerar tags com IA" : "Digite o nome do produto primeiro"}
            >
              {generatingTags ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Gerando tags...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" />
                  <span>Gerar tags com IA</span>
                </>
              )}
            </button>
          </div>
          <Input value={form.tags} onChange={(e) => onChange({ tags: e.target.value })} placeholder="artesanal, mineiro, curado..." />
          <p className="text-xs text-muted-foreground">Separe por vírgula</p>
        </div>
        <div className="space-y-2">
          <Label>Marca</Label>
          <Input value={form.brand} onChange={(e) => onChange({ brand: e.target.value })} placeholder="Ex: Fazenda São João" />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Coleção</Label>
          <Input value={form.collection} onChange={(e) => onChange({ collection: e.target.value })} placeholder="Ex: Safra Especial 2025" />
        </div>
        <div className="space-y-2">
          <Label>Ordem de exibição</Label>
          <Input type="number" value={form.display_order} onChange={(e) => onChange({ display_order: e.target.value })} placeholder="0 = padrão" />
        </div>
      </div>

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Produtos relacionados</h3>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Produtos relacionados</Label>
          <Input value={form.related_products} onChange={(e) => onChange({ related_products: e.target.value })} placeholder="slugs separados por vírgula" />
          <p className="text-xs text-muted-foreground">Sugestões de "Veja também"</p>
        </div>
        <div className="space-y-2">
          <Label>Upsell / Complementar</Label>
          <Input value={form.upsell_products} onChange={(e) => onChange({ upsell_products: e.target.value })} placeholder="slugs separados por vírgula" />
          <p className="text-xs text-muted-foreground">Sugestões de "Combine com"</p>
        </div>
      </div>
    </div>
  );
}
