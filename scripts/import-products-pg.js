import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import xlsx from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env if not already loaded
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

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL not found');
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

const EXCEL_PATH = "C:\\Users\\crist\\Desktop\\Emporio\\modelo-produtos-emporio-minas.xlsx";
const PUBLIC_PRODUCTS_DIR = path.resolve(__dirname, "../public/images/products");

function generateSlug(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function run() {
  await client.connect();
  console.log("Conectado ao PostgreSQL com sucesso.");

  const wb = xlsx.readFile(EXCEL_PATH);
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rawRows = xlsx.utils.sheet_to_json(sheet);

  const validRows = rawRows.filter((r) => r["Nome do Produto*"] && String(r["Nome do Produto*"]).trim().length > 0);
  console.log(`Encontrados ${validRows.length} produtos para cadastrar/atualizar.\n`);

  for (let i = 0; i < validRows.length; i++) {
    const row = validRows[i];
    const name = String(row["Nome do Produto*"]).trim();
    const slug = generateSlug(name);
    const categoryRaw = String(row["Categoria*"] || "Queijos").toLowerCase();
    const category_id = categoryRaw.includes("doce") ? "doce" : categoryRaw.includes("cafe") ? "cafe" : categoryRaw.includes("kit") ? "kits" : "queijo";
    const price = Number(row["Preço (R$)*"]) || 0;
    const sale_price = row["Preço Promocional (R$)"] ? Number(row["Preço Promocional (R$)"]) : null;
    const stock = row["Estoque*"] != null ? Number(row["Estoque*"]) : 25;
    const weight = row["Peso (g ou kg)"] ? String(row["Peso (g ou kg)"]).trim() : "500g";
    const is_featured = String(row["Destaque (Sim/Não)"] || "").toLowerCase().includes("sim");
    const imageFolder = row["Pasta de imagens"] ? String(row["Pasta de imagens"]).trim() : "";

    console.log(`[${i + 1}/${validRows.length}] Processando: "${name}" (${slug})`);

    let image_url = "";
    const gallery_urls = [];

    const productTargetDir = path.join(PUBLIC_PRODUCTS_DIR, slug);
    if (!fs.existsSync(productTargetDir)) {
      fs.mkdirSync(productTargetDir, { recursive: true });
    }

    // Copia se houver pasta de origem
    if (imageFolder && fs.existsSync(imageFolder)) {
      const files = fs.readdirSync(imageFolder);
      const capaFile = files.find((f) => /^capa/i.test(f));
      const v1File = files.find((f) => /^v1/i.test(f));
      const v2File = files.find((f) => /^v2/i.test(f));

      if (capaFile) {
        fs.copyFileSync(path.join(imageFolder, capaFile), path.join(productTargetDir, capaFile));
        image_url = `/images/products/${slug}/${capaFile}`;
      }
      if (v1File) {
        fs.copyFileSync(path.join(imageFolder, v1File), path.join(productTargetDir, v1File));
        gallery_urls.push(`/images/products/${slug}/${v1File}`);
      }
      if (v2File) {
        fs.copyFileSync(path.join(imageFolder, v2File), path.join(productTargetDir, v2File));
        gallery_urls.push(`/images/products/${slug}/${v2File}`);
      }
    } else if (fs.existsSync(productTargetDir)) {
      // Já foram copiadas anteriormente
      const files = fs.readdirSync(productTargetDir);
      const capaFile = files.find((f) => /^capa/i.test(f));
      const v1File = files.find((f) => /^v1/i.test(f));
      const v2File = files.find((f) => /^v2/i.test(f));
      if (capaFile) image_url = `/images/products/${slug}/${capaFile}`;
      if (v1File) gallery_urls.push(`/images/products/${slug}/${v1File}`);
      if (v2File) gallery_urls.push(`/images/products/${slug}/${v2File}`);
    }

    console.log(`  -> Capa: ${image_url}`);
    console.log(`  -> Galeria (${gallery_urls.length}):`, gallery_urls);

    const sku = `QJ-${String(i + 1).padStart(3, "0")}`;

    const defaultPageContent = {
      gallery_urls,
      short_description: `${name} legítimo, receita tradicional mineira com sabor inconfundível.`,
      tags: ["queijo", "artesanal", "minas gerais", "canastra", "emporio minas"],
      is_active: true,
      product_type: "simple",
      stock_status: stock > 0 ? "in_stock" : "out_of_stock",
      story: {
        enabled: true,
        title: "A tradição e o sabor autêntico das montanhas de Minas.",
        text: `O **${name}** é produzido por mestres queijeiros dedicados a manter vivo o saber ancestral mineiro. Cada peça é curada com respeito ao tempo, conferindo sabor autêntico e inesquecível.`
      },
      details: {
        enabled: true,
        items: [
          { id: "1", icon: "mountain", label: "Origem", value: "Minas Gerais, Brasil" },
          { id: "2", icon: "hand", label: "Produção", value: "100% Artesanal e familiar" },
          { id: "3", icon: "leaf", label: "Conservação", value: "Conservar em local fresco e arejado" }
        ]
      },
      harmonization: {
        enabled: true,
        title: "Harmoniza perfeitamente com",
        subtitle: "Combine com um café especial coado na hora, vinhos finos ou doces mineiros em calda.",
        product_slugs: []
      },
      recommendations: {
        enabled: true,
        mode: "auto_category",
        title: "Outros sabores que você vai amar",
        subtitle: "",
        product_slugs: []
      },
      reviews: {
        enabled: true,
        title: "Quem já experimentou",
        items: []
      },
      sensorial: {
        enabled: false,
        title: "Notas e Experiência",
        description: "",
        intensity: 3,
        texture: "",
        aroma: "",
        finish: ""
      }
    };

    const richDescription = `O **${name}** é uma joia da gastronomia artesanal mineira. Produzido com todo o **afeto e tradição** das famílias do campo, entrega **sabor marcante**, **textura nobre** e uma experiência sensorial única para compartilhar nos melhores momentos à mesa. Harmoniza com um bom **café coado**, **vinhos encorpados** e doces em compota típicos de Minas Gerais.`;

    // Check if product exists by slug or name
    const checkRes = await client.query(
      `SELECT id FROM products WHERE slug = $1 OR name = $2 LIMIT 1`,
      [slug, name]
    );

    if (checkRes.rows.length > 0) {
      const existingId = checkRes.rows[0].id;
      console.log(`  -> Atualizando produto existente ID: ${existingId}...`);
      await client.query(
        `UPDATE products SET 
          name = $1,
          slug = $2,
          category_id = $3,
          description = $4,
          price = $5,
          sale_price = $6,
          stock = $7,
          weight = $8,
          sku = $9,
          image_url = $10,
          is_featured = $11,
          length_cm = $12,
          width_cm = $13,
          height_cm = $14,
          page_content = $15,
          updated_at = NOW()
        WHERE id = $16`,
        [
          name,
          slug,
          category_id,
          richDescription,
          price,
          sale_price,
          stock,
          weight,
          sku,
          image_url,
          is_featured,
          15, // length_cm
          15, // width_cm
          10, // height_cm
          JSON.stringify(defaultPageContent),
          existingId
        ]
      );
      console.log(`  -> Atualizado com sucesso!`);
    } else {
      console.log(`  -> Inserindo novo produto...`);
      await client.query(
        `INSERT INTO products (
          name, slug, category_id, description, price, sale_price, stock, weight, sku, 
          image_url, is_featured, length_cm, width_cm, height_cm, page_content, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW(), NOW()
        )`,
        [
          name,
          slug,
          category_id,
          richDescription,
          price,
          sale_price,
          stock,
          weight,
          sku,
          image_url,
          is_featured,
          15,
          15,
          10,
          JSON.stringify(defaultPageContent)
        ]
      );
      console.log(`  -> Inserido com sucesso!`);
    }
  }

  console.log("\nTodos os produtos foram cadastrados/atualizados com sucesso!");
  await client.end();
}

run().catch(async (err) => {
  console.error("Erro durante o processamento:", err);
  try {
    await client.end();
  } catch (e) {}
  process.exit(1);
});
