import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import type { Product } from "@/types";

interface Props {
  products: Product[];
  title?: string;
  subtitle?: string;
  onAddToCart: (product: Product) => void;
}

const HarmonizationBlock = ({
  products,
  title = "Harmoniza perfeitamente com",
  subtitle = "Combine sabores e eleve sua experiência",
  onAddToCart,
}: Props) => {
  if (!Array.isArray(products) || products.length === 0) return null;

  return (
    <section className="py-8 px-4">
      <div className="container mx-auto">
        <div className="bg-background rounded-2xl p-6 md:p-10 shadow-sm">
          <h2 className="font-serif-display text-xl md:text-2xl text-foreground mb-2 text-center">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground text-center mb-8">
            {subtitle}
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
            {products.map((product, i) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="flex flex-col items-center text-center group bg-card rounded-xl p-4 border border-border"
              >
                <Link to={`/produto/${product.slug}`} className="w-full">
                  <div className="aspect-square rounded-lg overflow-hidden mb-3 border border-border">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <p className="text-sm font-medium text-foreground font-sans-body group-hover:text-secondary transition-colors line-clamp-2 mb-1">
                    {product.name}
                  </p>
                </Link>
                {product.sale_price != null && Number(product.sale_price) > 0 ? (
                  <div className="mb-2">
                    <span className="text-xs text-muted-foreground line-through mr-1">
                      R$ {product.price.toFixed(2).replace(".", ",")}
                    </span>
                    <span className="text-sm font-bold text-price">
                      R$ {Number(product.sale_price).toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-price mb-2">
                    R$ {product.price.toFixed(2).replace(".", ",")}
                  </p>
                )}
                <button
                  onClick={() => onAddToCart(product)}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-primary text-primary-foreground rounded-full px-4 py-2 hover:bg-primary/90 transition-colors"
                >
                  <ShoppingCart size={14} />
                  Adicionar
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HarmonizationBlock;
