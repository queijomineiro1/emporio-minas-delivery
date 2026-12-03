// Upload de imagem de produto no mesmo bucket do Supabase que a
// aba Imagens do formulário usa ("product-images"). Devolve a URL
// pública da imagem enviada.
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "product-images";
const SUPABASE_URL = "https://daoallmgzkikyzjvupij.supabase.co";

export async function uploadProductImage(file: File): Promise<string> {
  const ext =
    file.type === "image/webp"
      ? "webp"
      : file.type === "image/png"
        ? "png"
        : "jpg";
  const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(error.message);
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}
