import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import type { ProductFormData } from "./types";

interface Props {
  form: ProductFormData;
  onChange: (updates: Partial<ProductFormData>) => void;
}

export function SeoTab({ form, onChange }: Props) {
  const seoTitle = form.seo_title || form.name || "Título do produto";
  const seoDesc = form.meta_description || form.short_description || form.description || "Descrição do produto...";
  const seoSlug = form.slug || form.name?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "") || "slug-do-produto";

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Otimização para buscadores</h3>
        <Separator />
      </div>
      <div className="space-y-2">
        <Label>Título SEO</Label>
        <Input value={form.seo_title} onChange={(e) => onChange({ seo_title: e.target.value })} placeholder={form.name || "Título otimizado para Google..."} />
        <p className="text-xs text-muted-foreground">{(form.seo_title || "").length}/60 caracteres recomendados</p>
      </div>
      <div className="space-y-2">
        <Label>Meta descrição</Label>
        <Textarea value={form.meta_description} onChange={(e) => onChange({ meta_description: e.target.value.slice(0, 160) })} rows={3} maxLength={160} placeholder="Descrição que aparece nos resultados de busca..." />
        <p className={`text-xs ${(form.meta_description || "").length >= 160 ? "text-destructive" : "text-muted-foreground"}`}>{(form.meta_description || "").length}/160 caracteres</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Slug</Label>
          <Input value={form.slug} onChange={(e) => onChange({ slug: e.target.value })} placeholder="slug-do-produto" />
        </div>
        <div className="space-y-2">
          <Label>Palavra-chave foco</Label>
          <Input value={form.focus_keyword} onChange={(e) => onChange({ focus_keyword: e.target.value })} placeholder="queijo artesanal mineiro" />
        </div>
      </div>

      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Preview do snippet</h3>
        <Separator />
      </div>
      <div className="rounded-lg border border-border bg-card p-4 space-y-1 max-w-lg">
        <p className="text-primary text-base font-medium line-clamp-1">{seoTitle} — Empório Queijo Mineiro</p>
        <p className="text-xs text-accent">emporioqueijomineiro.com.br/produto/{seoSlug}</p>
        <p className="text-sm text-muted-foreground line-clamp-2">{seoDesc}</p>
      </div>
    </div>
  );
}
