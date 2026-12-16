import type { CartItem } from "@/types";

export const CART_STORAGE_KEY = "emporio-cart";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Lê o carrinho salvo sem descartar linhas válidas por causa de
 * uma linha antiga ou incompleta. A navegação entre vitrine,
 * carrinho e checkout não deve esvaziar o pedido: o carrinho é
 * do navegador e precisa sobreviver ao "Continuar Comprando".
 */
export function parseCartItems(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is CartItem => {
      if (!isRecord(item) || !isRecord(item.product)) return false;
      const productId = Number(item.product.id);
      const quantity = Number(item.quantity);
      return Number.isFinite(productId) && Number.isFinite(quantity) && quantity > 0;
    });
  } catch {
    return [];
  }
}

export function loadCartItems(): CartItem[] {
  try {
    return parseCartItems(localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveCartItems(items: CartItem[]): void {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Armazenamento cheio/indisponível: o carrinho em memória segue.
  }
}

export function clearSavedCartItems(): void {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Armazenamento indisponível: ignora.
  }
}
