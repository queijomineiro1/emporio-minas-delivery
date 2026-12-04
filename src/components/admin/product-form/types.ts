import type { PageContent } from "./page-content-types";
import { defaultPageContent } from "./page-content-types";
import type { ProductAddonGroup } from "@/types";

export interface MarketplacePlatformData {
  url: string;
  show_on_product: boolean;
  affiliate_code: string;
  link_type: "direct" | "affiliate";
}

export interface MarketplaceLinksData {
  shopee: MarketplacePlatformData;
  mercado_livre: MarketplacePlatformData;
  amazon: MarketplacePlatformData;
  magalu: MarketplacePlatformData;
}

const emptyPlatform = (): MarketplacePlatformData => ({
  url: "",
  show_on_product: true,
  affiliate_code: "",
  link_type: "direct",
});

export const defaultMarketplaceLinks: MarketplaceLinksData = {
  shopee: emptyPlatform(),
  mercado_livre: emptyPlatform(),
  amazon: emptyPlatform(),
  magalu: emptyPlatform(),
};

export interface ProductFormData {
  // Top header
  name: string;
  slug: string;
  sku: string;

  // Geral
  description: string;
  short_description: string;
  price: string;
  sale_price: string;
  sale_start: string;
  sale_end: string;
  // Campos do modelo do delivery, guardados em page_content (sem
  // coluna própria no banco): custo, tempo de preparo e dias da oferta.
  cost_price: string;
  prep_time_minutes: string;
  offer_days: string;
  // Oferta (seção PROMOÇÕES, no modelo do painel lojista): o
  // interruptor marca o produto como oferta e a imagem da oferta
  // é opcional (sem ela, usa a foto do produto). Também guardados
  // em page_content.
  is_offer: boolean;
  offer_image_url: string;
  // Adicionais ("Quer adicionar um refrigerante?"): grupos com
  // itens e preços, configurados aqui e guardados em page_content.
  // Sem grupos, o modal do produto não mostra a seção.
  addons: ProductAddonGroup[];
  is_featured: boolean;
  is_active: boolean;
  is_virtual: boolean;
  product_type: "simple" | "variable" | "kit";
  // Extras - Geral
  barcode: string;
  supplier: string;
  origin: string;
  expiry_days: string;
  artisanal_seal: boolean;
  highlight_home: boolean;
  internal_notes: string;

  // Estoque
  manage_stock: boolean;
  stock: string;
  stock_status: "in_stock" | "low" | "out_of_stock";
  allow_backorder: boolean;
  low_stock_threshold: string;
  sale_unit: string;

  // Entrega
  weight: string;
  length: string;
  width: string;
  height: string;
  shipping_class: string;
  special_shipping: boolean;
  logistics_notes: string;

  // Imagens
  image_url: string;
  gallery_urls: string[];

  // Organização
  category_id: string;
  categories: string[];
  tags: string;
  brand: string;
  collection: string;
  related_products: string;
  upsell_products: string;
  display_order: string;

  // SEO
  seo_title: string;
  meta_description: string;
  focus_keyword: string;

  // Página do Produto
  page_content: PageContent;

  // Marketplaces
  marketplace_links: MarketplaceLinksData;
}

export const defaultFormData: ProductFormData = {
  name: "",
  slug: "",
  sku: "",
  description: "",
  short_description: "",
  price: "",
  sale_price: "",
  sale_start: "",
  sale_end: "",
  cost_price: "",
  prep_time_minutes: "",
  offer_days: "",
  is_offer: false,
  offer_image_url: "",
  addons: [],
  is_featured: false,
  is_active: true,
  is_virtual: false,
  product_type: "simple",
  barcode: "",
  supplier: "",
  origin: "",
  expiry_days: "",
  artisanal_seal: false,
  highlight_home: false,
  internal_notes: "",
  manage_stock: true,
  stock: "",
  stock_status: "in_stock",
  allow_backorder: false,
  low_stock_threshold: "5",
  sale_unit: "",
  weight: "",
  length: "",
  width: "",
  height: "",
  shipping_class: "",
  special_shipping: false,
  logistics_notes: "",
  image_url: "",
  gallery_urls: [],
  category_id: "",
  categories: [],
  tags: "",
  brand: "",
  collection: "",
  related_products: "",
  upsell_products: "",
  display_order: "",
  seo_title: "",
  meta_description: "",
  focus_keyword: "",
  page_content: defaultPageContent,
  marketplace_links: defaultMarketplaceLinks,
};

export interface ValidationErrors {
  [key: string]: string;
}

export function validateForPublish(form: ProductFormData): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!form.name.trim()) errors.name = "Nome é obrigatório";
  if (!form.price || Number(form.price) <= 0) errors.price = "Preço é obrigatório";
  if (form.categories.length === 0) errors.categories = "Selecione ao menos uma categoria";
  if (!form.image_url.trim()) errors.image_url = "Imagem principal é obrigatória";
  if (form.manage_stock && !form.stock) errors.stock = "Informe a quantidade em estoque";
  if (!form.manage_stock && !form.stock_status) errors.stock_status = "Defina o status do estoque";
  return errors;
}
