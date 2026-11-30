import { motion } from "framer-motion";
import { MapPin, Milk, Clock, Flame, Layers, UtensilsCrossed } from "lucide-react";
import type { ProductDetails } from "@/data/productDetails";
import { renderFormattedText } from "@/lib/formatText";

const items = [
  { key: "origin" as const, label: "Região de Origem", icon: MapPin },
  { key: "milkType" as const, label: "Tipo de Leite", icon: Milk },
  { key: "maturation" as const, label: "Tempo de Maturação", icon: Clock },
  { key: "flavorIntensity" as const, label: "Intensidade de Sabor", icon: Flame },
  { key: "texture" as const, label: "Textura", icon: Layers },
  { key: "servingSuggestion" as const, label: "Sugestão de Consumo", icon: UtensilsCrossed },
];

interface Props {
  details: ProductDetails;
  longDescription?: string;
}

const ProductDetailsGrid = ({ details, longDescription }: Props) => {
  const visible = items.filter((item) => details && details[item.key]);
  const hasContent = visible.length > 0 || (longDescription && longDescription.trim());
  if (!hasContent) return null;

  return (
    <section className="py-8 px-4">
      <div className="container mx-auto">
        <div className="bg-background rounded-2xl p-6 md:p-10 shadow-sm">
          <h2 className="font-serif-display text-xl md:text-2xl text-foreground mb-8 text-center">
            Detalhes do Produto
          </h2>

          {/* Long description */}
          {longDescription && longDescription.trim() && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="max-w-3xl mx-auto mb-8"
            >
              <p className="text-muted-foreground leading-relaxed font-sans-body text-sm md:text-base whitespace-pre-line">
                {renderFormattedText(longDescription)}
              </p>
            </motion.div>
          )}

          {visible.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
              {visible.map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.05 }}
                    className="flex items-start gap-3 p-4 rounded-xl bg-card"
                  >
                    <Icon size={18} className="text-secondary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">
                        {item.label}
                      </p>
                      <p className="text-sm text-foreground font-medium font-sans-body">
                        {details[item.key]}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ProductDetailsGrid;
