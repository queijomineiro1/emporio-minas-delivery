-- Payment methods configuration table
CREATE TABLE public.payment_methods (
  id text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  gateway text NOT NULL DEFAULT 'mercado_pago',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

-- Admins full access
CREATE POLICY "Admins manage payment_methods" ON public.payment_methods
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'::app_role));

-- Public read for checkout
CREATE POLICY "Public read active payment_methods" ON public.payment_methods
  FOR SELECT TO anon, authenticated USING (is_enabled = true);

-- Seed initial methods
INSERT INTO public.payment_methods (id, title, description, icon, sort_order) VALUES
  ('pix', 'Pix', 'Pague com Pix e receba a confirmação rapidamente', 'qr-code', 1),
  ('credit_card', 'Cartão de Crédito', 'Parcele sua compra com segurança', 'credit-card', 2),
  ('debit_card', 'Cartão de Débito', 'Débito online processado pelo Mercado Pago', 'banknote', 3),
  ('boleto', 'Boleto Bancário', 'Pagamento por boleto bancário — compensação em até 3 dias úteis', 'receipt', 4);