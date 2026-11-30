
-- ══════════════════════════════════════════════════════════════
-- Empório Queijo Mineiro — Full Schema + Seed
-- ══════════════════════════════════════════════════════════════

-- 1. ENUM for roles
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- 2. PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. USER_ROLES
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 4. has_role() SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 5. CATEGORIES
CREATE TABLE public.categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  emoji TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- 6. PRODUCTS
CREATE TABLE public.products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category_id TEXT NOT NULL REFERENCES public.categories(slug),
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(10,2),
  image_url TEXT DEFAULT '',
  weight TEXT DEFAULT '',
  sku TEXT DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  stock INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- 7. ORDERS
CREATE TABLE public.orders (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id),
  order_number TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_method TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- 8. ORDER_ITEMS
CREATE TABLE public.order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id INT REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_price NUMERIC(10,2) NOT NULL DEFAULT 0
);

ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 9. ADDRESSES
CREATE TABLE public.addresses (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Casa',
  type TEXT NOT NULL DEFAULT 'shipping',
  street TEXT NOT NULL DEFAULT '',
  number TEXT NOT NULL DEFAULT '',
  complement TEXT DEFAULT '',
  neighborhood TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT 'MG',
  zip_code TEXT NOT NULL DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- 10. COUPONS
CREATE TABLE public.coupons (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'percentage',
  value NUMERIC(10,2) NOT NULL DEFAULT 0,
  min_purchase NUMERIC(10,2) NOT NULL DEFAULT 0,
  max_uses INT NOT NULL DEFAULT 100,
  used_count INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- 11. UAI_COIN_CONFIG
CREATE TABLE public.uai_coin_config (
  id SERIAL PRIMARY KEY,
  program_name TEXT NOT NULL DEFAULT 'Uai Coin',
  conversion_rate NUMERIC(10,2) NOT NULL DEFAULT 1,
  min_redemption INT NOT NULL DEFAULT 50,
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.uai_coin_config ENABLE ROW LEVEL SECURITY;

-- 12. UAI_COIN_TRANSACTIONS
CREATE TABLE public.uai_coin_transactions (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'earn',
  amount INT NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  order_id INT REFERENCES public.orders(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.uai_coin_transactions ENABLE ROW LEVEL SECURITY;

-- ══════════════════════════════════════════════════════════════
-- TRIGGER: auto-create profile on auth.users insert
-- ══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ══════════════════════════════════════════════════════════════
-- RLS POLICIES
-- ══════════════════════════════════════════════════════════════

-- profiles
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- user_roles: only via has_role function, no direct access
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins manage roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- categories: public read, admin write
CREATE POLICY "Public can read categories" ON public.categories
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- products: public read, admin write
CREATE POLICY "Public can read products" ON public.products
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins manage products" ON public.products
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- orders: user sees own, admin sees all
CREATE POLICY "Users view own orders" ON public.orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users create own orders" ON public.orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins manage orders" ON public.orders
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- order_items
CREATE POLICY "Users view own order items" ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
  );

CREATE POLICY "Users create own order items" ON public.order_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
  );

CREATE POLICY "Admins manage order items" ON public.order_items
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- addresses
CREATE POLICY "Users manage own addresses" ON public.addresses
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Admins view addresses" ON public.addresses
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- coupons: public read active, admin write
CREATE POLICY "Public read active coupons" ON public.coupons
  FOR SELECT TO anon, authenticated USING (is_active = true);

CREATE POLICY "Admins manage coupons" ON public.coupons
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- uai_coin_config: public read, admin write
CREATE POLICY "Public read uai coin config" ON public.uai_coin_config
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "Admins manage uai coin config" ON public.uai_coin_config
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- uai_coin_transactions
CREATE POLICY "Users view own transactions" ON public.uai_coin_transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins manage transactions" ON public.uai_coin_transactions
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- ══════════════════════════════════════════════════════════════
-- SEED: Categories
-- ══════════════════════════════════════════════════════════════

INSERT INTO public.categories (name, slug, emoji, image_url, sort_order) VALUES
('Queijos', 'queijo', '🧀', 'https://images.unsplash.com/photo-1452195100486-9cc805987862?w=800&h=450&fit=crop&q=80', 0),
('Doces', 'doce', '🍬', 'https://images.unsplash.com/photo-1574085733277-851d9d856a3a?w=800&h=450&fit=crop&q=80', 1),
('Cachaças', 'cachaca', '🥃', 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=800&h=450&fit=crop&q=80', 2),
('Charcutaria', 'charcutaria', '🥩', 'https://images.unsplash.com/photo-1544025162-d76694265947?w=800&h=450&fit=crop&q=80', 3),
('Kits', 'kits', '🎁', 'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=800&h=450&fit=crop&q=80', 4),
('Mimos', 'mimos-mineiros', '💝', 'https://images.unsplash.com/photo-1586348943529-beaae6c28db9?w=800&h=450&fit=crop&q=80', 5),
('Mel', 'mel', '🍯', 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=800&h=450&fit=crop&q=80', 6),
('Manteiga', 'manteiga', '🧈', 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=800&h=450&fit=crop&q=80', 7),
('Rosquinhas', 'rosquinha', '🍩', 'https://images.unsplash.com/photo-1558303126-81e29f58b40f?w=800&h=450&fit=crop&q=80', 8),
('Zero Açúcar', 'doces-zero-acucar', '🍃', 'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=800&h=450&fit=crop&q=80', 9),
('Zero Lactose', 'zero-lactose', '🥛', 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=800&h=450&fit=crop&q=80', 10),
('Conservas', 'conservas', '🫙', 'https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?w=800&h=450&fit=crop&q=80', 11),
('Geleias', 'geleia', '🍓', 'https://images.unsplash.com/photo-1474440692451-9845bde0a525?w=800&h=450&fit=crop&q=80', 12),
('Café', 'cafe-especial', '☕', 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800&h=450&fit=crop&q=80', 13),
('Linguiças', 'linguica', '🌭', 'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?w=800&h=450&fit=crop&q=80', 14),
('Pão de Queijo', 'pao-de-queijo', '🫓', 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=800&h=450&fit=crop&q=80', 15);

-- ══════════════════════════════════════════════════════════════
-- SEED: Products
-- ══════════════════════════════════════════════════════════════

INSERT INTO public.products (name, slug, category_id, description, price, image_url, weight, is_featured, stock) VALUES
-- Queijos
('Queijo Canastra Tradicional','queijo-canastra-tradicional','queijo','Queijo artesanal da Serra da Canastra, maturado por 22 dias. Sabor intenso e marcante, com casca natural e textura firme. Produzido com leite cru de vacas criadas em pastagem natural.',49.90,'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop','500g',true,35),
('Queijo Meia Cura','queijo-meia-cura','queijo','Queijo de meia cura com textura cremosa e sabor suave. Ideal para tábuas de frios e receitas mineiras. Maturação controlada de 10 a 15 dias.',59.90,'https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=400&h=400&fit=crop','700g',true,28),
('Queijo Minas Frescal','queijo-minas-frescal','queijo','Queijo fresco e leve, perfeito para o café da manhã mineiro. Textura macia e sabor delicado. Produzido diariamente com leite fresco.',24.90,'https://images.unsplash.com/photo-1634487359989-3e90c9432133?w=400&h=400&fit=crop','400g',false,50),
('Queijo Tulha Maturado','queijo-tulha-maturado','queijo','Queijo maturado em tulha de madeira por 30 dias. Casca rústica e interior cremoso com sabor complexo e marcante.',64.90,'https://images.unsplash.com/photo-1634487359989-3e90c9432133?w=400&h=400&fit=crop&q=80','600g',false,18),
('Queijo Canastra Reserva','queijo-canastra-reserva','queijo','Edição reserva maturada por 60 dias. Sabor intenso com notas frutadas e textura quebradiça. Premiado em concursos.',89.90,'https://images.unsplash.com/photo-1452195100486-9cc805987862?w=400&h=400&fit=crop&q=80','500g',false,10),
('Queijo do Serro','queijo-do-serro','queijo','Patrimônio imaterial de Minas Gerais. Produzido na região do Serro com leite cru e pingo natural.',54.90,'https://images.unsplash.com/photo-1559561853-08451507cbe7?w=400&h=400&fit=crop&q=80','450g',false,22),
('Queijo Cabacinha','queijo-cabacinha','queijo','Queijo defumado em formato de cabaça. Textura firme e sabor defumado suave, típico do Vale do Jequitinhonha.',32.90,'https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=400&h=400&fit=crop&q=80','300g',false,30),
('Queijo Provolone Artesanal','queijo-provolone-artesanal','queijo','Provolone defumado artesanalmente em lenha de jabuticabeira. Sabor intenso e levemente picante.',46.90,'https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=400&h=400&fit=crop&q=80','400g',false,20),
-- Doces
('Doce de Leite Cremoso Artesanal','doce-de-leite-cremoso','doce','Doce de leite feito no tacho de cobre, com leite fresco da roça. Textura cremosa e sabor autêntico de Minas. Sem conservantes.',24.90,'https://images.unsplash.com/photo-1631206616829-3e625a23c816?w=400&h=400&fit=crop','400g',true,60),
('Goiabada Cascão Mineira','goiabada-cascao','doce','Goiabada cascão tradicional, feita com goiabas vermelhas selecionadas. Consistência firme, ideal para combinar com queijo Minas.',18.90,'https://images.unsplash.com/photo-1604503468506-a8da13d82571?w=400&h=400&fit=crop','350g',true,45),
('Pé de Moleque Artesanal','pe-de-moleque','doce','Pé de moleque crocante feito com amendoim torrado e rapadura. Receita da vovó mineira, sem adição de corantes.',14.90,'https://images.unsplash.com/photo-1599599810769-bcde93a92e00?w=400&h=400&fit=crop','250g',false,70),
('Doce de Leite em Tablete','doce-de-leite-tablete','doce','Tablete de doce de leite firme, cortado à mão. Perfeito para um lanche rápido com aquele gostinho de fazenda.',12.90,'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=400&fit=crop&q=80','200g',false,55),
('Cocada Artesanal','cocada-artesanal','doce','Cocada cremosa feita com coco fresco ralado e leite condensado caseiro. Receita tradicional do interior de Minas.',16.90,'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=400&h=400&fit=crop&q=80','250g',false,40),
('Ambrosia Mineira','ambrosia-mineira','doce','Ambrosia cremosa feita com ovos caipiras e leite fresco. Sobremesa clássica das festas mineiras.',22.90,'https://images.unsplash.com/photo-1579954115563-e72bf1381629?w=400&h=400&fit=crop&q=80','350g',false,30),
('Mariola de Banana','mariola-banana','doce','Doce de banana enrolado em folha de bananeira. Tradição do interior mineiro, sabor intenso e natural.',10.90,'https://images.unsplash.com/photo-1574085733277-851d9d856a3a?w=400&h=400&fit=crop&q=80','200g',false,65),
('Queijadinha Artesanal','queijadinha-artesanal','doce','Queijadinha assada com coco e queijo minas. Crocante por fora e macia por dentro, feita em forno a lenha.',19.90,'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=400&h=400&fit=crop&q=80','300g',false,35),
-- Cachaças
('Cachaça Ouro Carvalho','cachaca-ouro-carvalho','cachaca','Cachaça premium envelhecida em barril de carvalho europeu por 2 anos. Aroma amadeirado com notas de baunilha e caramelo.',89.90,'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop','700ml',true,20),
('Cachaça Prata Tradicional','cachaca-prata','cachaca','Cachaça branca destilada em alambique de cobre. Sabor puro e cristalino, perfeita para caipirinhas e drinks especiais.',45.90,'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop','700ml',false,30),
('Cachaça Envelhecida 3 Anos','cachaca-envelhecida-3-anos','cachaca','Cachaça ultra-premium com 3 anos de envelhecimento em tonéis de amburana. Sabor complexo com notas de canela e especiarias.',129.90,'https://images.unsplash.com/photo-1613145997970-db84a7975fbb?w=400&h=400&fit=crop','750ml',true,12),
('Cachaça Amburana Premium','cachaca-amburana-premium','cachaca','Envelhecida 18 meses em tonéis de amburana. Aroma floral com notas de canela e baunilha. Suave e encorpada.',74.90,'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop&q=80','700ml',false,15),
('Cachaça Jequitibá','cachaca-jequitiba','cachaca','Cachaça descansada em barril de jequitibá rosa. Coloração dourada e sabor suave com final adocicado.',62.90,'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop&q=80','700ml',false,18),
('Cachaça Bálsamo Reserva','cachaca-balsamo-reserva','cachaca','Edição limitada envelhecida em madeira bálsamo por 4 anos. Complexa, com notas de frutas secas e mel.',159.90,'https://images.unsplash.com/photo-1613145997970-db84a7975fbb?w=400&h=400&fit=crop&q=80','750ml',false,8),
('Licor de Jabuticaba','licor-jabuticaba','cachaca','Licor artesanal de jabuticaba com base de cachaça. Doce, frutado e perfeito como digestivo após as refeições.',38.90,'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop&q=80','500ml',false,25),
('Cachaça Mineira da Roça','cachaca-mineira-roca','cachaca','Cachaça artesanal de alambique, não envelhecida. Pura expressão da cana-de-açúcar mineira, fresca e cristalina.',34.90,'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop&q=80','700ml',false,35),
-- Charcutaria
('Salame Artesanal','salame-artesanal','charcutaria','Salame artesanal curado naturalmente por 45 dias. Tempero mineiro com alho, pimenta-do-reino e ervas finas.',42.90,'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400&h=400&fit=crop','300g',false,25),
('Copa Curada','copa-curada','charcutaria','Copa suína curada artesanalmente com especiarias selecionadas. Textura macia e sabor delicado, perfeita para tábuas.',54.90,'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?w=400&h=400&fit=crop','250g',true,18),
('Presunto Tipo Serrano','presunto-serrano','charcutaria','Presunto artesanal inspirado no Serrano espanhol. Curado por 6 meses com sal marinho e temperos naturais.',79.90,'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400&h=400&fit=crop','350g',false,15),
('Lombo Canadense','lombo-canadense','charcutaria','Lombo suíno defumado e fatiado fino. Textura macia e sabor levemente adocicado, ideal para sanduíches gourmet.',48.90,'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&q=80','300g',false,20),
('Pancetta Curada','pancetta-curada','charcutaria','Pancetta artesanal curada com ervas finas e pimenta-do-reino. Corte fino para tábuas e receitas especiais.',52.90,'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=400&h=400&fit=crop&q=80','250g',false,16),
('Bresaola Artesanal','bresaola-artesanal','charcutaria','Carne bovina curada ao estilo italiano, fatiada fina. Sabor delicado e elegante, perfeita com azeite e rúcula.',68.90,'https://images.unsplash.com/photo-1588168333986-5078d3ae3976?w=400&h=400&fit=crop&q=80','200g',false,12),
('Paio Defumado','paio-defumado','charcutaria','Embutido defumado de lombo suíno com temperos mineiros. Corte versátil para feijoada, pizzas e petiscos.',38.90,'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?w=400&h=400&fit=crop&q=80','350g',false,22),
('Toucinho Defumado','toucinho-defumado','charcutaria','Toucinho defumado em lenha de jabuticabeira. Sabor intenso para feijão tropeiro e receitas tradicionais mineiras.',28.90,'https://images.unsplash.com/photo-1544025162-d76694265947?w=400&h=400&fit=crop&q=80','400g',false,30),
-- Kits
('Kit Café Mineiro','kit-cafe-mineiro','kits','Kit completo para o café da manhã mineiro: pão de queijo, doce de leite, queijo minas e café especial. Embalagem para presente.',119.90,'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=400&fit=crop','1.5kg',true,20),
('Kit Queijo & Doce','kit-queijo-doce','kits','A combinação clássica: queijo Canastra com goiabada cascão. O famoso Romeu e Julieta mineiro em caixa presenteável.',89.90,'https://images.unsplash.com/photo-1452195100486-9cc805987862?w=400&h=400&fit=crop','850g',true,25),
('Kit Presente Mineirinho','kit-presente-mineirinho','kits','Kit especial com seleção de produtos mineiros: queijo, doce de leite, cachaça, mel e biscoitos. Ideal para presentear.',199.90,'https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?w=400&h=400&fit=crop','2.5kg',true,10),
-- Mimos
('Caneca Rústica Mineira','caneca-rustica','mimos-mineiros','Caneca artesanal de cerâmica com estampa exclusiva do Empório. Perfeita para o cafézinho mineiro.',39.90,'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=400&h=400&fit=crop','350g',false,40),
('Tábua de Queijo Madeira','tabua-queijo-madeira','mimos-mineiros','Tábua de madeira maciça para servir queijos e frios. Acabamento rústico com detalhes gravados a laser.',69.90,'https://images.unsplash.com/photo-1586348943529-beaae6c28db9?w=400&h=400&fit=crop','800g',true,15),
('Avental Empório','avental-emporio','mimos-mineiros','Avental de algodão cru com logo do Empório bordado. Estilo rústico para cozinhar com charme mineiro.',59.90,'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=400&fit=crop','200g',false,30),
-- Mel
('Mel Silvestre','mel-silvestre','mel','Mel puro de florada silvestre, coletado de abelhas Apis em matas nativas de Minas Gerais. Sabor rico e encorpado.',34.90,'https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=400&h=400&fit=crop','500ml',true,40),
('Mel de Laranjeira','mel-laranjeira','mel','Mel de florada de laranjeira com aroma cítrico delicado. Cristalização lenta e textura sedosa. 100% natural.',38.90,'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=400&h=400&fit=crop','500ml',false,35),
('Mel Orgânico','mel-organico','mel','Mel orgânico certificado, produzido em apiários livres de agrotóxicos. Sabor suave e puro da natureza mineira.',44.90,'https://images.unsplash.com/photo-1471943311424-646960669fbc?w=400&h=400&fit=crop','450ml',false,22),
-- Manteiga
('Manteiga de Garrafa','manteiga-de-garrafa','manteiga','Manteiga de garrafa artesanal, clarificada no fogão a lenha. Sabor amanteigado intenso, perfeita para tapioca e cuscuz.',28.90,'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=400&h=400&fit=crop','500ml',true,30),
('Manteiga Artesanal com Sal','manteiga-artesanal-sal','manteiga','Manteiga artesanal batida à mão com sal rosa do Himalaia. Textura cremosa e sabor único para pães e torradas.',22.90,'https://images.unsplash.com/photo-1588165171080-c89acfa5ee83?w=400&h=400&fit=crop','200g',false,45),
('Manteiga Zero Lactose','manteiga-zero-lactose','manteiga','Manteiga sem lactose com mesmo sabor da tradicional. Ideal para intolerantes que não abrem mão do gostinho mineiro.',26.90,'https://images.unsplash.com/photo-1620189507195-68309c04c4d0?w=400&h=400&fit=crop','200g',false,25),
-- Rosquinhas
('Rosquinha de Nata','rosquinha-de-nata','rosquinha','Rosquinha crocante de nata, assada em forno a lenha. Receita tradicional passada por gerações de doceiras mineiras.',16.90,'https://images.unsplash.com/photo-1558303126-81e29f58b40f?w=400&h=400&fit=crop','300g',true,55),
('Rosquinha de Coco','rosquinha-de-coco','rosquinha','Rosquinha amanteigada com coco ralado. Crocante por fora e macia por dentro. Perfeita para acompanhar o café.',16.90,'https://images.unsplash.com/photo-1509365390695-33aee754301f?w=400&h=400&fit=crop','300g',false,50),
('Rosquinha de Polvilho','rosquinha-de-polvilho','rosquinha','Rosquinha de polvilho sequinha e crocante, naturalmente sem glúten. Tradição mineira em cada mordida.',14.90,'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=400&h=400&fit=crop','250g',false,60),
-- Zero Açúcar
('Doce de Leite Zero','doce-de-leite-zero','doces-zero-acucar','Doce de leite sem adição de açúcar, adoçado com stevia. Mesmo sabor cremoso do tradicional, com menos calorias.',28.90,'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=400&h=400&fit=crop','350g',false,30),
('Goiabada Zero','goiabada-zero','doces-zero-acucar','Goiabada cascão zero açúcar, feita com goiabas selecionadas. Toda a tradição sem o açúcar adicionado.',22.90,'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?w=400&h=400&fit=crop','300g',false,25),
('Cocada Zero','cocada-zero','doces-zero-acucar','Cocada artesanal sem açúcar, com coco fresco ralado. Textura crocante e sabor tropical sem culpa.',19.90,'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=400&h=400&fit=crop','200g',false,35),
-- Zero Lactose
('Queijo Zero Lactose','queijo-zero-lactose','zero-lactose','Queijo artesanal sem lactose com sabor autêntico. Processo enzimático que remove a lactose sem alterar o sabor.',34.90,'https://images.unsplash.com/photo-1589881133825-bbb3b9471b1b?w=400&h=400&fit=crop','400g',false,20),
('Doce Zero Lactose','doce-zero-lactose','zero-lactose','Doce de leite sem lactose, mesmo sabor cremoso. Feito com leite deslactosado de fazendas mineiras.',26.90,'https://images.unsplash.com/photo-1579954115563-e72bf1381629?w=400&h=400&fit=crop','350g',false,28),
('Manteiga Zero Lactose Cat','manteiga-zero-lactose-cat','zero-lactose','Manteiga artesanal zero lactose. Cremosa e saborosa como a tradicional, perfeita para intolerantes.',24.90,'https://images.unsplash.com/photo-1595529862037-0963ea780a7d?w=400&h=400&fit=crop','200g',false,22),
-- Conservas
('Pimenta Artesanal','pimenta-artesanal','conservas','Conserva de pimenta biquinho e dedo-de-moça em azeite. Ardência moderada com toque defumado. Receita da fazenda.',19.90,'https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?w=400&h=400&fit=crop','280g',true,40),
('Jiló em Conserva','jilo-conserva','conservas','Jiló curtido em vinagre e especiarias mineiras. Aperitivo clássico do interior, perfeito com cachaça.',16.90,'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400&h=400&fit=crop','300g',false,35),
('Quiabo Temperado','quiabo-temperado','conservas','Quiabo em conserva com tempero especial da casa. Crocante e saboroso, ótimo acompanhamento para carnes.',17.90,'https://images.unsplash.com/photo-1425543103986-22abb7d7e8d2?w=400&h=400&fit=crop','300g',false,30),
-- Geleias
('Geleia de Morango','geleia-morango','geleia','Geleia artesanal de morango com pedaços de fruta. Feita em tacho de cobre com morangos frescos de Minas.',22.90,'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&h=400&fit=crop','300g',true,38),
('Geleia de Amora','geleia-amora','geleia','Geleia de amora silvestre colhida nas montanhas mineiras. Sabor intenso e cor vibrante, rica em antioxidantes.',24.90,'https://images.unsplash.com/photo-1474722883778-792e7990302f?w=400&h=400&fit=crop','300g',false,30),
('Geleia de Frutas Vermelhas','geleia-frutas-vermelhas','geleia','Mix de morango, amora e framboesa em geleia premium. Textura aveludada, ideal para torradas e sobremesas.',26.90,'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=400&fit=crop','300g',false,25),
-- Café
('Café Especial 100% Arábica','cafe-100-arabica','cafe-especial','Grãos selecionados de café arábica da região do Cerrado Mineiro. Torra média, notas de chocolate e caramelo. Pontuação 85+.',39.90,'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop','250g',true,50),
('Café Gourmet Torrado','cafe-gourmet-torrado','cafe-especial','Café gourmet com torra escura artesanal. Corpo intenso com notas de nozes e cacau. Grãos do Sul de Minas.',44.90,'https://images.unsplash.com/photo-1611564494260-6f21b80af7ea?w=400&h=400&fit=crop','500g',false,35),
('Café Moído na Hora','cafe-moido-na-hora','cafe-especial','Café moído sob demanda para máximo frescor. Blend exclusivo do Empório com grãos de micro-lotes mineiros.',34.90,'https://images.unsplash.com/photo-1514432324607-a09d9b4aefda?w=400&h=400&fit=crop','250g',false,40),
-- Linguiças
('Linguiça Artesanal','linguica-artesanal','linguica','Linguiça de porco artesanal temperada com alho, cominho e pimenta calabresa. Ideal para churrasco mineiro.',32.90,'https://images.unsplash.com/photo-1622944925913-f6ab07e47743?w=400&h=400&fit=crop','500g',true,30),
('Linguiça Defumada','linguica-defumada','linguica','Linguiça defumada em lenha de goiabeira. Sabor intenso e defumado natural. Perfeita para feijoada e tropeiro.',36.90,'https://images.unsplash.com/photo-1606851094655-b4e4bb411e73?w=400&h=400&fit=crop','500g',false,25),
('Linguiça Apimentada','linguica-apimentada','linguica','Linguiça artesanal com pimenta dedo-de-moça e biquinho. Ardência equilibrada para os amantes de pimenta.',34.90,'https://images.unsplash.com/photo-1594221708779-94832f4320d1?w=400&h=400&fit=crop','500g',false,28),
('Linguiça de Pernil','linguica-pernil','linguica','Linguiça fina de pernil suíno com tempero suave. Ideal para grelhados rápidos e café da manhã reforçado.',28.90,'https://images.unsplash.com/photo-1622944925913-f6ab07e47743?w=400&h=400&fit=crop&q=80','500g',false,35),
('Linguiça Toscana','linguica-toscana','linguica','Linguiça toscana artesanal com ervas frescas e alho. Suculenta e perfeita para churrasco.',34.90,'https://images.unsplash.com/photo-1606851094655-b4e4bb411e73?w=400&h=400&fit=crop&q=80','500g',false,28),
('Linguiça de Frango com Ervas','linguica-frango-ervas','linguica','Linguiça leve de frango com ervas finas e queijo minas. Opção saudável sem perder o sabor artesanal.',26.90,'https://images.unsplash.com/photo-1594221708779-94832f4320d1?w=400&h=400&fit=crop&q=80','500g',false,32),
('Linguiça Calabresa Artesanal','linguica-calabresa-artesanal','linguica','Calabresa curada artesanalmente com pimenta calabresa legítima. Sabor marcante e defumado natural.',32.90,'https://images.unsplash.com/photo-1622944925913-f6ab07e47743?w=400&h=400&fit=crop&q=80','500g',false,25),
('Linguiça Cuiabana','linguica-cuiabana','linguica','Linguiça grossa tipo cuiabana com pedaços de carne visíveis. Rústica e suculenta, ideal para grelhar.',36.90,'https://images.unsplash.com/photo-1606851094655-b4e4bb411e73?w=400&h=400&fit=crop&q=80','600g',false,20),
-- Pão de Queijo
('Pão de Queijo Congelado','pao-de-queijo-congelado','pao-de-queijo','Pão de queijo tradicional congelado, pronto para assar. Receita com polvilho azedo e queijo Canastra. Rende 30 unidades.',29.90,'https://images.unsplash.com/photo-1598142982901-df6cec783caa?w=400&h=400&fit=crop','1kg',true,45),
('Pão de Queijo Tradicional','pao-de-queijo-tradicional','pao-de-queijo','Pão de queijo assado na hora, embalado ainda quentinho. Crocante por fora e macio por dentro. 12 unidades.',19.90,'https://images.unsplash.com/photo-1605648916361-9bc12ad6a569?w=400&h=400&fit=crop','400g',true,60),
('Pão de Queijo Recheado','pao-de-queijo-recheado','pao-de-queijo','Pão de queijo grande recheado com requeijão cremoso. Tamanho família, perfeito para lanches e festas. 8 unidades.',34.90,'https://images.unsplash.com/photo-1619221882220-947b3d3c8861?w=400&h=400&fit=crop','600g',false,20);

-- ══════════════════════════════════════════════════════════════
-- SEED: Coupons
-- ══════════════════════════════════════════════════════════════

INSERT INTO public.coupons (code, type, value, min_purchase, max_uses, used_count, expires_at, is_active) VALUES
('BEMVINDO10', 'percentage', 10, 50, 100, 34, '2026-06-30', true),
('FRETE20', 'fixed', 20, 100, 50, 12, '2026-04-30', true),
('MINAS15', 'percentage', 15, 80, 200, 89, '2026-12-31', true),
('QUEIJO5', 'fixed', 5, 30, 500, 500, '2026-01-31', false);

-- ══════════════════════════════════════════════════════════════
-- SEED: Uai Coin Config
-- ══════════════════════════════════════════════════════════════

INSERT INTO public.uai_coin_config (program_name, conversion_rate, min_redemption, description, is_active) VALUES
('Uai Coin', 1, 50, 'Você ganha pontos em cada compra! A cada R$1 gasto você ganha 1 Uai Coin. Troque seus pontos por descontos exclusivos.', true);
