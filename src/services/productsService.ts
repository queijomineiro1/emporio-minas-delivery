import type { Product, Category, PaginatedResult, ServiceResponse } from "@/types";
import { supabase } from "@/integrations/supabase/client";
// Catálogo de TESTE do delivery. Só é usado como fallback quando a
// consulta ao Supabase retorna erro ou retorna vazia. Se o Supabase
// tiver produtos, este catálogo é ignorado. Nada é escrito no banco.
import {
  filterDeliveryTestProducts,
  getDeliveryTestActiveCategories,
  getDeliveryTestCategories,
  getDeliveryTestFeaturedProducts,
  getDeliveryTestProductBySlug,
  getDeliveryTestProductsByCategory,
  searchDeliveryTestProducts,
} from "@/data/deliveryTestProducts";

const toProduct = (row: any): Product => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  category_id: row.category_id,
  description: row.description,
  short_description: row.page_content?.short_description || "",
  price: Number(row.price),
  sale_price: row.sale_price != null ? Number(row.sale_price) : null,
  image_url: row.image_url,
  weight: row.weight,
  is_featured: row.is_featured,
  stock: row.stock,
  sort_order: row.sort_order != null ? Number(row.sort_order) : 0,
  created_at: row.created_at,
  updated_at: row.updated_at,
  page_content: row.page_content || {},
});

const toCategory = (row: any): Category => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  emoji: row.emoji,
  image_url: row.image_url,
  sort_order: row.sort_order,
  created_at: row.created_at,
});

export async function getCategories(): Promise<ServiceResponse<Category[]>> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order");
  // Fallback de TESTE: erro ou lista vazia no Supabase.
  if (error || !data || data.length === 0) {
    return { data: getDeliveryTestCategories(), error: null };
  }
  return { data: data.map(toCategory), error: null };
}

export async function getActiveCategories(): Promise<ServiceResponse<Category[]>> {
  const [catRes, prodRes] = await Promise.all([
    supabase.from("categories").select("*").order("sort_order"),
    supabase.from("products").select("category_id"),
  ]);

  // Fallback de TESTE: erro nas categorias ou nenhum produto no Supabase.
  if (catRes.error || !catRes.data || catRes.data.length === 0) {
    return { data: getDeliveryTestActiveCategories(), error: null };
  }
  if (prodRes.error || !prodRes.data || prodRes.data.length === 0) {
    return { data: getDeliveryTestActiveCategories(), error: null };
  }

  const activeSlugs = new Set((prodRes.data || []).map((p: any) => p.category_id).filter(Boolean));
  const activeCats = (catRes.data || []).filter((c: any) => activeSlugs.has(c.slug));

  // Fallback de TESTE: categorias existem, mas nenhum produto ativo.
  if (activeCats.length === 0) {
    return { data: getDeliveryTestActiveCategories(), error: null };
  }

  return { data: activeCats.map(toCategory), error: null };
}

export async function getProducts(filters?: {
  category?: string;
  featured?: boolean;
  search?: string;
  page?: number;
  perPage?: number;
}): Promise<ServiceResponse<PaginatedResult<Product>>> {
  const page = filters?.page ?? 1;
  const perPage = filters?.perPage ?? 20;
  const from = (page - 1) * perPage;
  const to = from + perPage - 1;

  let query = supabase.from("products").select("*", { count: "exact" });
  if (filters?.category) query = query.eq("category_id", filters.category);
  if (filters?.featured) query = query.eq("is_featured", true);
  if (filters?.search) query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);

  const { data, error, count } = await query
    .range(from, to)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  // Fallback de TESTE: erro ou nenhum produto no Supabase.
  if (error || !data || data.length === 0) {
    return { data: filterDeliveryTestProducts(filters), error: null };
  }

  const total = count ?? 0;
  return {
    data: {
      data: (data || []).map(toProduct),
      count: total,
      page,
      per_page: perPage,
      total_pages: Math.ceil(total / perPage),
    },
    error: null,
  };
}

export async function getFeaturedProducts(): Promise<ServiceResponse<Product[]>> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("is_featured", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  // Fallback de TESTE: erro ou nenhum destaque no Supabase.
  if (error || !data || data.length === 0) {
    return { data: getDeliveryTestFeaturedProducts(), error: null };
  }
  return { data: data.map(toProduct), error: null };
}

export async function getProductBySlug(slug: string): Promise<ServiceResponse<Product>> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("slug", slug)
    .single();
  // Fallback de TESTE: erro ou produto ausente no Supabase.
  if (error || !data) {
    const testProduct = getDeliveryTestProductBySlug(slug);
    if (testProduct) return { data: testProduct, error: null };
  }
  if (error) return { data: null, error: error.message };
  return { data: toProduct(data), error: null };
}

export async function getProductsByCategory(categorySlug: string): Promise<ServiceResponse<Product[]>> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("category_id", categorySlug)
    .order("sort_order", { ascending: true });
  // Fallback de TESTE: erro ou categoria vazia no Supabase.
  if (error || !data || data.length === 0) {
    return { data: getDeliveryTestProductsByCategory(categorySlug), error: null };
  }
  return { data: data.map(toProduct), error: null };
}

export async function searchProducts(query: string): Promise<ServiceResponse<Product[]>> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .or(`name.ilike.%${query}%,description.ilike.%${query}%,category_id.ilike.%${query}%`);
  // Fallback de TESTE: erro ou nenhum resultado no Supabase.
  if (error || !data || data.length === 0) {
    return { data: searchDeliveryTestProducts(query), error: null };
  }
  return { data: data.map(toProduct), error: null };
}

export async function searchProductsByName(query: string): Promise<ServiceResponse<Product[]>> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .ilike("name", `%${query}%`)
    .order("name")
    .limit(3);
  // Fallback de TESTE: erro ou nenhum resultado no Supabase.
  if (error || !data || data.length === 0) {
    return { data: searchDeliveryTestProducts(query).slice(0, 3), error: null };
  }
  return { data: data.map(toProduct), error: null };
}
