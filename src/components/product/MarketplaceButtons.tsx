import { ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface MarketplaceLink {
  platform: string;
  url: string;
  show_on_product: boolean;
  link_type: string;
}

const PLATFORM_CONFIG: Record<string, { label: string; style: string; dot: string }> = {
  shopee: {
    label: "Shopee",
    style: "bg-[#EE4D2D]/10 text-[#EE4D2D] border-[#EE4D2D]/30 hover:bg-[#EE4D2D]/20",
    dot: "bg-[#EE4D2D]",
  },
  mercado_livre: {
    label: "Mercado Livre",
    style: "bg-[#FFE600]/15 text-[#A68B00] border-[#FFE600]/40 hover:bg-[#FFE600]/25",
    dot: "bg-[#FFE600]",
  },
  amazon: {
    label: "Amazon",
    style: "bg-[#FF9900]/10 text-[#C77B05] border-[#FF9900]/30 hover:bg-[#FF9900]/20",
    dot: "bg-[#FF9900]",
  },
  magalu: {
    label: "Magalu",
    style: "bg-[#0086FF]/10 text-[#0068C8] border-[#0086FF]/30 hover:bg-[#0086FF]/20",
    dot: "bg-[#0086FF]",
  },
};

interface Props {
  productId: number;
}

export default function MarketplaceButtons({ productId }: Props) {
  const [links, setLinks] = useState<MarketplaceLink[]>([]);

  useEffect(() => {
    supabase
      .from("marketplace_links")
      .select("platform, url, show_on_product, link_type")
      .eq("product_id", productId)
      .eq("show_on_product", true)
      .then(({ data }) => {
        if (data) {
          setLinks(
            (data as MarketplaceLink[]).filter((l) => l.url.trim().length > 0)
          );
        }
      });
  }, [productId]);

  if (links.length === 0) return null;

  const handleClick = (platform: string) => {
    // Fire-and-forget click tracking
    supabase.from("marketplace_clicks").insert({ product_id: productId, platform }).then(() => {});
  };

  return (
    <div className="space-y-2 pt-1">
      <p className="text-xs font-medium text-muted-foreground">Comprar também em:</p>
      {links.map((link) => {
        const cfg = PLATFORM_CONFIG[link.platform];
        if (!cfg) return null;
        return (
          <a
            key={link.platform}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleClick(link.platform)}
            className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${cfg.style}`}
          >
            <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
            <span>Comprar na {cfg.label}</span>
            <ExternalLink className="h-3 w-3 ml-auto opacity-60" />
          </a>
        );
      })}
    </div>
  );
}
