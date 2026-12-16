import { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Product, CartItem, SelectedAddon } from "@/types";
import { cartLineKey, lineUnitPrice } from "@/lib/addons";
import {
  clearSavedCartItems,
  loadCartItems,
  saveCartItems,
} from "@/lib/cartStorage";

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
  addItem: (product: Product, quantity?: number, observation?: string, addons?: SelectedAddon[]) => void;
  removeItem: (productId: number, lineKey?: string) => void;
  updateQuantity: (productId: number, quantity: number, lineKey?: string) => void;
  setItemObservation: (productId: number, observation: string, lineKey?: string) => void;
  /** Troca os adicionais de uma linha (edição no modal do produto). */
  setItemAddons: (productId: number, addons: SelectedAddon[], lineKey?: string) => void;
  clearCart: () => void;
  /** Grava o carrinho atual no navegador na hora (navegação). */
  persistCart: () => void;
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

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItemsState] = useState<CartItem[]>(loadCartItems);
  const [cartBounce, setCartBounce] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const { toast } = useToast();
  const itemsRef = useRef(items);

  // Toda mudança grava na hora, além do efeito abaixo. Assim,
  // clicar em "Continuar Comprando" e voltar para a vitrine não
  // depende de um efeito posterior para preservar os itens.
  const setItems = useCallback<Dispatch<SetStateAction<CartItem[]>>>((updater) => {
    setItemsState((prev) => {
      const next =
        typeof updater === "function"
          ? (updater as (prev: CartItem[]) => CartItem[])(prev)
          : updater;
      itemsRef.current = next;
      saveCartItems(next);
      return next;
    });
  }, []);

  const persistCart = useCallback(() => {
    saveCartItems(itemsRef.current);
  }, []);

  useEffect(() => {
    itemsRef.current = items;
    saveCartItems(items);
  }, [items]);

  useEffect(() => {
    const persist = () => saveCartItems(itemsRef.current);
    window.addEventListener("pagehide", persist);
    window.addEventListener("beforeunload", persist);
    return () => {
      window.removeEventListener("pagehide", persist);
      window.removeEventListener("beforeunload", persist);
    };
  }, []);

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
  }, [setItems]);

  const triggerBounce = useCallback(() => {
    setCartBounce(true);
    setTimeout(() => setCartBounce(false), 500);
  }, []);

  const addItem = useCallback((product: Product, quantity = 1, observation?: string, addons?: SelectedAddon[]) => {
    const cleanObservation = observation?.trim() || undefined;
    // Adicionais: só entram linhas com quantidade maior que zero.
    const cleanAddons = (addons ?? []).filter((a) => a.quantity > 0);
    const key = cartLineKey(product.id, cleanAddons);
    setItems((prev) => {
      // A linha é o produto + os adicionais escolhidos: o mesmo
      // produto com adicionais diferentes vira outra linha.
      const existing = prev.find((i) => (i.key ?? String(i.product.id)) === key);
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
            (i.key ?? String(i.product.id)) === key
              ? { ...i, quantity: clampedQty, observation: cleanObservation ?? i.observation }
              : i
          );
        }
        return [...prev, { product, quantity: allowed, observation: cleanObservation, addons: cleanAddons, key }];
      }

      if (existing) {
        return prev.map((i) =>
          (i.key ?? String(i.product.id)) === key
            ? { ...i, quantity: newQty, observation: cleanObservation ?? i.observation }
            : i
        );
      }
      return [...prev, { product, quantity, observation: cleanObservation, addons: cleanAddons, key }];
    });
    triggerBounce();
  }, [setItems, triggerBounce, toast]);

  // Localiza a linha: pela chave (produto + adicionais) quando há
  // uma; sem chave, pela primeira linha do produto (carrinhos
  // antigos salvos sem chave continuam funcionando).
  const matchLine = (item: CartItem, productId: number, lineKey?: string) =>
    lineKey
      ? (item.key ?? String(item.product.id)) === lineKey
      : item.product.id === productId;

  const setItemObservation = useCallback((productId: number, observation: string, lineKey?: string) => {
    const cleanObservation = observation.trim() || undefined;
    setItems((prev) =>
      prev.map((i) =>
        matchLine(i, productId, lineKey) ? { ...i, observation: cleanObservation } : i
      )
    );
  }, [setItems]);

  const setItemAddons = useCallback((productId: number, addons: SelectedAddon[], lineKey?: string) => {
    const cleanAddons = addons.filter((a) => a.quantity > 0);
    setItems((prev) =>
      prev.map((i) =>
        matchLine(i, productId, lineKey)
          ? { ...i, addons: cleanAddons, key: cartLineKey(productId, cleanAddons) }
          : i
      )
    );
  }, [setItems]);

  const removeItem = useCallback((productId: number, lineKey?: string) => {
    setItems((prev) => prev.filter((i) => !matchLine(i, productId, lineKey)));
  }, [setItems]);

  const updateQuantity = useCallback((productId: number, quantity: number, lineKey?: string) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => !matchLine(i, productId, lineKey)));
      return;
    }
    setItems((prev) => {
      const item = prev.find((i) => matchLine(i, productId, lineKey));
      if (item && quantity > item.product.stock) {
        toast({
          title: "Estoque insuficiente",
          description: `"${item.product.name}" tem apenas ${item.product.stock} unidade(s).`,
          variant: "destructive",
        });
        return prev.map((i) =>
          matchLine(i, productId, lineKey) ? { ...i, quantity: item.product.stock } : i
        );
      }
      return prev.map((i) =>
        matchLine(i, productId, lineKey) ? { ...i, quantity } : i
      );
    });
  }, [setItems, toast]);

  const clearCart = useCallback(() => {
    itemsRef.current = [];
    setItemsState([]);
    setAppliedCoupon(null);
    clearSavedCartItems();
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
      const sub = items.reduce((sum, i) => sum + lineUnitPrice(i.product, i.addons) * i.quantity, 0);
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
  // Subtotal já inclui os adicionais escolhidos em cada linha.
  const subtotal = useMemo(() => items.reduce((sum, i) => sum + lineUnitPrice(i.product, i.addons) * i.quantity, 0), [items]);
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
      addItem, removeItem, updateQuantity, setItemObservation, setItemAddons, clearCart, persistCart, triggerBounce,
      applyCoupon, removeCoupon,
    }),
    [items, cartCount, cartBounce, subtotal, deliveryFee, discount, total, appliedCoupon, couponLoading, addItem, removeItem, updateQuantity, setItemObservation, setItemAddons, clearCart, persistCart, triggerBounce, applyCoupon, removeCoupon]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
