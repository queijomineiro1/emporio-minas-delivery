// ══════════════════════════════════════════════════════════════
// React Query hooks — typed wrappers around services
// ══════════════════════════════════════════════════════════════

import { useQuery } from "@tanstack/react-query";
import {
  getCategories,
  getActiveCategories,
  getFeaturedProducts,
  getProducts,
  getProductBySlug,
  getProductsByCategory,
  searchProducts,
  searchProductsByName,
} from "@/services/productsService";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await getCategories();
      if (error) throw new Error(error);
      return data!;
    },
  });
}

export function useActiveCategories() {
  return useQuery({
    queryKey: ["categories", "active"],
    queryFn: async () => {
      const { data, error } = await getActiveCategories();
      if (error) throw new Error(error);
      return data!;
    },
  });
}

export function useFeaturedProducts() {
  return useQuery({
    queryKey: ["products", "featured"],
    queryFn: async () => {
      const { data, error } = await getFeaturedProducts();
      if (error) throw new Error(error);
      return data!;
    },
  });
}

export function useProducts(filters?: {
  category?: string;
  featured?: boolean;
  search?: string;
  page?: number;
  perPage?: number;
}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const { data, error } = await getProducts(filters);
      if (error) throw new Error(error);
      return data!;
    },
  });
}

export function useProductBySlug(slug: string) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: async () => {
      const { data, error } = await getProductBySlug(slug);
      if (error) throw new Error(error);
      return data!;
    },
    enabled: !!slug,
  });
}

export function useProductsByCategory(categorySlug: string) {
  return useQuery({
    queryKey: ["products", "category", categorySlug],
    queryFn: async () => {
      const { data, error } = await getProductsByCategory(categorySlug);
      if (error) throw new Error(error);
      return data!;
    },
    enabled: !!categorySlug,
  });
}

export function useSearchProducts(query: string) {
  return useQuery({
    queryKey: ["products", "search", query],
    queryFn: async () => {
      const { data, error } = await searchProducts(query);
      if (error) throw new Error(error);
      return data!;
    },
    enabled: query.length >= 2,
  });
}

export function useSearchProductsByName(query: string) {
  return useQuery({
    queryKey: ["products", "search-name", query],
    queryFn: async () => {
      const { data, error } = await searchProductsByName(query);
      if (error) throw new Error(error);
      return data!;
    },
    enabled: query.length >= 3,
  });
}
