import { useEffect } from "react";
import type { Product } from "@/types";

const ProductSEO = ({ product }: { product: Product }) => {
  useEffect(() => {
    document.title = `${product.name} — Empório Queijo Mineiro`;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute("content", product.description.slice(0, 155));

    // JSON-LD
    const id = "product-jsonld";
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.setAttribute("type", "application/ld+json");
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.description,
      image: product.image_url,
      offers: {
        "@type": "Offer",
        price: product.sale_price != null && Number(product.sale_price) > 0 ? Number(product.sale_price) : product.price,
        priceCurrency: "BRL",
        availability: product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    });

    return () => {
      document.title = "Empório Queijo Mineiro";
      script?.remove();
    };
  }, [product]);

  return null;
};

export default ProductSEO;
