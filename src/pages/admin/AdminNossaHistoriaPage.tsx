import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Save, RotateCcw, ExternalLink, Upload, Trash2, Eye,
  Smartphone, Monitor, Plus, Check, AlertCircle, Compass,
  MapPin, Calendar, Heart, ShieldCheck, Truck, Sparkles,
  ArrowRight, Image as ImageIcon, Loader2, GripVertical
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import {
  DEFAULT_NOSSA_HISTORIA_CONTENT,
  NossaHistoriaContent,
  StopItem,
  PillarItem
} from "@/types/nossaHistoria";
import {
  getNossaHistoriaContent,
  saveNossaHistoriaContent,
  uploadNossaHistoriaImage
} from "@/services/nossaHistoriaService";

// Imagens padrão de fallback para pré-visualização quando o banco estiver vazio ou URL relativa
import ruralLandscape from "@/assets/rural-landscape.jpg";
import heroCheeseBoard from "@/assets/hero-cheese-board.jpg";
import cardQueijos from "@/assets/card-queijos.jpg";
import cardCachacas from "@/assets/card-cachacas.jpg";
import cardDoces from "@/assets/card-doces.jpg";

function resolvePreviewImage(url: string | undefined, fallback: string): string {
  if (!url || url.trim() === "") return fallback;
  if (url === "@/assets/rural-landscape.jpg") return ruralLandscape;
  if (url === "@/assets/hero-cheese-board.jpg") return heroCheeseBoard;
  if (url === "@/assets/card-queijos.jpg") return cardQueijos;
  if (url === "@/assets/card-cachacas.jpg") return cardCachacas;
  if (url === "@/assets/card-doces.jpg") return cardDoces;
  return url;
}

interface ImageFieldProps {
  label: string;
  helperText?: string;
  value: string;
  onChange: (url: string) => void;
  fallbackImage: string;
}

function ImageField({ label, helperText, value, onChange, fallbackImage }: ImageFieldProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Arquivo inválido",
        description: "Selecione um arquivo de imagem (PNG, JPG, WEBP).",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);
      const publicUrl = await uploadNossaHistoriaImage(file);
      onChange(publicUrl);
      toast({
        title: "Imagem enviada com sucesso!",
        description: "A miniatura já foi atualizada na pré-visualização.",
      });
    } catch (err: any) {
      toast({
        title: "Erro no envio da imagem",
        description: err.message || "Tente novamente ou use uma URL direta.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const previewSrc = resolvePreviewImage(value, fallbackImage);

  return (
    <div className="space-y-2.5 bg-muted/30 p-3.5 rounded-xl border border-border/60">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <ImageIcon className="h-3.5 w-3.5 text-primary" />
          {label}
        </label>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange("")}
            className="h-6 px-2 text-[11px] text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Remover
          </Button>
        )}
      </div>

      <div className="flex items-start gap-3.5">
        {/* Thumbnail Preview */}
        <div className="relative w-24 h-20 rounded-lg overflow-hidden border border-border bg-background shadow-xs shrink-0 group">
          <img
            src={previewSrc}
            alt="Miniatura"
            className="w-full h-full object-cover"
          />
          {uploading && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}
        </div>

        {/* Upload Controls */}
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-8 text-xs font-medium bg-background hover:bg-muted"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Enviando...
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5 mr-1.5 text-primary" />
                  Enviar Nova Foto
                </>
              )}
            </Button>
          </div>

          <div className="space-y-1">
            <Input
              type="text"
              placeholder="Ou cole a URL direta da imagem..."
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="h-7 text-xs bg-background"
            />
            {helperText && (
              <p className="text-[11px] text-muted-foreground">{helperText}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminNossaHistoriaPage() {
  const { toast } = useToast();
  const [content, setContent] = useState<NossaHistoriaContent>(DEFAULT_NOSSA_HISTORIA_CONTENT);
  const [savedSnapshot, setSavedSnapshot] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [activeTab, setActiveTab] = useState<"all" | "preview">("all");

  const hasUnsavedChanges = JSON.stringify(content) !== savedSnapshot;

  // Carregar conteúdo inicial do banco
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await getNossaHistoriaContent();
        setContent(data);
        setSavedSnapshot(JSON.stringify(data));
      } catch (err: any) {
        toast({
          title: "Aviso",
          description: "Usando valores padrão editoriais.",
        });
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [toast]);

  // Salvar no Supabase
  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await saveNossaHistoriaContent(content);
      if (res.success) {
        setSavedSnapshot(JSON.stringify(content));
        toast({
          title: "Página salva e publicada com sucesso!",
          description: "As alterações já estão no ar na página Nossa História.",
        });
      } else {
        toast({
          title: "Erro ao salvar",
          description: res.error || "Não foi possível salvar as alterações.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Erro ao salvar",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Restaurar padrão editorial
  const handleRestoreDefault = () => {
    setContent(DEFAULT_NOSSA_HISTORIA_CONTENT);
    toast({
      title: "Padrão restaurado no formulário",
      description: "Clique em 'Salvar e Publicar' para gravar no banco.",
    });
  };

  // Handlers para Paradas (Stops)
  const handleAddStop = () => {
    const newStop: StopItem = {
      id: `parada_${Date.now()}`,
      is_active: true,
      tag: `Parada 0${content.stops.length + 1} • Nova Região`,
      title: "Título do Novo Capítulo Gastronômico",
      text_1: "Descreva a tradição, o produtor e a origem do produto nesta região mineira...",
      text_2: "Adicione mais detalhes sobre o processo artesanal e notas de sabor...",
      image_url: "",
      image_caption_title: "Tradição Artesanal",
      image_caption_sub: "Feito à mão nas fazendas mineiras.",
      image_alt: "Foto ilustrativa da parada gastronômica",
      image_position: content.stops.length % 2 === 0 ? "right" : "left",
      cta_emoji: "✨",
      cta_pretitle: "Deguste esta descoberta",
      cta_title: "Produtos Especiais Desta Região",
      cta_button_text: "Conhecer Produtos",
      cta_button_link: "/loja",
    };

    setContent((prev) => ({
      ...prev,
      stops: [...prev.stops, newStop],
    }));

    toast({
      title: "Nova parada adicionada",
      description: "Role até o final da seção de Paradas para editar os detalhes.",
    });
  };

  const handleUpdateStop = (index: number, updated: Partial<StopItem>) => {
    setContent((prev) => {
      const nextStops = [...prev.stops];
      nextStops[index] = { ...nextStops[index], ...updated };
      return { ...prev, stops: nextStops };
    });
  };

  const handleDeleteStop = (index: number) => {
    setContent((prev) => ({
      ...prev,
      stops: prev.stops.filter((_, i) => i !== index),
    }));
  };

  // Handlers para Pilares
  const handleUpdatePillar = (index: number, updated: Partial<PillarItem>) => {
    setContent((prev) => {
      const nextPillars = [...prev.pillars];
      nextPillars[index] = { ...nextPillars[index], ...updated };
      return { ...prev, pillars: nextPillars };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Carregando editor da página Nossa História...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* ── TOP ACTION BAR / HEADER ── */}
      <div className="bg-card border border-border/80 rounded-2xl p-4 sm:p-5 shadow-xs sticky top-0 z-30 backdrop-blur-md bg-card/95">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Editor da Página Nossa História
              </h1>
              {hasUnsavedChanges ? (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-300 flex items-center gap-1 text-[11px]">
                  <AlertCircle className="h-3 w-3" />
                  Alterações não salvas
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-300 flex items-center gap-1 text-[11px]">
                  <Check className="h-3 w-3" />
                  Tudo salvo
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Edite cada bloco, faça upload de fotos com miniatura instantânea e veja o resultado em tempo real.
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
            {/* Restaurar padrão com confirmação */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 text-xs">
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Restaurar Padrão
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Restaurar Conteúdo Padrão?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação recarrega todos os textos originais, títulos e paradas padrão da Canastra, Cachaças e Doces. Quaisquer edições não salvas serão substituídas.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleRestoreDefault}>
                    Confirmar Restauração
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Ver página pública */}
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-xs"
              onClick={() => window.open("/sobre", "_blank")}
            >
              <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
              Ver no Site
            </Button>

            {/* Salvar e Publicar */}
            <Button
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="h-9 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Salvando...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5 mr-1.5" />
                  Salvar e Publicar
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* ── SPLIT VIEW GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── COLUNA ESQUERDA: FORMULÁRIO DE SEÇÕES (ACORDEÃO) ── */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between mb-1 px-1">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Seções da Página
            </h2>
            <span className="text-xs text-muted-foreground">
              Clique nos blocos para expandir e editar
            </span>
          </div>

          <Accordion type="multiple" defaultValue={["item-hero", "item-stops"]} className="space-y-3">
            {/* 1. SEÇÃO HERO / CAPA PRINCIPAL */}
            <AccordionItem value="item-hero" className="border border-border/80 bg-card rounded-xl px-4 py-1 shadow-2xs">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs">
                    01
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Capa Principal (Hero Editorial)</h3>
                    <p className="text-[11px] text-muted-foreground font-normal">Foto de fundo, título poético com destaque e subtítulo</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4 border-t border-border/50 mt-1">
                {/* Upload Imagem de Fundo */}
                <ImageField
                  label="Foto de Fundo da Capa (Paisagem / Estrada Canastra)"
                  helperText="Recomendado: imagem panorâmica horizontal de alta qualidade."
                  value={content.hero.bg_image}
                  onChange={(url) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, bg_image: url } }))}
                  fallbackImage={ruralLandscape}
                />

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Etiqueta Superior (Pill Badge)</label>
                  <Input
                    value={content.hero.pill_text}
                    onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, pill_text: e.target.value } }))}
                    placeholder="Ex: Caderno de Origem • Diário de Bordo"
                    className="h-8 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="space-y-1 sm:col-span-1">
                    <label className="text-xs font-semibold text-foreground">Título (Prefixo)</label>
                    <Input
                      value={content.hero.title_prefix}
                      onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, title_prefix: e.target.value } }))}
                      placeholder="Ex: Onde o tempo não corre:"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-1">
                    <label className="text-xs font-semibold text-amber-700">Texto Destaque (Itálico Dourado)</label>
                    <Input
                      value={content.hero.title_highlight}
                      onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, title_highlight: e.target.value } }))}
                      placeholder="Ex: anda a passo de boi"
                      className="h-8 text-xs font-semibold text-amber-700 border-amber-200"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-1">
                    <label className="text-xs font-semibold text-foreground">Título (Sufixo)</label>
                    <Input
                      value={content.hero.title_suffix}
                      onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, title_suffix: e.target.value } }))}
                      placeholder="Ex: e descansa na madeira."
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Subtítulo do Hero</label>
                  <Textarea
                    value={content.hero.subtitle}
                    onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, subtitle: e.target.value } }))}
                    rows={2}
                    className="text-xs resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Localização</label>
                    <Input
                      value={content.hero.location}
                      onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, location: e.target.value } }))}
                      placeholder="Ex: Serra da Canastra, MG"
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Coordenadas Geográficas</label>
                    <Input
                      value={content.hero.coordinates}
                      onChange={(e) => setContent((prev) => ({ ...prev, hero: { ...prev.hero, coordinates: e.target.value } }))}
                      placeholder="Ex: 20°15'S 46°35'W"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 2. SEÇÃO PRÓLOGO / MANIFESTO */}
            <AccordionItem value="item-manifesto" className="border border-border/80 bg-card rounded-xl px-4 py-1 shadow-2xs">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs">
                    02
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Prólogo & Manifesto Editorial</h3>
                    <p className="text-[11px] text-muted-foreground font-normal">História de origem, filosofia do fogão a lenha e citação em destaque</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4 border-t border-border/50 mt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Título do Volume (Esquerda)</label>
                    <Input
                      value={content.manifesto.volume_header}
                      onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, volume_header: e.target.value } }))}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Subtítulo do Volume (Direita)</label>
                    <Input
                      value={content.manifesto.volume_sub}
                      onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, volume_sub: e.target.value } }))}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Parágrafo 1 (Inicia com Letra Capitular Grande)
                  </label>
                  <Textarea
                    value={content.manifesto.paragraph_1}
                    onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, paragraph_1: e.target.value } }))}
                    rows={3}
                    className="text-xs leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Parágrafo 2</label>
                  <Textarea
                    value={content.manifesto.paragraph_2}
                    onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, paragraph_2: e.target.value } }))}
                    rows={3}
                    className="text-xs leading-relaxed"
                  />
                </div>

                <div className="p-3 bg-amber-500/5 rounded-xl border border-amber-500/20 space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Citação em Destaque (Pull Quote)</label>
                    <Textarea
                      value={content.manifesto.quote_text}
                      onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, quote_text: e.target.value } }))}
                      rows={3}
                      className="text-xs italic bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Autor da Citação</label>
                    <Input
                      value={content.manifesto.quote_author}
                      onChange={(e) => setContent((prev) => ({ ...prev, manifesto: { ...prev.manifesto, quote_author: e.target.value } }))}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 3. SEÇÃO PARADAS TEMÁTICAS (DINÂMICO) */}
            <AccordionItem value="item-stops" className="border border-border/80 bg-card rounded-xl px-4 py-1 shadow-2xs">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs">
                    03
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-foreground">Paradas & Roteiro Temático</h3>
                      <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                        {content.stops.length} capítulos
                      </Badge>
                    </div>
                    <p className="text-[11px] text-muted-foreground font-normal">Capítulos de Queijos, Cachaças, Doces e novas paradas personalizadas</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-5 border-t border-border/50 mt-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Você pode ativar/desativar cada parada, editar fotos, textos e botões de degustação.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddStop}
                    className="h-8 text-xs bg-primary/5 hover:bg-primary/10 border-primary/20 text-primary font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    Adicionar Nova Parada
                  </Button>
                </div>

                <div className="space-y-4">
                  {content.stops.map((stop, idx) => (
                    <div
                      key={stop.id}
                      className={`p-4 rounded-xl border transition-all ${
                        stop.is_active
                          ? "bg-card border-border shadow-xs"
                          : "bg-muted/40 border-dashed border-border opacity-70"
                      }`}
                    >
                      {/* Stop Header */}
                      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border/60">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-muted flex items-center justify-center text-xs font-mono font-bold text-muted-foreground">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-foreground truncate max-w-[200px] sm:max-w-xs">
                            {stop.title || "Sem título"}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-muted-foreground">
                              {stop.is_active ? "Ativo" : "Oculto"}
                            </span>
                            <Switch
                              checked={stop.is_active}
                              onCheckedChange={(checked) => handleUpdateStop(idx, { is_active: checked })}
                            />
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteStop(idx)}
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                            title="Excluir Parada"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Stop Form Fields */}
                      <div className="space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">Tag / Numeração</label>
                            <Input
                              value={stop.tag}
                              onChange={(e) => handleUpdateStop(idx, { tag: e.target.value })}
                              placeholder="Ex: Parada 01 • São Roque de Minas"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">Posição da Imagem</label>
                            <select
                              value={stop.image_position}
                              onChange={(e) => handleUpdateStop(idx, { image_position: e.target.value as "left" | "right" })}
                              className="h-8 w-full text-xs rounded-md border border-input bg-background px-3 py-1 shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                              <option value="right">Foto na Direita (Texto na Esquerda)</option>
                              <option value="left">Foto na Esquerda (Texto na Direita)</option>
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground">Título do Capítulo</label>
                          <Input
                            value={stop.title}
                            onChange={(e) => handleUpdateStop(idx, { title: e.target.value })}
                            placeholder="Ex: O Silêncio, o Pasto de Altitude..."
                            className="h-8 text-xs font-medium"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground">Texto do Capítulo (Parágrafo 1)</label>
                          <Textarea
                            value={stop.text_1}
                            onChange={(e) => handleUpdateStop(idx, { text_1: e.target.value })}
                            rows={2}
                            className="text-xs leading-relaxed"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground">Texto do Capítulo (Parágrafo 2)</label>
                          <Textarea
                            value={stop.text_2}
                            onChange={(e) => handleUpdateStop(idx, { text_2: e.target.value })}
                            rows={2}
                            className="text-xs leading-relaxed"
                          />
                        </div>

                        {/* Upload de Foto da Parada */}
                        <ImageField
                          label={`Foto do Produto / Capítulo (${stop.title || `Parada ${idx + 1}`})`}
                          helperText="Dica: fotos em corte quadrado ou 4:3 destacam a textura artesanal."
                          value={stop.image_url}
                          onChange={(url) => handleUpdateStop(idx, { image_url: url })}
                          fallbackImage={idx === 0 ? cardQueijos : idx === 1 ? cardCachacas : cardDoces}
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">Legenda da Foto (Título)</label>
                            <Input
                              value={stop.image_caption_title}
                              onChange={(e) => handleUpdateStop(idx, { image_caption_title: e.target.value })}
                              placeholder="Ex: Maturação em Madeira"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-foreground">Legenda da Foto (Subtítulo)</label>
                            <Input
                              value={stop.image_caption_sub}
                              onChange={(e) => handleUpdateStop(idx, { image_caption_sub: e.target.value })}
                              placeholder="Ex: Leite cru, pingo natural..."
                              className="h-8 text-xs"
                            />
                          </div>
                        </div>

                        {/* Bloco Micro-Card CTA (Degustação) */}
                        <div className="p-3 bg-muted/40 rounded-lg border border-border/80 space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <span>🛒 Micro-Card de Degustação / Botão de Compra</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1 col-span-1">
                              <label className="text-[11px] text-muted-foreground">Emoji do Ícone</label>
                              <Input
                                value={stop.cta_emoji}
                                onChange={(e) => handleUpdateStop(idx, { cta_emoji: e.target.value })}
                                placeholder="🧀"
                                className="h-8 text-xs text-center font-emoji"
                              />
                            </div>
                            <div className="space-y-1 col-span-2">
                              <label className="text-[11px] text-muted-foreground">Chamada Superior</label>
                              <Input
                                value={stop.cta_pretitle}
                                onChange={(e) => handleUpdateStop(idx, { cta_pretitle: e.target.value })}
                                placeholder="Ex: Deguste esta descoberta"
                                className="h-8 text-xs"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] text-muted-foreground">Título do Micro-Card</label>
                            <Input
                              value={stop.cta_title}
                              onChange={(e) => handleUpdateStop(idx, { cta_title: e.target.value })}
                              placeholder="Ex: Queijos Artesanais da Canastra"
                              className="h-8 text-xs font-medium"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                              <label className="text-[11px] text-muted-foreground">Texto do Botão</label>
                              <Input
                                value={stop.cta_button_text}
                                onChange={(e) => handleUpdateStop(idx, { cta_button_text: e.target.value })}
                                placeholder="Ex: Ver Queijos da Canastra"
                                className="h-8 text-xs"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[11px] text-muted-foreground">Link de Destino</label>
                              <Input
                                value={stop.cta_button_link}
                                onChange={(e) => handleUpdateStop(idx, { cta_button_link: e.target.value })}
                                placeholder="Ex: /loja?categoria=queijo"
                                className="h-8 text-xs font-mono"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 4. SEÇÃO PILARES DE PRINCÍPIOS */}
            <AccordionItem value="item-pillars" className="border border-border/80 bg-card rounded-xl px-4 py-1 shadow-2xs">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs">
                    04
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Princípios e Compromissos (4 Pilares)</h3>
                    <p className="text-[11px] text-muted-foreground font-normal">Garantias éticas, origem artesanal, logística térmica e atendimento</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4 border-t border-border/50 mt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Tag Superior</label>
                    <Input
                      value={content.pillars_section_title}
                      onChange={(e) => setContent((prev) => ({ ...prev, pillars_section_title: e.target.value }))}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">Título Principal dos Pilares</label>
                    <Input
                      value={content.pillars_section_subtitle}
                      onChange={(e) => setContent((prev) => ({ ...prev, pillars_section_subtitle: e.target.value }))}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  {content.pillars.map((pillar, pIdx) => (
                    <div key={pillar.id} className="p-3 bg-muted/30 rounded-lg border border-border/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-foreground">
                          Pilar {pIdx + 1}
                        </span>
                        <select
                          value={pillar.icon}
                          onChange={(e) => handleUpdatePillar(pIdx, { icon: e.target.value as any })}
                          className="h-7 text-xs rounded border border-input bg-background px-2"
                        >
                          <option value="heart">Ícone: Coração (Relação Justa)</option>
                          <option value="shield">Ícone: Escudo (Autenticidade)</option>
                          <option value="truck">Ícone: Caminhão (Logística Térmica)</option>
                          <option value="sparkles">Ícone: Brilho (Atendimento Afetivo)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">Título do Pilar</label>
                        <Input
                          value={pillar.number_title}
                          onChange={(e) => handleUpdatePillar(pIdx, { number_title: e.target.value })}
                          className="h-8 text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] text-muted-foreground">Descrição</label>
                        <Textarea
                          value={pillar.description}
                          onChange={(e) => handleUpdatePillar(pIdx, { description: e.target.value })}
                          rows={2}
                          className="text-xs leading-relaxed"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* 5. SEÇÃO EPÍLOGO / FECHAMENTO */}
            <AccordionItem value="item-epilogue" className="border border-border/80 bg-card rounded-xl px-4 py-1 shadow-2xs">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2.5 text-left">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold text-xs">
                    05
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">Epílogo & Chamada Final (CTA)</h3>
                    <p className="text-[11px] text-muted-foreground font-normal">Foto de fundo escura, convite à mesa e botões de ação finais</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-4 space-y-4 border-t border-border/50 mt-1">
                {/* Upload Imagem de Fundo Epílogo */}
                <ImageField
                  label="Foto de Fundo do Epílogo (Mesa Posta / Queijos)"
                  helperText="Recomendado: foto de mesa com iluminação quente para fundo escuro."
                  value={content.epilogue.bg_image}
                  onChange={(url) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, bg_image: url } }))}
                  fallbackImage={heroCheeseBoard}
                />

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Etiqueta Superior</label>
                  <Input
                    value={content.epilogue.tag}
                    onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, tag: e.target.value } }))}
                    className="h-8 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Título Principal</label>
                  <Input
                    value={content.epilogue.title}
                    onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, title: e.target.value } }))}
                    className="h-8 text-xs font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground">Subtítulo / Convite</label>
                  <Textarea
                    value={content.epilogue.subtitle}
                    onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, subtitle: e.target.value } }))}
                    rows={2}
                    className="text-xs resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-lg border border-border/60">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-foreground">Botão Primário (Texto)</label>
                    <Input
                      value={content.epilogue.button_primary_text}
                      onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, button_primary_text: e.target.value } }))}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-foreground">Botão Primário (Link)</label>
                    <Input
                      value={content.epilogue.button_primary_link}
                      onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, button_primary_link: e.target.value } }))}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-muted/30 rounded-lg border border-border/60">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-foreground">Botão Secundário (Texto)</label>
                    <Input
                      value={content.epilogue.button_secondary_text}
                      onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, button_secondary_text: e.target.value } }))}
                      className="h-8 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-foreground">Botão Secundário (Link)</label>
                    <Input
                      value={content.epilogue.button_secondary_link}
                      onChange={(e) => setContent((prev) => ({ ...prev, epilogue: { ...prev.epilogue, button_secondary_link: e.target.value } }))}
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>

        {/* ── COLUNA DIREITA: LIVE PREVIEW (PRÉ-VISUALIZAÇÃO EM TEMPO REAL) ── */}
        <div className="lg:col-span-6 space-y-3 sticky top-24">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold tracking-tight text-foreground">
                Pré-visualização em Tempo Real
              </h2>
            </div>

            <div className="flex items-center gap-1 bg-muted p-0.5 rounded-lg border border-border/60">
              <Button
                type="button"
                variant={previewDevice === "desktop" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setPreviewDevice("desktop")}
                className="h-6 px-2 text-xs"
              >
                <Monitor className="h-3 w-3 mr-1" />
                Desktop
              </Button>
              <Button
                type="button"
                variant={previewDevice === "mobile" ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setPreviewDevice("mobile")}
                className="h-6 px-2 text-xs"
              >
                <Smartphone className="h-3 w-3 mr-1" />
                Mobile
              </Button>
            </div>
          </div>

          {/* Container da Live Preview */}
          <div
            className={`border border-border/80 rounded-2xl overflow-hidden bg-[#FAF7F2] shadow-md transition-all duration-300 mx-auto max-h-[calc(100vh-140px)] overflow-y-auto ${
              previewDevice === "mobile"
                ? "max-w-[375px] border-4 border-[#332A24] rounded-[36px] shadow-2xl"
                : "w-full"
            }`}
          >
            {/* 1. HERO PREVIEW */}
            <div className="relative w-full min-h-[380px] flex items-center justify-center overflow-hidden bg-[#1A1613] text-center p-6">
              <div className="absolute inset-0 z-0">
                <img
                  src={resolvePreviewImage(content.hero.bg_image, ruralLandscape)}
                  alt="Hero Fundo"
                  className="w-full h-full object-cover opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1613] via-[#1A1613]/50 to-transparent" />
              </div>

              <div className="relative z-10 max-w-xl mx-auto space-y-4">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-white/20 bg-white/10 backdrop-blur-md text-[10px] font-semibold text-white/90 uppercase tracking-widest">
                  <Compass size={11} className="text-[#C98D1B]" />
                  <span>{content.hero.pill_text}</span>
                </div>

                <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[#FAF7F2] leading-tight">
                  {content.hero.title_prefix}{" "}
                  <span className="italic font-normal text-[#E2B768]">
                    {content.hero.title_highlight}
                  </span>{" "}
                  {content.hero.title_suffix}
                </h1>

                <p className="font-sans-body text-xs sm:text-sm text-[#EAE2D5] font-light leading-relaxed">
                  {content.hero.subtitle}
                </p>

                <div className="pt-2 flex items-center justify-center gap-3 text-[10px] font-mono text-white/60 tracking-wider">
                  <span className="flex items-center gap-1">
                    <MapPin size={10} className="text-[#C91F26]" />
                    {content.hero.location}
                  </span>
                  <span>•</span>
                  <span>{content.hero.coordinates}</span>
                </div>
              </div>
            </div>

            {/* 2. MANIFESTO PREVIEW */}
            <div className="py-10 px-5 bg-[#FAF7F2] text-[#332A24] space-y-6">
              <div className="border-b border-[#E0D7C8] pb-3 flex items-center justify-between text-[10px] uppercase tracking-widest text-[#786C60] font-mono">
                <span>{content.manifesto.volume_header}</span>
                <span>{content.manifesto.volume_sub}</span>
              </div>

              <div className="space-y-4 text-xs leading-relaxed font-sans-body">
                <p className="first-letter:text-4xl first-letter:font-serif-display first-letter:font-bold first-letter:float-left first-letter:mr-2 first-letter:text-[#8B1E1E]">
                  {content.manifesto.paragraph_1}
                </p>
                <p>{content.manifesto.paragraph_2}</p>
              </div>

              {/* Pull quote */}
              <div className="p-4 border-y-2 border-[#C98D1B]/40 bg-[#F4EFE6]/60 rounded-xl relative text-center">
                <p className="font-serif-display text-sm italic text-[#1A1613] leading-relaxed">
                  “{content.manifesto.quote_text}”
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#786C60] mt-2">
                  {content.manifesto.quote_author}
                </p>
              </div>
            </div>

            {/* 3. PARADAS TEMÁTICAS PREVIEW */}
            <div className="space-y-8 bg-[#F5EFEB] py-10 px-5 border-t border-[#EAE2D5]">
              {content.stops
                .filter((s) => s.is_active)
                .map((stop, sIdx) => {
                  const fallback = sIdx === 0 ? cardQueijos : sIdx === 1 ? cardCachacas : cardDoces;
                  const imgSrc = resolvePreviewImage(stop.image_url, fallback);

                  return (
                    <div key={stop.id} className="space-y-4">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#C91F26]">
                        <Calendar size={11} />
                        <span>{stop.tag}</span>
                      </div>

                      <h3 className="font-serif-display text-lg sm:text-xl font-bold text-[#1A1613]">
                        {stop.title}
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <div className={`space-y-2 text-xs font-sans-body text-[#4A3E36] leading-relaxed ${stop.image_position === "left" ? "order-2 sm:order-2" : "order-1 sm:order-1"}`}>
                          <p>{stop.text_1}</p>
                          <p>{stop.text_2}</p>
                        </div>

                        <div className={`${stop.image_position === "left" ? "order-1 sm:order-1" : "order-2 sm:order-2"}`}>
                          <div className="relative rounded-xl overflow-hidden shadow-xs border border-[#E0D7C8] aspect-4/3">
                            <img
                              src={imgSrc}
                              alt={stop.image_alt || stop.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                            <div className="absolute bottom-2 left-2 right-2 text-white text-[10px]">
                              <p className="font-semibold">{stop.image_caption_title}</p>
                              <p className="text-[9px] text-white/70">{stop.image_caption_sub}</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Micro-Card */}
                      <div className="p-3 rounded-xl bg-white border border-[#D9CFC0] flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#FAF7F2] border border-[#EAE2D5] flex items-center justify-center text-sm">
                            {stop.cta_emoji || "🧀"}
                          </span>
                          <div>
                            <p className="text-[9px] uppercase tracking-wider font-mono text-[#786C60]">{stop.cta_pretitle}</p>
                            <h4 className="font-serif-display text-xs font-bold text-[#1A1613]">
                              {stop.cta_title}
                            </h4>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1A1613] text-white text-[10px] font-bold uppercase tracking-wider">
                          <span>{stop.cta_button_text}</span>
                          <ArrowRight size={10} />
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* 4. PILARES PREVIEW */}
            <div className="py-10 px-5 bg-[#FAF7F2] border-t border-[#EAE2D5] space-y-6">
              <div className="text-center">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#C98D1B] block mb-1">
                  {content.pillars_section_title}
                </span>
                <h3 className="font-serif-display text-base sm:text-lg font-bold text-[#1A1613]">
                  {content.pillars_section_subtitle}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {content.pillars.map((pillar) => {
                  const IconComp =
                    pillar.icon === "heart"
                      ? Heart
                      : pillar.icon === "shield"
                      ? ShieldCheck
                      : pillar.icon === "truck"
                      ? Truck
                      : Sparkles;

                  return (
                    <div key={pillar.id} className="p-3.5 rounded-xl bg-white border border-[#EAE2D5] space-y-1.5 shadow-2xs">
                      <div className="w-7 h-7 rounded-lg bg-[#FAF7F2] flex items-center justify-center text-[#8B1E1E]">
                        <IconComp size={14} />
                      </div>
                      <h4 className="font-serif-display text-xs font-bold text-[#1A1613]">
                        {pillar.number_title}
                      </h4>
                      <p className="font-sans-body text-[11px] text-[#786C60] leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5. EPÍLOGO PREVIEW */}
            <div className="py-12 px-5 bg-[#1A1613] text-[#FAF7F2] relative overflow-hidden text-center">
              <div className="absolute inset-0 z-0">
                <img
                  src={resolvePreviewImage(content.epilogue.bg_image, heroCheeseBoard)}
                  alt="Epílogo Fundo"
                  className="w-full h-full object-cover opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1A1613] via-[#1A1613]/80 to-transparent" />
              </div>

              <div className="relative z-10 max-w-sm mx-auto space-y-3">
                <span className="font-mono text-[9px] uppercase tracking-widest text-[#C98D1B] block">
                  {content.epilogue.tag}
                </span>
                <h2 className="font-serif-display text-lg sm:text-xl font-bold text-white leading-tight">
                  {content.epilogue.title}
                </h2>
                <p className="font-sans-body text-xs text-white/80 font-light leading-relaxed">
                  {content.epilogue.subtitle}
                </p>
                <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                  <span className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#C98D1B] text-[#1A1613] font-bold text-[11px] uppercase tracking-wider">
                    <span>{content.epilogue.button_primary_text}</span>
                    <ArrowRight size={12} />
                  </span>
                  <span className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-4 py-2 rounded-full border border-white/20 bg-white/5 text-white font-medium text-[11px]">
                    {content.epilogue.button_secondary_text}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
