import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  FileText,
  Tag,
  Truck,
  BookOpen,
  ListOrdered,
  Wine,
  Search,
  Package,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  improveProductName,
  improveProductDescription,
  generateShortDescription,
  generateProductTags,
  estimateShippingDimensions,
  generateStorySection,
  generateDetailsSection,
  generateHarmonizationSection,
  generateSeoMetadata,
} from "@/services/aiService";
import { useToast } from "@/hooks/use-toast";

export interface ProductAIGeneratorModalProps {
  product?: any | null;
  products?: any[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface OptionConfig {
  id: string;
  label: string;
  description: string;
  icon: React.ElementType;
}

const GENERATION_OPTIONS: OptionConfig[] = [
  {
    id: "name",
    label: "Nome do Produto",
    description: "Aprimora o título para deixá-lo mais atraente e comercial",
    icon: Sparkles,
  },
  {
    id: "description",
    label: "Descrição Completa (com destaques em negrito)",
    description: "Cria narrativa sensorial com termos-chave em negrito (**estiloso**)",
    icon: FileText,
  },
  {
    id: "short_description",
    label: "Descrição Curta",
    description: "Resumo marcante de até 2 linhas para os cards da loja",
    icon: FileText,
  },
  {
    id: "tags",
    label: "Tags do Produto",
    description: "Palavras-chave estratégicas para busca interna e SEO",
    icon: Tag,
  },
  {
    id: "shipping",
    label: "Dimensões e Peso para Frete",
    description: "Estima peso (g), comprimento, largura e altura da embalagem",
    icon: Truck,
  },
  {
    id: "story",
    label: "Frase Institucional / Poética",
    description: "Cria a frase de impacto e o texto afetivo da tradição mineira",
    icon: BookOpen,
  },
  {
    id: "details",
    label: "Especificações e Detalhes",
    description: "Gera características como origem, maturação e conservação",
    icon: ListOrdered,
  },
  {
    id: "harmonization",
    label: "Harmonização Gastronômica",
    description: "Sugestões de combinação com cafés, vinhos ou doces",
    icon: Wine,
  },
  {
    id: "seo",
    label: "SEO para Google",
    description: "Meta Title e Meta Description otimizados para buscadores",
    icon: Search,
  },
];

export function ProductAIGeneratorModal({
  product,
  products,
  open,
  onOpenChange,
  onSuccess,
}: ProductAIGeneratorModalProps) {
  const { toast } = useToast();

  const targetProducts = useMemo(() => {
    if (products && products.length > 0) return products;
    if (product) return [product];
    return [];
  }, [products, product]);

  const isBulk = targetProducts.length > 1;

  const [selected, setSelected] = useState<Record<string, boolean>>({
    name: true,
    description: true,
    short_description: true,
    tags: true,
    shipping: true,
    story: true,
    details: true,
    harmonization: true,
    seo: true,
  });

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStepText, setCurrentStepText] = useState("");
  const [currentProductInfo, setCurrentProductInfo] = useState("");
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  if (!open || targetProducts.length === 0) return null;

  const totalOptions = GENERATION_OPTIONS.length;
  const selectedCount = Object.values(selected).filter(Boolean).length;
  const allSelected = selectedCount === totalOptions;

  const handleToggleAll = (checked: boolean) => {
    const updated: Record<string, boolean> = {};
    GENERATION_OPTIONS.forEach((opt) => {
      updated[opt.id] = checked;
    });
    setSelected(updated);
  };

  const handleToggleOption = (id: string, checked: boolean) => {
    setSelected((prev) => ({ ...prev, [id]: checked }));
  };

  const handleGenerate = async () => {
    if (selectedCount === 0 || targetProducts.length === 0) return;
    setGenerating(true);
    setProgress(5);
    setCompletedSteps([]);
    setCurrentStepText("Iniciando assistente de IA...");

    const stepsToRun = GENERATION_OPTIONS.filter((opt) => selected[opt.id]);
    const totalStepsGlobal = targetProducts.length * stepsToRun.length;
    let globalDone = 0;

    try {
      for (let pIdx = 0; pIdx < targetProducts.length; pIdx++) {
        const prod = targetProducts[pIdx];
        setCurrentProductInfo(
          isBulk
            ? `Processando produto ${pIdx + 1} de ${targetProducts.length}: "${prod.name}"`
            : prod.name
        );

        const existingPageContent = prod.page_content || {};
        const updates: {
          name?: string;
          slug?: string;
          description?: string;
          weight?: string;
          length_cm?: number;
          width_cm?: number;
          height_cm?: number;
          page_content?: any;
        } = {
          page_content: { ...existingPageContent },
        };

        let workingName = prod.name || "";
        let workingDescription = prod.description || "";
        const category = prod.category_id || "";
        const imageUrl = prod.image_url || "";

        // 1. Nome do Produto
        if (selected.name) {
          setCurrentStepText("Aprimorando nome do produto...");
          try {
            const newName = await improveProductName(workingName);
            if (newName) {
              workingName = newName;
              updates.name = newName;
              updates.slug = newName
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/-+$/, "");
            }
          } catch (e) {
            console.warn("Erro no passo de nome:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-name`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 2. Descrição Completa
        if (selected.description) {
          setCurrentStepText("Criando descrição sensorial com destaques em negrito...");
          try {
            const newDesc = await improveProductDescription({
              productName: workingName,
              currentDescription: workingDescription,
              imageUrl,
              mode: workingDescription ? "text" : imageUrl ? "image" : "name",
            });
            if (newDesc) {
              workingDescription = newDesc;
              updates.description = newDesc;
            }
          } catch (e) {
            console.warn("Erro no passo de descrição:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-description`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 3. Descrição Curta
        if (selected.short_description) {
          setCurrentStepText("Criando descrição curta para os cards...");
          try {
            const shortDesc = await generateShortDescription({
              productName: workingName,
              description: workingDescription,
              category,
            });
            if (shortDesc) {
              updates.page_content.short_description = shortDesc;
            }
          } catch (e) {
            console.warn("Erro no passo de descrição curta:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-short_description`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 4. Tags
        if (selected.tags) {
          setCurrentStepText("Gerando tags para busca e indexação...");
          try {
            const tags = await generateProductTags({
              productName: workingName,
              description: workingDescription,
              category,
            });
            if (tags) {
              updates.page_content.tags = tags;
            }
          } catch (e) {
            console.warn("Erro no passo de tags:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-tags`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 5. Dimensões e Peso
        if (selected.shipping) {
          setCurrentStepText("Estimando dimensões e peso para frete...");
          try {
            const dims = await estimateShippingDimensions({
              productName: workingName,
              description: workingDescription,
              imageUrl,
            });
            updates.weight = dims.weight;
            updates.length_cm = Number(dims.length) || 15;
            updates.width_cm = Number(dims.width) || 15;
            updates.height_cm = Number(dims.height) || 10;
          } catch (e) {
            console.warn("Erro no passo de frete:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-shipping`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 6. Frase Institucional (Story)
        if (selected.story) {
          setCurrentStepText("Criando frase poética e história do produto...");
          try {
            const story = await generateStorySection({
              productName: workingName,
              description: workingDescription,
              category,
            });
            updates.page_content.story = {
              ...(updates.page_content.story || {}),
              enabled: true,
              title: story.title,
              text: story.text,
            };
          } catch (e) {
            console.warn("Erro no passo de story:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-story`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 7. Detalhes / Especificações
        if (selected.details) {
          setCurrentStepText("Elaborando características artesanais...");
          try {
            const details = await generateDetailsSection({
              productName: workingName,
              description: workingDescription,
              category,
            });
            updates.page_content.details = {
              ...(updates.page_content.details || {}),
              enabled: true,
              items: details,
            };
          } catch (e) {
            console.warn("Erro no passo de detalhes:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-details`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 8. Harmonização
        if (selected.harmonization) {
          setCurrentStepText("Sugerindo harmonizações gastronômicas...");
          try {
            const harm = await generateHarmonizationSection({
              productName: workingName,
              description: workingDescription,
              category,
            });
            updates.page_content.harmonization = {
              ...(updates.page_content.harmonization || {}),
              enabled: true,
              title: harm.title,
              subtitle: harm.subtitle,
            };
          } catch (e) {
            console.warn("Erro no passo de harmonização:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-harmonization`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // 9. SEO
        if (selected.seo) {
          setCurrentStepText("Otimizando metadados para Google...");
          try {
            const seo = await generateSeoMetadata({
              productName: workingName,
              description: workingDescription,
              category,
            });
            updates.page_content.seo_title = seo.seoTitle;
            updates.page_content.meta_description = seo.metaDescription;
          } catch (e) {
            console.warn("Erro no passo de SEO:", e);
          }
          globalDone++;
          setCompletedSteps((prev) => [...prev, `${prod.id}-seo`]);
          setProgress(Math.round((globalDone / totalStepsGlobal) * 90));
        }

        // Salva o produto atual no Supabase
        const payload: any = {
          updated_at: new Date().toISOString(),
          page_content: updates.page_content,
        };
        if (updates.name) payload.name = updates.name;
        if (updates.slug) payload.slug = updates.slug;
        if (updates.description) payload.description = updates.description;
        if (updates.weight) payload.weight = updates.weight;
        if (updates.length_cm != null) payload.length_cm = updates.length_cm;
        if (updates.width_cm != null) payload.width_cm = updates.width_cm;
        if (updates.height_cm != null) payload.height_cm = updates.height_cm;

        await supabase.from("products").update(payload).eq("id", prod.id);
      }

      setProgress(100);
      setCurrentStepText("Tudo pronto! Conteúdos gerados e salvos com sucesso.");

      toast({
        title: "Geração concluída com sucesso!",
        description: isBulk
          ? `Foram atualizados ${targetProducts.length} produtos no catálogo.`
          : `Foram gerados e salvos ${stepsToRun.length} campos para "${targetProducts[0].name}".`,
      });

      setTimeout(() => {
        setGenerating(false);
        onOpenChange(false);
        onSuccess();
      }, 1200);
    } catch (err: any) {
      toast({
        title: "Erro durante a geração",
        description: err?.message || "Ocorreu um erro ao conectar à IA.",
        variant: "destructive",
      });
      setGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !generating && onOpenChange(v)}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-serif font-bold">
                {isBulk ? `Gerar Conteúdos com IA em Lote` : "Gerar Conteúdo com IA"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {isBulk
                  ? `Aplicando a ${targetProducts.length} produtos selecionados`
                  : targetProducts[0]?.name}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {generating ? (
            <div className="py-6 space-y-6">
              <div className="text-center space-y-2">
                <div className="inline-flex p-3 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 animate-pulse">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="font-medium text-base text-foreground">
                  Gerando conteúdos com inteligência artificial...
                </h3>
                {currentProductInfo && (
                  <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                    {currentProductInfo}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">{currentStepText}</p>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5 px-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Progresso geral</span>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    {progress}%
                  </span>
                </div>
                <Progress value={progress} className="h-2.5 bg-muted" />
              </div>

              {/* Options list showing active steps */}
              <div className="space-y-1.5 max-h-52 overflow-y-auto border border-border/60 rounded-lg p-3 bg-muted/20 text-xs">
                {GENERATION_OPTIONS.filter((opt) => selected[opt.id]).map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between py-1 px-1.5"
                  >
                    <span className="text-foreground font-medium">{opt.label}</span>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* If bulk, show badge alert */}
              {isBulk && (
                <div className="flex items-center gap-2 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-900 dark:text-amber-200">
                  <Package className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    Você selecionou <strong>{targetProducts.length} produtos</strong>. As opções marcadas abaixo serão geradas e salvas individualmente para cada um deles.
                  </span>
                </div>
              )}

              {/* Toggle all card */}
              <div className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-muted/40">
                <div>
                  <Label htmlFor="toggle-all" className="text-sm font-semibold cursor-pointer">
                    Marcar todas as opções
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Gera e preenche todos os campos {isBulk ? "dos produtos selecionados" : "do produto"}
                  </p>
                </div>
                <Switch
                  id="toggle-all"
                  checked={allSelected}
                  onCheckedChange={handleToggleAll}
                />
              </div>

              {/* Options list */}
              <div className="space-y-2">
                {GENERATION_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isChecked = !!selected[opt.id];
                  return (
                    <label
                      key={opt.id}
                      htmlFor={`opt-${opt.id}`}
                      className={`flex items-start justify-between gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
                        isChecked
                          ? "border-amber-500/40 bg-amber-500/5 dark:bg-amber-950/20"
                          : "border-border hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`p-1.5 rounded-md mt-0.5 ${
                            isChecked
                              ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-foreground">
                            {opt.label}
                          </p>
                          <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                            {opt.description}
                          </p>
                        </div>
                      </div>
                      <Switch
                        id={`opt-${opt.id}`}
                        checked={isChecked}
                        onCheckedChange={(c) => handleToggleOption(opt.id, c)}
                        className="mt-1"
                      />
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        {!generating && (
          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/10 flex items-center justify-between sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {selectedCount} de {totalOptions} opções selecionadas
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                disabled={selectedCount === 0}
                onClick={handleGenerate}
                className="bg-amber-600 hover:bg-amber-700 text-white gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {isBulk
                    ? `Gerar para ${targetProducts.length} Produtos (${selectedCount})`
                    : `Gerar com IA (${selectedCount})`}
                </span>
              </Button>
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
