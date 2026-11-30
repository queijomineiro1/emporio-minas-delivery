import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Minus, ShoppingCart, Truck, Globe, Award, Expand } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import MarketplaceButtons from "./MarketplaceButtons";
import GalleryLightbox from "./GalleryLightbox";
import type { Product } from "@/types";
import { renderFormattedText } from "@/lib/formatText";

interface Props {
  product: Product;
  badge: string;
  gallery: string[];
  qty: number;
  setQty: React.Dispatch<React.SetStateAction<number>>;
  // Opcionais para manter compatibilidade com outros chamadores:
  // só a página do produto passa a observação do delivery.
  observation?: string;
  setObservation?: React.Dispatch<React.SetStateAction<string>>;
  onAddToCart: () => void;
}

const ProductHero = ({ product, badge, gallery, qty, setQty, observation = "", setObservation, onAddToCart }: Props) => {
  const validGallery = Array.isArray(gallery) ? gallery.filter(Boolean) : [];
  const allImages = validGallery.length > 0 ? validGallery : (product.image_url ? [product.image_url] : [`${import.meta.env.BASE_URL}placeholder.svg`]);
  const [activeImg, setActiveImg] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const outOfStock = product.stock <= 0;

  return (
    <div className="bg-background rounded-2xl p-4 md:p-10 shadow-sm">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        {/* Gallery */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div
            className="aspect-square rounded-2xl overflow-hidden bg-muted cursor-zoom-in relative"
            onMouseEnter={() => setZoomed(true)}
            onMouseLeave={() => setZoomed(false)}
            onClick={() => setLightboxOpen(true)}
          >
            <img
              src={allImages[activeImg]}
              alt={product.name}
              className={`w-full h-full object-cover transition-transform duration-500 ${zoomed ? "scale-110" : "scale-100"}`}
            />
            {outOfStock && (
              <div className="absolute top-4 left-4">
                <span className="bg-destructive text-destructive-foreground text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
                  Esgotado
                </span>
              </div>
            )}
            <button
              className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-background/80 hover:bg-background flex items-center justify-center text-foreground transition-colors shadow-sm"
              onClick={(e) => { e.stopPropagation(); setLightboxOpen(true); }}
              title="Ver em tela cheia"
            >
              <Expand size={16} />
            </button>
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-2 mt-3">
              {allImages.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImg(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                    i === activeImg ? "border-secondary ring-1 ring-secondary" : "border-border opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-col justify-center"
        >
          <Badge className="w-fit mb-3 bg-secondary/15 text-secondary border-secondary/30 text-xs tracking-wider uppercase">
            {badge}
          </Badge>
          <p className="text-sm text-muted-foreground uppercase tracking-wider mb-1">
            {product.category_id}
          </p>
          <h1 className="text-2xl md:text-4xl font-bold text-foreground font-serif-display mb-3">
            {product.name}
          </h1>
          <p className="text-muted-foreground mb-1">{product.weight}</p>
          {product.sale_price != null && Number(product.sale_price) > 0 ? (
            <div className="mb-6">
              <span className="text-muted-foreground line-through text-lg mr-2">
                R$ {product.price.toFixed(2).replace(".", ",")}
              </span>
              <span className="text-price text-2xl md:text-3xl font-bold">
                R$ {Number(product.sale_price).toFixed(2).replace(".", ",")}
              </span>
            </div>
          ) : (
            <p className="text-price text-2xl md:text-3xl mb-6">
              R$ {product.price.toFixed(2).replace(".", ",")}
            </p>
          )}

          {/* Quantity + Add to Cart */}
          <div className="flex items-center gap-4 mb-5">
            <div className={`flex items-center border border-border rounded-full px-2 py-1 bg-card ${outOfStock ? "opacity-40" : ""}`}>
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={outOfStock}
                className="w-9 h-9 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors disabled:cursor-not-allowed"
              >
                <Minus size={16} />
              </button>
              <span className="text-foreground font-semibold text-lg min-w-[32px] text-center select-none">
                {qty}
              </span>
              <button
                onClick={() => setQty((q) => q + 1)}
                disabled={outOfStock}
                className="w-9 h-9 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors disabled:cursor-not-allowed"
              >
                <Plus size={16} />
              </button>
            </div>

            <motion.button
              whileTap={outOfStock ? {} : { scale: 0.95 }}
              onClick={onAddToCart}
              disabled={outOfStock}
              className={`flex-1 rounded-full py-3.5 px-6 font-semibold text-base flex items-center justify-center gap-2 transition-colors min-h-[44px] ${
                outOfStock
                  ? "bg-muted text-muted-foreground cursor-not-allowed"
                  : "bg-primary text-primary-foreground hover:bg-wood-light"
              }`}
            >
              <ShoppingCart size={20} />
              {outOfStock ? "Produto esgotado" : "Adicionar ao carrinho"}
            </motion.button>
          </div>

          {/* Observação do item no pedido de delivery */}
          <div className="mb-5">
            <label
              htmlFor="product-observation"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Observação deste item
            </label>
            <textarea
              id="product-observation"
              value={observation}
              onChange={(e) => setObservation?.(e.target.value)}
              placeholder="Ex.: ponto de maturação, corte, embalagem para presente"
              maxLength={200}
              rows={2}
              disabled={outOfStock}
              className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-secondary disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>

          <MarketplaceButtons productId={product.id} />

          {/* Trust micro-block */}
          <div className="flex flex-col gap-2 text-xs text-muted-foreground border-t border-border pt-4">
            <div className="flex items-center gap-2">
              <Truck size={14} className="text-secondary flex-shrink-0" />
              <span>Entrega rápida no Sudoeste</span>
            </div>
            <div className="flex items-center gap-2">
              <Globe size={14} className="text-secondary flex-shrink-0" />
              <span>Enviamos para todo o Brasil</span>
            </div>
            <div className="flex items-center gap-2">
              <Award size={14} className="text-secondary flex-shrink-0" />
              <span>Produto artesanal selecionado</span>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold text-foreground mb-2">Descrição</h3>
            <p className="text-muted-foreground leading-relaxed font-sans-body whitespace-pre-line">
              {renderFormattedText(product.short_description || product.page_content?.short_description || product.description)}
            </p>
          </div>
        </motion.div>
      </div>
      <GalleryLightbox
        images={allImages.filter(Boolean) as string[]}
        initialIndex={activeImg}
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
};

export default ProductHero;
