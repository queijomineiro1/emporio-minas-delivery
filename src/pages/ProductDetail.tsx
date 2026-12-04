import { useState, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useProductBySlug, useProductsByCategory, useProducts } from "@/hooks/useProducts";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { getProductExtra } from "@/data/productDetails";
import { flyToCart } from "@/lib/flyToCart";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import ProductHero from "@/components/product/ProductHero";
import StorytellingBlock from "@/components/product/StorytellingBlock";
import ProductDetailsGrid from "@/components/product/ProductDetailsGrid";
import HarmonizationBlock from "@/components/product/HarmonizationBlock";
import ReviewsBlock from "@/components/product/ReviewsBlock";
import ProductSEO from "@/components/product/ProductSEO";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import type { Product } from "@/types";
import type { PageContent } from "@/components/admin/product-form/page-content-types";
import { defaultPageContent } from "@/components/admin/product-form/page-content-types";

const ProductDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProductBySlug(slug || "");
  const { data: categoryProducts = [] } = useProductsByCategory(product?.category_id || "");
  const { data: allProductsResult } = useProducts();
  const allProducts = allProductsResult?.data || [];
  const { cartCount, cartBounce, addItem } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [observation, setObservation] = useState("");

  // Adicionar fecha só o modal do produto: sem segundo modal de
  // confirmação. A confirmação é um toast com o botão "Ir para o
  // carrinho" (mesmo padrão do cardápio em ProductGrid).
  const showAddedToast = useCallback((p: Product) => {
    toast({
      title: "Produto adicionado!",
      description: p.name,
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
  }, [toast, navigate]);

  const pageContent: PageContent | null = useMemo(() => {
    if (!product?.page_content || Object.keys(product.page_content).length === 0) return null;
    const raw = product.page_content;
    return {
      ...defaultPageContent,
      ...raw,
      story: { ...defaultPageContent.story, ...raw.story },
      details: {
        ...defaultPageContent.details,
        ...raw.details,
        items: Array.isArray(raw.details?.items) ? raw.details.items : [],
      },
      sensorial: { ...defaultPageContent.sensorial, ...raw.sensorial },
      harmonization: {
        ...defaultPageContent.harmonization,
        ...raw.harmonization,
        product_slugs: Array.isArray(raw.harmonization?.product_slugs) ? raw.harmonization.product_slugs : [],
      },
      reviews: {
        ...defaultPageContent.reviews,
        ...raw.reviews,
        items: Array.isArray(raw.reviews?.items) ? raw.reviews.items : [],
      },
      recommendations: {
        ...defaultPageContent.recommendations,
        ...raw.recommendations,
        product_slugs: Array.isArray(raw.recommendations?.product_slugs) ? raw.recommendations.product_slugs : [],
      },
    };
  }, [product?.page_content]);

  const extra = useMemo(() => getProductExtra(slug || ""), [slug]);

  // Gallery: main image first, then gallery_urls (deduplicated)
  const gallery = useMemo(() => {
    const rawGallery = product?.page_content?.gallery_urls;
    const dbGallery = Array.isArray(rawGallery) ? rawGallery : [];
    const main = product?.image_url;
    const all = main ? [main, ...dbGallery.filter((u: string) => Boolean(u) && u !== main)] : dbGallery;
    return all.length > 0 ? all : (extra?.gallery || []);
  }, [product, extra]);

  // Story — show by default; only hide if explicitly disabled AND no fallback
  const story = useMemo(() => {
    if (pageContent?.story?.enabled) {
      return {
        title: pageContent.story.title || extra?.story?.title || "",
        text: pageContent.story.text || extra?.story?.text || "",
      };
    }
    return extra?.story || { title: "", text: "" };
  }, [pageContent, extra]);
  const showStory = pageContent?.story?.enabled === false ? false : !!(story?.title || story?.text);

  // Details
  const details = useMemo(() => {
    if (pageContent?.details?.enabled && Array.isArray(pageContent.details.items) && pageContent.details.items.length > 0) {
      const mapped: any = {};
      const ICON_TO_KEY: Record<string, string> = {
        "map-pin": "origin", "mountain": "origin",
        milk: "milkType", clock: "maturation",
        flame: "flavorIntensity", layers: "texture",
        utensils: "servingSuggestion",
      };
      pageContent.details.items.forEach((it) => {
        if (!it) return;
        const key = ICON_TO_KEY[it.icon] || it.label?.toLowerCase()?.replace(/\s+/g, "") || "detail";
        mapped[key] = it.value;
      });
      return mapped;
    }
    return extra?.details || {};
  }, [pageContent, extra]);
  const showDetails = pageContent?.details?.enabled === false && (!details || Object.keys(details).length === 0) ? false : true;

  // Harmonization / Upsell - resolve product slugs to full products
  const harmonizationProducts = useMemo(() => {
    const slugs = pageContent?.harmonization?.product_slugs;
    if (pageContent?.harmonization?.enabled && Array.isArray(slugs) && slugs.length > 0) {
      return slugs
        .map((s: string) => allProducts.find((p) => p.slug === s) || categoryProducts.find((p) => p.slug === s))
        .filter(Boolean) as Product[];
    }
    return [];
  }, [pageContent, allProducts, categoryProducts]);
  const showHarmonization = pageContent?.harmonization ? !!pageContent.harmonization.enabled && harmonizationProducts.length > 0 : false;

  // Reviews
  const reviews = useMemo(() => {
    if (pageContent?.reviews?.enabled && Array.isArray(pageContent.reviews.items)) return pageContent.reviews.items;
    return extra?.reviews || [];
  }, [pageContent, extra]);
  const showReviews = Array.isArray(reviews) && reviews.length > 0;

  // Recommendations
  const showRecommendations = true;

  const handleAddToCart = useCallback(() => {
    if (product) {
      addItem(product, qty, observation);
      showAddedToast(product);
    }
  }, [product, qty, observation, addItem, showAddedToast]);

  const relatedProducts = useMemo(() => {
    const slugs = pageContent?.recommendations?.product_slugs;
    if (pageContent?.recommendations?.enabled && pageContent.recommendations.mode === "manual" && Array.isArray(slugs)) {
      return categoryProducts.filter((p) => slugs.includes(p.slug)).slice(0, 4);
    }
    return categoryProducts.filter((p) => p.slug !== slug).slice(0, 4);
  }, [categoryProducts, slug, pageContent]);

  const handleRelatedAdd = useCallback(
    (p: Product, cardRef: React.RefObject<HTMLDivElement>) => {
      flyToCart(cardRef, () => {
        addItem(p);
        showAddedToast(p);
      });
    },
    [addItem, showAddedToast]
  );

  const handleUpsellAdd = useCallback(
    (p: Product) => {
      addItem(p);
      showAddedToast(p);
    },
    [addItem, showAddedToast]
  );

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header cartCount={cartCount} cartBounce={cartBounce} />
        <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Carregando...</div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header cartCount={cartCount} cartBounce={cartBounce} />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Produto não encontrado</h1>
          <Link to="/loja" className="text-secondary hover:underline">Voltar à loja</Link>
        </div>
        <Footer />
      </div>
    );
  }

  const recTitle = pageContent?.recommendations?.title || "Outros sabores que você vai amar";

  return (
    <div className="min-h-screen">
      <ProductSEO product={product} />
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="py-8 px-4">
        <div className="container mx-auto">
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild><Link to="/">Início</Link></BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink asChild><Link to="/loja">Loja</Link></BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{product.name}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <ProductHero
            product={product}
            badge={extra.badge}
            gallery={gallery}
            qty={qty}
            setQty={setQty}
            observation={observation}
            setObservation={setObservation}
            onAddToCart={handleAddToCart}
          />
        </div>
      </main>

      {showStory && <StorytellingBlock story={story} />}
      
      {/* Details card now also shows long description */}
      {showDetails && (
        <ProductDetailsGrid details={details} longDescription={product.description} />
      )}

      {showHarmonization && (
        <HarmonizationBlock
          products={harmonizationProducts}
          title={pageContent?.harmonization?.title}
          subtitle={pageContent?.harmonization?.subtitle}
          onAddToCart={handleUpsellAdd}
        />
      )}

      {showReviews && <ReviewsBlock reviews={reviews} />}

      {showRecommendations && relatedProducts.length > 0 && (
        <section className="py-8 px-4">
          <div className="container mx-auto">
            <div className="bg-background rounded-2xl p-6 md:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl md:text-2xl font-bold text-foreground font-serif-display">
                  {recTitle}
                </h2>
                <Link to="/loja" className="flex items-center gap-1 text-sm text-secondary font-medium hover:underline">
                  Ver mais <ChevronRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} onAdd={handleRelatedAdd} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};

export default ProductDetail;
