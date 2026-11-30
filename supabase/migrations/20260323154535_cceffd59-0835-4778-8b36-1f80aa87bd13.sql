-- Shipping methods table
CREATE TABLE public.shipping_methods (
  id text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  gateway text NOT NULL DEFAULT 'melhor_envio',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shipping_methods" ON public.shipping_methods
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Public read active shipping_methods" ON public.shipping_methods
  FOR SELECT TO anon, authenticated USING (is_enabled = true);

-- Insert default methods
INSERT INTO public.shipping_methods (id, title, description, icon, is_enabled, sort_order, gateway) VALUES
  ('pac', 'PAC', 'Entrega econômica pelos Correios', 'Package', false, 1, 'melhor_envio'),
  ('sedex', 'SEDEX', 'Entrega expressa pelos Correios', 'Zap', false, 2, 'melhor_envio'),
  ('jadlog', 'Jadlog', 'Entrega via transportadora Jadlog', 'Truck', false, 3, 'melhor_envio'),
  ('retirada', 'Retirada na Loja', 'Retire seu pedido em nosso endereço', 'MapPin', true, 4, 'manual'),
  ('frete_fixo', 'Frete Fixo', 'Frete com valor fixo para todo o Brasil', 'DollarSign', false, 5, 'manual'),
  ('frete_gratis', 'Frete Grátis', 'Frete grátis para compras acima do valor mínimo', 'Gift', false, 6, 'manual');

-- Shipping gateway config (Melhor Envio)
CREATE TABLE public.shipping_gateway_config (
  id text PRIMARY KEY DEFAULT 'melhor_envio',
  client_id text NOT NULL DEFAULT '',
  client_secret text NOT NULL DEFAULT '',
  access_token text NOT NULL DEFAULT '',
  refresh_token text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'sandbox',
  origin_zip_code text NOT NULL DEFAULT '',
  sender_name text NOT NULL DEFAULT '',
  sender_phone text NOT NULL DEFAULT '',
  is_configured boolean NOT NULL DEFAULT false,
  webhook_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.shipping_gateway_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage shipping_gateway_config" ON public.shipping_gateway_config
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'));

INSERT INTO public.shipping_gateway_config (id) VALUES ('melhor_envio');