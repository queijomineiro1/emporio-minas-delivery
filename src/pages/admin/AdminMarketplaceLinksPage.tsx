import { useState, useEffect, useMemo } from "react";
import { Search, ExternalLink, Link2, AlertTriangle, Check, Edit2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PLATFORMS, PlatformIcon, PlatformBadge, PLATFORM_BG } from "@/components/admin/marketplace/PlatformConfig";

type PlatformKey = typeof PLATFORMS[number]["key"];

interface PlatformData {
  url: string;
  is_active: boolean;
  show_on_product: boolean;
  affiliate_code: string;
  link_type: "direct" | "affiliate";
}

interface MarketplaceLink {
  id: number;
  product_id: number;
  platform: string;
  url: string;
  is_active: boolean;
  show_on_product: boolean;
  affiliate_code: string;
  link_type: string;
}

interface Product {
  id: number;
  name: string;
  image_url: string | null;
  category_id: string;
}

const emptyPlatform = (): PlatformData => ({
  url: "",
  is_active: true,
  show_on_product: true,
  affiliate_code: "",
  link_type: "direct",
});

export default function AdminMarketplaceLinksPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [links, setLinks] = useState<MarketplaceLink[]>([]);
  const [linkFilter, setLinkFilter] = useState<"all" | "configured" | "pending">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [editLinks, setEditLinks] = useState<Record<PlatformKey, PlatformData>>({
    shopee: emptyPlatform(),
    mercado_livre: emptyPlatform(),
    amazon: emptyPlatform(),
    magalu: emptyPlatform(),
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    const [prodRes, linksRes] = await Promise.all([
      supabase.from("products").select("id, name, image_url, category_id").order("name"),
      supabase.from("marketplace_links").select("*"),
    ]);
    setProducts(prodRes.data || []);
    setLinks((linksRes.data as MarketplaceLink[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const linksByProduct = useMemo(() => {
    const map: Record<number, Record<string, MarketplaceLink>> = {};
    links.forEach((l) => {
      if (!map[l.product_id]) map[l.product_id] = {};
      map[l.product_id][l.platform] = l;
    });
    return map;
  }, [links]);

  const filtered = useMemo(() => {
    let result = products;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (linkFilter === "configured") {
      result = result.filter((p) => {
        const pl = linksByProduct[p.id];
        return pl && Object.values(pl).some((l) => l.url.trim().length > 0);
      });
    } else if (linkFilter === "pending") {
      result = result.filter((p) => {
        const pl = linksByProduct[p.id];
        return !pl || Object.values(pl).every((l) => !l.url.trim());
      });
    }
    return result;
  }, [products, search, linkFilter, linksByProduct]);

  const stats = useMemo(() => {
    const configured = links.filter((l) => l.url.trim().length > 0).length;
    const active = links.filter((l) => l.is_active && l.url.trim().length > 0).length;
    const total = products.length * PLATFORMS.length;
    return { configured, active, pending: total - configured };
  }, [links, products]);

  const openEdit = (product: Product) => {
    const productLinks = linksByProduct[product.id] || {};
    const draft: Record<string, PlatformData> = {};
    PLATFORMS.forEach(({ key }) => {
      const existing = productLinks[key];
      draft[key] = {
        url: existing?.url || "",
        is_active: existing?.is_active ?? true,
        show_on_product: existing?.show_on_product ?? true,
        affiliate_code: existing?.affiliate_code || "",
        link_type: (existing?.link_type as "direct" | "affiliate") || "direct",
      };
    });
    setEditLinks(draft as Record<PlatformKey, PlatformData>);
    setEditProduct(product);
  };

  const updateField = (platform: PlatformKey, field: keyof PlatformData, value: any) => {
    setEditLinks((prev) => ({ ...prev, [platform]: { ...prev[platform], [field]: value } }));
  };

  const handleSave = async () => {
    if (!editProduct) return;
    setSaving(true);

    const upserts = PLATFORMS.map(({ key }) => ({
      product_id: editProduct.id,
      platform: key,
      url: editLinks[key].url.trim(),
      is_active: editLinks[key].is_active,
      show_on_product: editLinks[key].show_on_product,
      affiliate_code: editLinks[key].affiliate_code.trim(),
      link_type: editLinks[key].link_type,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("marketplace_links")
      .upsert(upserts, { onConflict: "product_id,platform" });

    setSaving(false);

    if (error) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
      return;
    }

    toast({ title: "Configurações salvas com sucesso!" });
    setEditProduct(null);
    fetchData();
  };

  const getLinkStatus = (productId: number, platform: string) => {
    const link = linksByProduct[productId]?.[platform];
    if (!link || !link.url.trim()) return "missing";
    if (!link.is_active) return "inactive";
    return "active";
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold">Links de Produtos</h2>
        <p className="text-sm text-muted-foreground">Gerencie os links de venda de cada produto nos marketplaces externos</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Link2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.configured}</p>
                <p className="text-xs text-muted-foreground">Links configurados</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <Check className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-xs text-muted-foreground">Links ativos</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">Pendentes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-lg">Produtos &amp; Marketplaces</CardTitle>
            <div className="flex gap-2">
              <div className="relative w-52">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar produto..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9"
                />
              </div>
              <Select value={linkFilter} onValueChange={(v) => setLinkFilter(v as any)}>
                <SelectTrigger className="w-40 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="configured">Com links</SelectItem>
                  <SelectItem value="pending">Sem links</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Nenhum produto encontrado.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[200px]">Produto</TableHead>
                    {PLATFORMS.map((p) => (
                      <TableHead key={p.key} className="text-center min-w-[130px]">
                        <span className="inline-flex items-center gap-1.5">
                          <PlatformIcon platform={p.key} size={14} />
                          {p.label}
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="text-center w-[80px]">Status</TableHead>
                    <TableHead className="text-center w-[80px]">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((product) => {
                    const configuredCount = PLATFORMS.filter(
                      (p) => getLinkStatus(product.id, p.key) === "active"
                    ).length;

                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {product.image_url ? (
                              <img src={product.image_url} alt="" className="h-8 w-8 rounded object-cover" />
                            ) : (
                              <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">—</div>
                            )}
                            <span className="font-medium text-sm">{product.name}</span>
                          </div>
                        </TableCell>
                        {PLATFORMS.map((p) => {
                          const status = getLinkStatus(product.id, p.key);
                          return (
                            <TableCell key={p.key} className="text-center">
                              {status === "active" ? (
                                <Badge variant="outline" className="gap-1 text-emerald-700 border-emerald-200 bg-emerald-50">
                                  <ExternalLink className="h-3 w-3" />
                                  configurado
                                </Badge>
                              ) : status === "inactive" ? (
                                <Badge variant="outline" className="gap-1 text-muted-foreground border-border">
                                  <ExternalLink className="h-3 w-3" />
                                  inativo
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="gap-1 text-amber-600 border-amber-200 bg-amber-50">
                                  <AlertTriangle className="h-3 w-3" />
                                  pendente
                                </Badge>
                              )}
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-center">
                          <span className="text-xs font-medium text-muted-foreground">
                            {configuredCount}/{PLATFORMS.length}
                          </span>
                        </TableCell>
                        <TableCell className="text-center">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(product)} className="gap-1">
                            <Edit2 className="h-3.5 w-3.5" />
                            Editar
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={(open) => !open && setEditProduct(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl">
              Configurar Marketplaces do Produto
            </DialogTitle>
            <p className="text-sm text-muted-foreground pt-1">{editProduct?.name}</p>
          </DialogHeader>

          <div className="space-y-6 pt-2">
            {PLATFORMS.map((p, idx) => (
              <div key={p.key}>
                {idx > 0 && <Separator className="mb-6" />}
                <div className="space-y-4">
                   {/* Platform header */}
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={p.key} size={18} />
                  </div>

                  {/* URL */}
                  <div className="space-y-1.5">
                    <Label className="text-sm font-medium">{p.label} URL</Label>
                    <Input
                      placeholder={`https://${p.key === "mercado_livre" ? "mercadolivre" : p.key}.com.br/seu-produto`}
                      value={editLinks[p.key].url}
                      onChange={(e) => updateField(p.key, "url", e.target.value)}
                    />
                  </div>

                  {/* Show on product checkbox */}
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={`show-${p.key}`}
                      checked={editLinks[p.key].show_on_product}
                      onCheckedChange={(v) => updateField(p.key, "show_on_product", !!v)}
                    />
                    <Label htmlFor={`show-${p.key}`} className="text-sm cursor-pointer">
                      Mostrar botão {p.label} na página do produto
                    </Label>
                  </div>

                  {/* Link type + Affiliate code */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm">Tipo de link</Label>
                      <Select
                        value={editLinks[p.key].link_type}
                        onValueChange={(v) => updateField(p.key, "link_type", v)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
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
                        value={editLinks[p.key].affiliate_code}
                        onChange={(e) => updateField(p.key, "affiliate_code", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-6">
            <Button variant="outline" onClick={() => setEditProduct(null)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : "Salvar configurações"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
