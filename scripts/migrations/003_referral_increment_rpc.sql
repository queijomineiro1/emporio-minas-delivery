-- ══════════════════════════════════════════════════════════════════════
-- Migration 003: RPC increment_referral_uses_by_code
-- Corrige ISS-06: fallback do webhook tentava atribuir UUID a coluna integer
-- Data: 2026-09-20
-- ══════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.increment_referral_uses_by_code(p_code TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.referral_codes
  SET uses = uses + 1
  WHERE code = p_code;
END;
$$;

-- Apenas service_role pode chamar (webhook usa service_role_key)
REVOKE ALL    ON FUNCTION public.increment_referral_uses_by_code(TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.increment_referral_uses_by_code(TEXT) TO service_role;
