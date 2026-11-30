// ══════════════════════════════════════════════════════════════
// Catálogo de TESTE do delivery (SOMENTE TESTE).
//
// Estes 13 produtos foram vistos no site https://emporiominas300.com.br/
// em 30/11/2026, somente leitura, sem compra. Os preços e pesos abaixo
// são exatamente os exibidos no site naquela data: "price" é o preço
// antigo (riscado) e "sale_price" é o preço promocional.
//
// Este catálogo é usado APENAS como fallback local: ele só aparece
// quando a consulta de produtos ao Supabase retorna erro ou retorna
// vazia (veja src/services/productsService.ts). Se o Supabase tiver
// produtos, os produtos do Supabase são usados e este arquivo é
// ignorado. Nada aqui é inserido no banco de dados.
//
// Imagem: nenhum arquivo de foto de produto foi copiado do site.
// Todos os itens usam /placeholder.svg (que já existe em public/)
// até as fotos reais serem ligadas. Estoque: valor de teste, não é
// o estoque real da loja.
// ══════════════════════════════════════════════════════════════

import type { Category, PaginatedResult, Product } from "@/types";

const TEST_STAMP = "2026-11-30T00:00:00.000Z";
const PLACEHOLDER_IMAGE = `${import.meta.env.BASE_URL}placeholder.svg`;

export const DELIVERY_TEST_CATEGORIES: Category[] = [
  { id: 901, name: "Queijos", slug: "queijo", emoji: "", image_url: "", sort_order: 1, created_at: TEST_STAMP },
  { id: 902, name: "Doces", slug: "doce", emoji: "", image_url: "", sort_order: 2, created_at: TEST_STAMP },
  { id: 903, name: "Charcutaria", slug: "carnes", emoji: "", image_url: "", sort_order: 3, created_at: TEST_STAMP },
  { id: 904, name: "Cachaças", slug: "cachacas", emoji: "", image_url: "", sort_order: 4, created_at: TEST_STAMP },
];

function testProduct(
  id: number,
  name: string,
  slug: string,
  category_id: string,
  price: number,
  sale_price: number,
  weight: string,
  sort_order: number,
  is_featured: boolean,
): Product {
  return {
    id,
    name,
    slug,
    category_id,
    description: name,
    short_description: weight,
    price,
    sale_price,
    image_url: PLACEHOLDER_IMAGE,
    weight,
    is_featured,
    // Estoque de teste, para permitir adicionar ao carrinho nos testes.
    stock: 10,
    sort_order,
    created_at: TEST_STAMP,
    updated_at: TEST_STAMP,
    page_content: {},
  };
}

export const DELIVERY_TEST_PRODUCTS: Product[] = [
  // Queijos.
  // Peso do Capelavelha exibido no site como "600", sem unidade
  // visível: mantido exatamente como "600", sem acrescentar "g".
  testProduct(9001, "Queijo Capelavelha Artesanal da Serra", "queijo-capelavelha-artesanal-da-serra", "queijo", 200.0, 179.9, "600", 1, true),
  testProduct(9002, "Queijo Minas Artesanal Canastra", "queijo-minas-artesanal-canastra", "queijo", 93.0, 58.0, "620g", 2, true),
  testProduct(9003, "Trança Tradicional de Queijo", "tranca-tradicional-de-queijo", "queijo", 59.0, 38.0, "400g", 3, false),
  testProduct(
    9004,
    "Queijo Artesanal de Alagoa Tradicional – Sítio Pinheirinho",
    "queijo-artesanal-de-alagoa-tradicional-sitio-pinheirinho",
    "queijo",
    130.0,
    87.0,
    "550g",
    4,
    false,
  ),
  // Doces.
  testProduct(9005, "Fondant de Leite em Tabletes Tenére", "fondant-de-leite-em-tabletes-tenere", "doce", 38.0, 25.99, "500g", 5, true),
  testProduct(9006, "Doce de Leite Viçosa Tradicional", "doce-de-leite-vicosa-tradicional", "doce", 58.0, 39.9, "400g", 6, false),
  testProduct(9007, "Cocada em Tabletes Tenére", "cocada-em-tabletes-tenere", "doce", 38.0, 25.99, "500g", 7, false),
  // Charcutaria (categoria "carnes" no banco, menu Charcutaria).
  testProduct(
    9008,
    "Picanha Temperada Cozida e Defumada Sullatto",
    "picanha-temperada-cozida-e-defumada-sullatto",
    "carnes",
    89.9,
    55.0,
    "520g",
    8,
    false,
  ),
  testProduct(
    9009,
    "Salame Tipo Italiano Fatiado – Vila Caipira",
    "salame-tipo-italiano-fatiado-vila-caipira",
    "carnes",
    32.0,
    19.9,
    "100g",
    9,
    false,
  ),
  testProduct(9010, "Copa Fatiada Juliatto", "copa-fatiada-juliatto", "carnes", 35.0, 21.9, "100g", 10, false),
  // Cachaças.
  testProduct(
    9011,
    "Cachaça Vale da Canastra 720ml – Embalagem de Palha",
    "cachaca-vale-da-canastra-720ml-embalagem-de-palha",
    "cachacas",
    210.0,
    129.9,
    "720ml",
    11,
    true,
  ),
  testProduct(
    9012,
    "Cachaça Vale da Canastra 720ml – Filtrada no Carvão Vegetal",
    "cachaca-vale-da-canastra-720ml-filtrada-no-carvao-vegetal",
    "cachacas",
    120.0,
    89.9,
    "720ml",
    12,
    false,
  ),
  testProduct(
    9013,
    "Cachaça Vale da Canastra Original 750ml",
    "cachaca-vale-da-canastra-original-750ml",
    "cachacas",
    190.0,
    119.9,
    "750ml",
    13,
    false,
  ),
];

export function getDeliveryTestCategories(): Category[] {
  return [...DELIVERY_TEST_CATEGORIES];
}

export function getDeliveryTestActiveCategories(): Category[] {
  const activeSlugs = new Set(DELIVERY_TEST_PRODUCTS.map((p) => p.category_id));
  return DELIVERY_TEST_CATEGORIES.filter((c) => activeSlugs.has(c.slug));
}

export function filterDeliveryTestProducts(filters?: {
  category?: string;
  featured?: boolean;
  search?: string;
  page?: number;
  perPage?: number;
}): PaginatedResult<Product> {
  const page = filters?.page ?? 1;
  const perPage = filters?.perPage ?? 20;
  let list = [...DELIVERY_TEST_PRODUCTS].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
  if (filters?.category) list = list.filter((p) => p.category_id === filters.category);
  if (filters?.featured) list = list.filter((p) => p.is_featured);
  if (filters?.search) {
    const q = filters.search.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category_id.toLowerCase().includes(q),
    );
  }
  const total = list.length;
  const from = (page - 1) * perPage;
  return {
    data: list.slice(from, from + perPage),
    count: total,
    page,
    per_page: perPage,
    total_pages: Math.ceil(total / perPage),
  };
}

export function getDeliveryTestFeaturedProducts(): Product[] {
  return DELIVERY_TEST_PRODUCTS.filter((p) => p.is_featured);
}

export function getDeliveryTestProductBySlug(slug: string): Product | undefined {
  return DELIVERY_TEST_PRODUCTS.find((p) => p.slug === slug);
}

export function getDeliveryTestProductsByCategory(categorySlug: string): Product[] {
  return DELIVERY_TEST_PRODUCTS.filter((p) => p.category_id === categorySlug);
}

export function searchDeliveryTestProducts(query: string): Product[] {
  const q = query.toLowerCase();
  return DELIVERY_TEST_PRODUCTS.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category_id.toLowerCase().includes(q),
  );
}
