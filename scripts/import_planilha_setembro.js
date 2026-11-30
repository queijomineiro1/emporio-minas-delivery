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

const PRODUCTS_TO_IMPORT = [
  {
    name: 'Doce de Leite Souvenir Pastoso 400g',
    slug: 'doce-de-leite-souvenir-pastoso-400g',
    category_id: 'doce',
    price: 40.00,
    sale_price: 29.90,
    stock: 20,
    weight: '400g',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de Leite Suvern',
    description: 'O autêntico sabor das fazendas mineiras em ponto de colher irresistível! O **Doce de Leite Souvenir Pastoso (400g)** é produzido artesanalmente com leite fresco de alta qualidade e quantidade controlada de açúcar, cozido lentamente em tachos tradicionais. Apresenta textura extremamente sedosa, cor dourada brilhante e sabor suave que não enjoa.',
    short_description: 'Doce de leite pastoso tradicional de fazenda, cremoso, aveludado e no ponto perfeito da colher.',
    story: {
      title: 'A doçura nostálgica das cozinhas de fazenda de Minas.',
      text: 'O Doce de Leite Souvenir carrega o segredo do cozimento paciente no fogo brando. Cada colherada remete ao aroma acolhedor da fazenda, unindo simplicidade e alta gastronomia caipira.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa e aveludada' },
      { id: genId(), icon: 'award', label: 'Ponto', value: 'Ponto de colher clássico' },
      { id: genId(), icon: 'flame', label: 'Produção', value: 'Cozimento lento em tacho' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com Queijo Minas artesanal, torradas ou puro na colher' }
    ],
    tags: 'doce de leite souvenir, souvenir pastoso, doce mineiro, doce de leite artesanal, minas gerais'
  },
  {
    name: 'Doce de Leite Vimilk com Limão e Raspas 400g',
    slug: 'doce-de-leite-vimilk-com-limao-e-raspas-400g',
    category_id: 'doce',
    price: 60.00,
    sale_price: 39.90,
    stock: 20,
    weight: '400g',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce mil raspas lim',
    description: 'Uma combinação surpreendente e sofisticada que conquistou os paladares mais exigentes! O **Doce de Leite Vimilk com Limão e Raspas (400g)** une a cremosidade encorpada do doce de leite mineiro ao frescor cítrico e óleos essenciais das raspas de limão. O contraste harmonioso entre o dulçor e o toque ácido resulta em um sabor leve, refrescante e memorável.',
    short_description: 'Equilíbrio primoroso entre a cremosidade do doce de leite mineiro e o toque cítrico das raspas de limão.',
    story: {
      title: 'A inovação gastronômica no tacho mineiro.',
      text: 'A união do doce de leite com raspas frescas de limão quebra a doçura tradicional com uma acidez elegante. Uma receita moderna que valoriza os ingredientes naturais e transforma cada sobremesa em uma experiência refinada.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'sparkles', label: 'Diferencial', value: 'Raspas naturais de limão selecionado' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Sedosa com pedacinhos de raspas' },
      { id: genId(), icon: 'award', label: 'Perfil', value: 'Doce cítrico refrescante' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijos curados, sobremesas ou gelato de creme' }
    ],
    tags: 'doce de leite com limao, vimilk com raspas, doce de leite citrico, doce gourmet, vimilk'
  },
  {
    name: 'Doce de Leite Vimilk com Café 400g',
    slug: 'doce-de-leite-vimilk-com-cafe-400g',
    category_id: 'doce',
    price: 60.00,
    sale_price: 39.90,
    stock: 20,
    weight: '400g',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\doce com cafe vil',
    description: 'Duas das maiores paixões de Minas Gerais reunidas no mesmo pote! O **Doce de Leite Vimilk com Café (400g)** harmoniza a textura aveludada do leite puro da fazenda com as notas tostadas e aromáticas do café especial mineiro. Possui dulçor dosado com maestria e um retrogosto aromático de café fresco incomparável.',
    short_description: 'O encontro perfeito de duas paixões mineiras: doce de leite cremoso com infusão de café especial.',
    story: {
      title: 'O casamento perfeito dos símbolos de Minas.',
      text: 'Nas manhãs mineiras, o café coado e o tacho de leite são sagrados. A Vimilk conseguiu fundir essas duas tradições centenárias em uma receita aveludada com aroma inebriante de grãos selecionados.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'coffee', label: 'Ingredientes', value: 'Leite fresco, açúcar e café especial torrado' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Ultra aveludada e homogênea' },
      { id: genId(), icon: 'award', label: 'Perfil', value: 'Notas amendoadas e tostadas' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Recheio de panquecas, waffles ou com queijo canastra' }
    ],
    tags: 'doce de leite com cafe, doce vimilk cafe, cafe especial, sobremesa mineira, vimilk'
  },
  {
    name: 'Doce de Leite Vimilk Tradicional 800g',
    slug: 'doce-de-leite-vimilk-tradicional-800g',
    category_id: 'doce',
    price: 72.00,
    sale_price: 49.90,
    stock: 20,
    weight: '800g',
    length_cm: 14,
    width_cm: 14,
    height_cm: 14,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de Leite Vimilk Tradicional 800g',
    description: 'A versão família generosa de 800g do doce de leite mais querido de Minas! O **Doce de Leite Vimilk Tradicional (800g)** é feito sem conservantes artificiais agressivos e sem amido, apenas leite fresco integral e cozimento lento. Sua consistência pastosa e brilho caramelo tornam qualquer café da tarde inesquecível.',
    short_description: 'Pote generoso de 800g do clássico doce de leite Vimilk, pura cremosidade para toda a família.',
    story: {
      title: 'Generosidade e sabor para reunir quem você ama.',
      text: 'A embalagem de 800g foi pensada para quem não dispensa uma mesa farta. Perfeito para servir em reuniões de família, preparar recheios artesanais ou presentear com o melhor da cultura doceira de Minas.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'award', label: 'Peso Líquido', value: '800g pote família' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa encorpada' },
      { id: genId(), icon: 'flame', label: 'Preparo', value: 'Sem adição de amido de milho' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Sobremesas, bolos caseiros, queijos e tortas' }
    ],
    tags: 'doce de leite vimilk 800g, doce familia, vimilk tradicional, doce mineiro pote grande'
  },
  {
    name: 'Doce de Leite Souvenir Pastoso 800g',
    slug: 'doce-de-leite-souvenir-pastoso-800g',
    category_id: 'doce',
    price: 72.00,
    sale_price: 49.90,
    stock: 20,
    weight: '800g',
    length_cm: 14,
    width_cm: 14,
    height_cm: 14,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de Leite Souvenir Pastoso 800g',
    description: 'Pote tamanho família de 800g do consagrado doce pastoso Souvenir. Feito com rigoroso padrão de qualidade no interior de Minas Gerais, apresenta densidade exemplar, cor dourada apetitosa e maciez incomparável ao paladar. Ideal tanto para degustação diária quanto para a alta confeitaria caseira.',
    short_description: 'Embalagem de 800g do doce pastoso Souvenir, receita tradicional de consistência densa e sabor nobre.',
    story: {
      title: 'A tradição em porção generosa.',
      text: 'O Doce de Leite Souvenir 800g mantém viva a tradição dos antigos compoteiros e tachos de cobre. Uma opção completa e abundante para compartilhar o melhor doce de leite de Minas com todos.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'award', label: 'Tamanho', value: '800g pote generoso' },
      { id: genId(), icon: 'layers', label: 'Consistência', value: 'Pastosa e aveludada' },
      { id: genId(), icon: 'flame', label: 'Cozimento', value: 'Lento e uniforme' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijos artesanais, frutas e no recheio de bolos' }
    ],
    tags: 'doce souvenir 800g, souvenir pastoso, doce de leite pote grande, doce de fazenda 800g'
  },
  {
    name: 'Doce de Leite VIMILK Tradicional 400g',
    slug: 'doce-de-leite-vimilk-tradicional-400g',
    category_id: 'doce',
    price: 40.00,
    sale_price: 29.90,
    stock: 20,
    weight: '400g',
    length_cm: 12,
    width_cm: 12,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce de Leite VIMILK Tradicional 400g',
    description: 'O clássico absoluto da doçaria mineira em pote de 400g! O **Doce de Leite VIMILK Tradicional** conquista gerações pela pureza de seus ingredientes e equilíbrio de açúcar. Possui textura macia e brilhante que derrete na boca, destacando o leite fresco e o cozimento artesanal no ponto correto.',
    short_description: 'O clássico doce de leite tradicional Vimilk em pote de 400g, puro leite de fazenda com textura aveludada.',
    story: {
      title: 'A memória afetiva do campo na sua mesa.',
      text: 'A receita do Vimilk Tradicional é sinônimo de aconchego familiar. Resgatando as memórias das tardes na roça, é o acompanhamento indispensável para a mesa de café em Minas Gerais.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa no ponto da colher' },
      { id: genId(), icon: 'award', label: 'Peso', value: '400g' },
      { id: genId(), icon: 'leaf', label: 'Ingredientes', value: 'Leite fresco e açúcar' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com fatia de queijo Canastra ou queijo de minas' }
    ],
    tags: 'doce de leite vimilk 400g, doce vimilk tradicional, doce de leite mineiro, puro leite'
  },
  {
    name: 'Queijo Artesanal de Alagoa Rio Acima Capa Preta',
    slug: 'queijo-artesanal-de-alagoa-rio-acima-capa-preta',
    category_id: 'queijo',
    price: 150.00,
    sale_price: 90.00,
    stock: 20,
    weight: '580g',
    length_cm: 18,
    width_cm: 18,
    height_cm: 8,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Artesanal de Alagoa Rio Acima Capa Preta',
    description: 'Produzido nas altitudes privilegiadas de Alagoa-MG, na Serra da Mantiqueira, o **Queijo Artesanal de Alagoa Rio Acima Capa Preta (580g)** é uma obra-prima queijeira. Sua casca resinada preta protege uma maturação cuidadosa, resultando em uma massa dourada amanteigada com notas amendoadas nobres e leve picância típica dos grandes queijos de montanha.',
    short_description: 'Queijo artesanal nobre de Alagoa com casca preta, maturação prolongada e notas amendoadas.',
    story: {
      title: 'O terroir das montanhas de Alagoa na Mantiqueira.',
      text: 'Alagoa é reconhecida internacionalmente pela excelência de seus queijos artesanais. A Fazenda Rio Acima combina a pureza das águas cristalinas de altitude e pastagens nativas com a sabedoria secular da queijaria de montanha.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Alagoa, Serra da Mantiqueira - MG' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Cura artesanal prolongada' },
      { id: genId(), icon: 'layers', label: 'Casca e Massa', value: 'Casca preta resinada e massa dourada firme' },
      { id: genId(), icon: 'award', label: 'Perfil de Sabor', value: 'Amendoado, complexo e marcante' },
      { id: genId(), icon: 'utensils', label: 'Harmonização', value: 'Vinhos tintos estruturados, cervejas artesanais e mel' }
    ],
    tags: 'queijo alagoa capa preta, queijo rio acima, queijo de alagoa, mantiqueira, queijo artesanal'
  },
  {
    name: 'Kit Queijo Artesanal de Alagoa Rio Acima – 4 Sabores',
    slug: 'kit-queijo-artesanal-de-alagoa-rio-acima-4-sabores',
    category_id: 'queijo',
    price: 130.00,
    sale_price: 80.00,
    stock: 20,
    weight: '510g',
    length_cm: 18,
    width_cm: 18,
    height_cm: 6,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Kit Queijo Artesanal de Alagoa Rio Acima – 4 Sabores',
    description: 'Uma experiência de degustação completa em uma única peça! O **Kit Queijo Artesanal de Alagoa Rio Acima – 4 Sabores (510g)** reúne quatro maturações e perfis distintos produzidos pela Fazenda Rio Acima: Tradicional, Capa Preta, Defumado e Temperado com Ervas. Cada cunha revela uma faceta única do terroir de Alagoa, perfeito para tábuas de frios sofisticadas.',
    short_description: 'Degustação completa em uma peça: 4 variedades nobres do premiado queijo artesanal de Alagoa.',
    story: {
      title: 'A riqueza sensorial de Alagoa reunida.',
      text: 'Criado especialmente para os apreciadores de queijos artesanais, este kit celebra a diversidade e a versatilidade queijeira da Serra da Mantiqueira, entregando contrastes aromáticos em cada fatia.'
    },
    details: [
      { id: genId(), icon: 'layers', label: 'Variedades', value: 'Tradicional, Capa Preta, Defumado e Temperado' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Alagoa - MG (Serra da Mantiqueira)' },
      { id: genId(), icon: 'award', label: 'Peso Total', value: '510g fracionado' },
      { id: genId(), icon: 'sparkles', label: 'Apresentação', value: 'Peça circular segmentada' },
      { id: genId(), icon: 'utensils', label: 'Harmonização', value: 'Vinhos leves e encorpados, geleias e cafés especiais' }
    ],
    tags: 'kit alagoa 4 sabores, queijo rio acima 4 sabores, queijo artesanal alagoa, kit degustacao'
  },
  {
    name: 'Queijo Capital Especial – Alagoa-MG',
    slug: 'queijo-capital-especial-alagoa-mg',
    category_id: 'queijo',
    price: 210.00,
    sale_price: 160.00,
    stock: 20,
    weight: '1050g',
    length_cm: 20,
    width_cm: 20,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Capital Especial – Alagoa-MG',
    description: 'Uma peça inteira nobre de mais de 1kg (1050g) produzida na capital brasileira do queijo artesanal de montanha! O **Queijo Capital Especial Alagoa-MG** é elaborado com leite cru de vacas criadas em pastagens de alta altitude. Possui casca dourada natural, aroma intenso e cristais de tirosina que estalam suavemente na mastigação, comprovando sua maturação de excelência.',
    short_description: 'Peça inteira de 1kg do prestigiado queijo de Alagoa-MG, com cristais de maturação e sabor rico.',
    story: {
      title: 'A imponência do parmesão artesanal das montanhas.',
      text: 'Conhecido historicamente como o berço dos melhores queijos curados do país, Alagoa oferece um microclima ímpar. O Queijo Capital Especial expressa essa tradição centenária com imponência e sofisticação inigualável.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Alagoa - MG (Altitude Mantiqueira)' },
      { id: genId(), icon: 'award', label: 'Peso', value: 'Peça nobre de aprox. 1.050g' },
      { id: genId(), icon: 'clock', label: 'Cura', value: 'Maturado em prateleiras de madeira nobre' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme, quebradiça com cristais crocantes' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Fatias finas com mel silvestre, castanhas e vinho tinto' }
    ],
    tags: 'queijo capital especial, queijo alagoa 1kg, queijo alagoa mg, queijo maturado, parmesao de alagoa'
  },
  {
    name: 'Queijo Alagoa Tradicional – Fazenda Rio Acima',
    slug: 'queijo-alagoa-tradicional-fazenda-rio-acima',
    category_id: 'queijo',
    price: 110.00,
    sale_price: 85.00,
    stock: 20,
    weight: '550g',
    length_cm: 18,
    width_cm: 18,
    height_cm: 7,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Alagoa Tradicional – Fazenda Rio Acima',
    description: 'O legítimo queijo tipo parmesão de Alagoa na sua expressão mais pura e consagrada! Produzido pela Fazenda Rio Acima (550g), este queijo passa por cura tradicional que desenvolve sabor amanteigado, leve picância no final e notas frutadas. A casca amarela suave protege uma massa compacta e sedutora.',
    short_description: 'O autêntico queijo tradicional de Alagoa da Fazenda Rio Acima (550g), sabor rico e amanteigado.',
    story: {
      title: 'A autenticidade da Fazenda Rio Acima.',
      text: 'Com gerações dedicadas à arte queijeira, a Fazenda Rio Acima mantém vivo o modo tradicional de feitura: ordenha fresca matinal, coalho natural e descanso sereno nas encostas da Mantiqueira.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Fazenda Rio Acima, Alagoa - MG' },
      { id: genId(), icon: 'layers', label: 'Massa', value: 'Amarelada, densa e amanteigada' },
      { id: genId(), icon: 'award', label: 'Peso', value: '550g' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Artesanal equilibrada' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Para petiscar, ralar sobre massas ou acompanhar doces mineiros' }
    ],
    tags: 'queijo alagoa tradicional, fazenda rio acima, queijo de alagoa 550g, queijo mantiqueira'
  },
  {
    name: 'Queijo Artesanal de Alagoa – Sabor da Alagoa Tradicional',
    slug: 'queijo-artesanal-de-alagoa-sabor-da-alagoa-tradicional',
    category_id: 'queijo',
    price: 320.00,
    sale_price: 200.00,
    stock: 20,
    weight: '1180g',
    length_cm: 22,
    width_cm: 22,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Artesanal de Alagoa – Sabor da Alagoa Tradicional',
    description: 'Uma joia gastronômica em peça majestosa de quase 1,2kg (1180g)! O **Queijo Artesanal Sabor da Alagoa Tradicional** é o padrão ouro dos queijos de altitude. Elaborado com leite de pasto de montanha, exibe cura nobre de profundidade aromática ímpar, textura untuosa e final longo e amendoado.',
    short_description: 'Peça majestosa de 1,18kg do prestigioso queijo artesanal Sabor da Alagoa, padrão ouro das montanhas.',
    story: {
      title: 'A maestria dos mestres queijeiros de Alagoa.',
      text: 'O queijo Sabor da Alagoa representa o ápice da queijaria artesanal mineira. A peça inteira matura vagarosamente, desenvolvendo um perfil sensorial profundo que encanta os maiores sommeliers e gourmets do Brasil.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Alagoa, Serra da Mantiqueira - MG' },
      { id: genId(), icon: 'award', label: 'Peso Líquido', value: 'Peça inteira de 1.180g' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Cura estendida em tábuas rústicas' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Nobre, densa e aveludada' },
      { id: genId(), icon: 'utensils', label: 'Harmonização', value: 'Vinhos de guarda, cachaças envelhecidas e tábuas nobres' }
    ],
    tags: 'sabor da alagoa, queijo alagoa tradicional 1.2kg, queijo nobre alagoa, queijo premiado'
  },
  {
    name: 'Queijo de Coalho Possamai – Tradicional',
    slug: 'queijo-de-coalho-possamai-tradicional',
    category_id: 'queijo',
    price: 99.00,
    sale_price: 69.00,
    stock: 20,
    weight: '550g',
    length_cm: 18,
    width_cm: 14,
    height_cm: 6,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo de Coalho Possamai – Tradicional',
    description: 'O queijo perfeito para grelhar, assar e dourar na brasa ou na chapa! O **Queijo de Coalho Possamai Tradicional (550g)** não derrete ao calor direto: cria uma crosta dourada crocante irresistível por fora, mantendo o interior macio e elástico. Salgado no ponto exato para petiscar em churrascos ou no café da manhã.',
    short_description: 'Queijo de coalho tradicional Possamai (550g), textura elástica firme e casquinha crocante na grelha.',
    story: {
      title: 'A perfeição da chapa e do braseiro.',
      text: 'O Queijo de Coalho Possamai é reverenciado pela sua consistência impecável ao calor. Não desmancha, não perde estrutura e ganha aquele tostado dourado de dar água na boca.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Tradição queijeira mineira' },
      { id: genId(), icon: 'flame', label: 'Resistência Térmica', value: 'Excelente para grelhar e assar' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Firme, elástica e suculenta' },
      { id: genId(), icon: 'award', label: 'Peso', value: '550g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Na brasa ou frigideira com mel de engenho e orégano' }
    ],
    tags: 'queijo de coalho possamai, queijo coalho tradicional, queijo para grelhar, churrasco, queijo de chapa'
  },
  {
    name: 'Queijo de Coalho Dourado – Laticínios Dourado',
    slug: 'queijo-de-coalho-dourado-laticinios-dourado',
    category_id: 'queijo',
    price: 88.00,
    sale_price: 52.00,
    stock: 20,
    weight: '500g',
    length_cm: 18,
    width_cm: 14,
    height_cm: 6,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo de Coalho Dourado – Laticínios Dourado',
    description: 'Qualidade superior para seu churrasco e petiscos! O **Queijo de Coalho Dourado (500g)** da Laticínios Dourado possui sabor suave e lácteo, teor de sal equilibrado e textura ideal para cortar em fatias ou espetinhos. Forma casquinha dourada uniforme e perfumada quando levado à grelha ou frigideira.',
    short_description: 'Queijo de coalho de 500g da Laticínios Dourado, casquinha dourada perfeita e sabor suave.',
    story: {
      title: 'O companheiro indispensável do churrasco mineiro.',
      text: 'A Laticínios Dourado produz coalho artesanal com leite rigorosamente selecionado, garantindo o ponto correto de fermentação que confere sua famosa crocância exterior sem ressecar o interior.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Elástica e consistente' },
      { id: genId(), icon: 'flame', label: 'Grelhado', value: 'Fácil derretimento na crosta externa' },
      { id: genId(), icon: 'award', label: 'Peso', value: '500g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Grelhado na chapa bem quente com melaço de cana' }
    ],
    tags: 'queijo coalho dourado, laticinios dourado, queijo para churrasco, coalho 500g'
  },
  {
    name: 'Picanha Temperada Cozida e Defumada Sullatto',
    slug: 'picanha-temperada-cozida-e-defumada-sullatto',
    category_id: 'carnes',
    price: 89.90,
    sale_price: 55.00,
    stock: 20,
    weight: '520g',
    length_cm: 20,
    width_cm: 15,
    height_cm: 8,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Picanha Temperada Cozida e Defumada Sullatto – 2kg',
    description: 'Corte nobre temperado com ervas finas e especiarias, cozido lentamente e defumado à lenha pela Sullatto (520g). Uma carne extremamente suculenta e macia, com aroma amadeirado marcante e equilíbrio perfeito de sal. Já vem pronta para consumo, podendo ser servida fria em fatias finas ou aquecida na frigideira/forno.',
    short_description: 'Corte nobre suíno temperado, cozido e defumado à lenha, incrivelmente suculento e macio.',
    story: {
      title: 'A arte da charcutaria e da defumação tradicional.',
      text: 'A defumação lenta em madeiras nobres aliada ao cozimento artesanal garante que cada fibra da carne absorva o tempero caipira. Uma iguaria prática e sofisticada para impressionar seus convidados.'
    },
    details: [
      { id: genId(), icon: 'flame', label: 'Preparo', value: 'Cozida e lentamente defumada à lenha' },
      { id: genId(), icon: 'award', label: 'Corte', value: 'Corte nobre com tempero artesanal' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Tenra, macia e muito suculenta' },
      { id: genId(), icon: 'hand', label: 'Peso', value: '520g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Servir finamente fatiada com pão rústico, mostarda e cerveja' }
    ],
    tags: 'picanha defumada sullatto, carne defumada, picanha temperada, charcutaria, carnes nobres'
  },
  {
    name: 'Queijo Reino Tradicional',
    slug: 'queijo-reino-tradicional',
    category_id: 'queijo',
    price: 80.00,
    sale_price: 55.00,
    stock: 20,
    weight: '440g',
    length_cm: 16,
    width_cm: 16,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Reino Tradicional',
    description: 'Um clássico icônico das festas e mesas nobres brasileiras! O **Queijo do Reino Tradicional (440g)** possui a emblemática casca vermelha e massa amarelada densa com sabor picante, salgado na medida e textura quebradiça apaixonante. Indispensável para tábuas de frios natalinas e celebrações de fim de tarde.',
    short_description: 'O emblemático Queijo do Reino de casca vermelha (440g), massa firme, sabor picante e aroma marcante.',
    story: {
      title: 'O queijo nobre dos banquetes coloniais.',
      text: 'Com raízes na tradição do queijo Edam holandês adaptado ao paladar e leite brasileiro, o Queijo do Reino virou tradição indispensável em momentos de festa e hospitalidade mineira.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Tradição queijeira nobre' },
      { id: genId(), icon: 'layers', label: 'Casca e Massa', value: 'Casca vermelha e massa amarela firme' },
      { id: genId(), icon: 'award', label: 'Sabor', value: 'Picante, aromático e salino nobre' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Cura controlada' },
      { id: genId(), icon: 'utensils', label: 'Harmonização', value: 'Vinhos tintos, frutas secas, nozes e pães rústicos' }
    ],
    tags: 'queijo do reino, queijo reino tradicional, queijo casca vermelha, tabua de queijos, queijo nobre'
  },
  {
    name: 'Queijo Montanhês Pedaço da Canastra',
    slug: 'queijo-montanhes-pedaco-da-canastra',
    category_id: 'queijo',
    price: 160.00,
    sale_price: 90.00,
    stock: 20,
    weight: '430g',
    length_cm: 18,
    width_cm: 14,
    height_cm: 7,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Montanhês Pedaço da Canastra',
    description: 'O vigor e a complexidade do relevo da Canastra traduzidos em queijo! O **Queijo Montanhês Pedaço da Canastra (430g)** é produzido em altitudes privilegiadas da Serra da Canastra com maturação especial de meia cura para curado. Sua casca rústica abriga uma massa untuosa com notas florais e herbáceas do cerrado mineiro.',
    short_description: 'Queijo artesanal Montanhês da Serra da Canastra (430g), notas florais e maturação rústica nobre.',
    story: {
      title: 'A altitude da Canastra em cada fatia.',
      text: 'O queijo Montanhês passa por cuidados artesanais diários de viragem e escovação nas queijarias de altitude da Canastra. Um produto rústico, rico e autêntico.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região da Serra da Canastra - MG' },
      { id: genId(), icon: 'clock', label: 'Cura', value: 'Maturação intermediária montanhesa' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Massa compacta e aveludada' },
      { id: genId(), icon: 'award', label: 'Peso', value: '430g' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Degustar com café especial torrado ou goiabada cascão' }
    ],
    tags: 'queijo montanhes, queijo pedaco da canastra, queijo canastra, queijo artesanal'
  },
  {
    name: 'Salame Tipo Italiano Fatiado – Vila Caipira',
    slug: 'salame-tipo-italiano-fatiado-vila-caipira',
    category_id: 'carnes',
    price: 32.00,
    sale_price: 19.90,
    stock: 20,
    weight: '100g',
    length_cm: 20,
    width_cm: 14,
    height_cm: 2,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Salame Tipo Italiano Fatiado – Vila Caipira',
    description: 'A nobreza da charcutaria colonial pronta para servir! O **Salame Tipo Italiano Fatiado Vila Caipira (100g)** é elaborado com cortes nobres de carne suína e bovina, moagem especial, vinho e especiarias tradicionais. Fatiado bem fininho para derreter na boca com aquele sabor defumado suave característico.',
    short_description: 'Salame tipo italiano artesanal finamente fatiado pela Vila Caipira (100g), praticidade e sabor nobre.',
    story: {
      title: 'A tradição da imigração italiana nas montanhas de Minas.',
      text: 'A Vila Caipira preserva as técnicas clássicas de fermentação e cura lenta de salames, proporcionando um produto fatiado de qualidade superior para compor suas melhores tábuas de frios.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Minas Gerais (Vila Caipira)' },
      { id: genId(), icon: 'layers', label: 'Corte', value: 'Finamente fatiado pronto para consumo' },
      { id: genId(), icon: 'award', label: 'Peso', value: '100g prático' },
      { id: genId(), icon: 'sparkles', label: 'Condimentos', value: 'Pimenta preta em grão e especiarias' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Petisco rápido com azeitonas, queijo provolone e cerveja' }
    ],
    tags: 'salame italiano fatiado, vila caipira, salame artesanal, tabua de frios, charcutaria mineira'
  },
  {
    name: 'Copa Fatiada Juliatto – 100g',
    slug: 'copa-fatiada-juliatto-100g',
    category_id: 'carnes',
    price: 35.00,
    sale_price: 21.90,
    stock: 20,
    weight: '100g',
    length_cm: 20,
    width_cm: 14,
    height_cm: 2,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Copa Fatiada Jul﻿iatto – 100g',
    description: 'Uma das joias mais apreciadas da charcutaria fina! A **Copa Suína Fatiada Juliatto (100g)** passa por demorada maturação com temperos nobres, desenvolvendo marmoreio perfeito de gordura entremeada. Suas fatias translúcidas proporcionam uma textura macia e sabor levemente adocicado e salino sem igual.',
    short_description: 'Copa artesanal nobre finamente fatiada da Juliatto (100g), textura macia com marmoreio refinado.',
    story: {
      title: 'A sofisticação do lombo maturado com paciência.',
      text: 'A Copa Juliatto honra a receita tradicional de cura lenta. Cada fatia revela um marmoreio brilhante e sabor delicado que eleva qualquer momento gastronômico.'
    },
    details: [
      { id: genId(), icon: 'award', label: 'Qualidade', value: 'Charcutaria nobre selecionada' },
      { id: genId(), icon: 'layers', label: 'Marmoreio', value: 'Gordura entremeada suave' },
      { id: genId(), icon: 'hand', label: 'Fatiamento', value: 'Fatias ultrafinas transparentes' },
      { id: genId(), icon: 'clock', label: 'Cura', value: 'Maturação controlada' },
      { id: genId(), icon: 'utensils', label: 'Harmonização', value: 'Vinhos brancos frescos, espumantes e queijo gouda' }
    ],
    tags: 'copa fatiada juliatto, copa suina, charcutaria fina, frios nobres, petisco gourmet'
  },
  {
    name: 'Queijo Meia Cura Brandão',
    slug: 'queijo-meia-cura-brandao',
    category_id: 'queijo',
    price: 150.00,
    sale_price: 95.00,
    stock: 20,
    weight: '1300g',
    length_cm: 22,
    width_cm: 22,
    height_cm: 9,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Meia Cura Brandão',
    description: 'Uma peça inteira imponente de 1,3kg (1300g) do celebrado Queijo Meia Cura Brandão! Feito no coração de Minas Gerais com leite cru selecionado e cura intermediária perfeita, possui casca lisa amarela e massa cremosa levemente compacta. Ideal para cortar generosas fatias com cafezinho fresco ou preparar o autêntico pão de queijo.',
    short_description: 'Peça inteira de 1,3kg do tradicional Queijo Meia Cura Brandão, maciez e sabor equilibrado da roça.',
    story: {
      title: 'A tradição centenária da Queijaria Brandão.',
      text: 'A família Brandão produz queijos há gerações mantendo as técnicas artesanais herdadas dos antepassados. O ponto Meia Cura é o mais celebrado pelo equilíbrio entre a frescura do leite e a personalidade da cura.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Fazenda Brandão - Minas Gerais' },
      { id: genId(), icon: 'award', label: 'Peso', value: 'Peça nobre de 1.300g' },
      { id: genId(), icon: 'clock', label: 'Ponto de Cura', value: 'Meia cura artesanal perfeita' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Cremosa, macia e fácil de fatiar' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Para o autêntico pão de queijo, fatiado com café ou goiabada' }
    ],
    tags: 'queijo meia cura brandao, queijo brandao 1.3kg, queijo minas meia cura, queijo artesanal peca'
  },
  {
    name: 'Queijo Minas Artesanal Brandão – Meia Cura',
    slug: 'queijo-minas-artesanal-brandao-meia-cura',
    category_id: 'queijo',
    price: 100.00,
    sale_price: 60.00,
    stock: 20,
    weight: '720g',
    length_cm: 18,
    width_cm: 18,
    height_cm: 7,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Minas Artesanal Brandão – Meia Cura',
    description: 'O autêntico Queijo Minas Artesanal (QMA) da Fazenda Brandão em fração nobre de 720g. Produzido rigorosamente com leite cru e pingo natural, maturado no tempo certo para atingir a cor dourada característica e aroma inconfundível do campo mineiro. Massa saborosa com leve acidez e final amanteigado.',
    short_description: 'Legítimo Queijo Minas Artesanal Brandão Meia Cura (720g), feito com leite cru e pingo tradicional.',
    story: {
      title: 'Patrimônio cultural e imaterial de Minas Gerais.',
      text: 'O Queijo Minas Artesanal Brandão preserva o modo de fazer secular reconhecido como patrimônio nacional. Feito à mão diariamente na fazenda, cada peça carrega a alma e a história das terras mineiras.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Fazenda Brandão - Minas Gerais' },
      { id: genId(), icon: 'award', label: 'Tipo', value: 'Queijo Minas Artesanal (QMA)' },
      { id: genId(), icon: 'award', label: 'Peso', value: '720g artesanal' },
      { id: genId(), icon: 'layers', label: 'Massa', value: 'Casca dourada fina, interior amanteigado' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Acompanhado de café passado na hora, mel ou doce de leite' }
    ],
    tags: 'queijo minas artesanal brandao, qma meia cura, queijo brandao 720g, queijo de leite cru'
  }
];

async function main() {
  console.log(`Starting import of ${PRODUCTS_TO_IMPORT.length} products from September spreadsheet...\n`);

  // Determine current highest sort_order
  const { data: maxOrderData } = await supabase
    .from('products')
    .select('sort_order')
    .order('sort_order', { ascending: false })
    .limit(1);

  let currentSortOrder = (maxOrderData && maxOrderData[0]?.sort_order) || 43;
  console.log(`Current highest sort_order in DB: ${currentSortOrder}`);

  const results = [];

  for (let i = 0; i < PRODUCTS_TO_IMPORT.length; i++) {
    const p = PRODUCTS_TO_IMPORT[i];
    console.log(`[${i + 1}/${PRODUCTS_TO_IMPORT.length}] Processing: ${p.name}`);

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
      .select('id, image_url, sort_order')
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
      features: {
        title: 'Destaques do Produto',
        subtitle: 'O que torna este produto tão especial',
        items: [],
      },
      faq: {
        enabled: false,
        title: 'Dúvidas Frequentes',
        items: [],
      },
      gallery: {
        enabled: false,
        title: 'Galeria de Fotos',
        images: [],
      },
      producer: {
        enabled: false,
        title: 'Sobre o Produtor',
        name: 'Tradição Artesanal de Minas',
        region: 'Minas Gerais',
        history: 'Trabalho familiar dedicado à produção artesanal sustentável e de excelência.',
        image_url: '',
      },
      combo: {
        enabled: false,
        title: 'Compre Junto',
        subtitle: 'Combine e economize no frete',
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

    const targetSortOrder = existing?.sort_order || ++currentSortOrder;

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
      sort_order: targetSortOrder,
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
      console.log(`  -> Inserting new product (sort_order: ${targetSortOrder})...`);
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
        weight: savedProduct.weight,
        sort_order: savedProduct.sort_order,
        status: action,
      });
    }
  }

  console.log('================================================================');
  console.log(`IMPORT COMPLETE! Total processed: ${results.length}/${PRODUCTS_TO_IMPORT.length}`);
  console.log('================================================================');
  console.table(results);
}

main().catch((err) => {
  console.error('Fatal error during import:', err);
  process.exit(1);
});
