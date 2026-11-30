import { supabaseAdmin } from './admin.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_PRODUCTS_DIR = path.resolve(__dirname, '../public/images/products');
const BUCKET = 'product-images';

async function uploadFile(filePath, destFileName) {
  const fileBuffer = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(destFileName, fileBuffer, {
      upsert: true,
      contentType,
      cacheControl: '3600',
    });

  if (error) {
    throw new Error(`Falha ao subir ${destFileName}: ${error.message}`);
  }

  const { data: { publicUrl } } = supabaseAdmin.storage
    .from(BUCKET)
    .getPublicUrl(destFileName);

  return publicUrl;
}

async function main() {
  console.log('Iniciando upload de imagens para o Supabase Storage...');

  const subdirs = fs.readdirSync(PUBLIC_PRODUCTS_DIR).filter((f) => {
    return fs.statSync(path.join(PUBLIC_PRODUCTS_DIR, f)).isDirectory();
  });

  console.log(`Encontradas ${subdirs.length} pastas de produtos.\n`);

  for (const slug of subdirs) {
    const dirPath = path.join(PUBLIC_PRODUCTS_DIR, slug);
    const files = fs.readdirSync(dirPath);

    const capaFile = files.find((f) => /^capa/i.test(f));
    const v1File = files.find((f) => /^v1/i.test(f));
    const v2File = files.find((f) => /^v2/i.test(f));

    console.log(`Processando slug: ${slug}`);

    let capaUrl = null;
    const galleryUrls = [];

    if (capaFile) {
      const destName = `${slug}-capa.png`;
      capaUrl = await uploadFile(path.join(dirPath, capaFile), destName);
      console.log(`  -> Capa enviada: ${capaUrl}`);
    }

    if (v1File) {
      const destName = `${slug}-v1.png`;
      const v1Url = await uploadFile(path.join(dirPath, v1File), destName);
      galleryUrls.push(v1Url);
      console.log(`  -> Variação 1 enviada: ${v1Url}`);
    }

    if (v2File) {
      const destName = `${slug}-v2.png`;
      const v2Url = await uploadFile(path.join(dirPath, v2File), destName);
      galleryUrls.push(v2Url);
      console.log(`  -> Variação 2 enviada: ${v2Url}`);
    }

    // Buscar produto no banco para atualizar page_content preservando os demais campos
    const { data: products, error: selectErr } = await supabaseAdmin
      .from('products')
      .select('id, page_content')
      .eq('slug', slug);

    if (selectErr) {
      console.error(`  ! Erro ao buscar produto no banco:`, selectErr);
      continue;
    }

    if (!products || products.length === 0) {
      console.warn(`  ! Nenhum produto encontrado com slug "${slug}"`);
      continue;
    }

    const product = products[0];
    const updatedPageContent = {
      ...(product.page_content || {}),
      gallery_urls: galleryUrls,
    };

    const updatePayload = {
      image_url: capaUrl || product.image_url,
      page_content: updatedPageContent,
      updated_at: new Date().toISOString(),
    };

    const { error: updateErr } = await supabaseAdmin
      .from('products')
      .update(updatePayload)
      .eq('id', product.id);

    if (updateErr) {
      console.error(`  ! Erro ao atualizar produto ID ${product.id}:`, updateErr);
    } else {
      console.log(`  -> Banco de dados atualizado com as URLs públicas do Supabase Storage!\n`);
    }
  }

  console.log('Upload de imagens e atualização de todos os produtos concluídos!');
}

main().catch((err) => {
  console.error('Erro geral:', err);
  process.exit(1);
});
