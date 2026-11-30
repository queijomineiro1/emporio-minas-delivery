// ══════════════════════════════════════════════════════════════
// Page Content types — stored as JSONB in products.page_content
// ══════════════════════════════════════════════════════════════

export interface PCStory {
  enabled: boolean;
  title: string;
  text: string;
}

export interface PCDetailItem {
  id: string;
  icon: string;
  label: string;
  value: string;
}

export interface PCDetails {
  enabled: boolean;
  items: PCDetailItem[];
}

export interface PCSensorial {
  enabled: boolean;
  title: string;
  description: string;
  intensity: number;
  texture: string;
  aroma: string;
  finish: string;
}

export interface PCHarmonization {
  enabled: boolean;
  title: string;
  subtitle: string;
  product_slugs: string[];
}

export interface PCReviewItem {
  id: string;
  name: string;
  city: string;
  stars: number;
  text: string;
}

export interface PCReviews {
  enabled: boolean;
  title: string;
  items: PCReviewItem[];
}

export interface PCRecommendations {
  enabled: boolean;
  title: string;
  subtitle: string;
  mode: "auto_category" | "auto_related" | "manual";
  product_slugs: string[];
}

export interface PageContent {
  story: PCStory;
  details: PCDetails;
  sensorial: PCSensorial;
  harmonization: PCHarmonization;
  reviews: PCReviews;
  recommendations: PCRecommendations;
}

export const defaultPageContent: PageContent = {
  story: { enabled: true, title: "", text: "" },
  details: { enabled: true, items: [] },
  sensorial: {
    enabled: false,
    title: "Notas e Experiência",
    description: "",
    intensity: 3,
    texture: "",
    aroma: "",
    finish: "",
  },
  harmonization: {
    enabled: false,
    title: "Harmoniza perfeitamente com",
    subtitle: "Combine sabores e eleve sua experiência",
    product_slugs: [],
  },
  reviews: {
    enabled: true,
    title: "Quem já experimentou",
    items: [],
  },
  recommendations: {
    enabled: true,
    title: "Outros sabores que você vai amar",
    subtitle: "",
    mode: "auto_category",
    product_slugs: [],
  },
};

export const DETAIL_ICON_OPTIONS = [
  { value: "map-pin", label: "📍 Localização" },
  { value: "milk", label: "🥛 Leite" },
  { value: "clock", label: "⏰ Tempo" },
  { value: "flame", label: "🔥 Intensidade" },
  { value: "layers", label: "📚 Textura" },
  { value: "utensils", label: "🍴 Consumo" },
  { value: "mountain", label: "⛰️ Origem" },
  { value: "hand", label: "✋ Artesanal" },
  { value: "award", label: "🏆 Prêmio" },
  { value: "leaf", label: "🍃 Natural" },
];
