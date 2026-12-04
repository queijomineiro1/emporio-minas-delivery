// Adicionais do produto ("Quer adicionar um refrigerante?").
// Grupos configurados no cadastro do produto e guardados em
// products.page_content.addons (sem coluna própria no banco).
// Sem grupos configurados, o modal do produto não mostra nada
// e nenhum preço de adicional entra no pedido.
import type { Product, SelectedAddon, ProductAddonGroup } from "@/types";

/** Grupos de adicionais de um produto, validados a partir do page_content. */
export function getProductAddonGroups(product: Product): ProductAddonGroup[] {
  const raw = (product.page_content as any)?.addons;
  if (!Array.isArray(raw)) return [];
  const groups: ProductAddonGroup[] = [];
  for (const g of raw) {
    if (!g || typeof g.title !== "string" || !g.title.trim()) continue;
    if (!Array.isArray(g.items)) continue;
    const items = g.items
      .filter(
        (it: any) =>
          it && typeof it.name === "string" && it.name.trim() && Number(it.price) >= 0,
      )
      .map((it: any) => ({
        id: String(it.id ?? it.name),
        name: it.name.trim(),
        price: Number(it.price) || 0,
      }));
    if (items.length === 0) continue;
    groups.push({
      id: String(g.id ?? g.title),
      title: g.title.trim(),
      items,
    });
  }
  return groups;
}

/** Soma dos adicionais escolhidos, por unidade do produto. */
export function addonsTotal(selections: SelectedAddon[] | undefined): number {
  if (!selections) return 0;
  return selections.reduce((sum, s) => sum + s.price * s.quantity, 0);
}

/** Assinatura estável das escolhas, para separar linhas no carrinho. */
export function addonsSignature(selections: SelectedAddon[] | undefined): string {
  if (!selections || selections.length === 0) return "";
  return selections
    .filter((s) => s.quantity > 0)
    .map((s) => `${s.itemId}:${s.quantity}`)
    .sort()
    .join("|");
}

/** Preço unitário do produto já com os adicionais escolhidos. */
export function lineUnitPrice(
  product: Product,
  selections: SelectedAddon[] | undefined,
): number {
  const base =
    product.sale_price != null && Number(product.sale_price) > 0
      ? Number(product.sale_price)
      : product.price;
  return base + addonsTotal(selections);
}

/** Chave da linha no carrinho: produto, ou produto + adicionais. */
export function cartLineKey(
  productId: number,
  selections: SelectedAddon[] | undefined,
): string {
  const sig = addonsSignature(selections);
  return sig ? `${productId}::${sig}` : String(productId);
}
