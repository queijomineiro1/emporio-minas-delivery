import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.substring(0, idx).trim();
      let val = trimmed.substring(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.substring(1, val.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://daoallmgzkikyzjvupij.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY not configured.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = 'product-images';

async function main() {
  const jsonPath = path.resolve(__dirname, 'products_to_import.json');
  if (!fs.existsSync(jsonPath)) {
    console.error('JSON file not found:', jsonPath);
    process.exit(1);
  }

  const products = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  console.log(`Starting import of ${products.length} products...\n`);

  const results = [];

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    console.log(`[${i + 1}/${products.length}] Processing: ${p.name}`);

    let imageUrl = null;

    // 1. Upload image if file exists
    if (p.image_file && fs.existsSync(p.image_file)) {
      const fileBuffer = fs.readFileSync(p.image_file);
      const ext = path.extname(p.image_file).toLowerCase().replace('.', '') || 'png';
      const storagePath = `${p.slug}-capa.${ext}`;

      console.log(`  -> Uploading image (${(fileBuffer.length / 1024).toFixed(1)} KB) to ${BUCKET}/${storagePath}...`);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, fileBuffer, {
          contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
          upsert: true,
          cacheControl: '3600',
        });

      if (uploadError) {
        console.error(`  ⚠️ Image upload failed: ${uploadError.message}`);
      } else {
        imageUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${storagePath}`;
        console.log(`  -> Image uploaded successfully: ${imageUrl}`);
      }
    } else {
      console.warn(`  ⚠️ Image file not found: ${p.image_file}`);
    }

    // 2. Check if product already exists by slug
    const { data: existing } = await supabase
      .from('products')
      .select('id')
      .eq('slug', p.slug)
      .maybeSingle();

    const productPayload = {
      name: p.name,
      slug: p.slug,
      category_id: p.category_id,
      price: p.price,
      sale_price: p.sale_price,
      stock: p.stock,
      weight: p.weight,
      length_cm: p.length_cm,
      width_cm: p.width_cm,
      height_cm: p.height_cm,
      is_featured: p.is_featured,
      description: p.description,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };

    let savedProduct = null;
    let action = '';

    if (existing) {
      console.log(`  -> Updating existing product ID ${existing.id}...`);
      const { data, error } = await supabase
        .from('products')
        .update(productPayload)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Update error: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'UPDATED';
      }
    } else {
      console.log(`  -> Inserting new product...`);
      const { data, error } = await supabase
        .from('products')
        .insert({
          ...productPayload,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Insert error: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'INSERTED';
      }
    }

    if (savedProduct) {
      console.log(`  ✅ Product saved (ID ${savedProduct.id}) [${action}]\n`);
      results.push({
        id: savedProduct.id,
        name: savedProduct.name,
        category: savedProduct.category_id,
        price: `R$ ${Number(savedProduct.price).toFixed(2)}`,
        sale_price: savedProduct.sale_price ? `R$ ${Number(savedProduct.sale_price).toFixed(2)}` : '-',
        stock: savedProduct.stock,
        weight: `${savedProduct.weight}g`,
        featured: savedProduct.is_featured ? 'SIM' : 'NÃO',
        status: action,
      });
    }
  }

  console.log('================================================================');
  console.log(`IMPORT COMPLETE! Total processed: ${results.length}/${products.length}`);
  console.log('================================================================');
  console.table(results);
}

main().catch((err) => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
