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
    name: 'Doce de Leite Magestic',
    slug: 'doce-de-leite-magestic',
    category_id: 'doce',
    price: 50.00,
    sale_price: 36.90,
    stock: 20,
    weight: '130g',
    length_cm: 10,
    width_cm: 8,
    height_cm: 8,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce Magestic',
    description: 'O prestigiado **Doce de Leite Magestic (130g)** é uma das joias mais refinadas da doçaria mineira. Conhecido pela sua textura aveludada incomparável e sabor delicado de leite fresco cozido lentamente, entrega uma experiência gourmet sofisticada em uma porção perfeita para degustação ou para acompanhar um café especial.',
    short_description: 'Doce de leite gourmet Magestic em porção de 130g, com textura aveludada incomparável e dulçor fino.',
    story: {
      title: 'A elegância da doçaria mineira em uma porção sublime.',
      text: 'O Doce de Leite Magestic representa o ápice do requinte artesanal de Minas Gerais. Cada pote é produzido com leite rigorosamente selecionado e cozimento em ponto de fita, garantindo brilho dourado e suavidade que derrete no paladar.'
    },
    details: [
      { id: genId(), icon: 'map-pin', label: 'Origem', value: 'Minas Gerais' },
      { id: genId(), icon: 'layers', label: 'Textura', value: 'Ultra aveludada e cremosa' },
      { id: genId(), icon: 'flame', label: 'Ponto', value: 'Cor dourada suave' },
      { id: genId(), icon: 'award', label: 'Peso', value: '130g gourmet' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Com queijo artesanal, café especial ou puro na colher' }
    ],
    tags: 'doce de leite magestic, doce gourmet, doce mineiro, minas gerais, sobremesa fina'
  },
  {
    name: 'Cachaça Vale da Canastra',
    slug: 'cachaca-vale-da-canastra',
    category_id: 'cachacas',
    price: 380.00,
    sale_price: 259.90,
    stock: 10,
    weight: '750ml',
    length_cm: 31,
    width_cm: 10,
    height_cm: 10,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaca vale',
    description: 'Uma das mais prestigiadas e premiadas cachaças do Brasil! A **Cachaça Vale da Canastra (750ml)** é destilada artesanalmente em alambique de cobre tradicional e envelhecida pacientemente nas serras mineiras. Possui coloração âmbar brilhante, bouquet aromático nobre com notas amendoadas, baunilha e especiarias, além de um final incrivelmente aveludado e persistente. Uma verdadeira joia para colecionadores e apreciadores da alta destilaria.',
    short_description: 'Cachaça nobre da Serra da Canastra envelhecida em alambique, com notas amendoadas e bouquet refinado.',
    story: {
      title: 'A nobreza do terroir da Serra da Canastra em cada gota.',
      text: 'Nascida aos pés da mística Serra da Canastra, onde a pureza das águas e o clima de altitude criam condições perfeitas para a maturação em madeiras nobres. A Vale da Canastra é sinônimo de excelência e tradição alambiqueira de Minas.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Serra da Canastra, MG' },
      { id: genId(), icon: 'flame', label: 'Destilação', value: 'Alambique de cobre artesanal' },
      { id: genId(), icon: 'award', label: 'Volume', value: '750ml' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Envelhecida em madeiras nobres' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Servir em taça de cristal a temperatura ambiente com queijo Canastra' }
    ],
    tags: 'cachaca vale da canastra, canastra, cachaca artesanal, cachaca premium, envelhecida'
  },
  {
    name: 'Cachaça Vale da Canastra 10 anos',
    slug: 'cachaca-vale-da-canastra-10-anos',
    category_id: 'cachacas',
    price: 520.00,
    sale_price: 399.90,
    stock: 10,
    weight: '700ml',
    length_cm: 31,
    width_cm: 10,
    height_cm: 10,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaca vale 10 anos',
    description: 'Uma raridade absoluta para os paladares mais exigentes. A **Cachaça Vale da Canastra 10 Anos (700ml)** repousou durante uma década em barris de carvalho nobre, adquirindo uma complexidade sensorial comparável aos melhores destilados do mundo. Revela lágrimas densas na taça, aromas intensos de frutos secos, mel, cacau e baunilha, com textura sedosa e final longo e memorável. Edição especial e limitada.',
    short_description: 'Reserva especial maturada por 10 anos em carvalho nobre, notas complexas de mel, cacau e frutas secas.',
    story: {
      title: 'Dez anos de silêncio e paciência recompensados em ouro líquido.',
      text: 'O tempo é o ingrediente mais precioso da Vale da Canastra 10 Anos. Durante uma década, a cachaça descansou na penumbra dos barris das montanhas mineiras, absorvendo a alma da madeira e evoluindo para um destilado ultra premium incomparável.'
    },
    details: [
      { id: genId(), icon: 'clock', label: 'Envelhecimento', value: '10 Anos em Carvalho Nobre' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Serra da Canastra, MG' },
      { id: genId(), icon: 'award', label: 'Volume', value: '700ml Edição Especial' },
      { id: genId(), icon: 'flame', label: 'Perfil', value: 'Notas de mel, cacau, baunilha e frutos secos' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Pura, como digestivo de luxo, acompanhando chocolate amargo' }
    ],
    tags: 'vale da canastra 10 anos, cachaca 10 anos, cachaca ultra premium, reserva especial, canastra'
  },
  {
    name: 'Cachaça Vale da Canastra 720ml – Filtrada no Carvão Vegetal',
    slug: 'cachaca-vale-da-canastra-carvao-vegetal',
    category_id: 'cachacas',
    price: 120.00,
    sale_price: 89.90,
    stock: 10,
    weight: '720ml',
    length_cm: 31,
    width_cm: 10,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaça Vale da Canastra 720ml – Filtrada no Carvão Vegetal',
    description: 'Pureza cristalina e suavidade extraordinária! A **Cachaça Vale da Canastra Filtrada no Carvão Vegetal (720ml)** passa por um rigoroso processo de microfiltração através de leitos de carvão vegetal ativado. Esse método nobre suaviza as notas alcoólicas mais pungentes, preservando o frescor aromático da cana-de-açúcar e proporcionando uma sensação aveludada e refrescante que desliza suavemente pelo paladar.',
    short_description: 'Cachaça cristalina microfiltrada no carvão vegetal ativado, extremamente redonda, leve e aveludada.',
    story: {
      title: 'A pureza cristalina do carvão vegetal ativado.',
      text: 'Inspirada nas técnicas mais modernas de destilação aliadas ao saber tradicional mineiro, a filtragem no carvão vegetal confere a esta cachaça uma leveza ímpar, tornando-a incrivelmente redonda e cristalina.'
    },
    details: [
      { id: genId(), icon: 'leaf', label: 'Processo', value: 'Filtrada em Carvão Vegetal Ativado' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região da Canastra, MG' },
      { id: genId(), icon: 'award', label: 'Volume', value: '720ml' },
      { id: genId(), icon: 'hand', label: 'Perfil', value: 'Cristalina, extra suave e leve' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Pura gelada, em caipirinhas gourmet ou drinks refinados' }
    ],
    tags: 'vale da canastra carvao vegetal, cachaca filtrada, cachaca suave, canastra, drink gourmet'
  },
  {
    name: 'Cachaça Vale da Canastra Original 750ml',
    slug: 'cachaca-vale-da-canastra-original',
    category_id: 'cachacas',
    price: 190.00,
    sale_price: 119.90,
    stock: 10,
    weight: '750ml',
    length_cm: 31,
    width_cm: 10,
    height_cm: 10,
    is_featured: false,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaça Vale da Canastra Original 750ml',
    description: 'A receita clássica que construiu a reputação da marca em todo o país. A **Cachaça Vale da Canastra Original (750ml)** combina o coração da destilação em alambique com descanso controlado em madeiras brasileiras tradicionais. Equilíbrio exemplar entre o frescor da garapa e as notas herbais e amadeiradas da Canastra, com final macio e calor aconchegante.',
    short_description: 'A clássica e autêntica receita da Vale da Canastra descansada em madeiras nobres, sabor equilibrado e envolvente.',
    story: {
      title: 'A clássica expressão da cachaça artesanal da Canastra.',
      text: 'Produzida segundo a receita original dos pioneiros da Serra da Canastra, esta cachaça representa a alma da hospitalidade mineira: autêntica, acolhedora e repleta de história.'
    },
    details: [
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Serra da Canastra, MG' },
      { id: genId(), icon: 'flame', label: 'Tipo', value: 'Artesanal de Alambique' },
      { id: genId(), icon: 'award', label: 'Volume', value: '750ml' },
      { id: genId(), icon: 'leaf', label: 'Perfil', value: 'Herbáceo equilibrado com notas de madeira' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Como aperitivo antes das refeições ou com petiscos mineiros' }
    ],
    tags: 'vale da canastra original, cachaca classica, canastra artesanal, destilado mineiro'
  },
  {
    name: 'Cachaça Vale da Canastra 720ml – Embalagem de Palha',
    slug: 'cachaca-vale-da-canastra-embalagem-palha',
    category_id: 'cachacas',
    price: 210.00,
    sale_price: 129.90,
    stock: 10,
    weight: '720ml',
    length_cm: 31,
    width_cm: 10,
    height_cm: 10,
    is_featured: true,
    folder_path: 'C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaça Vale da Canastra 720ml – Embalagem de Palha',
    description: 'O charme e a autenticidade da roça mineira em uma apresentação encantadora! A **Cachaça Vale da Canastra (720ml) em Embalagem de Palha Trançada à Mão** é revestida por artesãos locais com palha natural de milho, remetendo aos antigos costumes dos tropeiros e fazendeiros do sertão mineiro. Além de proteger a bebida da luz, torna a garrafa uma verdadeira peça de artesanato para presentear ou decorar seu bar.',
    short_description: 'Garrafa artesanal revestida com palha natural de milho trançada à mão, sabor autêntico e visual tropeiro rústico.',
    story: {
      title: 'A tradição tropeira na palha trançada à mão.',
      text: 'Cada garrafa é vestida artesanalmente com palha de milho selecionada por famílias de artesãos da região da Canastra. Uma homenagem viva aos tropeiros que cruzavam as montanhas de Minas levando sabor e cultura.'
    },
    details: [
      { id: genId(), icon: 'hand', label: 'Embalagem', value: 'Palha natural trançada à mão' },
      { id: genId(), icon: 'mountain', label: 'Origem', value: 'Região da Canastra, MG' },
      { id: genId(), icon: 'award', label: 'Volume', value: '720ml' },
      { id: genId(), icon: 'clock', label: 'Maturação', value: 'Descansada em madeiras típicas' },
      { id: genId(), icon: 'flame', label: 'Apresentação', value: 'Ideal para presentes nobres e coleções' },
      { id: genId(), icon: 'utensils', label: 'Sugestão', value: 'Degustar pura com tábua de queijo Canastra e torresmo crocante' }
    ],
    tags: 'cachaca na palha, vale da canastra palha, presente mineiro, artesanato, cachaca tropeira'
  }
];

async function main() {
  console.log(`Iniciando upload e cadastro de ${PRODUCTS_DATA.length} novos produtos...\n`);

  const results = [];

  for (let i = 0; i < PRODUCTS_DATA.length; i++) {
    const p = PRODUCTS_DATA[i];
    console.log(`[${i + 1}/${PRODUCTS_DATA.length}] Processando: ${p.name}`);

    let imageUrl = null;

    // Localizar imagem na pasta correspondente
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

        console.log(`  -> Enviando foto (${(fileBuffer.length / 1024).toFixed(1)} KB) para ${BUCKET}/${storagePath}...`);

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(storagePath, fileBuffer, {
            contentType: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
            upsert: true,
            cacheControl: '3600',
          });

        if (uploadError) {
          console.error(`  ⚠️ Falha no upload da foto: ${uploadError.message}`);
        } else {
          imageUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${storagePath}`;
          console.log(`  -> Foto enviada com sucesso: ${imageUrl}`);
        }
      } else {
        console.warn(`  ⚠️ Nenhuma foto encontrada na pasta: ${p.folder_path}`);
      }
    } else {
      console.warn(`  ⚠️ Pasta não encontrada: ${p.folder_path}`);
    }

    // Verificar se já existe no banco por slug ou nome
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
      console.log(`  -> Atualizando produto existente ID ${existing.id}...`);
      const { data, error } = await supabase
        .from('products')
        .update(productPayload)
        .eq('id', existing.id)
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Erro ao atualizar: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'ATUALIZADO';
      }
    } else {
      console.log(`  -> Cadastrando novo produto...`);
      const { data, error } = await supabase
        .from('products')
        .insert({
          ...productPayload,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        console.error(`  ❌ Erro ao cadastrar: ${error.message}`);
      } else {
        savedProduct = data;
        action = 'CADASTRADO';
      }
    }

    if (savedProduct) {
      console.log(`  ✅ Produto salvo com sucesso (ID ${savedProduct.id}) [${action}]\n`);
      results.push({
        id: savedProduct.id,
        name: savedProduct.name,
        category: savedProduct.category_id,
        price: `R$ ${Number(savedProduct.price).toFixed(2)}`,
        sale_price: savedProduct.sale_price ? `R$ ${Number(savedProduct.sale_price).toFixed(2)}` : '-',
        stock: savedProduct.stock,
        weight: savedProduct.weight,
        featured: savedProduct.is_featured ? 'SIM' : 'NÃO',
        status: action,
      });
    }
  }

  console.log('================================================================');
  console.log(`CADASTRO CONCLUÍDO! Total processado: ${results.length}/${PRODUCTS_DATA.length}`);
  console.log('================================================================');
  console.table(results);
}

main().catch((err) => {
  console.error('Erro fatal durante o cadastro:', err);
  process.exit(1);
});
