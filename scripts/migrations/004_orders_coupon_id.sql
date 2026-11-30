-- ══════════════════════════════════════════════════════════════════════
-- Migration 004: Adicionar coupon_id na tabela orders
-- Permite que a Edge Function revalide o desconto do cupom no servidor
-- Data: 2026-09-20
-- ══════════════════════════════════════════════════════════════════════

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS coupon_id INTEGER REFERENCES public.coupons(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.orders.coupon_id IS 'Referência ao cupom aplicado no pedido (para revalidação server-side)';
