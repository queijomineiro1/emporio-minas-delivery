import { useState, useMemo } from "react";
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Sparkles, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { PageContent, PCDetailItem, PCReviewItem } from "./page-content-types";
import { DETAIL_ICON_OPTIONS, defaultPageContent } from "./page-content-types";
import {
  generateProductPageContent,
  generateStorySection,
  generateDetailsSection,
  generateHarmonizationSection,
} from "@/services/aiService";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

interface Props {
  pageContent: PageContent;
  onChange: (pc: PageContent) => void;
  allProducts: { slug: string; name: string; image_url: string }[];
  productName?: string;
  category?: string;
  description?: string;
}

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

function SectionHeader({
  title,
  enabled,
  onToggle,
  open,
  onToggleOpen,
  extraAction,
}: {
  title: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  open: boolean;
  onToggleOpen: () => void;
  extraAction?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-3 px-4 bg-muted/30 rounded-lg">
      <button
        type="button"
        onClick={onToggleOpen}
        className="flex items-center gap-2 text-sm font-semibold text-foreground hover:text-secondary transition-colors"
      >
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        {title}
      </button>
      <div className="flex items-center gap-3">
        {extraAction}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">{enabled ? "Ativa" : "Inativa"}</span>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </div>
    </div>
  );
}

export function ProductPageTab({ pageContent: rawPc, onChange, allProducts, productName, category, description }: Props) {
  const pc: PageContent = useMemo(() => ({
    ...defaultPageContent,
    ...rawPc,
    story: { ...defaultPageContent.story, ...rawPc?.story },
    details: {
      ...defaultPageContent.details,
      ...rawPc?.details,
      items: Array.isArray(rawPc?.details?.items) ? rawPc.details.items : [],
    },
    sensorial: { ...defaultPageContent.sensorial, ...rawPc?.sensorial },
    harmonization: {
      ...defaultPageContent.harmonization,
      ...rawPc?.harmonization,
      product_slugs: Array.isArray(rawPc?.harmonization?.product_slugs) ? rawPc.harmonization.product_slugs : [],
    },
    reviews: {
      ...defaultPageContent.reviews,
      ...rawPc?.reviews,
      items: Array.isArray(rawPc?.reviews?.items) ? rawPc.reviews.items : [],
    },
    recommendations: {
      ...defaultPageContent.recommendations,
      ...rawPc?.recommendations,
      product_slugs: Array.isArray(rawPc?.recommendations?.product_slugs) ? rawPc.recommendations.product_slugs : [],
    },
  }), [rawPc]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    story: true,
    details: false,
    harmonization: false,
    reviews: false,
    recommendations: false,
  });
  const [harmSearch, setHarmSearch] = useState("");
  const [recSearch, setRecSearch] = useState("");
  const [generatingFull, setGeneratingFull] = useState(false);
  const [generatingStory, setGeneratingStory] = useState(false);
  const [generatingDetails, setGeneratingDetails] = useState(false);
  const [generatingHarm, setGeneratingHarm] = useState(false);
  const { toast } = useToast();

  const handleGenerateFullPage = async () => {
    if (!productName?.trim()) return;
    setGeneratingFull(true);
    const oldPc = { ...pc };
    try {
      const res = await generateProductPageContent({
        productName,
        category,
        description,
      });

      onChange({
        ...pc,
        story: {
          ...pc.story,
          enabled: true,
          title: res.storyTitle,
          text: res.storyText,
        },
        details: {
          ...pc.details,
          enabled: true,
          items: res.details,
        },
        harmonization: {
          ...pc.harmonization,
          enabled: true,
          title: res.harmonizationTitle,
          subtitle: res.harmonizationSubtitle,
        },
      });

      setOpenSections((prev) => ({ ...prev, story: true, details: true, harmonization: true }));

      toast({
        title: "Página do produto gerada com IA!",
        description: "Frase poética, características e harmonização foram criadas com sucesso.",
        action: (
          <ToastAction altText="Desfazer" onClick={() => onChange(oldPc)}>
            Desfazer
          </ToastAction>
        ),
      });
    } catch (err: any) {
      toast({
        title: "Erro ao gerar página com IA",
        description: err?.message || "Verifique se a IA está conectada.",
        variant: "destructive",
      });
    } finally {
      setGeneratingFull(false);
    }
  };

  const handleGenerateStory = async () => {
    if (!productName?.trim()) return;
    setGeneratingStory(true);
    const oldStory = { ...pc.story };
    try {
      const res = await generateStorySection({ productName, category, description });
      updateStory({ enabled: true, title: res.title, text: res.text });
      toast({
        title: "Frase institucional gerada com IA!",
        action: (
          <ToastAction altText="Desfazer" onClick={() => updateStory(oldStory)}>
            Desfazer
          </ToastAction>
        ),
      });
    } catch (err: any) {
      toast({
        title: "Erro ao gerar frase",
        description: err?.message || "Verifique a conexão de IA.",
        variant: "destructive",
      });
    } finally {
      setGeneratingStory(false);
    }
  };

  const handleGenerateDetails = async () => {
    if (!productName?.trim()) return;
    setGeneratingDetails(true);
    const oldDetails = { ...pc.details };
    try {
      const res = await generateDetailsSection({ productName, category, description });
      updateDetails({ enabled: true, items: res });
      toast({
        title: "Características geradas com IA!",
        action: (
          <ToastAction altText="Desfazer" onClick={() => updateDetails(oldDetails)}>
            Desfazer
          </ToastAction>
        ),
      });
    } catch (err: any) {
      toast({
        title: "Erro ao gerar características",
        description: err?.message || "Verifique a conexão de IA.",
        variant: "destructive",
      });
    } finally {
      setGeneratingDetails(false);
    }
  };

  const handleGenerateHarm = async () => {
    if (!productName?.trim()) return;
    setGeneratingHarm(true);
    const oldHarm = { ...pc.harmonization };
    try {
      const res = await generateHarmonizationSection({ productName, category, description });
      updateHarmonization({ enabled: true, title: res.title, subtitle: res.subtitle });
      toast({
        title: "Harmonização sugerida com IA!",
        action: (
          <ToastAction altText="Desfazer" onClick={() => updateHarmonization(oldHarm)}>
            Desfazer
          </ToastAction>
        ),
      });
    } catch (err: any) {
      toast({
        title: "Erro ao sugerir harmonização",
        description: err?.message || "Verifique a conexão de IA.",
        variant: "destructive",
      });
    } finally {
      setGeneratingHarm(false);
    }
  };


  const toggle = (key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const updateStory = (u: Partial<PageContent["story"]>) =>
    onChange({ ...pc, story: { ...pc.story, ...u } });
  const updateDetails = (u: Partial<PageContent["details"]>) =>
    onChange({ ...pc, details: { ...pc.details, ...u } });
  const updateHarmonization = (u: Partial<PageContent["harmonization"]>) =>
    onChange({ ...pc, harmonization: { ...pc.harmonization, ...u } });
  const updateReviews = (u: Partial<PageContent["reviews"]>) =>
    onChange({ ...pc, reviews: { ...pc.reviews, ...u } });
  const updateRecommendations = (u: Partial<PageContent["recommendations"]>) =>
    onChange({ ...pc, recommendations: { ...pc.recommendations, ...u } });

  // Detail items helpers
  const addDetailItem = () => {
    const newItem: PCDetailItem = { id: genId(), icon: "map-pin", label: "", value: "" };
    updateDetails({ items: [...pc.details.items, newItem] });
  };
  const updateDetailItem = (id: string, u: Partial<PCDetailItem>) => {
    updateDetails({ items: pc.details.items.map((it) => (it.id === id ? { ...it, ...u } : it)) });
  };
  const removeDetailItem = (id: string) => {
    updateDetails({ items: pc.details.items.filter((it) => it.id !== id) });
  };
  const moveDetailItem = (idx: number, dir: -1 | 1) => {
    const items = [...pc.details.items];
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= items.length) return;
    [items[idx], items[newIdx]] = [items[newIdx], items[idx]];
    updateDetails({ items });
  };

  // Review helpers
  const addReview = () => {
    const newReview: PCReviewItem = { id: genId(), name: "", city: "", stars: 5, text: "" };
    updateReviews({ items: [...pc.reviews.items, newReview] });
  };
  const updateReviewItem = (id: string, u: Partial<PCReviewItem>) => {
    updateReviews({ items: pc.reviews.items.map((it) => (it.id === id ? { ...it, ...u } : it)) });
  };
  const removeReview = (id: string) => {
    updateReviews({ items: pc.reviews.items.filter((it) => it.id !== id) });
  };
  const moveReview = (idx: number, dir: -1 | 1) => {
    const items = [...pc.reviews.items];
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= items.length) return;
    [items[idx], items[newIdx]] = [items[newIdx], items[idx]];
    updateReviews({ items });
  };

  // Harmonization product toggle
  const toggleHarmProduct = (slug: string) => {
    const currentSlugs = Array.isArray(pc.harmonization?.product_slugs) ? pc.harmonization.product_slugs : [];
    const slugs = currentSlugs.includes(slug)
      ? currentSlugs.filter((s) => s !== slug)
      : [...currentSlugs, slug];
    updateHarmonization({ product_slugs: slugs });
  };

  // Recommendations product toggle
  const toggleRecProduct = (slug: string) => {
    const currentSlugs = Array.isArray(pc.recommendations?.product_slugs) ? pc.recommendations.product_slugs : [];
    const slugs = currentSlugs.includes(slug)
      ? currentSlugs.filter((s) => s !== slug)
      : [...currentSlugs, slug];
    updateRecommendations({ product_slugs: slugs });
  };

  return (
    <div className="space-y-3">
      {/* Banner Assistente IA */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
        <div>
          <h4 className="text-sm font-semibold flex items-center gap-1.5 text-amber-900 dark:text-amber-200">
            <Sparkles className="h-4 w-4 text-amber-600" />
            Assistente de Conteúdo com IA
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gere frase institucional, especificações artesanais e harmonização sob medida para este produto.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          disabled={!productName?.trim() || generatingFull}
          onClick={handleGenerateFullPage}
          className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5 h-8 text-xs shrink-0 shadow-sm"
          title={productName?.trim() ? "Gerar todo o conteúdo da página com IA" : "Defina o nome do produto primeiro"}
        >
          {generatingFull ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Gerando Página...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              <span>Gerar Página Completa com IA</span>
            </>
          )}
        </Button>
      </div>

      {/* 1. Story */}
      <Collapsible open={openSections.story} onOpenChange={() => toggle("story")}>
        <SectionHeader
          title="1. Frase institucional / emocional"
          enabled={pc.story.enabled}
          onToggle={(v) => updateStory({ enabled: v })}
          open={openSections.story}
          onToggleOpen={() => toggle("story")}
          extraAction={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleGenerateStory();
              }}
              disabled={!productName?.trim() || generatingStory}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 disabled:opacity-40 disabled:pointer-events-none transition-colors mr-2"
              title="Gerar frase poética e história do produto com IA"
            >
              {generatingStory ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Gerando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  <span>Gerar com IA</span>
                </>
              )}
            </button>
          }
        />
        <CollapsibleContent className="px-4 pt-3 pb-1 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Título da frase</Label>
            <Input
              value={pc.story.title}
              onChange={(e) => updateStory({ title: e.target.value })}
              placeholder="A tradição que nasce nas montanhas."
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Texto de apoio</Label>
            <Textarea
              value={pc.story.text}
              onChange={(e) => updateStory({ text: e.target.value })}
              placeholder="Cada produto do nosso empório é cuidadosamente selecionado..."
              rows={3}
            />
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* 2. Details */}
      <Collapsible open={openSections.details} onOpenChange={() => toggle("details")}>
        <SectionHeader
          title="2. Detalhes do Produto"
          enabled={pc.details.enabled}
          onToggle={(v) => updateDetails({ enabled: v })}
          open={openSections.details}
          onToggleOpen={() => toggle("details")}
          extraAction={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleGenerateDetails();
              }}
              disabled={!productName?.trim() || generatingDetails}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 disabled:opacity-40 disabled:pointer-events-none transition-colors mr-2"
              title="Gerar características técnicas e artesanais com IA"
            >
              {generatingDetails ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Gerando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  <span>Gerar com IA</span>
                </>
              )}
            </button>
          }
        />
        <CollapsibleContent className="px-4 pt-3 pb-1 space-y-3">
          {pc.details.items.map((item, idx) => (
            <div key={item.id} className="flex items-start gap-2 p-3 bg-card rounded-lg border border-border">
              <div className="flex flex-col gap-1 pt-1">
                <button type="button" onClick={() => moveDetailItem(idx, -1)} disabled={idx === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ChevronUp className="h-3 w-3" />
                </button>
                <GripVertical className="h-3 w-3 text-muted-foreground/50" />
                <button type="button" onClick={() => moveDetailItem(idx, 1)} disabled={idx === pc.details.items.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                  <ChevronDown className="h-3 w-3" />
                </button>
              </div>
              <div className="flex-1 grid grid-cols-3 gap-2">
                <Select value={item.icon} onValueChange={(v) => updateDetailItem(item.id, { icon: v })}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DETAIL_ICON_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-xs">
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={item.label}
                  onChange={(e) => updateDetailItem(item.id, { label: e.target.value })}
                  placeholder="Rótulo"
                  className="h-8 text-xs"
                />
                <Input
                  value={item.value}
                  onChange={(e) => updateDetailItem(item.id, { value: e.target.value })}
                  placeholder="Valor"
                  className="h-8 text-xs"
                />
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => removeDetailItem(item.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={addDetailItem} className="flex-1 text-xs">
              <Plus className="h-3 w-3 mr-1" /> Adicionar detalhe
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleGenerateDetails}
              disabled={!productName?.trim() || generatingDetails}
              className="border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-xs gap-1"
            >
              {generatingDetails ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-amber-600" />}
              <span>Gerar itens com IA</span>
            </Button>
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* 3. Harmonization */}
      <Collapsible open={openSections.harmonization} onOpenChange={() => toggle("harmonization")}>
        <SectionHeader
          title="4. Harmoniza perfeitamente com"
          enabled={pc.harmonization.enabled}
          onToggle={(v) => updateHarmonization({ enabled: v })}
          open={openSections.harmonization}
          onToggleOpen={() => toggle("harmonization")}
          extraAction={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleGenerateHarm();
              }}
              disabled={!productName?.trim() || generatingHarm}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:text-amber-800 disabled:opacity-40 disabled:pointer-events-none transition-colors mr-2"
              title="Sugerir título e subtítulo de harmonização com IA"
            >
              {generatingHarm ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Gerando...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-amber-600" />
                  <span>Sugerir com IA</span>
                </>
              )}
            </button>
          }
        />
        <CollapsibleContent className="px-4 pt-3 pb-1 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Título</Label>
              <Input value={pc.harmonization.title} onChange={(e) => updateHarmonization({ title: e.target.value })} className="h-8 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Subtítulo</Label>
              <Input value={pc.harmonization.subtitle} onChange={(e) => updateHarmonization({ subtitle: e.target.value })} className="h-8 text-xs" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Buscar e selecionar produtos para harmonização</Label>
            <Input
              value={harmSearch}
              onChange={(e) => setHarmSearch(e.target.value)}
              placeholder="Digite o nome do produto..."
              className="h-8 text-xs mb-2"
            />
            <div className="max-h-[180px] overflow-y-auto border border-border rounded-lg p-2 space-y-1">
              {allProducts.length === 0 && <p className="text-xs text-muted-foreground py-2 text-center">Nenhum produto cadastrado</p>}
              {allProducts
                .filter((p) => !harmSearch || p.name.toLowerCase().includes(harmSearch.toLowerCase()))
                .map((p) => (
                  <label key={p.slug} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pc.harmonization.product_slugs.includes(p.slug)}
                      onChange={() => toggleHarmProduct(p.slug)}
                      className="rounded border-border"
                    />
                    {p.image_url && <img src={p.image_url} alt="" className="h-6 w-6 rounded-full object-cover" />}
                    <span className="text-xs text-foreground">{p.name}</span>
                  </label>
                ))}
              {harmSearch && allProducts.filter((p) => p.name.toLowerCase().includes(harmSearch.toLowerCase())).length === 0 && (
                <p className="text-xs text-muted-foreground py-2 text-center">Nenhum produto encontrado</p>
              )}
            </div>
            {pc.harmonization.product_slugs.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {pc.harmonization.product_slugs.map((s) => {
                  const p = allProducts.find((ap) => ap.slug === s);
                  return <Badge key={s} variant="secondary" className="text-[10px]">{p?.name || s}</Badge>;
                })}
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* 5. Reviews */}
      <Collapsible open={openSections.reviews} onOpenChange={() => toggle("reviews")}>
        <SectionHeader
          title="5. Quem já experimentou"
          enabled={pc.reviews.enabled}
          onToggle={(v) => updateReviews({ enabled: v })}
          open={openSections.reviews}
          onToggleOpen={() => toggle("reviews")}
        />
        <CollapsibleContent className="px-4 pt-3 pb-1 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Título da seção</Label>
            <Input value={pc.reviews.title} onChange={(e) => updateReviews({ title: e.target.value })} className="h-8 text-xs" />
          </div>
          {pc.reviews.items.map((rev, idx) => (
            <div key={rev.id} className="p-3 bg-card rounded-lg border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-muted-foreground">Depoimento {idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveReview(idx, -1)} disabled={idx === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30 p-0.5"><ChevronUp className="h-3 w-3" /></button>
                  <button type="button" onClick={() => moveReview(idx, 1)} disabled={idx === pc.reviews.items.length - 1} className="text-muted-foreground hover:text-foreground disabled:opacity-30 p-0.5"><ChevronDown className="h-3 w-3" /></button>
                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeReview(rev.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input value={rev.name} onChange={(e) => updateReviewItem(rev.id, { name: e.target.value })} placeholder="Nome" className="h-8 text-xs" />
                <Input value={rev.city} onChange={(e) => updateReviewItem(rev.id, { city: e.target.value })} placeholder="Cidade, UF" className="h-8 text-xs" />
                <Select value={String(rev.stars)} onValueChange={(v) => updateReviewItem(rev.id, { stars: Number(v) })}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <SelectItem key={n} value={String(n)} className="text-xs">{"⭐".repeat(n)} ({n})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                value={rev.text}
                onChange={(e) => updateReviewItem(rev.id, { text: e.target.value })}
                placeholder="Texto do depoimento..."
                rows={2}
                className="text-xs"
              />
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addReview} className="w-full text-xs">
            <Plus className="h-3 w-3 mr-1" /> Adicionar depoimento
          </Button>
        </CollapsibleContent>
      </Collapsible>

      <Separator />

      {/* 6. Recommendations */}
      <Collapsible open={openSections.recommendations} onOpenChange={() => toggle("recommendations")}>
        <SectionHeader
          title="6. Outros sabores que você vai amar"
          enabled={pc.recommendations.enabled}
          onToggle={(v) => updateRecommendations({ enabled: v })}
          open={openSections.recommendations}
          onToggleOpen={() => toggle("recommendations")}
        />
        <CollapsibleContent className="px-4 pt-3 pb-1 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Título</Label>
              <Input value={pc.recommendations.title} onChange={(e) => updateRecommendations({ title: e.target.value })} className="h-8 text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Subtítulo</Label>
              <Input value={pc.recommendations.subtitle} onChange={(e) => updateRecommendations({ subtitle: e.target.value })} className="h-8 text-xs" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Modo de exibição</Label>
            <Select value={pc.recommendations.mode} onValueChange={(v: any) => updateRecommendations({ mode: v })}>
              <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="auto_category" className="text-xs">Automático por categoria</SelectItem>
                <SelectItem value="auto_related" className="text-xs">Automático por relacionados</SelectItem>
                <SelectItem value="manual" className="text-xs">Manual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Buscar e selecionar produtos</Label>
              <Input
                value={recSearch}
                onChange={(e) => setRecSearch(e.target.value)}
                placeholder="Digite o nome do produto..."
                className="h-8 text-xs mb-2"
              />
              <div className="max-h-[180px] overflow-y-auto border border-border rounded-lg p-2 space-y-1">
                {allProducts
                  .filter((p) => !recSearch || p.name.toLowerCase().includes(recSearch.toLowerCase()))
                  .map((p) => (
                    <label key={p.slug} className="flex items-center gap-2 p-1.5 rounded hover:bg-muted/50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pc.recommendations.product_slugs.includes(p.slug)}
                        onChange={() => toggleRecProduct(p.slug)}
                        className="rounded border-border"
                      />
                      {p.image_url && <img src={p.image_url} alt="" className="h-6 w-6 rounded-full object-cover" />}
                      <span className="text-xs text-foreground">{p.name}</span>
                    </label>
                  ))}
                {recSearch && allProducts.filter((p) => p.name.toLowerCase().includes(recSearch.toLowerCase())).length === 0 && (
                  <p className="text-xs text-muted-foreground py-2 text-center">Nenhum produto encontrado</p>
                )}
              </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
