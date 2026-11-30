// ══════════════════════════════════════════════════════════════
// Stock Service — Prepared for Supabase
// ══════════════════════════════════════════════════════════════

import type { StockMovement, ServiceResponse } from "@/types";

/** Get stock movements for a product */
export async function getStockMovements(
  _productId: number
): Promise<ServiceResponse<StockMovement[]>> {
  // TODO: Replace mock with Supabase fetch
  // const { data, error } = await supabase
  //   .from("stock_movements")
  //   .select("*")
  //   .eq("product_id", productId)
  //   .order("created_at", { ascending: false });

  console.warn("[stockService] getStockMovements is a stub");
  return { data: [], error: null };
}

/** Add stock movement (admin) */
export async function addStockMovement(
  _movement: Omit<StockMovement, "id" | "created_at">
): Promise<ServiceResponse<StockMovement>> {
  // TODO: Replace mock with Supabase insert
  // const { data, error } = await supabase
  //   .from("stock_movements")
  //   .insert(movement)
  //   .select()
  //   .single();
  //
  // // Also update products.stock
  // const delta = movement.type === "in" ? movement.quantity : -movement.quantity;
  // await supabase.rpc("adjust_stock", { p_id: movement.product_id, delta });

  console.warn("[stockService] addStockMovement is a stub");
  return { data: null, error: "Supabase not connected yet" };
}

/** Get products with low stock (admin dashboard) */
export async function getLowStockProducts(
  _threshold: number = 10
): Promise<ServiceResponse<{ id: number; name: string; stock: number }[]>> {
  // TODO: Replace mock with Supabase fetch
  // const { data, error } = await supabase
  //   .from("products")
  //   .select("id, name, stock")
  //   .lt("stock", threshold)
  //   .order("stock");

  console.warn("[stockService] getLowStockProducts is a stub");
  return { data: [], error: null };
}
