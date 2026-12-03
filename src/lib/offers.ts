// Ofertas do delivery, no modelo do painel lojista observado ao
// vivo em 03/12/2026: no cadastro do produto há um interruptor
// "Oferta" (seção PROMOÇÕES) com preço da oferta e imagem da
// oferta (opcional). Um produto está em oferta SOMENTE quando está
// marcado explicitamente como oferta (page_content.is_offer ===
// true) E tem preço promocional menor que o preço normal. Um preço
// promocional sozinho NÃO faz o produto virar oferta: quase todo o
// catálogo tem sale_price menor que price, e o pop-up "Ofertas
// Imperdíveis" virava o catálogo inteiro (98 ofertas). Produtos
// só com sale_price menor continuam mostrando os dois preços no
// cardápio (antigo riscado + promocional), mas sem selo OFERTA e
// fora do pop-up. Se nenhum produto estiver marcado, o pop-up
// não abre.
import type { Product } from "@/types";

/** O produto tem preço promocional válido (menor que o normal). */
export function hasValidOfferPrice(p: Product): boolean {
  return (
    p.sale_price != null &&
    Number(p.sale_price) > 0 &&
    Number(p.sale_price) < p.price
  );
}

/** O produto está em oferta (para o pop-up e o selo no cardápio).
 *  Regra: SOMENTE com marcação explícita (is_offer === true) e
 *  preço promocional válido. Sem marcação, não é oferta. */
export function isProductOnOffer(p: Product): boolean {
  const flag = (p.page_content as any)?.is_offer;
  if (flag !== true) return false;
  return hasValidOfferPrice(p);
}

/** Ofertas com estoque, na ordem do cadastro. */
export function getOfferProducts(products: Product[]): Product[] {
  return products.filter((p) => isProductOnOffer(p) && p.stock > 0);
}

/** Foto da oferta: a imagem própria da oferta, ou a foto do produto. */
export function offerImageUrl(p: Product): string {
  const custom = (p.page_content as any)?.offer_image_url;
  return typeof custom === "string" && custom.trim() ? custom.trim() : p.image_url;
}

/** Desconto da oferta em %, arredondado (0 quando não há oferta). */
export function offerDiscountPercent(p: Product): number {
  if (!hasValidOfferPrice(p) || p.price <= 0) return 0;
  return Math.round(((p.price - Number(p.sale_price)) / p.price) * 100);
}

