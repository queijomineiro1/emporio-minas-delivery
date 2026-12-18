# Pix online no delivery (Mercado Pago)

Preparado localmente, sem push/deploy. Credenciais já salvas no painel em
`payment_gateway_config`; nenhum token vai para o frontend.

## Ordem de deploy

1. Executar a migration `supabase/migrations/20261217220000_delivery_orders_pix.sql`
   no projeto Supabase `daoallmgzkikyzjvupij`.
2. Deploy das Edge Functions:
   - `delivery-mercadopago-create-payment` (guest, verify_jwt desligado)
   - `delivery-mercadopago-check-payment` (guest, verify_jwt desligado)
   - `mercadopago-webhook` atualizado (verify_jwt desligado, como já é)
   - conferir `mercadopago-public-config` ativa
3. Só depois publicar o frontend na `delivery-v1`.
4. Testar com Pix de valor baixo em produção somente com aprovação do
   Cristiano/Nila, ou credenciais sandbox em ambiente de testes.

## Como funciona

- Checkout guest gera código `DLV-...` com entropia e chama a função de
  criação. Retry da mesma tentativa devolve a mesma cobrança pendente.
- Servidor recalcula produtos, adicionais, cupom, taxa e total. Regras
  atuais provisórias: programada R$ 10, grátis a partir de R$ 150,
  imediata R$ 25, retirada sem taxa, mínimo R$ 20 após desconto.
- Pedido nasce em `delivery_orders` como Aguardando pagamento. Aprovado
  vira Solicitado. Webhook e verificação manual atualizam o mesmo registro.
- Cupom só consome uso na aprovação, uma única vez.
- Carrinho só limpa e sucesso só abre depois da aprovação. Pix pendente
  pode ser retomado no mesmo navegador sem nova cobrança.
- Painel de pedidos (AdminOrdersPage) lista também os pedidos Pix
  aprovados de `delivery_orders` em qualquer aparelho, mesclados com
  os do localStorage e deduplicados pelo código (o remoto prevalece).
  Só `payment_status = approved` entra, como Solicitado ou no status
  já avançado no servidor; pendente não aparece como pedido a
  preparar. Mudar o status de um pedido remoto grava em
  `delivery_orders` (RLS admin) e no localStorage quando há cópia.
  A leitura não seleciona nenhum campo `mp_*` (QR, copia e cola,
  token). Se a tabela ainda não existir ou a leitura falhar, o painel
  segue só com a lista local e avisa no rodapé.

## Limitações e riscos

- A lista remota do painel é limitada aos 200 Pix aprovados mais
  recentes. Dashboard, relatórios, clientes e KDS do painel ainda
  leem só o localStorage; só a página de pedidos mescla o remoto.
- A data do pedido remoto é a criação da cobrança (`created_at`), não
  a aprovação: Pix gerado mais de 10 minutos antes de aprovar não
  dispara o alerta de "recente" ao abrir o painel (com o painel
  aberto, ele alerta ao aparecer na lista).
- Estoque é validado na criação, mas ainda não é baixado automaticamente
  na aprovação do Pix do delivery.
- Taxas/lojas do servidor são constantes provisórias. Se a Nila mudar taxa
  ou loja no painel local, precisa sincronizar com as Edge Functions até
  essas configurações irem para o banco.
- Sem migration/funções deployadas, o frontend novo mostra erro claro e
  não confirma pedido como pago, mas não deve ser publicado antes do backend.
- Cartão online continua fora desta etapa; só Pix.
