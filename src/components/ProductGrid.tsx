// Cardápio do delivery, no modelo do delivery digital: uma só página,
// produtos agrupados por categoria, com filtro por categoria na
// própria página (sem navegar para /loja) e modal de produto ao
// clicar no card ou em ADICIONAR. Sem link para página de produto.
import { useMemo, useState } from "react";
import { LayoutGrid, List, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProductCard from "./ProductCard";
import ProductDetailModal from "./delivery/ProductDetailModal";
import CategoryIcon from "./CategoryIcon";
import { useActiveCategories, useProducts } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { isProductOnOffer } from "@/lib/offers";
import type { Category, Product, SelectedAddon } from "@/types";

interface ProductGridProps {
  onAddToCart?: () => void;
  onRemoveFromCart?: () => void;
  /** Categoria selecionada na vitrine ("todas" mostra todas). */
  selectedCategory?: string;
  onSelectCategory?: (slug: string) => void;
}

// Nome de exibição quando a categoria do produto não vem do Supabase
// (catálogo de teste / fallback): usa o rótulo do cardápio.
const CATEGORY_LABELS: Record<string, string> = {
  queijo: "Queijos",
  doce: "Doces",
  carnes: "Charcutaria",
  cachacas: "Cachaças",
};

function categoryLabel(slug: string): string {
  return CATEGORY_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
}

const ProductGrid = ({
  onAddToCart,
  onRemoveFromCart,
  selectedCategory: selectedCategoryProp,
  onSelectCategory,
}: ProductGridProps) => {
  const { data: allProductsData } = useProducts({ perPage: 100 });
  const { data: activeCategories = [] } = useActiveCategories();
  const [internalCategory, setInternalCategory] = useState("todas");
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  // Quantidade no carrinho por produto, para o indicador da lista.
  const { items: cartItems } = useCart();
  const inCartQtyByProduct = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cartItems) {
      map.set(item.product.id, (map.get(item.product.id) ?? 0) + item.quantity);
    }
    return map;
  }, [cartItems]);
  // Visualização do cardápio: grade (cartões) ou lista (linha),
  // no modelo do delivery digital. Só vale nesta sessão.
  const [view, setView] = useState<"grid" | "list">("grid");

  const selectedCategory = selectedCategoryProp ?? internalCategory;

  const allProducts = useMemo(
    () => allProductsData?.data ?? [],
    [allProductsData],
  );

  // Categorias presentes no cardápio, na ordem do cadastro.
  const categories: Category[] = useMemo(() => {
    const slugsInOrder: string[] = [];
    for (const p of allProducts) {
      if (p.category_id && !slugsInOrder.includes(p.category_id)) {
        slugsInOrder.push(p.category_id);
      }
    }
    return slugsInOrder.map((slug, i) => {
      const found = activeCategories.find((c) => c.slug === slug);
      return (
        found ?? {
          id: 1000 + i,
          name: categoryLabel(slug),
          slug,
          emoji: "",
          image_url: "",
          sort_order: i + 1,
          created_at: "",
        }
      );
    });
  }, [allProducts, activeCategories]);

  const groups = useMemo(
    () =>
      categories
        .map((cat) => ({
          category: cat,
          products: allProducts.filter((p) => p.category_id === cat.slug),
        }))
        .filter((g) => g.products.length > 0),
    [categories, allProducts],
  );

  const visibleGroups =
    selectedCategory === "todas"
      ? groups
      : groups.filter((g) => g.category.slug === selectedCategory);

  const handleSelectCategory = (slug: string) => {
    if (onSelectCategory) onSelectCategory(slug);
    else setInternalCategory(slug);
  };

  // Adicionar fecha só o modal do produto: sem segundo modal de
  // confirmação. A confirmação é um toast com o botão "Ir para o
  // carrinho"; o card do produto também passa a mostrar que o item
  // já está no carrinho, com quantidade e atalho.
  const handleAdded = (product: Product, observation: string, addons?: SelectedAddon[]) => {
    onAddToCart?.();
    toast({
      title: "Produto adicionado!",
      description: product.name,
      action: (
        <ToastAction
          altText="Ir para o carrinho"
          onClick={() => {
            navigate("/carrinho");
            window.scrollTo(0, 0);
          }}
        >
          Ir para o carrinho
        </ToastAction>
      ),
    });
  };

  if (allProducts.length === 0) return null;

  return (
    <section id="cardapio" className="py-12 md:py-16 px-4 bg-transparent scroll-mt-24">
      <div className="container mx-auto">
        {/* Título do cardápio + alternância grade/lista */}
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
              <span className="w-5 h-1 bg-[#C91F26] rounded-full inline-block" />
              <h2 className="font-serif-display text-2xl md:text-3xl font-bold text-[#1A1613]">
                Cardápio
              </h2>
            </div>
            <p className="font-sans-body text-xs md:text-sm text-[#786C60] pl-7">
              Escolha uma categoria e toque no produto para montar seu pedido.
            </p>
          </div>
          <div
            className="flex items-center rounded-full border border-[#D9CFC0] bg-white overflow-hidden flex-shrink-0"
            role="group"
            aria-label="Modo de visualização do cardápio"
          >
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              aria-label="Visualização em grade"
              title="Visualização em grade"
              className={`w-9 h-9 flex items-center justify-center transition-colors ${
                view === "grid" ? "bg-[#1A1613] text-white" : "text-[#786C60] hover:bg-[#F5EFEB]"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              aria-label="Visualização em lista"
              title="Visualização em lista"
              className={`w-9 h-9 flex items-center justify-center transition-colors ${
                view === "list" ? "bg-[#1A1613] text-white" : "text-[#786C60] hover:bg-[#F5EFEB]"
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>

        {/* Filtro de categorias: bolinhas com ícone e o texto abaixo,
            no modelo do delivery digital (pedido do Cristiano). */}
        <div
          className="flex gap-3 sm:gap-4 justify-start overflow-x-auto pb-2 mb-8 -mx-4 px-4 sm:mx-0 sm:px-0"
          role="tablist"
          aria-label="Categorias do cardápio"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === "todas"}
            onClick={() => handleSelectCategory("todas")}
            className="flex flex-col items-center gap-1.5 w-[72px] sm:w-[84px] shrink-0 group"
          >
            <span
              className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border flex items-center justify-center transition-all shadow-sm ${
                selectedCategory === "todas"
                  ? "border-[#C98D1B] ring-2 ring-[#C98D1B] bg-[#C98D1B]/10"
                  : "border-[#EAE2D5] group-hover:border-[#C98D1B]/60"
              }`}
            >
              <CategoryIcon
                slug="todas"
                className={selectedCategory === "todas" ? "text-[#C98D1B]" : "text-[#A8903F]"}
              />
            </span>
            <span
              className={`text-[11px] sm:text-xs font-semibold text-center leading-tight ${
                selectedCategory === "todas" ? "text-[#1A1613]" : "text-[#786C60]"
              }`}
            >
              Todas
            </span>
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectCategory(cat.slug)}
                className="flex flex-col items-center gap-1.5 w-[72px] sm:w-[84px] shrink-0 group"
              >
                <span
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white border flex items-center justify-center transition-all shadow-sm ${
                    active
                      ? "border-[#C98D1B] ring-2 ring-[#C98D1B] bg-[#C98D1B]/10"
                      : "border-[#EAE2D5] group-hover:border-[#C98D1B]/60"
                  }`}
                >
                  <CategoryIcon
                    slug={cat.slug}
                    className={active ? "text-[#C98D1B]" : "text-[#A8903F]"}
                  />
                </span>
                <span
                  className={`text-[11px] sm:text-xs font-semibold text-center leading-tight ${
                    active ? "text-[#1A1613]" : "text-[#786C60]"
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Produtos agrupados por categoria */}
        {visibleGroups.map((group) => (
          <div key={group.category.slug} id={`categoria-${group.category.slug}`} className="mb-10 scroll-mt-24 last:mb-0">
            <h3 className="font-serif-display text-xl md:text-2xl font-bold text-[#1A1613] mb-4">
              {group.category.name}
            </h3>
            {view === "grid" ? (
              /* 3 colunas no desktop com o painel "Seu Pedido" ao lado;
                 4 no xl, quando sobra largura. */
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4 lg:gap-5">
                {group.products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAdd={() => setDetailProduct(product)}
                    onRemove={onRemoveFromCart}
                    onSelect={setDetailProduct}
                  />
                ))}
              </div>
            ) : (
              /* Lista: foto à esquerda, nome/descrição/preço e botão +
                 à direita, no modelo do delivery digital. O clique
                 abre o mesmo modal de detalhe do produto. */
              <ul className="divide-y divide-[#F0EAE1] bg-white border border-[#EAE2D5] rounded-2xl overflow-hidden shadow-xs">
                {group.products.map((product) => {
                  const outOfStock = product.stock <= 0;
                  const hasSale = product.sale_price != null && Number(product.sale_price) > 0;
                  return (
                    <li key={product.id}>
                      <button
                        type="button"
                        onClick={() => setDetailProduct(product)}
                        disabled={outOfStock}
                        className="w-full flex items-center gap-3 sm:gap-4 p-3 sm:p-4 text-left hover:bg-[#FAF7F2] transition-colors disabled:opacity-75"
                      >
                        <span className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-[#FAF7F2] border border-[#EAE2D5] flex items-center justify-center p-1 shrink-0">
                          <img
                            src={product.image_url}
                            alt=""
                            loading="lazy"
                            className="w-full h-full object-contain"
                          />
                          {isProductOnOffer(product) && (
                            <span className="absolute top-1.5 left-1.5 bg-[#C91F26] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow pointer-events-none">
                              OFERTA
                            </span>
                          )}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-sans-body text-sm sm:text-base font-semibold text-[#1A1613] leading-snug line-clamp-2">
                            {product.name}
                          </span>
                          {product.weight && (
                            <span className="block text-[11px] sm:text-xs text-[#786C60] mt-0.5">
                              {product.weight}
                            </span>
                          )}
                          {product.description && product.description !== product.name && (
                            <span className="hidden sm:block text-xs text-[#786C60] mt-1 leading-relaxed line-clamp-2">
                              {product.description}
                            </span>
                          )}
                          <span className="flex items-baseline gap-1.5 mt-1.5">
                            {hasSale && (
                              <span className="text-xs text-[#786C60] line-through">
                                R$ {product.price.toFixed(2).replace(".", ",")}
                              </span>
                            )}
                            <span className="text-base sm:text-lg font-bold text-[#1A1613]">
                              R$ {(hasSale ? Number(product.sale_price) : product.price).toFixed(2).replace(".", ",")}
                            </span>
                          </span>
                          {outOfStock && (
                            <span className="block text-xs font-semibold text-[#C91F26] mt-1">
                              Esgotado
                            </span>
                          )}
                          {(inCartQtyByProduct.get(product.id) ?? 0) > 0 && (
                            <span className="inline-block mt-1.5 text-[11px] font-bold text-[#9E6908] bg-[#C98D1B]/10 border border-[#C98D1B]/30 rounded-full px-2 py-0.5">
                              {inCartQtyByProduct.get(product.id)}x no carrinho
                            </span>
                          )}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            outOfStock
                              ? "bg-muted text-muted-foreground"
                              : "bg-[#1A1613] text-white hover:bg-[#C98D1B]"
                          }`}
                        >
                          <Plus size={18} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>

      {/* Modal do produto (foto, preço, observação, quantidade) */}
      <ProductDetailModal
        product={detailProduct}
        open={!!detailProduct}
        onOpenChange={(open) => {
          if (!open) setDetailProduct(null);
        }}
        onAdded={handleAdded}
      />
    </section>
  );
};

export default ProductGrid;
