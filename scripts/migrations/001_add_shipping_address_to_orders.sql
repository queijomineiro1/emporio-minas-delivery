-- Migration 001: Adicionar campos de endereço de entrega à tabela orders
-- Corrige o BLK-01 da auditoria pré-produção: Perda do Endereço de Entrega no Checkout
-- Data: 2026-09-20

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_street       TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_number       TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_complement   TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_neighborhood TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_city         TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_state        TEXT NOT NULL DEFAULT '';

-- Comentário descritivo nas colunas
COMMENT ON COLUMN public.orders.shipping_street       IS 'Logradouro/Rua do endereço de entrega';
COMMENT ON COLUMN public.orders.shipping_number       IS 'Número do endereço de entrega';
COMMENT ON COLUMN public.orders.shipping_complement   IS 'Complemento do endereço (apto, bloco, etc.)';
COMMENT ON COLUMN public.orders.shipping_neighborhood IS 'Bairro do endereço de entrega';
COMMENT ON COLUMN public.orders.shipping_city         IS 'Cidade do endereço de entrega';
COMMENT ON COLUMN public.orders.shipping_state        IS 'UF (estado) do endereço de entrega';
