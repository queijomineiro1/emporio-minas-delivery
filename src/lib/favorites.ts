// Favoritos do cliente, guardados no navegador (localStorage):
// só os ids dos produtos. O coração no card/modal e a aba
// "Favoritos" do cardápio leem e escrevem aqui, e o evento
// próprio mantém todos os componentes em sincronia na mesma aba.
import { useEffect, useState } from "react";

const STORAGE_KEY = "emporio-favoritos";
const EVENT_NAME = "emporio-favoritos-changed";

export function loadFavoriteIds(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => typeof id === "number")
      : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteId(productId: number): number[] {
  const current = loadFavoriteIds();
  const next = current.includes(productId)
    ? current.filter((id) => id !== productId)
    : [...current, productId];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Sem armazenamento disponível, o favorito vale só nesta tela.
  }
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }));
  return next;
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<number[]>(loadFavoriteIds);

  useEffect(() => {
    const onChange = (event: Event) => {
      const detail = (event as CustomEvent<number[]>).detail;
      setFavoriteIds(Array.isArray(detail) ? detail : loadFavoriteIds());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setFavoriteIds(loadFavoriteIds());
    };
    window.addEventListener(EVENT_NAME, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT_NAME, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return {
    favoriteIds,
    isFavorite: (productId: number) => favoriteIds.includes(productId),
    toggleFavorite: (productId: number) => setFavoriteIds(toggleFavoriteId(productId)),
  };
}
