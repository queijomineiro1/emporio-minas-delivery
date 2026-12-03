-- ══════════════════════════════════════════════════════════════
-- Seed de TESTE do delivery (SOMENTE TESTE).
--
-- NÃO EXECUTAR neste arquivo contra o banco de dados da loja
-- original (e-commerce). Ele é só para um futuro projeto Supabase
-- separado do delivery, quando ele existir. Nada foi executado
-- em nenhum banco de dados.
--
-- Valores vistos no site https://emporiominas300.com.br/ em
-- 30/11/2026, somente leitura, sem compra. "price" é o preço
-- antigo (riscado) e "sale_price" é o preço promocional.
-- O peso do Capelavelha foi exibido no site como "600", sem unidade
-- visível: mantido exatamente como "600", sem acrescentar "g".
-- Imagem: /placeholder.svg até as fotos reais serem ligadas.
-- Estoque: valor de teste, não é o estoque real da loja.
-- Colunas usadas: só as da migração base
-- 20260308180007_ea7e5c22-f474-4031-9e86-9ea3d71b99bd.sql
-- (categories e products). Nenhuma coluna nova é criada aqui.
-- ══════════════════════════════════════════════════════════════

BEGIN;

INSERT INTO public.categories (name, slug, emoji, image_url, sort_order)
VALUES
  ('Queijos', 'queijo', '', '', 1),
  ('Doces', 'doce', '', '', 2),
  ('Charcutaria', 'carnes', '', '', 3),
  ('Cachaças', 'cachacas', '', '', 4)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products
  (name, slug, category_id, description, price, sale_price, image_url, weight, is_featured, stock)
VALUES
  -- Queijos
  ('Queijo Capelavelha Artesanal da Serra', 'queijo-capelavelha-artesanal-da-serra', 'queijo', 'Queijo Capelavelha Artesanal da Serra', 200.00, 179.90, '/placeholder.svg', '600', true, 10),
  ('Queijo Minas Artesanal Canastra', 'queijo-minas-artesanal-canastra', 'queijo', 'Queijo Minas Artesanal Canastra', 93.00, 58.00, '/placeholder.svg', '620g', true, 10),
  ('Trança Tradicional de Queijo', 'tranca-tradicional-de-queijo', 'queijo', 'Trança Tradicional de Queijo', 59.00, 38.00, '/placeholder.svg', '400g', false, 10),
  ('Queijo Artesanal de Alagoa Tradicional – Sítio Pinheirinho', 'queijo-artesanal-de-alagoa-tradicional-sitio-pinheirinho', 'queijo', 'Queijo Artesanal de Alagoa Tradicional – Sítio Pinheirinho', 130.00, 87.00, '/placeholder.svg', '550g', false, 10),
  -- Doces
  ('Fondant de Leite em Tabletes Tenére', 'fondant-de-leite-em-tabletes-tenere', 'doce', 'Fondant de Leite em Tabletes Tenére', 38.00, 25.99, '/placeholder.svg', '500g', true, 10),
  ('Doce de Leite Viçosa Tradicional', 'doce-de-leite-vicosa-tradicional', 'doce', 'Doce de Leite Viçosa Tradicional', 58.00, 39.90, '/placeholder.svg', '400g', false, 10),
  ('Cocada em Tabletes Tenére', 'cocada-em-tabletes-tenere', 'doce', 'Cocada em Tabletes Tenére', 38.00, 25.99, '/placeholder.svg', '500g', false, 10),
  -- Charcutaria (categoria "carnes" no banco, menu Charcutaria)
  ('Picanha Temperada Cozida e Defumada Sullatto', 'picanha-temperada-cozida-e-defumada-sullatto', 'carnes', 'Picanha Temperada Cozida e Defumada Sullatto', 89.90, 55.00, '/placeholder.svg', '520g', false, 10),
  ('Salame Tipo Italiano Fatiado – Vila Caipira', 'salame-tipo-italiano-fatiado-vila-caipira', 'carnes', 'Salame Tipo Italiano Fatiado – Vila Caipira', 32.00, 19.90, '/placeholder.svg', '100g', false, 10),
  ('Copa Fatiada Juliatto', 'copa-fatiada-juliatto', 'carnes', 'Copa Fatiada Juliatto', 35.00, 21.90, '/placeholder.svg', '100g', false, 10),
  -- Cachaças
  ('Cachaça Vale da Canastra 720ml – Embalagem de Palha', 'cachaca-vale-da-canastra-720ml-embalagem-de-palha', 'cachacas', 'Cachaça Vale da Canastra 720ml – Embalagem de Palha', 210.00, 129.90, '/placeholder.svg', '720ml', true, 10),
  ('Cachaça Vale da Canastra 720ml – Filtrada no Carvão Vegetal', 'cachaca-vale-da-canastra-720ml-filtrada-no-carvao-vegetal', 'cachacas', 'Cachaça Vale da Canastra 720ml – Filtrada no Carvão Vegetal', 120.00, 89.90, '/placeholder.svg', '720ml', false, 10),
  ('Cachaça Vale da Canastra Original 750ml', 'cachaca-vale-da-canastra-original-750ml', 'cachacas', 'Cachaça Vale da Canastra Original 750ml', 190.00, 119.90, '/placeholder.svg', '750ml', false, 10)
ON CONFLICT (slug) DO UPDATE SET
  price = EXCLUDED.price,
  sale_price = EXCLUDED.sale_price,
  weight = EXCLUDED.weight,
  description = EXCLUDED.description,
  is_featured = EXCLUDED.is_featured,
  stock = EXCLUDED.stock,
  updated_at = now();

COMMIT;
