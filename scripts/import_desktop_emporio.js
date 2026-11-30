import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.substring(0, idx).trim();
      let val = trimmed.substring(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.substring(1, val.length - 1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://daoallmgzkikyzjvupij.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseServiceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY not configured.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const BUCKET = 'product-images';

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

const PRODUCTS_DATA = [
  {
    name: 'Queijo Maranata Capa Preta',
    slug: 'queijo-maranata-capa-preta',
    category_id: 'queijo',
    price: 150.00,
    sale_price: 100.00,
    stock: 20,
    weight: '500',
    length_cm: 18,
    width_cm: 18,
    height_cm: 8,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\maranata capa preta',
    description: 'Produzido com leite cru selecionado na Serra da Mantiqueira, o **Queijo Maranata Capa Preta** é uma joia da queijaria artesanal mineira. Possui casca resinada preta que protege sua maturação cuidadosa, desenvolvendo uma massa amarelada, amanteigada e de sabor marcante com notas amendoadas e leve acidez. Perfeito para tábuas de queijos nobres, harmonizado com vinhos tintos encorpados ou cervejas artesanais.',
    short_description: 'Queijo artesanal da Mantiqueira com casca preta, maturação nobre e textura amanteigada inconfundível.',
    story: {
      title: 'A elegância e a intensidade do Capa Preta da Mantiqueira.',
      text: 'Maturado sob o clima fresco das montanhas de Minas, o Maranata Capa Preta une a tradição queijeira secular ao primor artesanal. Cada peça é tratada à mão, revelando uma complexidade que só o tempo e a paciência conseguem criar.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Serra da Mantiqueira, MG' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: '30 a 45 dias' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme e amanteigada' },
      { id: genId(), icon: 'flame', label: 'Intensidade', value: 'Intenso e amendoado' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Harmoniza com vinho tinto, geleias e café especial' }
    ],
    tags: 'queijo maranata, capa preta, queijo artesanal, mantiqueira, queijo mineiro, maturacao especial'
  },
  {
    name: 'Kit 4 Queijos Vila Caipira',
    slug: 'kit-4-queijos-vila-caipira',
    category_id: 'queijo',
    price: 120.00,
    sale_price: 70.00,
    stock: 20,
    weight: '580',
    length_cm: 20,
    width_cm: 20,
    height_cm: 6,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\kit4queijos',
    description: 'Uma experiência completa em uma só peça! O **Kit 4 Queijos Vila Caipira (580g)** reúne quatro variedades consagradas da tradição queijeira de Minas em uma apresentação espetacular: Provolone defumado, Queijo Reino com casca vermelha, Queijo Gouda e Queijo Parmesão. Uma combinação rica em texturas e aromas, indispensável para quem ama variedade e praticidade para receber amigos.',
    short_description: 'Quatro sabores nobres em uma só peça: Provolone, Reino, Gouda e Parmesão da Vila Caipira.',
    story: {
      title: 'Quatro sabores consagrados em um encontro inesquecível.',
      text: 'Pensado para quem valoriza a diversidade dos sabores da roça, o Kit 4 Queijos Vila Caipira traz a união do defumado com o curado e o cremoso, celebrando o melhor das queijarias mineiras em cada fatia.'
    },
    details: [
      { id: genId(), icon: 'layers', label: 'Composição', value: 'Provolone, Reino, Gouda e Parmesão' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'award', label: 'Peso', value: '580g fracionado' },
      { id: genId(), icon: 'hand', label: 'Textura', value: 'Variada (firme a macia)' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Petiscos, tábuas de frios e vinhos leves' }
    ],
    tags: 'kit 4 queijos, vila caipira, provolone, queijo reino, gouda, parmesao, tabua de queijos'
  },
  {
    name: 'Kit Provoleto Pedaço da Canastra',
    slug: 'kit-provoleto-pedaco-da-canastra',
    category_id: 'queijo',
    price: 99.00,
    sale_price: 67.00,
    stock: 20,
    weight: '650',
    length_cm: 20,
    width_cm: 15,
    height_cm: 8,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Provoleto',
    description: 'O autêntico sabor da Serra da Canastra em formato prático e suculento. O **Kit Provoleto Pedaço da Canastra (650g)** traz pedaços nobres de provolone artesanalmente defumado à lenha, com casca dourada e interior elástico irresistível. Quando levado à frigideira, chapa ou forno, forma aquela casquinha dourada crocante por fora com derretimento cremoso por dentro.',
    short_description: 'Pedaços nobres de provolone defumado à lenha da Canastra, ideal para petiscos e chapas.',
    story: {
      title: 'Defumação natural que traz o aroma da lenha mineira.',
      text: 'Produzido aos pés da Serra da Canastra, o Provoleto passa por um lento processo de defumação tradicional, garantindo aquele toque aromático inconfundível que transforma qualquer petisco em um momento especial.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região da Canastra, MG' },
      { id: genId(), icon: 'flame', label: 'Defumação', value: 'Artesanal à lenha' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme, excelente derretimento' },
      { id: genId(), icon: 'award', label: 'Sabor', value: 'Defumado e marcante' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Na chapa quente com azeite e orégano' }
    ],
    tags: 'provoleto, canastra, provolone defumado, queijo para grelhar, petisco mineiro'
  },
  {
    name: 'Doce de Leite Vimilk',
    slug: 'doce-de-leite-vimilk',
    category_id: 'doce',
    price: 50.00,
    sale_price: 29.90,
    stock: 20,
    weight: '400',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Vimilk',
    description: 'O verdadeiro clássico das fazendas mineiras! O **Doce de Leite Tradicional Vimilk (400g)** é preparado lentamente em tachos com leite puro de vaca e quantidade equilibrada de açúcar, resultando em uma cor dourada brilhante, consistência aveludada e dulçor balanceado. Não contém excesso de açúcar, destacando o sabor puro do leite fresco do campo.',
    short_description: 'Doce de leite clássico de fazenda, aveludado e cremoso no ponto perfeito da colher.',
    story: {
      title: 'A receita tradicional da roça direto para sua mesa.',
      text: 'O doce de leite Vimilk resgata as memórias dos tachos fervendo nas manhãs da fazenda. Mexido com paciência e dedicação, traz a textura macia que derrete na boca com o verdadeiro gosto de Minas.'
    },
    details: [
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Leite fresco e açúcar' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa e aveludada' },
      { id: genId(), icon: 'hand', label: 'Ponto', value: 'Fácil de espalhar na colher' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo minas, torrada ou na colher' }
    ],
    tags: 'doce de leite vimilk, doce mineiro, doce de leite tradicional, sobremesa artesanal'
  },
  {
    name: 'Doce de Leite de Búfala Candy',
    slug: 'doce-de-leite-de-bufala-candy',
    category_id: 'doce',
    price: 80.00,
    sale_price: 45.90,
    stock: 20,
    weight: '400',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de leite de bufala',
    description: 'Uma iguaria sofisticada e incrivelmente cremosa! Feito 100% com leite fresco de búfala, o **Doce de Leite Candy (400g)** possui uma textura ultra sedosa e aveludada incomparável, com menor teor de colesterol e dulçor fino e delicado. O leite de búfala proporciona uma riqueza de sabor amanteigada única, fazendo deste doce um produto nobre e exclusivo para os amantes da alta confeitaria artesanal.',
    short_description: 'Produzido com 100% leite de búfala, textura ultra sedosa e dulçor fino e equilibrado.',
    story: {
      title: 'A nobreza do leite de búfala em uma textura sublime.',
      text: 'Mais denso, mais cremoso e naturalmente aveludado: o Doce de Leite de Búfala Candy é produzido com leite de rebanho selecionado, entregando uma sobremesa requintada que conquista desde a primeira colherada.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Fazendas mineiras selecionadas' },
      { id: genId(), icon: 'milk', label: 'Leite', value: '100% Leite de Búfala' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Ultra cremosa e brilhante' },
      { id: genId(), icon: 'award', label: 'Perfil', value: 'Sabor suave e refinado' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Puro, com queijos curados ou sobremesas finas' }
    ],
    tags: 'doce de leite de bufala, doce candy, leite de bufala, doce gourmet, artesanal mineiro'
  },
  {
    name: 'Doce de Leite Delícias do Capitólio',
    slug: 'doce-de-leite-delicias-do-capitolio',
    category_id: 'doce',
    price: 90.00,
    sale_price: 49.90,
    stock: 20,
    weight: '380',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce caputolo',
    description: 'Direto da paradisíaca região de Capitólio e do Mar de Minas, o **Doce de Leite Delícias do Capitólio (380g)** é conhecido pela sua cremosidade artesanal impecável e sabor marcante de leite cozido com notas sutis de caramelo. Perfeito para quem busca um doce com identidade, feito com leite fresco da região e cozimento artesanal no ponto exato.',
    short_description: 'Doce de leite artesanal da região de Capitólio com cremosidade brilhante e notas de caramelo.',
    story: {
      title: 'O sabor inesquecível da região de Capitólio.',
      text: 'Inspirado na exuberância natural dos cânions e das águas de Minas, o doce de leite Delícias do Capitólio carrega a essência da hospitalidade mineira, tornando qualquer café da tarde inesquecível.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região de Capitólio, MG' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa consistente' },
      { id: genId(), icon: 'hand', label: 'Ponto', value: 'Brilhante e sedoso' },
      { id: genId(), icon: 'award', label: 'Embalagem', value: 'Pote de vidro hermético 380g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com pão de queijo quentinho e café coado' }
    ],
    tags: 'delicias do capitolio, doce de leite, capitolio mg, doce artesanal, doce de fazenda'
  },
  {
    name: 'Doce artesanal de Ameixa em caldas',
    slug: 'doce-artesanal-de-ameixa-em-calda',
    category_id: 'doce',
    price: 90.00,
    sale_price: 49.90,
    stock: 20,
    weight: '700',
    length_cm: 15,
    width_cm: 12,
    height_cm: 12,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de ameixa',
    description: 'Frutas inteiras selecionadas imersas em uma calda aromática e cristalina. O **Doce Artesanal de Ameixa em Calda (700g)** resgata as mais nobres compotas caseiras do interior de Minas Gerais. As ameixas mantêm sua polpa carnuda e macia com equilíbrio perfeito entre o frutado, a acidez natural e a doçura suave da calda.',
    short_description: 'Compota artesanal mineira de ameixas inteiras em calda aromática cristalina de 700g.',
    story: {
      title: 'A doçura das compotas de tacho feitas em Minas.',
      text: 'Guardadas em vidros reluzentes nas despensas coloniais, as compotas em calda representam o tempo desacelerado da roça. Este doce de ameixa traz a memória afetiva de receitas de família preparadas com muito carinho.'
    },
    details: [
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Tradição compoteira mineira' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Ameixas selecionadas, água e açúcar' },
      { id: genId(), icon: 'award', label: 'Peso', value: '700g generoso' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Fruta inteira macia e suculenta' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo fresco, sorvete de creme ou nata' }
    ],
    tags: 'doce de ameixa, compota mineira, ameixa em calda, sobremesa colonial, doce de tacho'
  },
  {
    name: 'Doce de Abóbora em Calda Tatitânia',
    slug: 'doce-de-abobora-em-calda-tatitania',
    category_id: 'doce',
    price: 50.00,
    sale_price: 39.90,
    stock: 20,
    weight: '380',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de abobora',
    description: 'Um clássico absoluto da gastronomia mineira de raiz! O **Doce de Abóbora em Calda Tatitânia (380g)** traz cubos perfeitos de abóbora cozidos lentamente com especiarias em calda brilhante. Com aquela casquinha levemente firme e interior incrivelmente úmido e macio, oferece uma explosão de sabor tradicional a cada mordida.',
    short_description: 'Pedaços perfeitos de abóbora cozidos em calda aromática com casquinha crocante e interior macio.',
    story: {
      title: 'O clássico do tacho de cobre com casquinha crocante.',
      text: 'O doce de abóbora em calda da Tatitânia honra a maestria dos doces em pedaços do interior de Minas. A calda perfumada abraça a polpa dourada da abóbora, criando uma sobremesa nostálgica e aconchegante.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Poços de Caldas, MG' },
      { id: genId(), icon: 'layers', label: 'Ponto', value: 'Pedaços firmes por fora, macios por dentro' },
      { id: genId(), icon: 'leaf', label: 'Especiarias', value: 'Cravo e canela aromáticos' },
      { id: genId(), icon: 'award', label: 'Embalagem', value: 'Pote de vidro 380g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo minas curado ou requeijão de corte' }
    ],
    tags: 'doce de abobora, tatitania, doce em pedacos, compota de abobora, doce tipico mineiro'
  },
  {
    name: 'Doce de Leite Pastoso Dom',
    slug: 'doce-de-leite-pastoso-dom',
    category_id: 'doce',
    price: 90.00,
    sale_price: 49.90,
    stock: 20,
    weight: '420',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\dom',
    description: 'Para os verdadeiros apreciadores do doce de leite mineiro encorpado. O **Doce de Leite Pastoso Dom (420g)** é elaborado seguindo rigorosos padrões artesanais, garantindo coloração caramelo intensa, textura aveludada e consistência pastosa encorpada ideal para recheios ou para comer de colherada generosa.',
    short_description: 'Doce de leite pastoso consistente e denso, com coloração caramelo intensa e sabor encorpado.',
    story: {
      title: 'A consistência perfeita do doce de leite de fazenda.',
      text: 'Produzido com paciência no ponto exato de cozimento, o Doce de Leite Dom é a prova viva de que a dedicação transforma ingredientes simples em uma obra-prima da doçaria mineira.'
    },
    details: [
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Pastosa e densa' },
      { id: genId(), icon: 'flame', label: 'Ponto', value: 'Cor caramelo rica' },
      { id: genId(), icon: 'award', label: 'Peso', value: '420g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Recheio de tapiocas, crepes, queijos e bolos' }
    ],
    tags: 'doce de leite dom, doce pastoso, doce encorpado, recheio de bolo, doce mineiro'
  },
  {
    name: 'Figo Ramy Caramelizado ao conhaque Francês',
    slug: 'figo-ramy-caramelizado-ao-conhaque-frances',
    category_id: 'doce',
    price: 110.00,
    sale_price: 79.90,
    stock: 20,
    weight: '600',
    length_cm: 15,
    width_cm: 12,
    height_cm: 12,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Figo Ramy',
    description: 'Uma sobremesa nobre e aristocrática da doçaria tradicional de Minas! O **Figo Ramy Caramelizado ao Conhaque Francês (600g)** traz figos verdes inteiros cozidos lentamente e caramelizados em calda perfumada enriquecida com gotas de conhaque francês. O resultado é uma fruta macia, brilhante, com contraste espetacular entre a doçura do caramelo e o toque amadeirado da destilação.',
    short_description: 'Figos verdes inteiros caramelizados em calda perfumada enriquecida com conhaque francês nobre.',
    story: {
      title: 'A sofisticação do figo ramy com toque refinado de conhaque.',
      text: 'Uma das receitas mais prestigiadas das casas coloniais mineiras. O processo artesanal de cura e caramelização do figo verde, finalizado com conhaque, eleva a compota tradicional a um nível gourmet extraordinário.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Sul de Minas Gerais' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Figos verdes selecionados, açúcar e conhaque' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Polpa tenra e calda densa' },
      { id: genId(), icon: 'award', label: 'Perfil', value: 'Notas caramelizadas e amadeiradas' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo gorgonzola, canastra ou sorvete de baunilha' }
    ],
    tags: 'figo ramy, conhaque frances, doce de figo, doce gourmet, compota nobre'
  },
  {
    name: 'Goiabada Cascão Gourmet Tropical Doces',
    slug: 'goiabada-cascao-gourmet-tropical-doces',
    category_id: 'doce',
    price: 40.00,
    sale_price: 22.90,
    stock: 20,
    weight: '500',
    length_cm: 15,
    width_cm: 10,
    height_cm: 5,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\goiaba trop',
    description: 'Feita no tacho com goiabas vermelhas frescas e pedaços rústicos da casca, a **Goiabada Cascão Gourmet Tropical Doces (500g)** tem ponto de corte perfeito, brilho cristalino natural e a autêntica textura que não gruda na faca. Rica em sabor natural da fruta, sem conservantes desnecessários.',
    short_description: 'Goiabada cascão gourmet de 500g, feita no tacho com ponto de corte perfeito e pedaços rústicos da fruta.',
    story: {
      title: 'O clássico "Romeu e Julieta" no seu ápice de sabor.',
      text: 'Nada representa tão bem a alma mineira quanto uma generosa fatia de goiabada cascão ao lado de uma fatia fresca de queijo da roça. O encontro perfeito entre doçura e acidez.'
    },
    details: [
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Goiaba madura e açúcar' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme para corte e macia na boca' },
      { id: genId(), icon: 'award', label: 'Peso', value: '500g barra tradicional' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo Canastra, meia cura ou puro' }
    ],
    tags: 'goiabada cascao, tropical doces, goiabada gourmet, romeu e julieta, doce em barra'
  },
  {
    name: 'Goiabada Cascão Estação Minas',
    slug: 'goiabada-cascao-artesanal-da-estacao-minas',
    category_id: 'doce',
    price: 38.00,
    sale_price: 19.90,
    stock: 20,
    weight: '400',
    length_cm: 15,
    width_cm: 10,
    height_cm: 5,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Goiaba minas',
    description: 'Elaborada em tachos de cobre segundo receita centenária, a **Goiabada Cascão Estação Minas (400g)** traz a polpa de goiabas selecionadas combinada com o toque rústico das casquinhas cristalizadas. Textura firme de corte e sabor frutado exuberante para adoçar seus dias.',
    short_description: 'Goiabada cascão artesanal de 400g em tacho de cobre, receita tradicional de Ponte Nova.',
    story: {
      title: 'Tradição centenária do tacho de cobre mineiro.',
      text: 'Cozida lentamente no fogo brando até atingir o ponto de corte ideal, a Goiabada Cascão Estação Minas preserva a integridade da fruta com o sabor que atravessa gerações.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região de Ponte Nova, MG' },
      { id: genId(), icon: 'flame', label: 'Produção', value: 'Tacho de cobre artesanal' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Ponto de corte macio' },
      { id: genId(), icon: 'award', label: 'Peso', value: '400g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Acompanhada de queijo meia cura ou na sobremesa' }
    ],
    tags: 'goiabada estacao minas, ponte nova, tacho de cobre, goiabada pura, doce artesanal'
  },
  {
    name: 'Carne na Lata Temperada Cozida de Suíno na Banha',
    slug: 'carne-na-lata-temperada-cozida-de-suino-na-banha',
    category_id: 'carnes',
    price: 150.00,
    sale_price: 89.90,
    stock: 20,
    weight: '900',
    length_cm: 15,
    width_cm: 15,
    height_cm: 15,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Carne na lata',
    description: 'O mais autêntico tesouro da culinária caipira de Minas! A **Carne na Lata Temperada Cozida de Suíno na Banha (900g)** resgata o método tradicional de conservação em que cortes suínos nobres são temperados com alho, sal e especiarias da horta, fritos lentamente e imersos na própria banha pura. A carne fica incrivelmente macia, desmanchando na boca, com uma casquinha dourada irresistível quando aquecida na frigideira.',
    short_description: 'Carne suína nobre temperada e cozida lentamente na banha pura, macia e desmanchando na boca.',
    story: {
      title: 'O maior clássico da culinária caipira e da fazenda mineira.',
      text: 'Antes da refrigeração moderna, a sabedoria caipira preservava a melhor carne de porco na banha do próprio cozimento. O resultado é uma carne que apura sabor, ganha maciez única e nos transporta imediatamente para a cozinha de fogão a lenha das nossas avós.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Tradição caipira de Minas Gerais' },
      { id: genId(), icon: 'flame', label: 'Preparo', value: 'Cozida e frita lentamente na banha pura' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Carne suína selecionada, banha e tempero mineiro' },
      { id: genId(), icon: 'award', label: 'Peso líquido', value: '900g generoso' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Aquecer na frigideira com arroz branco, tutu e couve refogada' }
    ],
    tags: 'carne na lata, carne de porco na banha, culinaria caipira, comida mineira, carne suina'
  },
  {
    name: 'Goiabada Zero Açúcar Dolce Luce',
    slug: 'goiabada-zero-acucar-dolce-luce',
    category_id: 'doce',
    price: 60.00,
    sale_price: 35.90,
    stock: 20,
    weight: '270',
    length_cm: 12,
    width_cm: 10,
    height_cm: 5,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Goiabada Zero Acucar',
    description: 'Todo o sabor inconfundível da goiabada cascão tradicional, sem adição de açúcar! A **Goiabada Zero Açúcar Dolce Luce (270g)** é preparada com polpa de goiaba natural e adoçantes de alta qualidade, mantendo textura firme, cor avermelhada intensa e doçura balanceada. Ideal para dietas com restrição de açúcares, diabéticos ou quem busca uma alimentação mais leve sem abrir mão do prazer mineiro.',
    short_description: 'Goiabada cascão artesanal sem adição de açúcar, textura firme de corte e sabor puro da fruta.',
    story: {
      title: 'O autêntico sabor da goiaba agora sem adição de açúcar.',
      text: 'Desenvolvida com a tecnologia Dolce Luce para preservar o frescor e as fibras da fruta, esta goiabada prova que é possível cuidar da saúde saboreando as melhores tradições de Minas.'
    },
    details: [
      { id: genId(), icon: 'award', label: 'Diferencial', value: 'Zero Adição de Açúcares' },
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme para corte e macia' },
      { id: genId(), icon: 'hand', label: 'Peso', value: '270g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo branco light ou queijo Canastra' }
    ],
    tags: 'goiabada zero acucar, doce sem acucar, dolce luce, goiabada diet, doce saudavel'
  },
  {
    name: 'Doce de Leite Zero açúcar Zero Lactose Viçosa',
    slug: 'doce-de-leite-zero-acucar-zero-lactose-vicosa',
    category_id: 'doce',
    price: 90.00,
    sale_price: 49.90,
    stock: 20,
    weight: '400',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce vicosa',
    description: 'O padrão de qualidade incomparável do Doce de Leite Viçosa — eleito tantas vezes o melhor do Brasil — em uma versão inclusiva: **Zero Açúcar e Zero Lactose (400g)**. Feito com leite pasteurizado e enzima lactase, preserva a mesma cremosidade inconfundível, cor dourada brilhante e paladar aveludado que consagraram a marca. Perfeito para intolerantes à lactose e quem busca manter a dieta sem renunciar à excelência.',
    short_description: 'O consagrado doce de leite Viçosa em versão especial Zero Açúcar e Zero Lactose de 400g.',
    story: {
      title: 'A lenda de Viçosa para todos os paladares.',
      text: 'Produzido em Viçosa/MG com o rigor técnico da tradição universitária de laticínios, esta versão especial permite que todos desfrutem do melhor doce de leite do país com total conforto e leveza.'
    },
    details: [
      { id: genId(), icon: 'award', label: 'Selo', value: 'Zero Açúcar e Zero Lactose' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Viçosa, MG' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Extremamente aveludada e cremosa' },
      { id: genId(), icon: 'hand', label: 'Peso', value: '400g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'De colher, com frutas frescas ou café expresso' }
    ],
    tags: 'doce de leite vicosa, zero lactose, zero acucar, doce diet, melhor doce do brasil'
  },
  {
    name: 'Doce de Leite Zero açúcar Dolce Luce',
    slug: 'doce-de-leite-zero-acucar-dolce-luce',
    category_id: 'doce',
    price: 90.00,
    sale_price: 49.90,
    stock: 20,
    weight: '260',
    length_cm: 12,
    width_cm: 10,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce Dolce Luce',
    description: 'O **Doce de Leite Zero Açúcar Dolce Luce (260g)** é a escolha ideal para quem quer desfrutar de um doce de leite cremoso, aveludado e com gosto de fazenda sem açúcar adicionado. Preparado com leite puro e cozimento lento que desenvolve a clássica cor caramelo e sabor lácteo acolhedor.',
    short_description: 'Doce de leite mineiro cremoso sem adição de açúcar, com doçura equilibrada e textura aveludada.',
    story: {
      title: 'Doçura equilibrada e leveza em cada colherada.',
      text: 'A linha Dolce Luce alia a tradição doceira mineira ao bem-estar moderno, oferecendo um doce de leite rico em sabor e textura impecável para quem não quer sair da dieta.'
    },
    details: [
      { id: genId(), icon: 'award', label: 'Diferencial', value: 'Zero Açúcar Adicionado' },
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa e brilhante' },
      { id: genId(), icon: 'leaf', label: 'Peso', value: '260g em pote de vidro' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Acompanhando queijo meia cura ou pães artesanais' }
    ],
    tags: 'doce de leite zero, dolce luce, doce diet, doce de leite sem acucar, sobremesa fit'
  },
  {
    name: 'Doce de Leite para dietas Reserva de Minas',
    slug: 'doce-de-leite-para-dietas-reserva-de-minas',
    category_id: 'doce',
    price: 52.00,
    sale_price: 32.90,
    stock: 20,
    weight: '210',
    length_cm: 10,
    width_cm: 10,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de leite para dietas',
    description: 'Da conceituada marca Reserva de Minas, o **Doce de Leite para Dietas com Restrição de Sacarose (210g)** traz todo o prestígio e tradição de Machado/MG em um pote especialmente desenvolvido para quem tem restrição de açúcar. Cozido no ponto certo, com sabor lácteo puro e textura suave que derrete no paladar.',
    short_description: 'Doce de leite da tradicional Reserva de Minas desenvolvido para dietas com restrição de sacarose.',
    story: {
      title: 'A tradição secular da Reserva de Minas para a sua saúde.',
      text: 'Localizada aos pés da serra em Machado/MG, a Reserva de Minas mantém a arte dos tachos mineiros viva, proporcionando uma experiência deliciosa e segura para quem precisa evitar o açúcar tradicional.'
    },
    details: [
      { id: genId(), icon: 'award', label: 'Marca', value: 'Reserva de Minas' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Machado, Sul de Minas' },
      { id: genId(), icon: 'leaf', label: 'Indicação', value: 'Dietas com restrição de sacarose' },
      { id: genId(), icon: 'hand', label: 'Peso', value: '210g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo fresco ou torradinhas matinais' }
    ],
    tags: 'reserva de minas, doce de leite diet, sem sacarose, machado mg, doce saudavel'
  }
];

async function main() {
  console.log(`Starting upload and import of ${PRODUCTS_DATA.length} products...\n`);

  const results = [];

  for (let i = 0; i < PRODUCTS_DATA.length; i++) {
    const p = PRODUCTS_DATA[i];
    console.log(`[${i + 1}/${PRODUCTS_DATA.length}] Processing: ${p.name}`);

    let imageUrl = null;

    // Find image in folder
    if (p.folder_path && fs.existsSync(p.folder_path)) {
      const candidates = fs.readdirSync(p.folder_path).filter((f) =>
        f.toLowerCase().endsWith('.png') ||
        f.toLowerCase().endsWith('.jpg') ||
        f.toLowerCase().endsWith('.jpeg') ||
        f.toLowerCase().endsWith('.webp')
      );

      if (candidates.length > 0) {
        const imageFile = path.join(p.folder_path, candidates[0]);
        const fileBuffer = fs.readFileSync(imageFile);
        const ext = path.extname(imageFile).toLowerCase().replace('.', '') || 'png';
        const storagePath = `${p.slug}-capa.${ext}`;

        console.log(`  -> Uploading image (${(fileBuffer.length / 1024).toFixed(1)} KB) to ${BUCKET}/${storagePath}...`);

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(storagePath, fileBuffer, {
            contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
            upsert: true,
            cacheControl: '3600',
          });

        if (uploadError) {
          console.error(`  ⚠️ Image upload failed: ${uploadError.message}`);
        } else {
          imageUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${storagePath}`;
          console.log(`  -> Image uploaded successfully: ${imageUrl}`);
        }
      } else {
        console.warn(`  ⚠️ No image found in folder: ${p.folder_path}`);
      }
    } else {
      console.warn(`  ⚠️ Folder not found: ${p.folder_path}`);
    }

    // Check if product already exists by slug or name
    const { data: existing } = await supabase
      .from('products')
      .select('id, image_url')
      .or(`slug.eq.${p.slug},name.ilike.${p.name}`)
      .maybeSingle();

    const pageContent = {
      tags: p.tags,
      story: {
        enabled: true,
        title: p.story.title,
        text: p.story.text,
      },
      details: {
        enabled: true,
        items: p.details,
      },
      seo_title: `${p.name} | Empório Minas 300`,
      meta_description: `Compre ${p.name} autêntico de Minas Gerais no Empório Minas 300. Qualidade artesanal selecionada e entrega segura.`,
      short_description: p.short_description,
      harmonization: {
        enabled: false,
        title: 'Harmoniza perfeitamente com',
        subtitle: 'Combine sabores artesanais e eleve sua experiência gastronômica.',
        product_slugs: [],
      },
      reviews: {
        enabled: false,
        title: 'Quem já experimentou',
        items: [],
      },
      recommendations: {
        enabled: true,
        title: 'Outros sabores que você vai amar',
        subtitle: '',
        mode: 'auto_category',
        product_slugs: [],
      },
    };

    const productPayload = {
      name: p.name,
      slug: p.slug,
      category_id: p.category_id,
      price: p.price,
      sale_price: p.sale_price,
      stock: p.stock,
      weight: p.weight,
      length_cm: p.length_cm,
      width_cm: p.width_cm,
      height_cm: p.height_cm,
      is_featured: p.is_featured,
      description: p.description,
      image_url: imageUrl || existing?.image_url || null,
      page_content: pageContent,
      updated_at: new Date().toISOString(),
    };

    let savedProduct = null;
    let action = '';

    if (existing) {
      console.log(`  -> Updating existing product ID ${existing.id}...`);
      const { data, error } = await supabase
        .from('products')
        .update(productPayload)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Update error: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'UPDATED';
      }
    } else {
      console.log(`  -> Inserting new product...`);
      const { data, error } = await supabase
        .from('products')
        .insert({
          ...productPayload,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Insert error: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'INSERTED';
      }
    }

    if (savedProduct) {
      console.log(`  ✅ Product saved (ID ${savedProduct.id}) [${action}]\n`);
      results.push({
        id: savedProduct.id,
        name: savedProduct.name,
        category: savedProduct.category_id,
        price: `R$ ${Number(savedProduct.price).toFixed(2)}`,
        sale_price: savedProduct.sale_price ? `R$ ${Number(savedProduct.sale_price).toFixed(2)}` : '-',
        stock: savedProduct.stock,
        weight: `${savedProduct.weight}g`,
        featured: savedProduct.is_featured ? 'SIM' : 'NÃO',
        status: action,
      });
    }
  }

  console.log('================================================================');
  console.log(`IMPORT COMPLETE! Total processed: ${results.length}/${PRODUCTS_DATA.length}`);
  console.log('================================================================');
  console.table(results);
}

main().catch((err) => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
