import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChevronDown, Sparkles, Loader2, FileText, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import type { ProductAddonGroup } from "@/types";
import { useRef, useState } from "react";
import type { ProductFormData, ValidationErrors } from "./types";
import { improveProductDescription } from "@/services/aiService";
import { uploadProductImage } from "@/lib/uploadImage";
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

const OFFER_DAYS: Array<{ key: string; label: string }> = [
  { key: "dom", label: "Dom" },
  { key: "seg", label: "Seg" },
  { key: "ter", label: "Ter" },
  { key: "qua", label: "Qua" },
  { key: "qui", label: "Qui" },
  { key: "sex", label: "Sex" },
  { key: "sab", label: "Sáb" },
];

function RequiredLabel({ children }: { children: React.ReactNode }) {
  return <Label>{children} <span className="text-destructive">*</span></Label>;
}

export function GeneralTab({ form, onChange, errors }: Props) {
  const [extrasOpen, setExtrasOpen] = useState(false);
  const [generatingDesc, setGeneratingDesc] = useState(false);
  const { toast } = useToast();
  const offerImageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingOfferImage, setUploadingOfferImage] = useState(false);

  // Adicionais ("Quer adicionar um refrigerante?"): grupos com
  // itens e preços, guardados em page_content. Sem grupos, o modal
  // do produto não mostra a seção.
  const newAddonId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `a${Date.now()}${Math.random().toString(36).slice(2)}`;
  const addonGroups: ProductAddonGroup[] = form.addons ?? [];
  const updateAddonGroup = (groupId: string, patch: Partial<ProductAddonGroup>) =>
    onChange({
      addons: addonGroups.map((g) => (g.id === groupId ? { ...g, ...patch } : g)),
    });

  // Imagem da oferta: envia para o mesmo bucket de imagens de
  // produto e guarda a URL pública no cadastro.
  const handleOfferImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingOfferImage(true);
    try {
      const url = await uploadProductImage(file);
      onChange({ offer_image_url: url });
      toast({ title: "Imagem da oferta enviada!" });
    } catch (err: any) {
      toast({
        title: "Erro no upload",
        description: err?.message || "Não foi possível enviar a imagem.",
        variant: "destructive",
      });
    } finally {
      setUploadingOfferImage(false);
    }
  };

  const handleGenerateDescription = async (mode: "text" | "name" | "image") => {
    setGeneratingDesc(true);
    const oldDesc = form.description;
    try {
      const newDesc = await improveProductDescription({
        currentDescription: form.description,
        productName: form.name,
        imageUrl: form.image_url,
        mode,
      });

      if (newDesc) {
        onChange({ description: newDesc });
        toast({
          title: "Descrição gerada com IA!",
          description: "O texto foi inserido no campo com sucesso.",
          action: (
            <ToastAction altText="Desfazer" onClick={() => onChange({ description: oldDesc })}>
              Desfazer
            </ToastAction>
          ),
        });
      }
    } catch (err: any) {
      toast({
        title: "Erro ao gerar descrição",
        description: err?.message || "Verifique as configurações de IA.",
        variant: "destructive",
      });
    } finally {
      setGeneratingDesc(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Descrição */}
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Descrição</h3>
        <Separator />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Descrição completa</Label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                disabled={generatingDesc}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 disabled:opacity-40 disabled:pointer-events-none transition-colors"
              >
                {generatingDesc ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Gerando com IA...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3 w-3" />
                    <span>Melhorar com IA</span>
                    <ChevronDown className="h-3 w-3 opacity-60" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuItem
                onClick={() => handleGenerateDescription("text")}
                disabled={!form.description?.trim() || generatingDesc}
                className="cursor-pointer py-2"
              >
                <Sparkles className="h-4 w-4 mr-2.5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-medium text-xs">Aprimorar texto existente</p>
                  <p className="text-[10px] text-muted-foreground">Melhora o que já está digitado</p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleGenerateDescription("name")}
                disabled={!form.name?.trim() || generatingDesc}
                className="cursor-pointer py-2"
              >
                <FileText className="h-4 w-4 mr-2.5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-medium text-xs">Gerar a partir do nome</p>
                  <p className="text-[10px] text-muted-foreground truncate max-w-[190px]">Usa: {form.name || "(digite o nome)"}</p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleGenerateDescription("image")}
                disabled={!form.image_url?.trim() || generatingDesc}
                className="cursor-pointer py-2"
              >
                <ImageIcon className="h-4 w-4 mr-2.5 text-amber-600 shrink-0" />
                <div>
                  <p className="font-medium text-xs">Gerar a partir da foto da capa</p>
                  <p className="text-[10px] text-muted-foreground">{form.image_url ? "Analisa a foto principal" : "(adicione foto na aba Imagens)"}</p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Textarea value={form.description} onChange={(e) => onChange({ description: e.target.value })} rows={5} placeholder="Queijo artesanal produzido na Serra da Canastra, com leite cru de vacas criadas em pasto nativo..." />
      </div>
      <div className="space-y-2">
        <Label>Descrição curta</Label>
        <Textarea value={form.short_description} onChange={(e) => onChange({ short_description: e.target.value })} rows={2} placeholder="Queijo curado por 22 dias, textura firme e sabor marcante." />
      </div>

      {/* Preços */}
      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Preços</h3>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <RequiredLabel>Preço normal (R$)</RequiredLabel>
          <Input type="number" step="0.01" value={form.price} onChange={(e) => onChange({ price: e.target.value })} placeholder="89,90" className={errors.price ? "border-destructive" : ""} />
          <FieldError error={errors.price} />
        </div>
        <div className="space-y-2">
          <Label>Preço promocional (R$)</Label>
          <Input type="number" step="0.01" value={form.sale_price} onChange={(e) => onChange({ sale_price: e.target.value })} placeholder="Deixe vazio se não houver promoção" />
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Preço de custo (R$)</Label>
          <Input type="number" step="0.01" value={form.cost_price} onChange={(e) => onChange({ cost_price: e.target.value })} placeholder="Só para o painel, não aparece na vitrine" />
        </div>
        <div className="space-y-2">
          <Label>Tempo de preparo (min)</Label>
          <Input type="number" value={form.prep_time_minutes} onChange={(e) => onChange({ prep_time_minutes: e.target.value })} placeholder="Ex.: 30" />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Peso/volume (como está no cadastro)</Label>
        <Input value={form.weight} onChange={(e) => onChange({ weight: e.target.value })} placeholder="Ex.: 620g, 720ml, 600" />
        <p className="text-xs text-muted-foreground">
          Digite exatamente como aparece no cadastro, com a unidade quando
          houver (g, ml) ou sem unidade quando o cadastro não tiver — ex.:
          600, 620g, 400g, 550g, 520g, 100g, 720ml, 750ml.
        </p>
      </div>

      {form.sale_price && (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Início da promoção</Label>
              <Input type="date" value={form.sale_start} onChange={(e) => onChange({ sale_start: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Fim da promoção</Label>
              <Input type="date" value={form.sale_end} onChange={(e) => onChange({ sale_end: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Dias da oferta</Label>
            <div className="flex flex-wrap gap-2">
              {OFFER_DAYS.map((day) => {
                const selected = form.offer_days.split(",").filter(Boolean).includes(day.key);
                return (
                  <label key={day.key} className="flex items-center gap-1.5 cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium hover:bg-muted/50">
                    <Checkbox
                      checked={selected}
                      onCheckedChange={(v) => {
                        const days = form.offer_days.split(",").filter(Boolean);
                        const next = v ? [...days, day.key] : days.filter((d) => d !== day.key);
                        onChange({ offer_days: next.join(",") });
                      }}
                    />
                    {day.label}
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">Dias em que o preço da oferta vale. Vazio = todos os dias.</p>
          </div>
        </>
      )}

      {/* Tipo */}
      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Tipo de produto</h3>
        <Separator />
      </div>
      <Select value={form.product_type} onValueChange={(v: any) => onChange({ product_type: v })}>
        <SelectTrigger className="max-w-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="simple">Simples</SelectItem>
          <SelectItem value="variable">Variável (com opções)</SelectItem>
          <SelectItem value="kit">Kit / Combo</SelectItem>
        </SelectContent>
      </Select>

      {/* Opções */}
      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Opções</h3>
        <Separator />
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Checkbox checked={form.is_featured} onCheckedChange={(v) => onChange({ is_featured: !!v })} />
          <div><span className="text-sm font-medium">Produto em destaque</span><p className="text-xs text-muted-foreground">Aparece na vitrine principal</p></div>
        </label>
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Checkbox checked={form.highlight_home} onCheckedChange={(v) => onChange({ highlight_home: !!v })} />
          <div><span className="text-sm font-medium">Destaque na home</span><p className="text-xs text-muted-foreground">Exibido na página inicial</p></div>
        </label>
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Checkbox checked={form.is_active} onCheckedChange={(v) => onChange({ is_active: !!v })} />
          <div><span className="text-sm font-medium">Produto ativo</span><p className="text-xs text-muted-foreground">Visível na loja</p></div>
        </label>
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Checkbox checked={form.artisanal_seal} onCheckedChange={(v) => onChange({ artisanal_seal: !!v })} />
          <div><span className="text-sm font-medium">Selo artesanal</span><p className="text-xs text-muted-foreground">Produção mineira certificada</p></div>
        </label>
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Checkbox checked={form.is_virtual} onCheckedChange={(v) => onChange({ is_virtual: !!v })} />
          <div><span className="text-sm font-medium">Produto virtual</span><p className="text-xs text-muted-foreground">Sem entrega física</p></div>
        </label>
      </div>

      {/* Extras colapsáveis */}
      <Collapsible open={extrasOpen} onOpenChange={setExtrasOpen} className="pt-2">
        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors w-full">
          <span>Informações adicionais</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${extrasOpen ? "rotate-180" : ""}`} />
          <Separator className="flex-1" />
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-4 pt-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Código de barras / GTIN</Label>
              <Input value={form.barcode} onChange={(e) => onChange({ barcode: e.target.value })} placeholder="7891234567890" />
            </div>
            <div className="space-y-2">
              <Label>Fornecedor</Label>
              <Input value={form.supplier} onChange={(e) => onChange({ supplier: e.target.value })} placeholder="Nome do produtor ou fornecedor" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Origem / Região</Label>
              <Input value={form.origin} onChange={(e) => onChange({ origin: e.target.value })} placeholder="Serra da Canastra, MG" />
            </div>
            <div className="space-y-2">
              <Label>Prazo de validade (dias)</Label>
              <Input type="number" value={form.expiry_days} onChange={(e) => onChange({ expiry_days: e.target.value })} placeholder="Ex: 90" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Observação interna</Label>
            <Textarea value={form.internal_notes} onChange={(e) => onChange({ internal_notes: e.target.value })} rows={2} placeholder="Notas visíveis apenas para a equipe..." />
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Promoções — no modelo do painel lojista: só o interruptor
          Oferta e, ao ligar, o preço da oferta e a imagem da oferta.
          Sem % de desconto, datas ou dias da semana. */}
      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Promoções</h3>
        <Separator />
      </div>
      <div className="space-y-4">
        <label className="flex items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-muted/50 transition-colors">
          <Switch checked={form.is_offer} onCheckedChange={(v) => onChange({ is_offer: !!v })} />
          <div>
            <span className="text-sm font-medium">Oferta</span>
            <p className="text-xs text-muted-foreground">
              Produto em oferta: aparece no pop-up "Ofertas Imperdíveis" da
              vitrine e com os dois preços no cardápio.
            </p>
          </div>
        </label>
        {form.is_offer && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Preço da oferta (R$)</Label>
              <Input
                type="number"
                step="0.01"
                value={form.sale_price}
                onChange={(e) => onChange({ sale_price: e.target.value })}
                placeholder="Ex.: 3,00"
              />
              <p className="text-xs text-muted-foreground">
                É o mesmo preço promocional da seção Preços: precisa ser
                menor que o preço normal para a oferta aparecer.
              </p>
              {form.sale_price && form.price && Number(form.sale_price) >= Number(form.price) && (
                <p className="text-xs text-destructive">
                  O preço da oferta precisa ser menor que o preço normal.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Imagem da Oferta (370 x 220)</Label>
              <div className="flex items-start gap-3">
                <div className="w-[120px] h-[72px] rounded-lg overflow-hidden border border-border bg-muted flex items-center justify-center shrink-0">
                  {form.offer_image_url || form.image_url ? (
                    <img
                      src={form.offer_image_url || form.image_url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="space-y-2">
                  <input
                    ref={offerImageInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleOfferImageFile}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => offerImageInputRef.current?.click()}
                    disabled={uploadingOfferImage}
                  >
                    {uploadingOfferImage ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Enviando…
                      </>
                    ) : (
                      "SELECIONAR"
                    )}
                  </Button>
                  {form.offer_image_url && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onChange({ offer_image_url: "" })}
                    >
                      Usar foto do produto
                    </Button>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Opcional. Sem imagem própria, o pop-up usa a foto do produto.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Adicionais — grupos como "Quer adicionar um refrigerante?",
          com itens e preços. Guardados em page_content, sem coluna
          própria no banco. Sem grupos, o modal do produto não mostra
          a seção e nenhum adicional é oferecido. */}
      <div className="space-y-1.5 pt-2">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Adicionais</h3>
        <Separator />
      </div>
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Crie grupos de adicionais para este produto. Ex.: grupo "Quer
          adicionar um refrigerante?" com os refrigerantes e preços. O
          cliente escolhe a quantidade no modal do produto e o valor
          soma no total.
        </p>
        {addonGroups.map((group) => (
          <div key={group.id} className="rounded-xl border border-border p-3 space-y-3 bg-muted/20">
            <div className="flex items-center gap-2">
              <Input
                value={group.title}
                onChange={(e) => updateAddonGroup(group.id, { title: e.target.value })}
                placeholder="Ex.: Quer adicionar um refrigerante?"
                className="flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  onChange({ addons: addonGroups.filter((g) => g.id !== group.id) })
                }
                aria-label="Remover grupo"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {group.items.map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <Input
                  value={item.name}
                  onChange={(e) =>
                    updateAddonGroup(group.id, {
                      items: group.items.map((it) =>
                        it.id === item.id ? { ...it, name: e.target.value } : it
                      ),
                    })
                  }
                  placeholder="Nome do adicional"
                  className="flex-1"
                />
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={item.price ? String(item.price) : ""}
                  onChange={(e) =>
                    updateAddonGroup(group.id, {
                      items: group.items.map((it) =>
                        it.id === item.id
                          ? { ...it, price: Math.max(0, Number(e.target.value) || 0) }
                          : it
                      ),
                    })
                  }
                  placeholder="Preço R$"
                  className="w-28"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    updateAddonGroup(group.id, {
                      items: group.items.filter((it) => it.id !== item.id),
                    })
                  }
                  aria-label="Remover item"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                updateAddonGroup(group.id, {
                  items: [...group.items, { id: newAddonId(), name: "", price: 0 }],
                })
              }
            >
              <Plus className="h-4 w-4 mr-1" /> Adicionar item
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            onChange({
              addons: [...addonGroups, { id: newAddonId(), title: "", items: [] }],
            })
          }
        >
          <Plus className="h-4 w-4 mr-1" /> Adicionar grupo de adicionais
        </Button>
      </div>
    </div>
  );
}

