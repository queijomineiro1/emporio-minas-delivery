-- ══════════════════════════════════════════════════════════════════════
-- Migration 002: Baixa automática de estoque após pagamento aprovado
-- Corrige BLK-03 da auditoria pré-produção
-- Data: 2026-09-20
-- ══════════════════════════════════════════════════════════════════════

-- ── 1. Criar tabela de movimentações de estoque ──────────────────────
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id            BIGSERIAL PRIMARY KEY,
  product_id    INTEGER     NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id      INTEGER     REFERENCES public.orders(id) ON DELETE SET NULL,
  quantity      INTEGER     NOT NULL,                      -- positivo = entrada, negativo = saída
  type          TEXT        NOT NULL DEFAULT 'sale',       -- 'sale' | 'manual_in' | 'manual_out' | 'adjustment'
  description   TEXT        NOT NULL DEFAULT '',
  stock_before  INTEGER     NOT NULL DEFAULT 0,
  stock_after   INTEGER     NOT NULL DEFAULT 0,
  created_by    UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE  public.stock_movements IS 'Histórico de movimentações de estoque dos produtos';
COMMENT ON COLUMN public.stock_movements.quantity IS 'Quantidade movimentada. Positivo = entrada, Negativo = saída (venda)';
COMMENT ON COLUMN public.stock_movements.type     IS 'Tipo de movimentação: sale, manual_in, manual_out, adjustment';

-- Índices de performance
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON public.stock_movements (product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_order   ON public.stock_movements (order_id);

-- RLS: service_role bypassa automaticamente; admins autenticados também têm acesso
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage stock movements"
  ON public.stock_movements
  FOR ALL
  USING ( has_role(auth.uid(), 'admin'::app_role) );


-- ── 2. Função: decrement_stock_for_order ─────────────────────────────
-- Chamada via RPC pelo webhook de pagamento aprovado (service_role).
-- Executa como SECURITY DEFINER para bypassar RLS e garantir atomicidade.
-- Protegido contra double-execution via verificação de movimento existente.
-- Protegido contra estoque negativo via GREATEST(stock - qty, 0).

CREATE OR REPLACE FUNCTION public.decrement_stock_for_order(p_order_id INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item          RECORD;
  v_stock_before  INTEGER;
  v_qty_deducted  INTEGER;
  v_deducted      INTEGER := 0;
  v_skipped       INTEGER := 0;
  v_already_done  BOOLEAN;
BEGIN
  -- Idempotência: se já existe movimento de venda para este pedido, não duplicar
  SELECT EXISTS(
    SELECT 1 FROM public.stock_movements
    WHERE order_id = p_order_id AND type = 'sale'
  ) INTO v_already_done;

  IF v_already_done THEN
    RETURN jsonb_build_object(
      'success', true,
      'idempotent', true,
      'message', 'Stock already decremented for this order'
    );
  END IF;

  -- Loop nos itens do pedido
  FOR v_item IN
    SELECT oi.product_id, oi.quantity
    FROM   public.order_items oi
    WHERE  oi.order_id = p_order_id
  LOOP
    -- Bloqueia a linha do produto para evitar race conditions
    SELECT stock INTO v_stock_before
    FROM   public.products
    WHERE  id = v_item.product_id
    FOR UPDATE;

    -- Deduz sem deixar negativo
    v_qty_deducted := LEAST(v_item.quantity, v_stock_before);

    UPDATE public.products
    SET    stock = GREATEST(stock - v_item.quantity, 0),
           updated_at = now()
    WHERE  id = v_item.product_id;

    -- Registra movimentação
    INSERT INTO public.stock_movements (
      product_id, order_id, quantity,
      type, description, stock_before, stock_after
    ) VALUES (
      v_item.product_id,
      p_order_id,
      -v_qty_deducted,
      'sale',
      'Venda aprovada — Pedido #' || p_order_id,
      v_stock_before,
      GREATEST(v_stock_before - v_item.quantity, 0)
    );

    IF v_qty_deducted > 0 THEN
      v_deducted := v_deducted + 1;
    ELSE
      v_skipped  := v_skipped  + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'success',    true,
    'idempotent', false,
    'deducted',   v_deducted,
    'skipped_zero_stock', v_skipped
  );
END;
$$;

-- Permissão: apenas service_role pode chamar (webhook usa service_role_key)
REVOKE ALL    ON FUNCTION public.decrement_stock_for_order(INTEGER) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.decrement_stock_for_order(INTEGER) TO service_role;
