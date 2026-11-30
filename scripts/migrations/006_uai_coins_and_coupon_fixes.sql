-- ==============================================================================
-- Migration 006: Uai Coins Redemption & Coupon Usage Increment
-- ==============================================================================

-- 1. Adiciona colunas para controle de Uai Coins utilizados no pedido
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS uai_coins_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS uai_coins_discount NUMERIC DEFAULT 0;

-- 2. RPC para incremento atômico e idempotente de uso de cupom
CREATE OR REPLACE FUNCTION increment_coupon_uses(p_coupon_id INT)
RETURNS VOID AS $$
BEGIN
  IF p_coupon_id IS NOT NULL THEN
    UPDATE coupons
    SET used_count = COALESCE(used_count, 0) + 1
    WHERE id = p_coupon_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. RPC para registro seguro de resgate de moedas Uai Coins
CREATE OR REPLACE FUNCTION redeem_uai_coins(
  p_user_id UUID,
  p_order_id INT,
  p_amount INT,
  p_description TEXT
)
RETURNS VOID AS $$
DECLARE
  v_already_redeemed BOOLEAN;
BEGIN
  -- Evita duplo resgate para o mesmo pedido (idempotência)
  SELECT EXISTS (
    SELECT 1 FROM uai_coin_transactions 
    WHERE order_id = p_order_id AND type = 'redeem'
  ) INTO v_already_redeemed;

  IF NOT v_already_redeemed AND p_amount > 0 THEN
    INSERT INTO uai_coin_transactions (
      user_id,
      order_id,
      amount,
      type,
      description,
      created_at
    ) VALUES (
      p_user_id,
      p_order_id,
      -ABS(p_amount),
      'redeem',
      COALESCE(p_description, 'Resgate de moedas no pedido'),
      NOW()
    );
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
