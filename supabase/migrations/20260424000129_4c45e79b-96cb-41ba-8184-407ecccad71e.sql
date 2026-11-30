-- Email templates table
CREATE TABLE public.email_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage email_templates"
ON public.email_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Reusable updated_at trigger function (idempotent)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_email_templates_updated_at
BEFORE UPDATE ON public.email_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Seed initial templates
INSERT INTO public.email_templates (type, name, description, subject, content, active) VALUES
('welcome', 'Boas-vindas', 'Enviado após o cadastro do cliente', 'Bem-vindo ao Empório Queijo Mineiro! 🧀', E'Olá {{nome}},\n\nÉ um prazer ter você conosco! Explore nossos queijos artesanais direto das montanhas de Minas Gerais.\n\nUm abraço,\nEquipe Empório Queijo Mineiro', true),
('order_confirmed', 'Confirmação de pedido', 'Confirma o recebimento do pedido', 'Pedido #{{pedido_id}} confirmado ✅', E'Olá {{nome}},\n\nRecebemos seu pedido #{{pedido_id}} no valor de R$ {{total}}. Em breve enviaremos as atualizações.\n\nObrigado pela preferência!', true),
('payment_approved', 'Pagamento aprovado', 'Avisa que o pagamento foi confirmado', 'Pagamento aprovado — Pedido #{{pedido_id}} 💚', E'Olá {{nome}},\n\nSeu pagamento foi aprovado! Já estamos preparando seu pedido com carinho.\n\nEquipe Empório Queijo Mineiro', true),
('payment_failed', 'Pagamento recusado', 'Avisa que o pagamento não foi aprovado', 'Não conseguimos processar seu pagamento', E'Olá {{nome}},\n\nInfelizmente o pagamento do pedido #{{pedido_id}} não foi aprovado. Você pode tentar novamente acessando sua conta.', true),
('order_shipped', 'Pedido enviado', 'Notifica o envio do pedido', 'Seu pedido está a caminho! 🚚', E'Olá {{nome}},\n\nSeu pedido #{{pedido_id}} foi despachado.\n\nAcompanhe a entrega: {{link_rastreamento}}', true),
('order_delivered', 'Pedido entregue', 'Confirma a entrega do pedido', 'Pedido entregue! Esperamos que aproveite 🧀', E'Olá {{nome}},\n\nSeu pedido #{{pedido_id}} foi entregue. Conte para a gente o que achou!', true),
('password_reset', 'Recuperação de senha', 'Link para redefinir a senha', 'Redefinição de senha', E'Olá {{nome}},\n\nClique no link abaixo para redefinir sua senha:\n{{link_rastreamento}}\n\nSe você não solicitou, ignore este email.', true),
('abandoned_cart', 'Carrinho abandonado', 'Lembra o cliente do carrinho não finalizado', 'Você esqueceu algo delicioso no carrinho 🛒', E'Olá {{nome}},\n\nNotamos que você deixou alguns produtos no carrinho. Que tal finalizar sua compra?\n{{link_rastreamento}}', false),
('order_cancelled', 'Pedido cancelado', 'Confirma o cancelamento do pedido', 'Pedido #{{pedido_id}} cancelado', E'Olá {{nome}},\n\nConfirmamos o cancelamento do seu pedido #{{pedido_id}}. Se foi um engano, entre em contato conosco.', true),
('refund_processed', 'Reembolso realizado', 'Confirma o reembolso ao cliente', 'Reembolso realizado 💸', E'Olá {{nome}},\n\nO reembolso do pedido #{{pedido_id}} no valor de R$ {{total}} foi processado e em breve aparecerá em sua fatura.', true);
