import { useState, useRef } from "react";
import { Plus, X, Star, GripVertical, Upload, Loader2, ImagePlus, Info, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ImageCropper, RECOMMENDED, MIN_SIZE } from "./ImageCropper";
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

const BUCKET = "product-images";
const SUPABASE_URL = "https://daoallmgzkikyzjvupij.supabase.co";

function getPublicUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

async function uploadBlob(blob: Blob, onProgress?: (p: number) => void): Promise<string> {
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  onProgress?.(10);
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    cacheControl: "3600",
    upsert: false,
    contentType: blob.type,
  });
  onProgress?.(90);
  if (error) throw new Error(error.message);
  onProgress?.(100);
  return getPublicUrl(path);
}

function validateImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      if (img.width < MIN_SIZE.width || img.height < MIN_SIZE.height) {
        reject(new Error(`Imagem muito pequena (${img.width}×${img.height}px). Mínimo: ${MIN_SIZE.width}×${MIN_SIZE.height}px`));
      } else {
        resolve({ width: img.width, height: img.height });
      }
    };
    img.onerror = () => reject(new Error("Não foi possível ler a imagem"));
    img.src = URL.createObjectURL(file);
  });
}

type CropTarget = "main" | "var1" | "var2" | "gallery";

export function ImagesTab({ form, onChange, errors }: Props) {
  const { toast } = useToast();
  const mainInputRef = useRef<HTMLInputElement>(null);
  const var1InputRef = useRef<HTMLInputElement>(null);
  const var2InputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [uploadingTarget, setUploadingTarget] = useState<CropTarget | null>(null);
  const [progress, setProgress] = useState(0);

  // Crop state
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [cropTarget, setCropTarget] = useState<CropTarget>("main");
  const [galleryQueue, setGalleryQueue] = useState<File[]>([]);
  const [galleryQueueIdx, setGalleryQueueIdx] = useState(0);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);

  const var1Url = form.gallery_urls[0] || "";
  const var2Url = form.gallery_urls[1] || "";

  const updateVariation = (index: 0 | 1, url: string) => {
    const newGallery = [...form.gallery_urls];
    while (newGallery.length <= index) {
      newGallery.push("");
    }
    newGallery[index] = url.trim();
    // remove trailing empty strings if both are empty
    onChange({ gallery_urls: newGallery.filter((u, i) => u !== "" || i > index) });
  };

  const openCrop = (src: string, target: CropTarget) => {
    setCropSrc(src);
    setCropTarget(target);
    setCropOpen(true);
  };

  const handleFileSelect = async (file: File, target: CropTarget) => {
    if (!file.type.startsWith("image/")) {
      toast({ title: "Arquivo inválido", description: "Selecione um arquivo de imagem.", variant: "destructive" });
      return false;
    }
    try {
      await validateImageDimensions(file);
      openCrop(URL.createObjectURL(file), target);
      return true;
    } catch (err: any) {
      toast({ title: "Imagem rejeitada", description: err.message, variant: "destructive" });
      return false;
    }
  };

  const handleSingleFileInput = (target: CropTarget) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    await handleFileSelect(file, target);
  };

  const handleGalleryInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    e.target.value = "";

    const validFiles: File[] = [];
    for (const file of fileArray) {
      if (!file.type.startsWith("image/")) continue;
      try {
        await validateImageDimensions(file);
        validFiles.push(file);
      } catch (err: any) {
        toast({ title: `"${file.name}" rejeitada`, description: err.message, variant: "destructive" });
      }
    }

    if (validFiles.length === 0) return;

    setGalleryQueue(validFiles);
    setGalleryQueueIdx(0);
    setGalleryUrls([]);
    openCrop(URL.createObjectURL(validFiles[0]), "gallery");
  };

  const handleCropComplete = async (blob: Blob) => {
    setCropOpen(false);

    if (cropTarget === "main") {
      try {
        setUploadingTarget("main");
        setProgress(0);
        const url = await uploadBlob(blob, setProgress);
        onChange({ image_url: url });
        toast({ title: "Imagem da capa enviada com sucesso!" });
      } catch (err: any) {
        toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
      } finally {
        setUploadingTarget(null);
        setProgress(0);
      }
    } else if (cropTarget === "var1") {
      try {
        setUploadingTarget("var1");
        setProgress(0);
        const url = await uploadBlob(blob, setProgress);
        updateVariation(0, url);
        toast({ title: "Variação 1 enviada com sucesso!" });
      } catch (err: any) {
        toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
      } finally {
        setUploadingTarget(null);
        setProgress(0);
      }
    } else if (cropTarget === "var2") {
      try {
        setUploadingTarget("var2");
        setProgress(0);
        const url = await uploadBlob(blob, setProgress);
        updateVariation(1, url);
        toast({ title: "Variação 2 enviada com sucesso!" });
      } catch (err: any) {
        toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
      } finally {
        setUploadingTarget(null);
        setProgress(0);
      }
    } else {
      // Gallery: upload this one, then open next in queue
      try {
        setUploadingTarget("gallery");
        const url = await uploadBlob(blob);
        const newUrls = [...galleryUrls, url];
        setGalleryUrls(newUrls);

        const nextIdx = galleryQueueIdx + 1;
        if (nextIdx < galleryQueue.length) {
          setGalleryQueueIdx(nextIdx);
          setProgress(Math.round((nextIdx / galleryQueue.length) * 100));
          setTimeout(() => {
            openCrop(URL.createObjectURL(galleryQueue[nextIdx]), "gallery");
          }, 200);
        } else {
          // All done
          onChange({ gallery_urls: [...form.gallery_urls, ...newUrls] });
          toast({ title: `${newUrls.length} imagem(ns) adicionada(s) à galeria!` });
          setUploadingTarget(null);
          setProgress(0);
          setGalleryQueue([]);
        }
      } catch (err: any) {
        toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
        setUploadingTarget(null);
        setProgress(0);
        setGalleryQueue([]);
      }
    }
  };

  const handleCropClose = () => {
    setCropOpen(false);
    if (cropTarget === "gallery" && galleryUrls.length > 0) {
      onChange({ gallery_urls: [...form.gallery_urls, ...galleryUrls] });
      toast({ title: `${galleryUrls.length} imagem(ns) adicionada(s)!` });
    }
    setUploadingTarget(null);
    setProgress(0);
    setGalleryQueue([]);
  };

  const removeGalleryImage = (index: number) => {
    onChange({ gallery_urls: form.gallery_urls.filter((_, i) => i !== index) });
  };

  const setAsPrimary = (url: string, index: number) => {
    const oldPrimary = form.image_url;
    const newGallery = [...form.gallery_urls];
    newGallery.splice(index, 1);
    if (oldPrimary) newGallery.unshift(oldPrimary);
    onChange({ image_url: url, gallery_urls: newGallery });
  };

  return (
    <div className="space-y-6">
      {/* Dimension info */}
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 p-3">
        <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
        <div className="text-xs text-muted-foreground space-y-1">
          <p>
            Tamanho recomendado: <strong>{RECOMMENDED.width}×{RECOMMENDED.height}px</strong> (proporção 1:1).
            Mínimo: {MIN_SIZE.width}×{MIN_SIZE.height}px.
          </p>
          <p>
            Você pode <strong>carregar do computador</strong> (upload automático) ou <strong>colar um link da web (URL)</strong> direto.
          </p>
        </div>
      </div>

      {/* ── 1. Imagem da Capa (Principal) ── */}
      <div className="space-y-3 p-4 rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <span>Imagem da Capa (Principal)</span>
              <span className="text-destructive">*</span>
            </h3>
            <p className="text-xs text-muted-foreground">Esta é a imagem que aparece nos cards da loja e no topo da página do produto.</p>
          </div>
        </div>

        <input ref={mainInputRef} type="file" accept="image/*" className="hidden" onChange={handleSingleFileInput("main")} />

        <div className="flex flex-col sm:flex-row gap-4 items-start">
          {/* Preview Box */}
          <div className="relative w-36 h-36 flex-shrink-0 rounded-lg border border-border bg-muted/30 overflow-hidden flex items-center justify-center group">
            {form.image_url ? (
              <>
                <img src={form.image_url} alt="Capa" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => mainInputRef.current?.click()}
                    className="p-1.5 bg-white/20 hover:bg-white text-white hover:text-black rounded-full transition-colors"
                    title="Trocar arquivo do computador"
                  >
                    <Upload className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ image_url: "" })}
                    className="p-1.5 bg-destructive/80 hover:bg-destructive text-white rounded-full transition-colors"
                    title="Remover imagem"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => mainInputRef.current?.click()}
                disabled={uploadingTarget === "main"}
                className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors p-2 text-center"
              >
                {uploadingTarget === "main" ? (
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                ) : (
                  <ImagePlus className="h-6 w-6" />
                )}
                <span className="text-[11px] font-medium leading-tight">Carregar Imagem</span>
              </button>
            )}
          </div>

          {/* Upload and URL input */}
          <div className="flex-1 w-full space-y-3">
            <div>
              <Label className="text-xs font-medium text-foreground">Link da Imagem (URL web)</Label>
              <div className="flex gap-2 mt-1">
                <div className="relative flex-1">
                  <LinkIcon className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="url"
                    placeholder="https://exemplo.com/imagem-capa.jpg"
                    value={form.image_url}
                    onChange={(e) => onChange({ image_url: e.target.value.trim() })}
                    className="pl-8 text-xs h-9"
                  />
                </div>
                {form.image_url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onChange({ image_url: "" })}
                    className="h-9 px-2.5 text-xs text-muted-foreground hover:text-destructive"
                  >
                    Limpar
                  </Button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => mainInputRef.current?.click()}
                disabled={uploadingTarget === "main"}
                className="gap-2 text-xs h-8"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingTarget === "main" ? "Enviando..." : "Carregar do computador"}
              </Button>
              <span className="text-[11px] text-muted-foreground">ou cole uma URL acima</span>
            </div>

            {uploadingTarget === "main" && progress > 0 && <Progress value={progress} className="h-1.5 w-full max-w-xs" />}
            <FieldError error={errors.image_url} />
          </div>
        </div>
      </div>

      {/* ── 2. Variações de Imagem (Opcionais) ── */}
      <div className="space-y-4 p-4 rounded-xl border border-border bg-card">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Variações de Imagem (Opcionais)</h3>
          <p className="text-xs text-muted-foreground">Adicione ângulos diferentes, detalhes ou fotos cortadas do mesmo produto.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Variação 1 */}
          <div className="p-3 rounded-lg border border-border/80 bg-muted/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground">Variação de Imagem 1</Label>
              {var1Url && (
                <button
                  type="button"
                  onClick={() => updateVariation(0, "")}
                  className="text-[11px] text-muted-foreground hover:text-destructive transition-colors"
                >
                  Remover
                </button>
              )}
            </div>

            <input ref={var1InputRef} type="file" accept="image/*" className="hidden" onChange={handleSingleFileInput("var1")} />

            <div className="flex gap-3 items-center">
              <div className="w-16 h-16 rounded-md border border-border bg-background flex items-center justify-center overflow-hidden flex-shrink-0">
                {var1Url ? (
                  <img src={var1Url} alt="Variação 1" className="w-full h-full object-cover" />
                ) : (
                  <ImagePlus className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <Input
                  type="url"
                  placeholder="URL da variação 1..."
                  value={var1Url}
                  onChange={(e) => updateVariation(0, e.target.value)}
                  className="text-xs h-8"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => var1InputRef.current?.click()}
                  disabled={uploadingTarget === "var1"}
                  className="gap-1.5 text-[11px] h-7 px-2.5"
                >
                  <Upload className="h-3 w-3" />
                  {uploadingTarget === "var1" ? "Enviando..." : "Carregar do PC"}
                </Button>
              </div>
            </div>
          </div>

          {/* Variação 2 */}
          <div className="p-3 rounded-lg border border-border/80 bg-muted/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground">Variação de Imagem 2</Label>
              {var2Url && (
                <button
                  type="button"
                  onClick={() => updateVariation(1, "")}
                  className="text-[11px] text-muted-foreground hover:text-destructive transition-colors"
                >
                  Remover
                </button>
              )}
            </div>

            <input ref={var2InputRef} type="file" accept="image/*" className="hidden" onChange={handleSingleFileInput("var2")} />

            <div className="flex gap-3 items-center">
              <div className="w-16 h-16 rounded-md border border-border bg-background flex items-center justify-center overflow-hidden flex-shrink-0">
                {var2Url ? (
                  <img src={var2Url} alt="Variação 2" className="w-full h-full object-cover" />
                ) : (
                  <ImagePlus className="h-5 w-5 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <Input
                  type="url"
                  placeholder="URL da variação 2..."
                  value={var2Url}
                  onChange={(e) => updateVariation(1, e.target.value)}
                  className="text-xs h-8"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => var2InputRef.current?.click()}
                  disabled={uploadingTarget === "var2"}
                  className="gap-1.5 text-[11px] h-7 px-2.5"
                >
                  <Upload className="h-3 w-3" />
                  {uploadingTarget === "var2" ? "Enviando..." : "Carregar do PC"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Galeria Completa / Fotos Adicionais ── */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Outras Imagens da Galeria</h3>
            <p className="text-xs text-muted-foreground">Fotos adicionais que serão exibidas no carrossel de fotos do produto.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => galleryInputRef.current?.click()} disabled={uploadingTarget === "gallery"} className="gap-2 text-xs">
            {uploadingTarget === "gallery" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Adicionar Fotos
          </Button>
        </div>
        <Separator />
      </div>

      <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGalleryInput} />

      {uploadingTarget === "gallery" && progress > 0 && <Progress value={progress} className="h-1.5 max-w-xs" />}

      {form.gallery_urls.length > 0 && (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {form.gallery_urls.map((url, i) => {
            if (!url) return null;
            return (
              <div key={i} className="relative group rounded-lg border border-border overflow-hidden bg-card shadow-xs">
                <img src={url} alt={`Foto ${i + 1}`} className="aspect-square object-cover w-full" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAsPrimary(url, i)}
                    title="Definir como principal"
                    className="bg-card rounded-full p-1.5 hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(i)}
                    title="Remover"
                    className="bg-card rounded-full p-1.5 hover:bg-destructive hover:text-destructive-foreground transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-70">
                  <GripVertical className="h-4 w-4 text-white" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Crop modal */}
      <ImageCropper
        open={cropOpen}
        imageSrc={cropSrc}
        onClose={handleCropClose}
        onCropComplete={handleCropComplete}
      />
    </div>
  );
}
