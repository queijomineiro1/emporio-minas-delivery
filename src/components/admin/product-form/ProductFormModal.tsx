import { useState, useEffect } from "react";
import { Plus, Save, FileText, AlertCircle, Sparkles, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { GeneralTab } from "./GeneralTab";
import { StockTab } from "./StockTab";
import { ShippingTab } from "./ShippingTab";
import { ImagesTab } from "./ImagesTab";
import { OrganizationTab } from "./OrganizationTab";
import { SeoTab } from "./SeoTab";
import { ProductPageTab } from "./ProductPageTab";
import { ProductPagePreview } from "./ProductPagePreview";
import { MarketplacesTab, MarketplacesPreview } from "./MarketplacesTab";
import { type ProductFormData, type ValidationErrors, type MarketplaceLinksData, defaultFormData, defaultMarketplaceLinks, validateForPublish } from "./types";
import type { PageContent } from "./page-content-types";
import { supabase } from "@/integrations/supabase/client";
import { improveProductName } from "@/services/aiService";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

interface Props {
  onSave: (form: ProductFormData, status: "draft" | "published") => Promise<void>;
  trigger?: React.ReactNode;
  initialData?: Partial<ProductFormData>;
  isEdit?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ProductFormModal({ onSave, trigger, initialData, isEdit, open: controlledOpen, onOpenChange }: Props) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  const { toast } = useToast();
  const [form, setForm] = useState<ProductFormData>({ ...defaultFormData, ...initialData });
  const [saving, setSaving] = useState(false);
  const [improvingName, setImprovingName] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [activeTab, setActiveTab] = useState("general");
  const [allProducts, setAllProducts] = useState<{ slug: string; name: string; image_url: string }[]>([]);

  // Load all products for harmonization/recommendations selectors
  useEffect(() => {
    supabase
      .from("products")
      .select("slug, name, image_url")
      .order("name")
      .then(({ data }) => {
        if (data) setAllProducts(data as any);
      });
  }, []);

  // Sync initialData when it changes (edit mode)
  useState(() => {
    if (initialData) setForm({ ...defaultFormData, ...initialData });
  });

  const update = (updates: Partial<ProductFormData>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    if (Object.keys(errors).length > 0) {
      const newErrors = { ...errors };
      Object.keys(updates).forEach((k) => delete newErrors[k as keyof ValidationErrors]);
      setErrors(newErrors);
    }
  };

  const handleImproveName = async () => {
    if (!form.name?.trim()) return;
    setImprovingName(true);
    const oldName = form.name;
    const oldSlug = form.slug;
    try {
      const improved = await improveProductName(form.name);
      if (improved) {
        const newSlug = improved.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
        update({ name: improved, slug: newSlug });
        toast({
          title: "Nome aprimorado com IA!",
          description: `Novo nome: "${improved}"`,
          action: (
            <ToastAction altText="Desfazer" onClick={() => update({ name: oldName, slug: oldSlug })}>
              Desfazer
            </ToastAction>
          ),
        });
      }
    } catch (err: any) {
      toast({
        title: "Erro ao aprimorar nome",
        description: err?.message || "Verifique se a chave de IA está configurada em Configurações > Conexão com IA.",
        variant: "destructive",
      });
    } finally {
      setImprovingName(false);
    }
  };

  const updatePageContent = (pageContent: PageContent) => {
    setForm((prev) => ({ ...prev, page_content: pageContent }));
  };

  const handleSave = async (status: "draft" | "published") => {
    if (status === "published") {
      const validationErrors = validateForPublish(form);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        if (validationErrors.name || validationErrors.price) setActiveTab("general");
        else if (validationErrors.categories) setActiveTab("organization");
        else if (validationErrors.image_url) setActiveTab("images");
        else if (validationErrors.stock || validationErrors.stock_status) setActiveTab("stock");
        return;
      }
    }
    setSaving(true);
    try {
      await onSave(form, status);
      // Save marketplace links after product is saved
      const slug = form.slug || form.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      await saveMarketplaceLinks(slug);
      if (!isEdit) setForm({ ...defaultFormData });
      setErrors({});
      setOpen(false);
    } catch {
      // error handled by parent
    } finally {
      setSaving(false);
    }
  };

  const errorCount = Object.keys(errors).length;
  const isPageTab = activeTab === "product-page";
  const isMarketplacesTab = activeTab === "marketplaces";
  const hasTwoColPreview = isPageTab || isMarketplacesTab;

  const loadMarketplaceLinks = async (productSlug: string) => {
    // Find product id from slug via initialData or allProducts
    const { data: prod } = await supabase.from("products").select("id").eq("slug", productSlug).single();
    if (!prod) return;
    const { data: links } = await supabase.from("marketplace_links").select("*").eq("product_id", prod.id);
    if (!links || links.length === 0) return;
    const ml = { ...defaultMarketplaceLinks };
    links.forEach((l: any) => {
      const key = l.platform as keyof MarketplaceLinksData;
      if (ml[key]) {
        ml[key] = {
          url: l.url || "",
          show_on_product: l.show_on_product ?? true,
          affiliate_code: l.affiliate_code || "",
          link_type: l.link_type || "direct",
        };
      }
    });
    setForm((prev) => ({ ...prev, marketplace_links: ml }));
  };

  const saveMarketplaceLinks = async (productSlug: string) => {
    const { data: prod } = await supabase.from("products").select("id").eq("slug", productSlug).single();
    if (!prod) return;
    const PLATFORM_KEYS: (keyof MarketplaceLinksData)[] = ["shopee", "mercado_livre", "amazon", "magalu"];
    const upserts = PLATFORM_KEYS.map((key) => ({
      product_id: prod.id,
      platform: key,
      url: form.marketplace_links[key].url.trim(),
      is_active: form.marketplace_links[key].url.trim().length > 0,
      show_on_product: form.marketplace_links[key].show_on_product,
      affiliate_code: form.marketplace_links[key].affiliate_code.trim(),
      link_type: form.marketplace_links[key].link_type,
      updated_at: new Date().toISOString(),
    }));
    await supabase.from("marketplace_links").upsert(upserts, { onConflict: "product_id,platform" });
  };

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (v && initialData) {
      setForm({ ...defaultFormData, ...initialData });
      if (initialData.slug) loadMarketplaceLinks(initialData.slug);
    } else if (v && !isEdit) {
      setForm({ ...defaultFormData });
    }
    if (!v) { setErrors({}); setActiveTab("general"); }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!controlledOpen && (
        <DialogTrigger asChild>
          {trigger || <Button><Plus className="h-4 w-4 mr-2" />Adicionar produto</Button>}
        </DialogTrigger>
      )}
      <DialogContent className="max-w-[1280px] w-[97vw] max-h-[94vh] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-lg font-serif">{isEdit ? "Editar Produto" : "Novo Produto"}</DialogTitle>
            {errorCount > 0 && (
              <div className="flex items-center gap-1.5 text-destructive text-xs font-medium">
                <AlertCircle className="h-3.5 w-3.5" />
                {errorCount} campo{errorCount > 1 ? "s" : ""} obrigatório{errorCount > 1 ? "s" : ""} faltando
              </div>
            )}
          </div>
        </DialogHeader>

        <div className={`grid overflow-hidden ${hasTwoColPreview ? "lg:grid-cols-2" : "lg:grid-cols-[1fr_320px]"}`}>
          {/* Main form */}
          <div className="overflow-y-auto max-h-[calc(94vh-140px)]">
            {/* Top fields */}
            <div className="px-6 pt-5 pb-4 space-y-4 border-b border-border bg-muted/10">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Nome do produto <span className="text-destructive">*</span></Label>
                    <button
                      type="button"
                      onClick={handleImproveName}
                      disabled={!form.name.trim() || improvingName}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                      title={form.name.trim() ? "Aprimorar nome com IA" : "Digite algo antes de usar a IA"}
                    >
                      {improvingName ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Melhorando...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3" />
                          <span>Melhorar com IA</span>
                        </>
                      )}
                    </button>
                  </div>
                  <Input value={form.name} onChange={(e) => {
                    const name = e.target.value;
                    const slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
                    update({ name, slug });
                  }} placeholder="Queijo Canastra Artesanal Curado..." className={`font-medium ${errors.name ? "border-destructive" : ""}`} />
                  {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Slug (URL amigável)</Label>
                  <Input value={form.slug} onChange={(e) => update({ slug: e.target.value })} placeholder="queijo-canastra-artesanal" />
                  <p className="text-xs text-muted-foreground">Gerado ao digitar o nome · editável</p>
                </div>
                <div className="space-y-2">
                  <Label>SKU</Label>
                  <Input value={form.sku} onChange={(e) => update({ sku: e.target.value })} placeholder="QJC-001" />
                  <p className="text-xs text-muted-foreground">Código interno do produto</p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-6 py-5">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
                <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-transparent p-0 border-b border-border rounded-none pb-2">
                  <TabsTrigger value="general" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">
                    Geral {(errors.price || errors.name) && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-destructive inline-block" />}
                  </TabsTrigger>
                  <TabsTrigger value="stock" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">
                    Estoque {(errors.stock || errors.stock_status) && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-destructive inline-block" />}
                  </TabsTrigger>
                  <TabsTrigger value="shipping" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">Entrega</TabsTrigger>
                  <TabsTrigger value="images" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">
                    Imagens {errors.image_url && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-destructive inline-block" />}
                  </TabsTrigger>
                  <TabsTrigger value="organization" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">
                    Organização {errors.categories && <span className="ml-1 h-1.5 w-1.5 rounded-full bg-destructive inline-block" />}
                  </TabsTrigger>
                  <TabsTrigger value="seo" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">SEO</TabsTrigger>
                  <TabsTrigger value="product-page" className="data-[state=active]:bg-secondary/15 data-[state=active]:text-secondary data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3 font-semibold">
                    📄 Página do Produto
                  </TabsTrigger>
                  <TabsTrigger value="marketplaces" className="data-[state=active]:bg-accent/10 data-[state=active]:text-accent data-[state=active]:shadow-none rounded-md text-xs sm:text-sm px-2.5 sm:px-3">
                    🏪 Marketplaces
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="general"><GeneralTab form={form} onChange={update} errors={errors} /></TabsContent>
                <TabsContent value="stock"><StockTab form={form} onChange={update} errors={errors} /></TabsContent>
                <TabsContent value="shipping"><ShippingTab form={form} onChange={update} /></TabsContent>
                <TabsContent value="images"><ImagesTab form={form} onChange={update} errors={errors} /></TabsContent>
                <TabsContent value="organization"><OrganizationTab form={form} onChange={update} errors={errors} /></TabsContent>
                <TabsContent value="seo"><SeoTab form={form} onChange={update} /></TabsContent>
                <TabsContent value="product-page">
                  <ProductPageTab
                    pageContent={form.page_content}
                    onChange={updatePageContent}
                    allProducts={allProducts}
                    productName={form.name}
                    category={form.category_id}
                    description={form.description}
                  />
                </TabsContent>
                <TabsContent value="marketplaces">
                  <MarketplacesTab
                    data={form.marketplace_links}
                    onChange={(ml) => setForm((prev) => ({ ...prev, marketplace_links: ml }))}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>

          {/* Preview sidebar */}
          <div className="hidden lg:flex flex-col border-l border-border overflow-y-auto max-h-[calc(94vh-140px)]" style={{ background: "linear-gradient(135deg, hsl(var(--muted)/0.3), hsl(var(--card)))" }}>
            <div className="p-4 border-b border-border">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {isPageTab ? "Preview da página" : isMarketplacesTab ? "Preview dos marketplaces" : "Preview do produto"}
              </h3>
            </div>
            <div className="p-4 flex-1 overflow-y-auto">
              {isMarketplacesTab ? (
                <MarketplacesPreview data={form.marketplace_links} />
              ) : isPageTab ? (
                <ProductPagePreview
                  pc={form.page_content}
                  productName={form.name}
                  allProducts={allProducts}
                  formData={form}
                />
              ) : (
                <div className="sticky top-0 space-y-4">
                  {/* Product card preview */}
                  <div className="rounded-2xl border border-border bg-card shadow-md overflow-hidden">
                    <div className="relative">
                      {form.image_url ? (
                        <img src={form.image_url} alt="" className="w-full aspect-square object-cover" />
                      ) : (
                        <div className="w-full aspect-[4/3] bg-muted flex flex-col items-center justify-center gap-2 text-muted-foreground">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          <span className="text-[11px]">Sem imagem</span>
                        </div>
                      )}
                      {form.is_featured && (
                        <div className="absolute top-2 left-2 bg-secondary text-secondary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow">⭐ Destaque</div>
                      )}
                      {form.artisanal_seal && (
                        <div className="absolute bottom-2 left-2 bg-accent text-accent-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow">🏔️ Artesanal MG</div>
                      )}
                      {form.sale_price && form.price && Number(form.sale_price) < Number(form.price) && (
                        <div className="absolute top-2 right-2 bg-destructive text-destructive-foreground text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                          -{Math.round(((Number(form.price) - Number(form.sale_price)) / Number(form.price)) * 100)}%
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-2.5">
                      <p className="font-serif font-bold text-base leading-tight text-foreground">{form.name || "Nome do produto"}</p>
                      {form.short_description && <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">{form.short_description}</p>}
                      <div className="flex items-baseline gap-2 pt-1">
                        {form.sale_price && form.price && Number(form.sale_price) < Number(form.price) ? (
                          <>
                            <span className="text-sm text-muted-foreground line-through">R$ {Number(form.price).toFixed(2).replace(".", ",")}</span>
                            <span className="font-bold text-lg text-secondary">R$ {Number(form.sale_price).toFixed(2).replace(".", ",")}</span>
                          </>
                        ) : (
                          <span className="font-bold text-lg text-secondary">{Number(form.price || 0) > 0 ? `R$ ${Number(form.price).toFixed(2).replace(".", ",")}` : "R$ 0,00"}</span>
                        )}
                      </div>
                      {form.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">{form.categories.map((c) => <Badge key={c} variant="outline" className="text-[10px] capitalize font-medium">{c}</Badge>)}</div>
                      )}
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${form.stock_status === "out_of_stock" ? "bg-destructive" : form.stock_status === "low" ? "bg-yellow-500" : "bg-green-500"}`} />
                        <span className="text-[11px] text-muted-foreground">
                          {form.stock_status === "out_of_stock" ? "Esgotado" : form.stock_status === "low" ? "Estoque baixo" : "Em estoque"}
                          {form.manage_stock && form.stock && ` (${form.stock} un.)`}
                        </span>
                      </div>
                      {form.weight && <p className="text-[11px] text-muted-foreground">Peso/volume: {form.weight}</p>}
                      {!form.is_active && <Badge variant="destructive" className="text-[10px]">Produto inativo</Badge>}
                    </div>
                  </div>

                  {/* Quick info */}
                  <div className="rounded-xl border border-border bg-card/80 p-3 space-y-2">
                    <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Informações rápidas</h4>
                    <Separator />
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between"><span className="text-muted-foreground">Tipo</span><span className="font-medium capitalize">{form.product_type}</span></div>
                      {form.sku && <div className="flex justify-between"><span className="text-muted-foreground">SKU</span><span className="font-mono font-medium">{form.sku}</span></div>}
                      {form.brand && <div className="flex justify-between"><span className="text-muted-foreground">Marca</span><span className="font-medium">{form.brand}</span></div>}
                      {form.origin && <div className="flex justify-between"><span className="text-muted-foreground">Origem</span><span className="font-medium">{form.origin}</span></div>}
                      {form.supplier && <div className="flex justify-between"><span className="text-muted-foreground">Fornecedor</span><span className="font-medium">{form.supplier}</span></div>}
                      {form.barcode && <div className="flex justify-between"><span className="text-muted-foreground">GTIN</span><span className="font-mono font-medium text-[10px]">{form.barcode}</span></div>}
                      {form.expiry_days && <div className="flex justify-between"><span className="text-muted-foreground">Validade</span><span className="font-medium">{form.expiry_days} dias</span></div>}
                      {form.shipping_class && (
                        <div className="flex justify-between"><span className="text-muted-foreground">Frete</span><span className="font-medium capitalize">{
                          form.shipping_class === "refrigerated" ? "Refrigerado" : form.shipping_class === "fragile" ? "Frágil" : form.shipping_class === "heavy" ? "Pesado" : "Padrão"
                        }</span></div>
                      )}
                    </div>
                  </div>

                  {/* Gallery */}
                  {form.gallery_urls.length > 0 && (
                    <div className="rounded-xl border border-border bg-card/80 p-3 space-y-2">
                      <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Galeria ({form.gallery_urls.length})</h4>
                      <div className="grid grid-cols-3 gap-1.5">
                        {form.gallery_urls.slice(0, 6).map((url, i) => <img key={i} src={url} alt="" className="rounded-md aspect-square object-cover w-full border border-border" />)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3 border-t border-border bg-muted/20">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={saving}>Cancelar</Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleSave("draft")} disabled={saving}>
              <FileText className="h-4 w-4 mr-2" />Salvar rascunho
            </Button>
            <Button onClick={() => handleSave("published")} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />{isEdit ? "Salvar alterações" : "Publicar produto"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

