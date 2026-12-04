// ══════════════════════════════════════════════════════════════
// Empório Queijo Mineiro — Domain Types
// Prepared for Supabase migration. Types mirror future DB schema.
// ══════════════════════════════════════════════════════════════

// ── Product ──
// TODO: Supabase table: products
export interface Product {
  id: number;
  name: string;
  slug: string;
  category_id: string; // FK → categories.slug
  description: string;
  short_description?: string;
  price: number;
  sale_price?: number | null;
  image_url: string;
  weight: string;
  is_featured: boolean;
  stock: number;
  sort_order?: number;
  created_at: string;
  updated_at: string;
  page_content?: any; // JSONB from DB
}

// ── Category ──
// TODO: Supabase table: categories
export interface Category {
  id: number;
  name: string;
  slug: string;
  emoji: string;
  image_url?: string;
  sort_order: number;
  created_at: string;
}

// ── User / Profile ──
// TODO: Supabase table: profiles (linked to auth.users)
export interface UserProfile {
  id: string;          // UUID from auth.users
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

// ── Address ──
// TODO: Supabase table: addresses
export interface Address {
  id: number;
  user_id: string;     // FK → profiles.id
  label: string;       // "Casa", "Trabalho"
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
  is_default: boolean;
}

// ── Order ──
// TODO: Supabase table: orders
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Order {
  id: number;
  user_id: string;         // FK → profiles.id
  status: OrderStatus;
  address_id: number;      // FK → addresses.id
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// ── Order Item ──
// TODO: Supabase table: order_items
export interface OrderItem {
  id: number;
  order_id: number;        // FK → orders.id
  product_id: number;      // FK → products.id
  product_name: string;    // snapshot at order time
  quantity: number;
  unit_price: number;
  total_price: number;
}

// ── Stock Movement ──
// TODO: Supabase table: stock_movements
export type StockMovementType = "in" | "out" | "adjustment";

export interface StockMovement {
  id: number;
  product_id: number;     // FK → products.id
  type: StockMovementType;
  quantity: number;
  reason: string;
  created_by?: string;    // FK → profiles.id (admin)
  created_at: string;
}

// ── Adicionais do produto (ex.: "Quer adicionar um refrigerante?") ──
// Configurados no cadastro do produto e guardados em
// products.page_content.addons (sem coluna própria no banco).
// Sem grupos configurados, o modal do produto não mostra nada.
export interface ProductAddonItem {
  id: string;
  name: string;
  price: number;
}

export interface ProductAddonGroup {
  id: string;
  title: string;
  items: ProductAddonItem[];
}

/** Um adicional escolhido pelo cliente no modal do produto. */
export interface SelectedAddon {
  groupId: string;
  itemId: string;
  name: string;
  price: number;
  quantity: number;
}

// ── Cart (client-side, no DB) ──
export interface CartItem {
  product: Product;
  quantity: number;
  // Observação do cliente para este item no pedido de delivery.
  observation?: string;
  /** Adicionais escolhidos para esta linha. */
  addons?: SelectedAddon[];
  /**
   * Chave da linha: id do produto, ou id + assinatura dos
   * adicionais quando há adicionais — o mesmo produto com
   * adicionais diferentes vira outra linha no carrinho.
   */
  key?: string;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
}

// ══════════════════════════════════════════════════════════════
// Admin-related types (future panel)
// ══════════════════════════════════════════════════════════════

// TODO: Supabase table: user_roles (see security docs)
export type AppRole = "admin" | "moderator" | "user";

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
}

// ── Admin Dashboard Stats ──
export interface DashboardStats {
  total_products: number;
  total_orders: number;
  total_revenue: number;
  low_stock_count: number;
  pending_orders: number;
}

// ── Pagination ──
export interface PaginatedResult<T> {
  data: T[];
  count: number;
  page: number;
  per_page: number;
  total_pages: number;
}

// ── Service Response ──
export interface ServiceResponse<T> {
  data: T | null;
  error: string | null;
}
