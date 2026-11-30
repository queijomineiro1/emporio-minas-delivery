-- Add shipping details to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_method_id text DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_method_name text DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_carrier text DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_service_code text DEFAULT '',
  ADD COLUMN IF NOT EXISTS shipping_estimated_days integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_cep text DEFAULT '';

-- Create shipping_rules table for configurable rules
CREATE TABLE IF NOT EXISTS public.shipping_rules (
  id text PRIMARY KEY,
  rule_type text NOT NULL DEFAULT 'free_shipping_threshold',
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shipping_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shipping_rules" ON public.shipping_rules
  FOR ALL TO public
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public read active shipping_rules" ON public.shipping_rules
  FOR SELECT TO anon, authenticated
  USING (is_enabled = true);

-- Insert default shipping rules
INSERT INTO public.shipping_rules (id, rule_type, title, description, is_enabled, config, sort_order) VALUES
  ('free_above', 'free_shipping_threshold', 'Frete Grátis acima de valor', 'Oferecer frete grátis quando o subtotal atingir um valor mínimo', true, '{"min_value": 150}', 1),
  ('free_cep', 'free_shipping_cep', 'Frete Grátis por CEP/Região', 'Frete grátis para faixas de CEP específicas', false, '{"cep_ranges": []}', 2),
  ('fixed_region', 'fixed_by_region', 'Frete Fixo por Região', 'Valor fixo de frete por estado ou faixa de CEP', false, '{"regions": []}', 3),
  ('block_region', 'block_region', 'Bloquear Envio por Região', 'Impedir envio para determinados estados ou CEPs', false, '{"blocked_states": [], "blocked_cep_ranges": []}', 4),
  ('handling_days', 'handling_time', 'Prazo de Separação', 'Dias adicionais de preparação do pedido', false, '{"extra_days": 2}', 5)
ON CONFLICT (id) DO NOTHING;