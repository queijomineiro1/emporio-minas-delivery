import { supabase } from "@/integrations/supabase/client";
import type { Product, DashboardStats, ServiceResponse } from "@/types";

// ── Dashboard ──
export async function getDashboardStats(): Promise<ServiceResponse<DashboardStats>> {
  const [prodRes, ordRes, revRes, lowRes, pendRes] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("total").eq("status", "paid"),
    supabase.from("products").select("*", { count: "exact", head: true }).lt("stock", 15),
    supabase.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const totalRevenue = (revRes.data || []).reduce((s: number, o: any) => s + Number(o.total), 0);

  return {
    data: {
      total_products: prodRes.count ?? 0,
      total_orders: ordRes.count ?? 0,
      total_revenue: totalRevenue,
      low_stock_count: lowRes.count ?? 0,
      pending_orders: pendRes.count ?? 0,
    },
    error: null,
  };
}

// ── Product CRUD ──
export async function createProduct(product: Omit<Product, "id" | "created_at" | "updated_at">): Promise<ServiceResponse<Product>> {
  const { data, error } = await supabase
    .from("products")
    .insert({
      name: product.name,
      slug: product.slug,
      category_id: product.category_id,
      description: product.description,
      price: product.price,
      image_url: product.image_url,
      weight: product.weight,
      is_featured: product.is_featured,
      stock: product.stock,
    })
    .select()
    .single();
  if (error) return { data: null, error: error.message };
  return { data: data as any, error: null };
}

export async function updateProduct(id: number, updates: Partial<Product>): Promise<ServiceResponse<Product>> {
  const { data, error } = await supabase
    .from("products")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) return { data: null, error: error.message };
  return { data: data as any, error: null };
}

export async function deleteProduct(id: number): Promise<ServiceResponse<null>> {
  // Desvincula/remove itens de pedidos de teste para não violar foreign key constraint
  await supabase.from("order_items").delete().eq("product_id", id);
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function deleteProductsBulk(ids: number[]): Promise<ServiceResponse<null>> {
  if (ids.length === 0) return { data: null, error: null };
  // Desvincula/remove itens de pedidos de teste em massa
  await supabase.from("order_items").delete().in("product_id", ids);
  const { error } = await supabase.from("products").delete().in("id", ids);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function toggleFeatured(id: number, isFeatured: boolean): Promise<ServiceResponse<Product>> {
  return updateProduct(id, { is_featured: isFeatured } as any);
}

// ── Orders ──
export async function getOrders(statusFilter?: string) {
  let query = supabase.from("orders").select("*").order("created_at", { ascending: false });
  if (statusFilter && statusFilter !== "all") query = query.eq("status", statusFilter);
  const { data, error } = await query;
  return { data: data || [], error: error?.message || null };
}

export async function updateOrderStatus(id: number, status: string) {
  const { error } = await supabase.from("orders").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  return { data: null, error: error?.message || null };
}

// ── Customers (profiles) ──
export async function getCustomers() {
  const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
  return { data: data || [], error: error?.message || null };
}

// ── Coupons ──
export async function getCoupons() {
  const { data, error } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
  return { data: data || [], error: error?.message || null };
}

export async function createCoupon(coupon: {
  code: string;
  type: string;
  value: number;
  min_purchase: number;
  max_uses: number;
  expires_at: string;
}) {
  const { data, error } = await supabase.from("coupons").insert(coupon).select().single();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function updateCoupon(id: number, coupon: {
  code?: string;
  type?: string;
  value?: number;
  min_purchase?: number;
  max_uses?: number;
  expires_at?: string | null;
  is_active?: boolean;
}) {
  const { data, error } = await supabase.from("coupons").update(coupon).eq("id", id).select().single();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function deleteCoupon(id: number) {
  const { error } = await supabase.from("coupons").delete().eq("id", id);
  return { data: null, error: error?.message || null };
}

// ── Uai Coin Config ──
export async function getUaiCoinConfig() {
  const { data, error } = await supabase.from("uai_coin_config").select("*").limit(1).single();
  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function updateUaiCoinConfig(config: {
  program_name: string;
  conversion_rate: number;
  min_redemption: number;
  description: string;
  is_active: boolean;
  earn_rules?: any;
}) {
  const { data: existing } = await supabase.from("uai_coin_config").select("id").limit(1).single();
  if (existing) {
    const { error } = await supabase.from("uai_coin_config").update({ ...config, updated_at: new Date().toISOString() }).eq("id", existing.id);
    return { data: null, error: error?.message || null };
  }
  const { error } = await supabase.from("uai_coin_config").insert(config);
  return { data: null, error: error?.message || null };
}

// ── Delete Order ──
export async function deleteOrder(orderId: number): Promise<ServiceResponse<null>> {
  // Delete items first, then the order
  await supabase.from("order_items").delete().eq("order_id", orderId);
  await supabase.from("payment_transactions").delete().eq("order_id", orderId);
  const { error } = await supabase.from("orders").delete().eq("id", orderId);
  return { data: null, error: error?.message || null };
}

// ── Check admin role ──
export async function checkIsAdmin(userId: string): Promise<boolean> {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true;
}
