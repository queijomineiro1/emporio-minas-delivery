import { ExternalLink, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { MarketplaceLinksData, MarketplacePlatformData } from "./types";
import { PLATFORMS, PlatformBadge, PLATFORM_BG, PLATFORM_COLORS } from "@/components/admin/marketplace/PlatformConfig";

interface Props {
  data: MarketplaceLinksData;
  onChange: (data: MarketplaceLinksData) => void;
}

export function MarketplacesTab({ data, onChange }: Props) {
  const update = (platform: keyof MarketplaceLinksData, field: keyof MarketplacePlatformData, value: any) => {
    onChange({ ...data, [platform]: { ...data[platform], [field]: value } });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Store className="h-4 w-4" />
        <p className="text-sm">Configure os links de venda externa para cada marketplace.</p>
      </div>

      {PLATFORMS.map((p, idx) => (
        <div key={p.key}>
          {idx > 0 && <Separator className="mb-6" />}
          <div className="space-y-4">
            <PlatformBadge platform={p.key} size={18} />

            <div className="space-y-1.5">
              <Label className="text-sm">{p.label} URL</Label>
              <Input
                placeholder={`https://${p.key === "mercado_livre" ? "mercadolivre" : p.key}.com.br/seu-produto`}
                value={data[p.key].url}
                onChange={(e) => update(p.key, "url", e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id={`show-${p.key}`}
                checked={data[p.key].show_on_product}
                onCheckedChange={(v) => update(p.key, "show_on_product", !!v)}
              />
              <Label htmlFor={`show-${p.key}`} className="text-sm cursor-pointer">
                Mostrar botão {p.label} na página do produto
              </Label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-sm">Tipo de link</Label>
                <Select value={data[p.key].link_type} onValueChange={(v) => update(p.key, "link_type", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Link direto</SelectItem>
                    <SelectItem value="affiliate">Link afiliado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">Código de afiliado <span className="text-muted-foreground">(opcional)</span></Label>
                <Input
                  placeholder="Ex: EMPORIO2026"
                  value={data[p.key].affiliate_code}
                  onChange={(e) => update(p.key, "affiliate_code", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Preview component for the right sidebar — simulates the real product page
export function MarketplacesPreview({ data }: { data: MarketplaceLinksData }) {
  const configured = PLATFORMS.filter((p) => data[p.key].url.trim().length > 0);
  const visible = configured.filter((p) => data[p.key].show_on_product);

  const buttonStyles: Record<string, string> = {
    shopee: "bg-[#EE4D2D]/10 text-[#EE4D2D] border-[#EE4D2D]/30 hover:bg-[#EE4D2D]/20",
    mercado_livre: "bg-[#FFE600]/15 text-[#A68B00] border-[#FFE600]/40 hover:bg-[#FFE600]/25",
    amazon: "bg-[#FF9900]/10 text-[#C77B05] border-[#FF9900]/30 hover:bg-[#FF9900]/20",
    magalu: "bg-[#0086FF]/10 text-[#0068C8] border-[#0086FF]/30 hover:bg-[#0086FF]/20",
  };

  const dotColors: Record<string, string> = {
    shopee: "bg-[#EE4D2D]",
    mercado_livre: "bg-[#FFE600]",
    amazon: "bg-[#FF9900]",
    magalu: "bg-[#0086FF]",
  };

  return (
    <div className="space-y-4">
      {/* Simulated product page section */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Preview — Página do produto
        </h4>
        <Separator />

        {/* Simulated add to cart button */}
        <div className="space-y-3">
          <div className="bg-primary text-primary-foreground rounded-full py-2.5 px-5 text-sm font-semibold text-center flex items-center justify-center gap-2">
            <ExternalLink className="h-4 w-4" />
            Adicionar ao carrinho
          </div>

          {visible.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Comprar também em:</p>
              {visible.map((p) => (
                <a
                  key={p.key}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${buttonStyles[p.key]}`}
                >
                  <span className={`h-2 w-2 rounded-full ${dotColors[p.key]}`} />
                  Comprar na {p.label}
                  {data[p.key].link_type === "affiliate" && (
                    <Badge variant="secondary" className="ml-auto text-[9px] px-1.5 py-0">Afiliado</Badge>
                  )}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-border bg-card/80 p-4 space-y-3">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Resumo</h4>
        <Separator />
        <div className="space-y-1.5 text-xs">
          {PLATFORMS.map((p) => {
            const hasUrl = data[p.key].url.trim().length > 0;
            const showBtn = data[p.key].show_on_product;
            return (
              <div key={p.key} className="flex justify-between items-center">
                <span className="text-muted-foreground">{p.label}</span>
                <span className={`font-medium ${hasUrl ? "text-emerald-600" : "text-amber-500"}`}>
                  {hasUrl ? (showBtn ? "✓ Visível" : "✓ Oculto") : "⚠ Pendente"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
