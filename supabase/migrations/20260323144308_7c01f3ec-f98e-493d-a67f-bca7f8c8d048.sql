-- Gateway configuration table (stores credentials securely with admin-only RLS)
CREATE TABLE public.payment_gateway_config (
  id text PRIMARY KEY DEFAULT 'mercado_pago',
  public_key text NOT NULL DEFAULT '',
  access_token text NOT NULL DEFAULT '',
  environment text NOT NULL DEFAULT 'sandbox',
  webhook_enabled boolean NOT NULL DEFAULT false,
  is_configured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_gateway_config ENABLE ROW LEVEL SECURITY;

-- Only admins can read/write gateway config
CREATE POLICY "Admins manage gateway config" ON public.payment_gateway_config
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'::app_role));

-- Seed default row
INSERT INTO public.payment_gateway_config (id) VALUES ('mercado_pago');

-- Transactions table for payment tracking
CREATE TABLE public.payment_transactions (
  id serial PRIMARY KEY,
  order_id integer REFERENCES orders(id),
  external_id text NOT NULL DEFAULT '',
  gateway text NOT NULL DEFAULT 'mercado_pago',
  method text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  amount numeric NOT NULL DEFAULT 0,
  raw_response jsonb DEFAULT '{}',
  pix_qr_code text DEFAULT '',
  pix_qr_code_base64 text DEFAULT '',
  pix_copy_paste text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage transactions" ON public.payment_transactions
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own transactions" ON public.payment_transactions
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM orders WHERE orders.id = payment_transactions.order_id AND orders.user_id = auth.uid()));