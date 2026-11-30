import { createContext, useContext, useState, useCallback, useMemo, useEffect, type ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Product, CartItem } from "@/types";

interface AppliedCoupon {
  id: number;
  code: string;
  type: "percentage" | "fixed";
  value: number;
}

interface CartContextValue {
  items: CartItem[];
  cartCount: number;
  cartBounce: boolean;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  appliedCoupon: AppliedCoupon | null;
  couponLoading: boolean;
  addItem: (product: Product, quantity?: number, observation?: string) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  setItemObservation: (productId: number, observation: string) => void;
  clearCart: () => void;
  triggerBounce: () => void;
  applyCoupon: (code: string) => Promise<string | null>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

const DELIVERY_FEE = 12.90;
const FREE_DELIVERY_THRESHOLD = 150;
const STORAGE_KEY = "emporio-cart";

function loadCartFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    return [];
  }
}

function saveCartToStorage(items: CartItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch { /* storage full – ignore */ }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCartFromStorage);
  const [cartBounce, setCartBounce] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const { toast } = useToast();

  // Persist to localStorage on every change
  useEffect(() => {
    saveCartToStorage(items);
  }, [items]);

  // Sincroniza produtos salvos no carrinho com os dados mais recentes do banco (preço, sale_price, estoque)
  useEffect(() => {
    if (items.length === 0) return;
    const ids = items.map((i) => i.product.id).filter(Boolean);
    if (ids.length === 0) return;

    supabase
      .from("products")
      .select("id, name, price, sale_price, stock, image_url, weight, is_active")
      .in("id", ids)
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          const productMap = new Map(data.map((p) => [p.id, p]));
          setItems((prev) =>
            prev.map((item) => {
              const fresh = productMap.get(item.product.id);
              if (!fresh) return item;
              return {
                ...item,
                product: {
                  ...item.product,
                  price: Number(fresh.price),
                  sale_price: fresh.sale_price != null && Number(fresh.sale_price) > 0 ? Number(fresh.sale_price) : null,
                  stock: Number(fresh.stock),
                  name: fresh.name || item.product.name,
                  image_url: fresh.image_url || item.product.image_url,
                  weight: fresh.weight || item.product.weight,
                },
              };
            })
          );
        }
      });
  }, []);

  const triggerBounce = useCallback(() => {
    setCartBounce(true);
    setTimeout(() => setCartBounce(false), 500);
  }, []);

  const addItem = useCallback((product: Product, quantity = 1, observation?: string) => {
    const cleanObservation = observation?.trim() || undefined;
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const newQty = currentQty + quantity;

      // Stock validation
      if (newQty > product.stock) {
        const allowed = product.stock - currentQty;
        if (allowed <= 0) {
          toast({
            title: "Estoque insuficiente",
            description: `"${product.name}" tem apenas ${product.stock} unidade(s) disponível(is).`,
            variant: "destructive",
          });
          return prev;
        }
        toast({
          title: "Quantidade ajustada",
          description: `Adicionamos apenas ${allowed} unidade(s) de "${product.name}" (estoque máximo: ${product.stock}).`,
        });
        const clampedQty = product.stock;
        if (existing) {
          return prev.map((i) =>
            i.product.id === product.id
              ? { ...i, quantity: clampedQty, observation: cleanObservation ?? i.observation }
              : i
          );
        }
        return [...prev, { product, quantity: allowed, observation: cleanObservation }];
      }

      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantity: newQty, observation: cleanObservation ?? i.observation }
            : i
        );
      }
      return [...prev, { product, quantity, observation: cleanObservation }];
    });
    triggerBounce();
  }, [triggerBounce, toast]);

  const setItemObservation = useCallback((productId: number, observation: string) => {
    const cleanObservation = observation.trim() || undefined;
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId ? { ...i, observation: cleanObservation } : i
      )
    );
  }, []);

  const removeItem = useCallback((productId: number) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: number, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setItems((prev) => {
      const item = prev.find((i) => i.product.id === productId);
      if (item && quantity > item.product.stock) {
        toast({
          title: "Estoque insuficiente",
          description: `"${item.product.name}" tem apenas ${item.product.stock} unidade(s).`,
          variant: "destructive",
        });
        return prev.map((i) =>
          i.product.id === productId ? { ...i, quantity: item.product.stock } : i
        );
      }
      return prev.map((i) =>
        i.product.id === productId ? { ...i, quantity } : i
      );
    });
  }, [toast]);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  // ── Coupon logic ──
  const applyCoupon = useCallback(async (code: string): Promise<string | null> => {
    setCouponLoading(true);
    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", code.toUpperCase().trim())
        .eq("is_active", true)
        .maybeSingle();

      if (error || !data) {
        setCouponLoading(false);
        return "Cupom não encontrado ou inativo.";
      }

      // Validate expiry
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        setCouponLoading(false);
        return "Este cupom já expirou.";
      }

      // Validate usage
      if (data.used_count >= data.max_uses) {
        setCouponLoading(false);
        return "Este cupom já atingiu o limite de usos.";
      }

      // Validate min purchase
      const sub = items.reduce((sum, i) => {
        const ep = (i.product.sale_price != null && Number(i.product.sale_price) > 0)
          ? Number(i.product.sale_price)
          : i.product.price;
        return sum + ep * i.quantity;
      }, 0);
      if (sub < Number(data.min_purchase)) {
        setCouponLoading(false);
        return `Compra mínima de R$ ${Number(data.min_purchase).toFixed(2).replace(".", ",")} para este cupom.`;
      }

      setAppliedCoupon({
        id: data.id,
        code: data.code,
        type: data.type as "percentage" | "fixed",
        value: Number(data.value),
      });

      setCouponLoading(false);
      return null; // success
    } catch {
      setCouponLoading(false);
      return "Erro ao validar cupom.";
    }
  }, [items]);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, i) => {
    const effectivePrice = (i.product.sale_price != null && Number(i.product.sale_price) > 0)
      ? Number(i.product.sale_price)
      : i.product.price;
    return sum + effectivePrice * i.quantity;
  }, 0), [items]);
  // Frete real e cotado por CEP na etapa de Checkout (evita divergencia de frete simulado fixo)
  const deliveryFee = 0;

  const discount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === "percentage") {
      return subtotal * (appliedCoupon.value / 100);
    }
    return Math.min(appliedCoupon.value, subtotal);
  }, [appliedCoupon, subtotal]);

  const total = subtotal + deliveryFee - discount;

  const value = useMemo<CartContextValue>(
    () => ({
      items, cartCount, cartBounce, subtotal, deliveryFee, discount, total,
      appliedCoupon, couponLoading,
      addItem, removeItem, updateQuantity, setItemObservation, clearCart, triggerBounce,
      applyCoupon, removeCoupon,
    }),
    [items, cartCount, cartBounce, subtotal, deliveryFee, discount, total, appliedCoupon, couponLoading, addItem, removeItem, updateQuantity, setItemObservation, clearCart, triggerBounce, applyCoupon, removeCoupon]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
