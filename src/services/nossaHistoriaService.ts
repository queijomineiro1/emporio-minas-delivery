import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_NOSSA_HISTORIA_CONTENT, NossaHistoriaContent } from "@/types/nossaHistoria";

const PAGE_ID = "nossa-historia";
const STORAGE_BUCKET = "product-images";

/**
 * Busca o conteúdo atual da página Nossa História.
 * Se não existir no banco de dados, retorna o conteúdo padrão completo.
 */
export async function getNossaHistoriaContent(): Promise<NossaHistoriaContent> {
  try {
    const { data, error } = await (supabase as any)
      .from("site_pages")
      .select("content")
      .eq("id", PAGE_ID)
      .maybeSingle();

    if (error) {
      console.warn("Aviso ao carregar site_pages/nossa-historia, usando padrão:", error.message);
      return DEFAULT_NOSSA_HISTORIA_CONTENT;
    }

    if (!data || !data.content) {
      return DEFAULT_NOSSA_HISTORIA_CONTENT;
    }

    // Mesclagem defensiva com o padrão para garantir integridade caso novas propriedades sejam adicionadas
    const loadedContent = data.content as Partial<NossaHistoriaContent>;
    return {
      hero: { ...DEFAULT_NOSSA_HISTORIA_CONTENT.hero, ...(loadedContent.hero || {}) },
      manifesto: { ...DEFAULT_NOSSA_HISTORIA_CONTENT.manifesto, ...(loadedContent.manifesto || {}) },
      stops: Array.isArray(loadedContent.stops) && loadedContent.stops.length > 0 
        ? loadedContent.stops 
        : DEFAULT_NOSSA_HISTORIA_CONTENT.stops,
      pillars_section_title: loadedContent.pillars_section_title || DEFAULT_NOSSA_HISTORIA_CONTENT.pillars_section_title,
      pillars_section_subtitle: loadedContent.pillars_section_subtitle || DEFAULT_NOSSA_HISTORIA_CONTENT.pillars_section_subtitle,
      pillars: Array.isArray(loadedContent.pillars) && loadedContent.pillars.length > 0
        ? loadedContent.pillars
        : DEFAULT_NOSSA_HISTORIA_CONTENT.pillars,
      epilogue: { ...DEFAULT_NOSSA_HISTORIA_CONTENT.epilogue, ...(loadedContent.epilogue || {}) },
    };
  } catch (err: any) {
    console.error("Erro inesperado ao buscar conteúdo:", err);
    return DEFAULT_NOSSA_HISTORIA_CONTENT;
  }
}

/**
 * Salva as alterações da página Nossa História no banco de dados.
 */
export async function saveNossaHistoriaContent(
  content: NossaHistoriaContent
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await (supabase as any)
      .from("site_pages")
      .upsert(
        {
          id: PAGE_ID,
          title: "Nossa História",
          content,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (error) {
      console.error("Erro ao salvar página Nossa História:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: any) {
    console.error("Exceção ao salvar página:", err);
    return { success: false, error: err.message || "Erro desconhecido ao salvar" };
  }
}

/**
 * Faz upload de imagem para o Supabase Storage e retorna a URL pública gerada.
 */
export async function uploadNossaHistoriaImage(file: File): Promise<string> {
  const fileExt = file.name.split(".").pop();
  const cleanBaseName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .toLowerCase();
  const filePath = `site-pages/${Date.now()}_${cleanBaseName}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Falha no upload da imagem: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error("Não foi possível gerar a URL pública da imagem.");
  }

  return data.publicUrl;
}
