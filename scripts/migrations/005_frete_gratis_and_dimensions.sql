-- ══════════════════════════════════════════════════════════════════════
-- Migration 005: Habilitar método 'frete_gratis' e corrigir dimensões dos produtos
-- Corrige ISS-05 e ISS-04 da auditoria pré-produção
-- Data: 2026-09-20
-- ══════════════════════════════════════════════════════════════════════

-- ── ISS-05: Habilitar o método Frete Grátis ──────────────────────────
-- A regra free_shipping_threshold já existe (min_value: 150) e está habilitada.
-- Só precisava habilitar o método para ele aparecer no checkout.
UPDATE public.shipping_methods
SET    is_enabled = true,
       updated_at = now()
WHERE  id = 'frete_gratis';

-- ── ISS-04: Corrigir dimensões físicas dos produtos ──────────────────
-- Queijos Canastra inteiros (~1kg): cilíndrico ~Ø20cm, altura 6-8cm
-- Queijo meia-cura / meia-peça (~500g): Ø12-14cm, altura 5cm
-- Embalagem com proteção: +2cm em cada dimensão
-- Peso em gramas (coluna "weight")

-- Produto 75 — ~500g (Zero Lactose meia peça)
UPDATE public.products
SET    weight     = 600,   -- peso com embalagem (g)
       length_cm  = 16,    -- comprimento da caixa
       width_cm   = 16,    -- largura da caixa
       height_cm  = 8,     -- altura com embalagem
       updated_at = now()
WHERE  id = 75;

-- Produto 76 — ~1kg (inteiro Zero Lactose)
UPDATE public.products
SET    weight     = 1200,
       length_cm  = 22,
       width_cm   = 22,
       height_cm  = 9,
       updated_at = now()
WHERE  id = 76;

-- Produto 77 — ~1.1kg (J.C Artesanal inteiro)
UPDATE public.products
SET    weight     = 1300,
       length_cm  = 22,
       width_cm   = 22,
       height_cm  = 9,
       updated_at = now()
WHERE  id = 77;

-- Produto 79 — ~1kg (Johne Artesanal inteiro)
UPDATE public.products
SET    weight     = 1200,
       length_cm  = 22,
       width_cm   = 22,
       height_cm  = 9,
       updated_at = now()
WHERE  id = 79;

-- Produto 80 — ~1kg (Moldura de Minas inteiro)
UPDATE public.products
SET    weight     = 1200,
       length_cm  = 22,
       width_cm   = 22,
       height_cm  = 9,
       updated_at = now()
WHERE  id = 80;
-- Produto 78 já tem dimensões corretas (20×20×6)
