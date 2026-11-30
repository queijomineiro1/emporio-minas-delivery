export interface HeroSection {
  bg_image: string;
  pill_text: string;
  title_prefix: string;
  title_highlight: string;
  title_suffix: string;
  subtitle: string;
  location: string;
  coordinates: string;
}

export interface ManifestoSection {
  volume_header: string;
  volume_sub: string;
  paragraph_1: string;
  paragraph_2: string;
  quote_text: string;
  quote_author: string;
}

export interface StopItem {
  id: string;
  is_active: boolean;
  tag: string;
  title: string;
  text_1: string;
  text_2: string;
  image_url: string;
  image_caption_title: string;
  image_caption_sub: string;
  image_alt: string;
  image_position: "left" | "right";
  cta_emoji: string;
  cta_pretitle: string;
  cta_title: string;
  cta_button_text: string;
  cta_button_link: string;
}

export interface PillarItem {
  id: string;
  icon: "heart" | "shield" | "truck" | "sparkles";
  number_title: string;
  description: string;
}

export interface EpilogueSection {
  bg_image: string;
  tag: string;
  title: string;
  subtitle: string;
  button_primary_text: string;
  button_primary_link: string;
  button_secondary_text: string;
  button_secondary_link: string;
}

export interface NossaHistoriaContent {
  hero: HeroSection;
  manifesto: ManifestoSection;
  stops: StopItem[];
  pillars_title: string;
  pillars_subtitle: string;
  pillars: PillarItem[];
  epilogue: EpilogueSection;
}

export const DEFAULT_NOSSA_HISTORIA_CONTENT: NossaHistoriaContent = {
  hero: {
    bg_image: "",
    pill_text: "Caderno de Origem • Diário de Bordo",
    title_prefix: "Onde o tempo não corre: ",
    title_highlight: "anda a passo de boi",
    title_suffix: " e descansa na madeira.",
    subtitle: "Um relato sensorial pelas curvas de terra batida de Minas Gerais em busca do que é puro, raro e feito à mão.",
    location: "Serra da Canastra, MG",
    coordinates: "20°15'S 46°35'W",
  },
  manifesto: {
    volume_header: "Volume I • A Alma de Minas",
    volume_sub: "Brasília & Canastra",
    paragraph_1: "Minas Gerais não cabe em mapas nem em relógios modernos. É preciso sentir a poeira vermelha cobrindo o para-brisa, o cheiro de café passado no coador de pano às cinco da manhã e o ranger compassado das porteiras de madeira que guardam os segredos mais nobres da gastronomia brasileira.",
    paragraph_2: "O Empório Minas não nasceu em uma sala de reuniões corporativa. Nasceu na beira de um fogão a lenha, na inquietação de quem via os verdadeiros tesouros das fazendas — aqueles que os produtores guardam para a própria família aos domingos — sendo ofuscados por produtos industriais sem alma.",
    quote_text: "Na roça, a pressa é inimiga da perfeição. O queijo precisa do tempo do mofo e do vento da serra; a cachaça quer os anos no carvalho; o doce pede a paciência do tacho. Nós temos a honra de abrir essa porteira para você.",
    quote_author: "— Filosofia do Empório Minas",
  },
  stops: [
    {
      id: "queijos",
      is_active: true,
      tag: "Parada 01 • São Roque de Minas & Medeiros",
      title: "O Silêncio, o Pasto de Altitude e o Pingo Centenário",
      text_1: "Quando a neblina toca o topo do paredão da Canastra, o gado já pasta livre em capim nativo. Aqui, o leite não é pasteurizado, não viaja em caminhões-tanque e não perde sua identidade microbiológica. Ele sai morno do úbere e vai direto para a mesa de feitura.",
      text_2: "O segredo não está escrito em manuais: está no pingo, o fermento láctico natural recolhido gota a gota do dia anterior, e na madeira das prateleiras onde o queijo deita por 20, 30 ou 60 dias. A casca amarela se forma, o mofo branco nobre floresce e o sabor se transforma em uma explosão de manteiga, acidez delicada e notas amendoadas.",
      image_url: "",
      image_caption_title: "Maturação em Madeira",
      image_caption_sub: "Leite cru, pingo natural e tempo de serra.",
      image_alt: "Textura e corte do queijo artesanal da Canastra",
      image_position: "right",
      cta_emoji: "🧀",
      cta_pretitle: "Deguste esta descoberta",
      cta_title: "Queijos Artesanais da Serra da Canastra",
      cta_button_text: "Ver Queijos da Canastra",
      cta_button_link: "/loja?categoria=queijo",
    },
    {
      id: "cachacas",
      is_active: true,
      tag: "Parada 02 • O Alambique Histórico da Canastra",
      title: "O Fogo Baixo, o Cobre Quente e o Descanso no Carvalho",
      text_1: "Ao descer as colinas rumo aos vales mais protegidos do vento, o aroma doce da cana recém-moída anuncia o alambique. Não há pressa na destilação: a fornalha queima lenha selecionada, e o vapor sobe pela coluna de cobre puro para separar com precisão cirúrgica apenas o \"coração\" da bebida.",
      text_2: "O descanso em barris centenários de carvalho transforma a cachaça jovem em um néctar dourado, aveludado, com aromas de baunilha, especiarias e madeira tostada. Cada garrafa recebe o cuidado da palha trançada à mão pelas artesãs locais — uma tradição que preserva a luz e a temperatura ideal da bebida.",
      image_url: "",
      image_caption_title: "Destilação em Cobre",
      image_caption_sub: "Envelhecida em carvalho nobre e palha artesanal.",
      image_alt: "Dornas de carvalho e cachaça de alambique em Minas",
      image_position: "left",
      cta_emoji: "🥃",
      cta_pretitle: "Deguste esta descoberta",
      cta_title: "Cachaças Artesanais Vale da Canastra",
      cta_button_text: "Conhecer Cachaças",
      cta_button_link: "/loja?categoria=cachacas",
    },
    {
      id: "doces",
      is_active: true,
      tag: "Parada 03 • As Fazendas Centenárias de Doce",
      title: "A Colher de Pau, o Leite Puro e a Cor do Âmbar",
      text_1: "Na cozinha de chão batido ou ladrilho hidráulico, o tacho de cobre reluz sob a luz da janela. Fazer doce de leite autêntico em Minas não tem atalho: leva leite integral fresquíssimo, açúcar na dosagem exata e horas de mexedura contínua no fogo brando.",
      text_2: "Nada de amido de milho, espessantes ou conservantes químicos. A textura cremosa e acetinada do Doce de Leite Magestic ou a consistência clássica de corte da goiabada cascão vêm exclusivamente da lenta evaporação da água e da caramelização natural da lactose. É o gosto da infância e da casa de vó em cada colherada.",
      image_url: "",
      image_caption_title: "Cozimento Lento no Cobre",
      image_caption_sub: "Sem espessantes, 100% leite puro de fazenda.",
      image_alt: "Doce de leite artesanal e queijo na mesa rústica",
      image_position: "right",
      cta_emoji: "🍯",
      cta_pretitle: "Deguste esta descoberta",
      cta_title: "Doce de Leite Magestic & Doces de Minas",
      cta_button_text: "Explorar Doces",
      cta_button_link: "/loja?categoria=doce",
    },
  ],
  pillars_title: "Os Quatro Pilares do Empório Minas",
  pillars_subtitle: "Nossos Princípios",
  pillars: [
    {
      id: "produtor",
      icon: "heart",
      number_title: "1. Relação Justa e Direta com o Produtor",
      description: "Sem atravessadores industriais. Pagamos o preço justo pelo tempo, pelo suor e pela dedicação das famílias queijeiras e alambiqueiras da Canastra.",
    },
    {
      id: "pureza",
      icon: "shield",
      number_title: "2. Autenticidade e Pureza Inegociáveis",
      description: "Apenas produtos de origem protegida, leite cru com mofo natural, cachaças destiladas em alambique e doces com receita limpa de verdade.",
    },
    {
      id: "logistica",
      icon: "truck",
      number_title: "3. Logística Térmica & Cuidado no Envio",
      description: "Embalagens a vácuo e proteção isotérmica para que o queijo chegue à sua mesa com a mesma umidade e sabor que tinha ao sair da tábua de cura.",
    },
    {
      id: "atendimento",
      icon: "sparkles",
      number_title: "4. Atendimento Afetivo de Brasília para o Brasil",
      description: "Sediados no Setor Sudoeste em Brasília, tratamos cada cliente como uma visita querida que chega na nossa cozinha para tomar um café e conversar.",
    },
  ],
  epilogue: {
    bg_image: "",
    tag: "Epílogo • O Sabor da Roça em Sua Casa",
    title: "A viagem termina aqui nas palavras, mas começa agora no seu prato.",
    subtitle: "Corte uma fatia de queijo Canastra, sirva uma dose de cachaça de alambique ou adoce a tarde com doce de leite puro. Viva a experiência de Minas todos os dias.",
    button_primary_text: "Explorar o Empório Completo",
    button_primary_link: "/loja",
    button_secondary_text: "Falar com Nossa Equipe",
    button_secondary_link: "/contato",
  },
};
