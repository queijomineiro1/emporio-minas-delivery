import { Star, MapPin, Milk, Clock, Flame, Layers, UtensilsCrossed, Mountain, Hand, Award, Leaf, ImageIcon } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { PageContent } from "./page-content-types";
import { defaultPageContent } from "./page-content-types";
import type { ProductFormData } from "./types";

interface Props {
  pc: PageContent;
  productName: string;
  allProducts: { slug: string; name: string; image_url: string }[];
  formData: ProductFormData;
}

const ICON_MAP: Record<string, any> = {
  "map-pin": MapPin,
  milk: Milk,
  clock: Clock,
  flame: Flame,
  layers: Layers,
  utensils: UtensilsCrossed,
  mountain: Mountain,
  hand: Hand,
  award: Award,
  leaf: Leaf,
};

export function ProductPagePreview({ pc: rawPc, productName, allProducts, formData }: Props) {
  const pc: PageContent = {
    ...defaultPageContent,
    ...rawPc,
    story: { ...defaultPageContent.story, ...rawPc?.story },
    details: { ...defaultPageContent.details, ...rawPc?.details, items: Array.isArray(rawPc?.details?.items) ? rawPc.details.items : [] },
    sensorial: { ...defaultPageContent.sensorial, ...rawPc?.sensorial },
    harmonization: { ...defaultPageContent.harmonization, ...rawPc?.harmonization, product_slugs: Array.isArray(rawPc?.harmonization?.product_slugs) ? rawPc.harmonization.product_slugs : [] },
    reviews: { ...defaultPageContent.reviews, ...rawPc?.reviews, items: Array.isArray(rawPc?.reviews?.items) ? rawPc.reviews.items : [] },
    recommendations: { ...defaultPageContent.recommendations, ...rawPc?.recommendations, product_slugs: Array.isArray(rawPc?.recommendations?.product_slugs) ? rawPc.recommendations.product_slugs : [] },
  };

  const fd = formData ?? {} as Partial<ProductFormData>;
  const hasPrice = fd.price && Number(fd.price) > 0;
  const hasSalePrice = fd.sale_price && Number(fd.sale_price) > 0;
  const allImages = [fd.image_url, ...(fd.gallery_urls ?? [])].filter(Boolean);
  const hasAnySections = !!(pc.story?.enabled || pc.details?.enabled || pc.sensorial?.enabled || pc.harmonization?.enabled || pc.reviews?.enabled || pc.recommendations?.enabled);

  return (
    <div className="space-y-4">
      {/* Hero — always visible */}
      <div className="rounded-xl bg-card p-4 shadow-sm">
        {/* Main image */}
        <div className="aspect-[4/3] rounded-lg overflow-hidden bg-muted mb-3">
          {fd.image_url ? (
            <img src={fd.image_url} alt={fd.name || ""} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
              <ImageIcon className="h-8 w-8 mb-1" />
              <span className="text-[10px]">Sem imagem</span>
            </div>
          )}
        </div>

        {/* Gallery thumbnails */}
        {allImages.length > 1 && (
          <div className="flex gap-1.5 mb-3">
            {allImages.slice(0, 5).map((url, i) => (
              <div key={i} className="w-9 h-9 rounded-md overflow-hidden border border-border flex-shrink-0">
                <img src={url} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
            {allImages.length > 5 && (
              <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center text-[9px] text-muted-foreground font-medium">
                +{allImages.length - 5}
              </div>
            )}
          </div>
        )}

        {/* Name */}
        <h3 className="font-serif text-sm md:text-base font-bold text-foreground mb-1">
          {fd.name || "Nome do produto"}
        </h3>

        {/* Short description */}
        {fd.short_description && (
          <p className="text-[11px] text-muted-foreground leading-relaxed mb-2">{fd.short_description}</p>
        )}

        {/* Price */}
        {hasPrice && (
          <div className="flex items-baseline gap-2">
            {hasSalePrice ? (
              <>
                <span className="text-xs text-muted-foreground line-through">
                  R$ {Number(fd.price).toFixed(2).replace(".", ",")}
                </span>
                <span className="text-base font-bold text-price">
                  R$ {Number(fd.sale_price).toFixed(2).replace(".", ",")}
                </span>
              </>
            ) : (
              <span className="text-base font-bold text-price">
                R$ {Number(fd.price).toFixed(2).replace(".", ",")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hint when no sections active */}
      {!hasAnySections && (
        <p className="text-[10px] text-muted-foreground text-center italic py-2">
          Ative as seções à esquerda para personalizar a página do produto.
        </p>
      )}

      {/* Story */}
      {pc.story.enabled && (pc.story.title || pc.story.text) && (
        <div className="rounded-xl bg-card p-4 shadow-sm">
          {pc.story.title && (
            <h3 className="font-serif text-sm md:text-base text-foreground mb-2 italic text-center">
              "{pc.story.title}"
            </h3>
          )}
          {pc.story.text && (
            <p className="text-[11px] text-muted-foreground leading-relaxed text-center">{pc.story.text}</p>
          )}
        </div>
      )}

      {/* Details */}
      {pc.details.enabled && Array.isArray(pc.details.items) && pc.details.items.length > 0 && (
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <h4 className="font-serif text-xs font-semibold text-foreground mb-3 text-center">Detalhes do Produto</h4>
          <div className="grid grid-cols-2 gap-2">
            {pc.details.items.map((item) => {
              const Icon = ICON_MAP[item.icon] || MapPin;
              return (
                <div key={item.id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/30">
                  <Icon className="h-3.5 w-3.5 text-secondary mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[9px] text-muted-foreground uppercase tracking-wider">{item.label || "Rótulo"}</p>
                    <p className="text-[11px] text-foreground font-medium">{item.value || "—"}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Sensorial */}
      {pc.sensorial.enabled && (
        <div className="rounded-xl bg-card p-4 shadow-sm text-center">
          <h4 className="font-serif text-xs font-semibold text-foreground mb-2">
            {pc.sensorial.title || "Notas e Experiência"}
          </h4>
          {pc.sensorial.description && (
            <p className="text-[11px] text-muted-foreground italic mb-3">"{pc.sensorial.description}"</p>
          )}
          <div className="max-w-[180px] mx-auto">
            <div className="flex justify-between text-[9px] text-muted-foreground mb-1">
              <span>Suave</span>
              <span>Intenso</span>
            </div>
            <Progress value={pc.sensorial.intensity * 20} className="h-1.5 bg-muted" />
          </div>
          {(pc.sensorial.texture || pc.sensorial.aroma || pc.sensorial.finish) && (
            <div className="flex justify-center gap-3 mt-3">
              {pc.sensorial.texture && (
                <div className="text-center">
                  <p className="text-[8px] text-muted-foreground uppercase">Textura</p>
                  <p className="text-[10px] font-medium text-foreground">{pc.sensorial.texture}</p>
                </div>
              )}
              {pc.sensorial.aroma && (
                <div className="text-center">
                  <p className="text-[8px] text-muted-foreground uppercase">Aroma</p>
                  <p className="text-[10px] font-medium text-foreground">{pc.sensorial.aroma}</p>
                </div>
              )}
              {pc.sensorial.finish && (
                <div className="text-center">
                  <p className="text-[8px] text-muted-foreground uppercase">Final</p>
                  <p className="text-[10px] font-medium text-foreground">{pc.sensorial.finish}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Harmonization */}
      {pc.harmonization.enabled && Array.isArray(pc.harmonization.product_slugs) && pc.harmonization.product_slugs.length > 0 && (
        <div className="rounded-xl bg-card p-4 shadow-sm text-center">
          <h4 className="font-serif text-xs font-semibold text-foreground mb-1">
            {pc.harmonization.title}
          </h4>
          {pc.harmonization.subtitle && (
            <p className="text-[10px] text-muted-foreground mb-3">{pc.harmonization.subtitle}</p>
          )}
          <div className="flex justify-center gap-3">
            {pc.harmonization.product_slugs.slice(0, 4).map((slug) => {
              const p = allProducts.find((ap) => ap.slug === slug);
              if (!p) return null;
              return (
                <div key={slug} className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-border mb-1">
                    {p.image_url ? (
                      <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-muted" />
                    )}
                  </div>
                  <p className="text-[9px] text-foreground font-medium max-w-[60px] truncate">{p.name}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reviews */}
      {pc.reviews.enabled && Array.isArray(pc.reviews.items) && pc.reviews.items.length > 0 && (
        <div className="rounded-xl bg-card p-4 shadow-sm">
          <h4 className="font-serif text-xs font-semibold text-foreground mb-3 text-center">
            {pc.reviews.title}
          </h4>
          <div className="space-y-2">
            {pc.reviews.items.slice(0, 3).map((rev) => (
              <div key={rev.id} className="p-2 rounded-lg bg-muted/30">
                <div className="flex gap-0.5 mb-1">
                  {Array.from({ length: rev.stars }).map((_, i) => (
                    <Star key={i} className="h-2.5 w-2.5 fill-secondary text-secondary" />
                  ))}
                </div>
                <p className="text-[10px] text-foreground/80 italic mb-1">"{rev.text || "..."}"</p>
                <p className="text-[9px] font-semibold text-foreground">{rev.name || "Anônimo"}</p>
                {rev.city && <p className="text-[8px] text-muted-foreground">{rev.city}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommendations */}
      {pc.recommendations.enabled && (
        <div className="rounded-xl bg-card p-4 shadow-sm text-center">
          <h4 className="font-serif text-xs font-semibold text-foreground mb-1">
            {pc.recommendations.title}
          </h4>
          {pc.recommendations.subtitle && (
            <p className="text-[10px] text-muted-foreground mb-3">{pc.recommendations.subtitle}</p>
          )}
          {pc.recommendations.mode === "manual" && Array.isArray(pc.recommendations.product_slugs) && pc.recommendations.product_slugs.length > 0 ? (
            <div className="grid grid-cols-2 gap-2">
              {pc.recommendations.product_slugs.slice(0, 4).map((slug) => {
                const p = allProducts.find((ap) => ap.slug === slug);
                if (!p) return null;
                return (
                  <div key={slug} className="rounded-lg bg-muted/30 p-2">
                    {p.image_url && <img src={p.image_url} alt="" className="w-full aspect-square object-cover rounded-md mb-1" />}
                    <p className="text-[9px] font-medium text-foreground truncate">{p.name}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-[10px] text-muted-foreground italic py-2">
              {pc.recommendations.mode === "auto_category"
                ? "Produtos da mesma categoria serão exibidos automaticamente"
                : "Produtos relacionados serão exibidos automaticamente"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
