// ══════════════════════════════════════════════════════════════
// Orders Service — Prepared for Supabase
// Currently stubs only. No mock orders needed yet.
// ══════════════════════════════════════════════════════════════

import type { Order, OrderItem, ServiceResponse, CartItem } from "@/types";

/** Create a new order from cart items */
export async function createOrder(_params: {
  user_id: string;
  address_id: number;
  items: CartItem[];
  payment_method: string;
  notes?: string;
}): Promise<ServiceResponse<Order>> {
  // TODO: Replace mock with Supabase transaction
  // const { data: order, error } = await supabase
  //   .from("orders")
  //   .insert({ user_id, address_id, status: "pending", ... })
  //   .select()
  //   .single();
  //
  // await supabase.from("order_items").insert(
  //   items.map(item => ({ order_id: order.id, product_id: item.product.id, ... }))
  // );
  //
  // // Decrement stock
  // for (const item of items) {
  //   await supabase.rpc("decrement_stock", { p_id: item.product.id, qty: item.quantity });
  // }

  console.warn("[ordersService] createOrder is a stub — Supabase not connected");
  return { data: null, error: "Supabase not connected yet" };
}

/** Fetch orders for a user */
export async function getUserOrders(
  _userId: string
): Promise<ServiceResponse<Order[]>> {
  // TODO: Replace mock with Supabase fetch
  // const { data, error } = await supabase
  //   .from("orders")
  //   .select("*, order_items(*)")
  //   .eq("user_id", userId)
  //   .order("created_at", { ascending: false });

  console.warn("[ordersService] getUserOrders is a stub");
  return { data: [], error: null };
}

/** Fetch single order by ID */
export async function getOrderById(
  _orderId: number
): Promise<ServiceResponse<Order & { items: OrderItem[] }>> {
  // TODO: Replace mock with Supabase fetch
  // const { data, error } = await supabase
  //   .from("orders")
  //   .select("*, order_items(*)")
  //   .eq("id", orderId)
  //   .single();

  console.warn("[ordersService] getOrderById is a stub");
  return { data: null, error: "Supabase not connected yet" };
}

/** Update order status (admin) */
export async function updateOrderStatus(
  _orderId: number,
  _status: Order["status"]
): Promise<ServiceResponse<Order>> {
  // TODO: Replace mock with Supabase update
  // const { data, error } = await supabase
  //   .from("orders")
  //   .update({ status, updated_at: new Date().toISOString() })
  //   .eq("id", orderId)
  //   .select()
  //   .single();

  console.warn("[ordersService] updateOrderStatus is a stub");
  return { data: null, error: "Supabase not connected yet" };
}
