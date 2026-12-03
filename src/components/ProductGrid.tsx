// Cardápio do delivery, no modelo do delivery digital: uma só página,
// produtos agrupados por categoria, com filtro por categoria na
// própria página (sem navegar para /loja) e modal de produto ao
// clicar no card ou em ADICIONAR. Sem link para página de produto.
import { useMemo, useState } from "react";
import ProductCard from "./ProductCard";
import AddToCartModal from "./AddToCartModal";
import ProductDetailModal from "./delivery/ProductDetailModal";
import CategoryIcon from "./CategoryIcon";
import { useActiveCategories, useProducts } from "@/hooks/useProducts";
import type { Category, Product } from "@/types";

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
  const [addedProduct, setAddedProduct] = useState<Product | null>(null);
  const [addedObservation, setAddedObservation] = useState("");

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

  const handleAdded = (product: Product, observation: string) => {
    setAddedProduct(product);
    setAddedObservation(observation);
    onAddToCart?.();
  };

  if (allProducts.length === 0) return null;

  return (
    <section id="cardapio" className="py-12 md:py-16 px-4 bg-transparent scroll-mt-24">
      <div className="container mx-auto">
        {/* Título do cardápio */}
        <div className="mb-6">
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

        {/* Filtro de categorias: bolinhas com ícone e o texto abaixo,
            no modelo do delivery digital (pedido do Cristiano). */}
        <div
          className="flex gap-3 sm:gap-4 justify-start sm:justify-center overflow-x-auto pb-2 mb-8 -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible"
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
            {/* 3 colunas no desktop com o painel "Seu Pedido" ao lado;
                4 no xl, quando sobra largura. */}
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

      {/* Confirmação "Produto adicionado!" */}
      <AddToCartModal
        open={!!addedProduct}
        onOpenChange={(o) => !o && setAddedProduct(null)}
        product={addedProduct}
        observation={addedObservation}
      />
    </section>
  );
};

export default ProductGrid;
