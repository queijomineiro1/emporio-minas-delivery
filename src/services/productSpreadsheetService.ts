import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
  emoji?: string;
}

export interface ParsedProductRow {
  rowNumber: number;
  name: string;
  sku?: string;
  categoryName: string;
  categoryId?: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  weight?: string;
  length?: number;
  width?: number;
  height?: number;
  imageUrl?: string;
  variation1Url?: string;
  variation2Url?: string;
  description?: string;
  isFeatured?: boolean;
  isValid: boolean;
  validationError?: string;
  existsInDb?: boolean;
  existingId?: number;
}

/**
 * Gera e faz o download automático da planilha modelo em Excel (.xlsx)
 */
export function exportProductTemplate(categories: CategoryRef[] = []) {
  // 1. Dados de Exemplo para a aba principal
  const templateRows = [
    {
      "Nome do Produto*": "Queijo Canastra Artesanal Meia Cura",
      "SKU": "QJC-001",
      "Categoria*": "Queijos",
      "Preço (R$)*": 89.90,
      "Preço Promocional (R$)": 79.90,
      "Estoque*": 25,
      "Peso (g ou kg)": "1kg",
      "Comprimento (cm)": 15,
      "Largura (cm)": 15,
      "Altura (cm)": 8,
      "Imagem da Capa (URL)": "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d",
      "Variação 1 (URL)": "https://images.unsplash.com/photo-1552767059-ce182ead6c1b",
      "Variação 2 (URL)": "",
      "Descrição": "Autêntico queijo da Serra da Canastra com sabor marcante e casca dourada.",
      "Destaque (Sim/Não)": "Sim",
    },
    {
      "Nome do Produto*": "Doce de Leite Viçosa Tradicional",
      "SKU": "DCL-002",
      "Categoria*": "Doces",
      "Preço (R$)*": 34.90,
      "Preço Promocional (R$)": "",
      "Estoque*": 40,
      "Peso (g ou kg)": "800g",
      "Comprimento (cm)": 10,
      "Largura (cm)": 10,
      "Altura (cm)": 12,
      "Imagem da Capa (URL)": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc",
      "Variação 1 (URL)": "",
      "Variação 2 (URL)": "",
      "Descrição": "Tradicionalíssimo doce de leite de Minas Gerais, premiado nacionalmente.",
      "Destaque (Sim/Não)": "Não",
    },
    {
      "Nome do Produto*": "Café Especial Mantiqueira de Minas",
      "SKU": "CFE-003",
      "Categoria*": "Cafés",
      "Preço (R$)*": 45.00,
      "Preço Promocional (R$)": 39.90,
      "Estoque*": 30,
      "Peso (g ou kg)": "250g",
      "Comprimento (cm)": 12,
      "Largura (cm)": 8,
      "Altura (cm)": 20,
      "Imagem da Capa (URL)": "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd",
      "Variação 1 (URL)": "",
      "Variação 2 (URL)": "",
      "Descrição": "Grãos selecionados 100% arábica com notas de chocolate, caramelo e acidez equilibrada.",
      "Destaque (Sim/Não)": "Sim",
    },
    {
      "Nome do Produto*": "Cachaça Envelhecida em Carvalho 750ml",
      "SKU": "CCH-004",
      "Categoria*": "Cachaças",
      "Preço (R$)*": 85.00,
      "Preço Promocional (R$)": 69.90,
      "Estoque*": 20,
      "Peso (g ou kg)": "750ml",
      "Comprimento (cm)": 31,
      "Largura (cm)": 10,
      "Altura (cm)": 10,
      "Imagem da Capa (URL)": "https://images.unsplash.com/photo-1569529465841-dfecdab7503b",
      "Variação 1 (URL)": "",
      "Variação 2 (URL)": "",
      "Descrição": "Cachaça artesanal de alambique envelhecida 2 anos em barris de carvalho europeu, aroma amadeirado e final sedoso.",
      "Destaque (Sim/Não)": "Sim",
    },
  ];

  // 2. Instruções e Categorias disponíveis para a aba auxiliar
  const instructionsRows = [
    { "Coluna": "Nome do Produto*", "Obrigatório": "SIM", "Regras": "Nome completo e descritivo do produto." },
    { "Coluna": "SKU", "Obrigatório": "NÃO", "Regras": "Código único do produto (ex: QJC-001). Usado para atualizar o produto se já existir." },
    { "Coluna": "Categoria*", "Obrigatório": "SIM", "Regras": "Nome de uma das categorias existentes na loja (ver tabela abaixo)." },
    { "Coluna": "Preço (R$)*", "Obrigatório": "SIM", "Regras": "Valor numérico (ex: 89.90). Usar ponto ou vírgula como separador decimal." },
    { "Coluna": "Preço Promocional (R$)", "Obrigatório": "NÃO", "Regras": "Preço com desconto. Deixe vazio se não houver promoção." },
    { "Coluna": "Estoque*", "Obrigatório": "SIM", "Regras": "Quantidade disponível (número inteiro positivo)." },
    { "Coluna": "Peso ou Volume", "Obrigatório": "NÃO", "Regras": "Ex: 500g, 1kg ou volume de garrafas (ex: 750ml, 670ml, 1L). Para garrafas, o frete calcula automaticamente o peso com o vidro (~1.300g)." },
    { "Coluna": "Comprimento / Largura / Altura", "Obrigatório": "NÃO", "Regras": "Dimensões em centímetros para cálculo de frete. Para garrafas (ml/L), o sistema usa 31x10x10cm automaticamente se vazio." },
    { "Coluna": "Imagem da Capa (URL)", "Obrigatório": "NÃO", "Regras": "Link direto da imagem na web (https://...). Não utilize caminhos locais 'C:\\...'." },
    { "Coluna": "Variação 1 / 2 (URL)", "Obrigatório": "NÃO", "Regras": "Links de fotos complementares ou outros ângulos do produto." },
    { "Coluna": "Descrição", "Obrigatório": "NÃO", "Regras": "Texto descritivo com detalhes, ingredientes e história do produto." },
    { "Coluna": "Destaque (Sim/Não)", "Obrigatório": "NÃO", "Regras": "Preencha com 'Sim' para aparecer na seção de destaques da página inicial." },
  ];

  const categoriesRows = categories.map((c) => ({
    "Nome da Categoria": c.name,
    "Slug Identificador": c.slug,
  }));

  // Criação da pasta de trabalho
  const wb = XLSX.utils.book_new();

  // Planilha 1: Modelo
  const wsModel = XLSX.utils.json_to_sheet(templateRows);
  // Ajuste de largura das colunas
  wsModel["!cols"] = [
    { wch: 38 }, // Nome do Produto
    { wch: 14 }, // SKU
    { wch: 18 }, // Categoria
    { wch: 14 }, // Preço
    { wch: 22 }, // Preço Promocional
    { wch: 10 }, // Estoque
    { wch: 16 }, // Peso
    { wch: 16 }, // Comprimento
    { wch: 14 }, // Largura
    { wch: 12 }, // Altura
    { wch: 45 }, // Imagem Capa
    { wch: 45 }, // Variação 1
    { wch: 45 }, // Variação 2
    { wch: 50 }, // Descrição
    { wch: 18 }, // Destaque
  ];
  XLSX.utils.book_append_sheet(wb, wsModel, "Modelo de Produtos");

  // Planilha 2: Instruções
  const wsInstructions = XLSX.utils.json_to_sheet(instructionsRows);
  wsInstructions["!cols"] = [{ wch: 30 }, { wch: 14 }, { wch: 65 }];
  XLSX.utils.book_append_sheet(wb, wsInstructions, "Instruções de Preenchimento");

  // Planilha 3: Categorias da Loja
  if (categoriesRows.length > 0) {
    const wsCategories = XLSX.utils.json_to_sheet(categoriesRows);
    wsCategories["!cols"] = [{ wch: 30 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(wb, wsCategories, "Categorias Disponíveis");
  }

  // Download do arquivo
  XLSX.writeFile(wb, "modelo-produtos-emporio-minas.xlsx");
}

/**
 * Lê e analisa a planilha enviada (.xlsx ou .csv)
 */
export async function parseProductSpreadsheet(
  file: File,
  categories: CategoryRef[],
  existingProducts: { id: number; name: string; sku?: string | null }[]
): Promise<ParsedProductRow[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array" });

  if (wb.SheetNames.length === 0) {
    throw new Error("O arquivo enviado não contém nenhuma planilha legível.");
  }

  // Pega a primeira aba
  const firstSheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[firstSheetName];
  const rawRows: Record<string, any>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

  if (rawRows.length === 0) {
    throw new Error("A planilha está vazia. Preencha pelo menos um produto.");
  }

  // Helper para normalizar e buscar valor da coluna mesmo com variações de acentuação/maiúsculas
  const getField = (row: Record<string, any>, ...aliases: string[]): any => {
    for (const key of Object.keys(row)) {
      const cleanKey = key.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      for (const alias of aliases) {
        const cleanAlias = alias.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        if (cleanKey === cleanAlias || cleanKey.startsWith(cleanAlias)) {
          return row[key];
        }
      }
    }
    return "";
  };

  const parsedList: ParsedProductRow[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const rowNumber = i + 2; // Linha no Excel (considerando cabeçalho na linha 1)

    const rawName = String(getField(row, "Nome do Produto", "Nome", "Produto") || "").trim();
    if (!rawName) continue; // Pula linhas totalmente em branco

    const rawSku = String(getField(row, "SKU", "Codigo", "Ref") || "").trim();
    const rawCategory = String(getField(row, "Categoria", "Departamento") || "").trim();
    const rawPrice = getField(row, "Preco", "Preço", "Valor");
    const rawSalePrice = getField(row, "Preco Promocional", "Preço Promocional", "Promoção", "Promocao");
    const rawWeight = String(getField(row, "Peso ou Volume", "Peso ou Volume (ex: 500g, 750ml)", "Volume", "Peso", "Peso (g ou kg)", "Peso (g)", "Volume (ml)") || "").trim();
    const rawLength = getField(row, "Comprimento");
    const rawWidth = getField(row, "Largura");
    const rawHeight = getField(row, "Altura");
    const rawImageUrl = String(getField(row, "Imagem da Capa", "Imagem", "Foto Capa", "Capa", "Imagem Principal") || "").trim();
    const rawVar1 = String(getField(row, "Variacao 1", "Variação 1", "Foto 1", "Imagem 1") || "").trim();
    const rawVar2 = String(getField(row, "Variacao 2", "Variação 2", "Foto 2", "Imagem 2") || "").trim();
    const rawDesc = String(getField(row, "Descricao", "Descrição", "Detalhes") || "").trim();
    const rawFeatured = String(getField(row, "Destaque", "Em Destaque", "Destaque (Sim/Não)") || "").trim().toLowerCase();

    // Validações
    let isValid = true;
    let validationError = "";

    // Preço
    let price = 0;
    if (typeof rawPrice === "number") {
      price = rawPrice;
    } else {
      const cleanPrice = String(rawPrice).replace("R$", "").replace(/\s/g, "").replace(",", ".");
      price = parseFloat(cleanPrice);
    }
    if (isNaN(price) || price < 0) {
      isValid = false;
      validationError = "Preço inválido.";
    }

    // Preço Promocional
    let salePrice: number | null = null;
    if (rawSalePrice !== "" && rawSalePrice !== undefined && rawSalePrice !== null) {
      if (typeof rawSalePrice === "number") {
        salePrice = rawSalePrice;
      } else {
        const cleanSale = String(rawSalePrice).replace("R$", "").replace(/\s/g, "").replace(",", ".");
        const parsedSale = parseFloat(cleanSale);
        if (!isNaN(parsedSale) && parsedSale > 0) {
          salePrice = parsedSale;
        }
      }
    }

    // Estoque
    let stock = 0;
    if (typeof rawStock === "number") {
      stock = Math.max(0, Math.floor(rawStock));
    } else {
      const cleanStock = parseInt(String(rawStock).replace(/\D/g, ""), 10);
      stock = isNaN(cleanStock) ? 0 : cleanStock;
    }

    // Mapeamento de Categoria robusto (compara nomes e slugs sem acento e com/sem plural)
    const normalizeStr = (s: string) =>
      String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

    const cleanCat = normalizeStr(rawCategory);
    let matchedCategory = categories.find((c) => {
      const cName = normalizeStr(c.name);
      const cSlug = normalizeStr(c.slug);
      return (
        cName === cleanCat ||
        cSlug === cleanCat ||
        cName.replace(/s$/, "") === cleanCat.replace(/s$/, "") ||
        cSlug.replace(/s$/, "") === cleanCat.replace(/s$/, "")
      );
    });

    // Se não encontrou exato, tenta aproximação ou usa padrão da loja
    if (!matchedCategory && categories.length > 0) {
      matchedCategory = categories.find((c) => {
        const cName = normalizeStr(c.name);
        return cleanCat && (cName.includes(cleanCat) || cleanCat.includes(cName));
      }) || categories.find((c) => c.slug === "queijo") || categories[0];
    }

    // O banco de dados exige o SLUG da categoria (ex: 'queijo', 'doce', 'cafe') na coluna category_id
    const categorySlug = matchedCategory?.slug || "queijo";

    // Checar se já existe no banco (por SKU ou Nome)
    const existing = existingProducts.find((p) => {
      if (rawSku && p.sku && p.sku.toLowerCase() === rawSku.toLowerCase()) return true;
      if (p.name.toLowerCase() === rawName.toLowerCase()) return true;
      return false;
    });

      const isLiquid = rawWeight.toLowerCase().includes("ml") || rawWeight.toLowerCase().includes("l") || categorySlug === "cachacas";
      const defLength = isLiquid ? 31 : 15;
      const defWidth = isLiquid ? 10 : 15;
      const defHeight = isLiquid ? 10 : 10;
      const fallbackWeight = isLiquid ? "750ml" : "500g";

      parsedList.push({
        rowNumber,
        name: rawName,
        sku: rawSku || undefined,
        categoryName: matchedCategory?.name || "Queijos",
        categoryId: categorySlug,
        price,
        salePrice,
        stock,
        weight: rawWeight || fallbackWeight,
        length: Number(rawLength) || defLength,
        width: Number(rawWidth) || defWidth,
        height: Number(rawHeight) || defHeight,
      imageUrl: rawImageUrl || "",
      variation1Url: rawVar1 || "",
      variation2Url: rawVar2 || "",
      description: rawDesc,
      isFeatured: rawFeatured === "sim" || rawFeatured === "true" || rawFeatured === "1" || rawFeatured === "s",
      isValid,
      validationError,
      existsInDb: !!existing,
      existingId: existing?.id,
    });
  }

  return parsedList;
}

/**
 * Salva os produtos analisados no banco Supabase (Upsert inteligente)
 */
export async function importProductsToDb(
  products: ParsedProductRow[],
  onProgress?: (current: number, total: number) => void
): Promise<{ created: number; updated: number; errors: string[] }> {
  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  const validProducts = products.filter((p) => p.isValid);

  for (let i = 0; i < validProducts.length; i++) {
    const item = validProducts[i];
    onProgress?.(i + 1, validProducts.length);

    try {
      // Monta galeria com variações
      const galleryUrls = [item.variation1Url, item.variation2Url].filter(Boolean) as string[];

      // Gera slug único se for novo
      const slug = item.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-+$/, "");

      const payload: Record<string, any> = {
        name: item.name,
        price: item.price,
        sale_price: item.salePrice || null,
        stock: item.stock,
        category_id: item.categoryId,
        description: item.description || "",
        weight: item.weight || "500g",
        length_cm: item.length || 15,
        width_cm: item.width || 15,
        height_cm: item.height || 10,
        is_featured: !!item.isFeatured,
        sku: item.sku || null,
      };

      if (item.imageUrl) {
        payload.image_url = item.imageUrl;
      }

      // Se existir, atualiza
      if (item.existsInDb && item.existingId) {
        payload.updated_at = new Date().toISOString();
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", item.existingId);

        if (error) {
          errors.push(`Erro ao atualizar linha ${item.rowNumber} (${item.name}): ${error.message}`);
        } else {
          updated++;
        }
      } else {
        // Se novo, insere
        payload.slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
        if (!payload.image_url) {
          payload.image_url = `${import.meta.env.BASE_URL}placeholder.svg`;
        }
        payload.page_content = {
          gallery_urls: galleryUrls,
        };

        const { error } = await supabase.from("products").insert(payload);
        if (error) {
          errors.push(`Erro ao inserir linha ${item.rowNumber} (${item.name}): ${error.message}`);
        } else {
          created++;
        }
      }
    } catch (err: any) {
      errors.push(`Falha na linha ${item.rowNumber} (${item.name}): ${err.message}`);
    }
  }

  return { created, updated, errors };
}
