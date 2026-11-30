// ══════════════════════════════════════════════════════════════
// Extended product detail data (mock) — storytelling, details, 
// harmonization, sensorial notes, reviews
// ══════════════════════════════════════════════════════════════

export interface ProductStory {
  title: string;
  text: string;
}

export interface ProductDetails {
  origin: string;
  milkType?: string;
  maturation?: string;
  flavorIntensity?: string;
  texture?: string;
  servingSuggestion?: string;
}

export interface HarmonizationItem {
  name: string;
  image: string;
  slug: string;
}

export interface SensorialNote {
  description: string;
  intensity: number; // 1-5
}

export interface ProductReview {
  name: string;
  city: string;
  stars: number;
  text: string;
}

export interface ProductExtra {
  badge: string;
  story: ProductStory;
  details: ProductDetails;
  harmonization: HarmonizationItem[];
  sensorial: SensorialNote;
  reviews: ProductReview[];
  gallery: string[]; // additional image URLs
}

// Default fallback
const defaultExtra: ProductExtra = {
  badge: "Artesanal",
  story: {
    title: "A tradição que nasce nas montanhas.",
    text: "Cada produto do nosso empório é cuidadosamente selecionado de pequenos produtores mineiros que preservam receitas centenárias. Do campo à sua mesa, garantimos frescor, qualidade e o sabor autêntico de Minas Gerais.",
  },
  details: {
    origin: "Minas Gerais",
    servingSuggestion: "Acompanha bem uma boa tábua de frios",
  },
  harmonization: [
    { name: "Mel Artesanal", image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop", slug: "mel-silvestre" },
    { name: "Goiabada Cascão", image: "https://images.unsplash.com/photo-1604503468506-a8da13d82571?w=400&h=400&fit=crop", slug: "goiabada-cascao" },
    { name: "Cachaça Envelhecida", image: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop", slug: "cachaca-ouro-carvalho" },
  ],
  sensorial: {
    description: "Sabor equilibrado com notas sutis e final agradável.",
    intensity: 3,
  },
  reviews: [
    { name: "Fernanda Oliveira", city: "Brasília, DF", stars: 5, text: "Produto incrível! Chegou super bem embalado e o sabor é autêntico." },
    { name: "Carlos Eduardo", city: "Goiânia, GO", stars: 5, text: "Qualidade excepcional. Virei cliente fiel do empório." },
    { name: "Mariana Santos", city: "Belo Horizonte, MG", stars: 5, text: "Me fez lembrar da casa da minha avó. Sabor de verdade." },
  ],
  gallery: [],
};

// Per-category/product overrides
const extras: Record<string, Partial<ProductExtra>> = {
  "queijo-canastra-tradicional": {
    badge: "Produção Limitada",
    story: {
      title: "A tradição que nasce nas montanhas.",
      text: "Produzido nas serras da Canastra, maturado lentamente e respeitando o tempo da natureza. Cada peça carrega a essência do leite cru, da pastagem natural e do saber passado de geração em geração. O queijo Canastra é patrimônio imaterial do Brasil — e agora pode estar na sua mesa.",
    },
    details: {
      origin: "Serra da Canastra, MG",
      milkType: "Leite cru de vaca",
      maturation: "22 dias",
      flavorIntensity: "Intenso",
      texture: "Firme, levemente quebradiça",
      servingSuggestion: "Com goiabada cascão, mel ou puro com pão de fermentação natural",
    },
    harmonization: [
      { name: "Goiabada Cascão", image: "https://images.unsplash.com/photo-1604503468506-a8da13d82571?w=400&h=400&fit=crop", slug: "goiabada-cascao" },
      { name: "Mel Silvestre", image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop", slug: "mel-silvestre" },
      { name: "Cachaça Ouro", image: "https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop", slug: "cachaca-ouro-carvalho" },
    ],
    sensorial: {
      description: "Notas amanteigadas, leve acidez, final persistente e elegante. Aroma de pastagem e leite fresco.",
      intensity: 4,
    },
    gallery: [],
  },
  "queijo-meia-cura": {
    badge: "Artesanal",
    story: {
      title: "O equilíbrio perfeito entre o fresco e o curado.",
      text: "Com maturação controlada de 10 a 15 dias, o queijo meia cura oferece o melhor dos dois mundos: a cremosidade do frescal com a complexidade do curado. Cada peça é virada à mão diariamente pelos mestres queijeiros.",
    },
    details: {
      origin: "Triângulo Mineiro, MG",
      milkType: "Leite cru de vaca",
      maturation: "10 a 15 dias",
      flavorIntensity: "Médio",
      texture: "Cremosa e macia",
      servingSuggestion: "Na tábua de frios, com geleias ou derretido em receitas",
    },
    sensorial: {
      description: "Sabor suave e cremoso, com leve toque ácido e final lácteo delicado.",
      intensity: 2,
    },
  },
  "doce-de-leite-cremoso": {
    badge: "Feito no Tacho",
    story: {
      title: "Do tacho de cobre para sua mesa.",
      text: "O doce de leite é mexido pacientemente em tachos de cobre sobre fogo de lenha. O leite fresco da roça se transforma lentamente em um creme dourado, com sabor que nenhuma indústria consegue reproduzir.",
    },
    details: {
      origin: "Sul de Minas, MG",
      milkType: "Leite fresco de vaca",
      texture: "Cremoso e homogêneo",
      servingSuggestion: "Com queijo Minas, frutas, no café ou puro na colher",
    },
    sensorial: {
      description: "Doçura equilibrada, notas de caramelo e leite tostado. Textura sedosa.",
      intensity: 3,
    },
  },
  "goiabada-cascao": {
    badge: "Receita Centenária",
    story: {
      title: "A outra metade do Romeu e Julieta.",
      text: "Feita apenas com goiabas vermelhas maduras e açúcar, sem adição de conservantes ou corantes. A goiabada cascão é cozida lentamente até atingir o ponto perfeito — firme por fora, macia por dentro.",
    },
    details: {
      origin: "Região de Ponte Nova, MG",
      texture: "Firme e cortável",
      servingSuggestion: "Com queijo Canastra, na sobremesa ou como petisco",
    },
    sensorial: {
      description: "Sabor frutado intenso, doçura natural da goiaba, final levemente ácido.",
      intensity: 3,
    },
  },
  "cachaca-ouro-carvalho": {
    badge: "Envelhecida 2 Anos",
    story: {
      title: "O tempo como ingrediente secreto.",
      text: "Destilada em alambique de cobre e descansada por 2 anos em barris de carvalho europeu. O tempo empresta à cachaça notas de baunilha, caramelo e madeira nobre, criando uma bebida para ser apreciada com calma.",
    },
    details: {
      origin: "Salinas, MG",
      maturation: "2 anos em carvalho",
      flavorIntensity: "Encorpado",
      texture: "Aveludada",
      servingSuggestion: "Pura, em temperatura ambiente, como digestivo",
    },
    sensorial: {
      description: "Aroma amadeirado com notas de baunilha e caramelo. Paladar suave com final longo e elegante.",
      intensity: 4,
    },
  },
  "cachaca-envelhecida-3-anos": {
    badge: "Ultra Premium",
    story: {
      title: "Três anos de paciência recompensados.",
      text: "A amburana empresta à cachaça notas de canela e especiarias que nenhuma outra madeira consegue. Cada gole revela camadas de complexidade, fruto de três anos de envelhecimento cuidadoso.",
    },
    details: {
      origin: "Norte de Minas, MG",
      maturation: "3 anos em amburana",
      flavorIntensity: "Complexo",
      texture: "Sedosa e encorpada",
      servingSuggestion: "Pura, em taça de cristal, como digestivo premium",
    },
    sensorial: {
      description: "Notas de canela, especiarias e frutas secas. Final longo, amadeirado e levemente adocicado.",
      intensity: 5,
    },
  },
};

export function getProductExtra(slug: string): ProductExtra {
  const override = extras[slug];
  if (!override) return { ...defaultExtra };
  return {
    badge: override.badge ?? defaultExtra.badge,
    story: override.story ?? defaultExtra.story,
    details: { ...defaultExtra.details, ...override.details },
    harmonization: override.harmonization ?? defaultExtra.harmonization,
    sensorial: override.sensorial ?? defaultExtra.sensorial,
    reviews: override.reviews ?? defaultExtra.reviews,
    gallery: override.gallery ?? defaultExtra.gallery,
  };
}
