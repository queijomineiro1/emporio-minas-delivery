import { useState, useMemo, useCallback, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Grid3X3, List, X, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageSEO from "@/components/PageSEO";
import ProductCard from "@/components/ProductCard";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { useCart } from "@/contexts/CartContext";
import { flyToCart } from "@/lib/flyToCart";
import { useProducts, useCategories } from "@/hooks/useProducts";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  Breadcrumb, BreadcrumbList, BreadcrumbItem,
  BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import type { Product } from "@/types";

type SortOption = "popular" | "price-asc" | "price-desc" | "newest" | "az";

const SORT_LABELS: Record<SortOption, string> = {
  popular: "Mais vendidos",
  "price-asc": "Menor preço",
  "price-desc": "Maior preço",
  newest: "Mais recentes",
  az: "A-Z",
};

const PRODUCTS_PER_PAGE = 12;

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { cartCount, cartBounce, addItem } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: result, isPending: productsPending } = useProducts({ perPage: 200 });
  const { data: dbCategories = [], isPending: categoriesPending } = useCategories();
  const allProducts = result?.data ?? [];
  // Enquanto produtos/categorias ainda não chegaram, a página
  // mostra carregamento. O estado vazio só aparece depois da
  // consulta terminar e realmente não haver resultado.
  const isLoading = productsPending || categoriesPending;

  // Filter state — init from URL
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cat = searchParams.get("categoria");
    return cat ? [cat] : [];
  });
  const maxProductPrice = useMemo(() => {
    if (!allProducts.length) return 600;
    const max = Math.max(...allProducts.map((p) => p.price || 0));
    return Math.max(600, Math.ceil(max / 50) * 50);
  }, [allProducts]);

  const [priceRange, setPriceRange] = useState<[number, number]>([0, 600]);
  const [sort, setSort] = useState<SortOption>("popular");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [visibleCount, setVisibleCount] = useState(PRODUCTS_PER_PAGE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync URL params on change
  useEffect(() => {
    const q = searchParams.get("q") || "";
    const cat = searchParams.get("categoria") || "";
    if (q && q !== search) setSearch(q);
    if (cat && !selectedCategories.includes(cat)) setSelectedCategories([cat]);
  }, [searchParams]);

  const filterCategories = useMemo(() => {
    const activeSlugs = new Set(allProducts.map((p) => p.category_id).filter(Boolean));
    return dbCategories
      .filter((c) => activeSlugs.has(c.slug))
      .map((c) => ({ slug: c.slug, label: c.name }));
  }, [dbCategories, allProducts]);

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
    setVisibleCount(PRODUCTS_PER_PAGE);
  };

  const clearFilters = () => {
    setSearch("");
    setSelectedCategories([]);
    setPriceRange([0, maxProductPrice]);
    setSort("popular");
    setVisibleCount(PRODUCTS_PER_PAGE);
    setSearchParams({});
  };

  const hasActiveFilters = search || selectedCategories.length > 0 || priceRange[0] > 0 || priceRange[1] < maxProductPrice;

  const filtered = useMemo(() => {
    let list = [...allProducts];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
      );
    }

    if (selectedCategories.length > 0) {
      list = list.filter((p) => selectedCategories.includes(p.category_id));
    }

    list = list.filter((p) => p.price >= priceRange[0] && p.price <= priceRange[1]);

    switch (sort) {
      case "price-asc": list.sort((a, b) => a.price - b.price); break;
      case "price-desc": list.sort((a, b) => b.price - a.price); break;
      case "az": list.sort((a, b) => a.name.localeCompare(b.name)); break;
      case "newest": list.sort((a, b) => b.id - a.id); break;
      default: list.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0)); break;
    }

    return list;
  }, [allProducts, search, selectedCategories, priceRange, sort]);

  const visibleProducts = filtered.slice(0, visibleCount);

  // Adicionar sem segundo modal de confirmação: a confirmação é um
  // toast com o botão "Ir para o carrinho" (mesmo padrão do cardápio
  // em ProductGrid). O AddToCartModal foi removido do projeto.
  const handleAdd = useCallback(
    (product: Product, cardRef: React.RefObject<HTMLDivElement>) => {
      flyToCart(cardRef, () => {
        addItem(product);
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
      });
    },
    [addItem, toast, navigate]
  );

  const FilterContent = () => (
    <div className="space-y-6">
      <div>
        <h3 className="font-serif-display text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">
          Categorias
        </h3>
        <div className="space-y-2.5">
          {isLoading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground font-sans-body">
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              Carregando categorias...
            </p>
          )}
          {filterCategories.map((cat) => (
            <label key={cat.slug} className="flex items-center gap-2.5 cursor-pointer group">
              <Checkbox
                checked={selectedCategories.includes(cat.slug)}
                onCheckedChange={() => toggleCategory(cat.slug)}
              />
              <span className="text-sm text-foreground/80 group-hover:text-foreground transition-colors font-sans-body">
                {cat.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-serif-display text-sm font-semibold text-foreground mb-3 uppercase tracking-wider">
          Faixa de Preço
        </h3>
        <Slider
          min={0}
          max={maxProductPrice}
          step={5}
          value={priceRange}
          onValueChange={(v) => { setPriceRange(v as [number, number]); setVisibleCount(PRODUCTS_PER_PAGE); }}
          className="mb-2"
        />
        <div className="flex justify-between text-xs text-muted-foreground font-sans-body">
          <span>R$ {priceRange[0]}</span>
          <span>R$ {priceRange[1]}</span>
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="w-full text-sm text-secondary hover:underline font-sans-body"
        >
          Limpar todos os filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <PageSEO title="Empório Completo" description="Explore nossa seleção completa de queijos artesanais, doces, cachaças e produtos da Serra da Canastra." />
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <section className="py-10 md:py-14 px-4">
        <div className="container mx-auto">
          <Breadcrumb className="mb-4">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild><Link to="/">Início</Link></BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Empório Completo</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="font-serif-display text-3xl md:text-4xl text-foreground mb-2">Empório Completo</h1>
          <p className="font-sans-body text-muted-foreground text-sm md:text-base italic">
            "Descubra os sabores autênticos que carregam a alma de Minas Gerais."
          </p>
        </div>
      </section>

      <main className="flex-1 px-4 pb-12">
        <div className="container mx-auto">
          <div className="flex gap-6">
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <div className="bg-background rounded-2xl p-6 shadow-sm sticky top-24">
                <h2 className="font-serif-display text-lg text-foreground mb-5">Filtros</h2>
                <FilterContent />
              </div>
            </aside>

            <div className="flex-1 min-w-0">
              <div className="bg-background rounded-2xl p-4 shadow-sm mb-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setVisibleCount(PRODUCTS_PER_PAGE); }}
                      placeholder="Buscar produto pelo nome..."
                      className="w-full pl-9 pr-4 py-2.5 rounded-full bg-muted/60 border border-border text-sm font-sans-body placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-secondary/50 transition-all"
                    />
                    {search && (
                      <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
                      <SheetTrigger asChild>
                        <button className="lg:hidden flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-border bg-card text-sm font-sans-body hover:bg-muted transition-colors">
                          <SlidersHorizontal size={14} />
                          Filtrar
                          {hasActiveFilters && (
                            <span className="w-2 h-2 rounded-full bg-secondary" />
                          )}
                        </button>
                      </SheetTrigger>
                      <SheetContent side="left" className="w-80">
                        <SheetHeader>
                          <SheetTitle className="font-serif-display">Filtros</SheetTitle>
                        </SheetHeader>
                        <div className="mt-6">
                          <FilterContent />
                        </div>
                      </SheetContent>
                    </Sheet>

                    <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
                      <SelectTrigger className="w-[160px] rounded-full border-border bg-card text-sm font-sans-body">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(SORT_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="hidden sm:flex border border-border rounded-full overflow-hidden">
                      <button
                        onClick={() => setViewMode("grid")}
                        className={`p-2 transition-colors ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
                      >
                        <Grid3X3 size={16} />
                      </button>
                      <button
                        onClick={() => setViewMode("list")}
                        className={`p-2 transition-colors ${viewMode === "list" ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}
                      >
                        <List size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground mt-3 font-sans-body" aria-live="polite">
                  {isLoading
                    ? "Carregando produtos..."
                    : `Exibindo ${Math.min(visibleCount, filtered.length)} de ${filtered.length} produto${filtered.length !== 1 ? "s" : ""}`}
                </p>
              </div>

              {isLoading ? (
                <div
                  className="bg-background rounded-2xl p-12 shadow-sm text-center"
                  role="status"
                  aria-live="polite"
                  aria-label="Carregando produtos"
                >
                  <Loader2
                    size={32}
                    className="mx-auto mb-4 animate-spin text-secondary"
                    aria-hidden="true"
                  />
                  <h2 className="font-serif-display text-xl text-foreground mb-2">
                    Carregando produtos...
                  </h2>
                  <p className="font-sans-body text-sm text-muted-foreground">
                    Só um instantinho, estamos buscando os sabores de Minas.
                  </p>
                  <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4" aria-hidden="true">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div key={index} className="space-y-3">
                        <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
                        <div className="h-3 animate-pulse rounded-full bg-muted" />
                        <div className="mx-auto h-3 w-2/3 animate-pulse rounded-full bg-muted" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : filtered.length === 0 ? (
                <div className="bg-background rounded-2xl p-12 shadow-sm text-center">
                  <h2 className="font-serif-display text-xl text-foreground mb-2">
                    Nenhum sabor encontrado.
                  </h2>
                  <p className="font-sans-body text-sm text-muted-foreground mb-6">
                    Tente ajustar seus filtros ou explorar outra categoria.
                  </p>
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-full py-2.5 px-6 font-semibold text-sm hover:bg-wood-light transition-colors"
                  >
                    Limpar Filtros
                  </button>
                </div>
              ) : (
                <>
                  <div className={`bg-background rounded-2xl p-4 md:p-6 shadow-sm ${
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                      : "flex flex-col gap-2"
                  }`}>
                    {visibleProducts.map((product) =>
                      viewMode === "grid" ? (
                        <ProductCard key={product.id} product={product} onAdd={handleAdd} />
                      ) : (
                        <ListProductItem key={product.id} product={product} onAdd={handleAdd} />
                      )
                    )}
                  </div>

                  {visibleCount < filtered.length && (
                    <div className="text-center mt-6">
                      <button
                        onClick={() => setVisibleCount((c) => c + PRODUCTS_PER_PAGE)}
                        className="inline-flex items-center gap-2 border border-border bg-background rounded-full py-3 px-8 font-semibold text-sm text-foreground hover:bg-muted transition-colors font-sans-body"
                      >
                        Carregar mais produtos
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

const ListProductItem = ({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: (product: Product, cardRef: React.RefObject<HTMLDivElement>) => void;
}) => {
  const outOfStock = product.stock <= 0;

  return (
    <Link
      to={`/produto/${product.slug}`}
      className={`flex items-center gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors ${outOfStock ? "opacity-60" : ""}`}
    >
      <div className="relative w-16 h-16 flex-shrink-0">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-full h-full rounded-lg object-cover"
        />
        {outOfStock && (
          <span className="absolute inset-0 flex items-center justify-center bg-foreground/40 rounded-lg">
            <span className="text-[8px] font-bold text-destructive-foreground bg-destructive px-1 rounded">Esgotado</span>
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-foreground truncate">{product.name}</h3>
        <p className="text-xs text-muted-foreground">{product.weight}</p>
      </div>
      <p className="text-price text-base flex-shrink-0">
        R$ {product.price.toFixed(2).replace(".", ",")}
      </p>
    </Link>
  );
};

export default ShopPage;
