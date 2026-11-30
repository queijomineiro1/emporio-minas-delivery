# Empório Minas Delivery, primeira versão (v1)

Esta é a cópia do e-commerce adaptada para delivery, no repositório
`queijomineiro1/emporio-minas-delivery`. O repositório original
`queijomineiro1/minas-gostinho-express` continua intacto como e-commerce
e não foi alterado por esta versão.

## O que a v1 faz

- Modo Entrega ou Retirada no local, com seletor no topo da página, no
  carrinho e no checkout do delivery. O modo fica salvo no navegador.
  Na retirada não há taxa de entrega nem campo de endereço.
- Produto com quantidade e observação do item, na página do produto e
  editável no carrinho. Os produtos, pesos e preços continuam os do
  catálogo existente. Nenhum produto, preço ou peso foi inventado.
- Carrinho com quantidade, remoção, observação por item, campo de
  cupom (reutiliza os cupons já cadastrados no Supabase), subtotal,
  taxa de entrega e total.
- Checkout do delivery em `/delivery/checkout`, sem login e sem CPF:
  nome, telefone com validação, observação do pedido, opção de enviar
  no WhatsApp, agendamento com data e hora, endereço só na entrega e
  pagamento em Dinheiro (com campo de troco), Cartão na maquininha ou
  Online.
- Confirmação em `/delivery/sucesso`: pedido com status Novo, resumo
  completo, botão para enviar o pedido no WhatsApp e botão para copiar
  o texto do pedido. Nenhum envio é feito automaticamente.
- O pedido do delivery fica salvo neste navegador (localStorage), com
  status Novo, para consulta na tela de sucesso. Ele ainda não vai
  para a tabela de pedidos do Supabase nem para o painel de pedidos
  do admin. Veja "O que a v1 não faz".
- Identidade visual mantida: vídeo do Hero, logo da vaquinha, fundo
  creme, títulos serifados e botões dourados e vermelhos. O checkout
  antigo do e-commerce (`/checkout`, com login, CPF, frete por CEP e
  Mercado Pago) não foi reescrito e continua disponível.

## Arquivos criados ou alterados

Criados:

- `src/config/delivery.ts`: todas as configurações do delivery em um
  só lugar, com os placeholders a confirmar.
- `src/contexts/DeliveryContext.tsx`: modo Entrega ou Retirada.
- `src/lib/deliveryOrder.ts`: validação de telefone e de agendamento,
  texto do pedido para o WhatsApp, link do WhatsApp e salvamento local
  do pedido.
- `src/components/DeliveryModeToggle.tsx`: seletor de modo do delivery.
- `src/pages/DeliveryCheckoutPage.tsx`: checkout do delivery.
- `src/pages/DeliverySuccessPage.tsx`: confirmação do pedido.
- `README-DELIVERY.md`: este arquivo.

Alterados, com edições mínimas:

- `src/types/index.ts`: `CartItem` ganhou `observation`.
- `src/contexts/CartContext.tsx`: `addItem` aceita observação e
  `setItemObservation` edita a observação de um item.
- `src/components/product/ProductHero.tsx`: campo de observação do item.
- `src/pages/ProductDetail.tsx`: observação vai para o carrinho e para
  o modal de confirmação.
- `src/components/AddToCartModal.tsx`: mostra a observação, quando há.
- `src/components/Header.tsx`: barra do delivery com o seletor de modo.
- `src/pages/CartPage.tsx`: seletor de modo, taxa de entrega, cupom,
  observação por item e botão Finalizar Pedido para o checkout do
  delivery.
- `src/App.tsx`: `DeliveryProvider` e as rotas `/delivery/checkout` e
  `/delivery/sucesso`.
- `index.html`: título da aba passa a ser Empório Minas Delivery.

Não alterados: `src/components/HeroSection.tsx`, o vídeo
`public/videos/video-hero2.mp4`, a logo, as funções do Mercado Pago
em `supabase/functions/` e o checkout antigo do e-commerce.

## Placeholders a confirmar com o Cristiano

Todos estão em `src/config/delivery.ts`. Nada abaixo é dado real
confirmado:

1. Horário de funcionamento do delivery. A interface mostra
   "Horário a confirmar" e não afirma que a loja está aberta ou fechada.
2. Taxa de entrega. O valor padrão é zero e a interface mostra
   "A confirmar" na entrega. O limite de frete grátis (R$ 150,00) foi
   mantido do carrinho do e-commerce e também precisa de confirmação.
3. Pedido mínimo. O padrão é zero.
4. Área de entrega e endereço de retirada. Os rótulos mostram
   "a confirmar".
5. Número do WhatsApp de pedidos. O número usado é o que já estava no
   código da página de sucesso do e-commerce. Confirmar se é o número
   que recebe os pedidos do delivery.
6. Impressora. Modelo e conexão ainda não informados. Nenhuma
   integração foi implementada. Há um TODO em
   `src/config/delivery.ts`.
7. Cashback e UaiCoin. O resgate de UaiCoin do checkout antigo depende
   de login e não foi levado para o checkout do delivery. Decidir se
   o delivery usa UaiCoin, cashback ou nenhum dos dois, e com quais
   regras.

## Mercado Pago

Nada foi conectado ou configurado na v1. O pagamento Online aparece no
checkout do delivery, mas concluir com ele está bloqueado, com aviso
na tela. A conexão com o Mercado Pago será feita com a cliente, como
combinado, e a configuração fica no banco de dados novo do delivery,
não neste repositório. As funções existentes do Mercado Pago não
foram alteradas e nenhum segredo foi colocado no código.

## O que a v1 não faz

- Não envia o pedido para o Supabase, para o painel de pedidos do
  admin, para a impressora ou para o WhatsApp de forma automática.
- Não calcula frete por CEP e não usa o Melhor Envio. O endereço da
  entrega é só texto no pedido, para a loja conferir.
- Não tem área de planos, área de API, nem código multi-loja. É só
  Empório Minas, um único delivery.
- Não faz deploy nem publica nada. Nada vai ao ar sem o OK do Cristiano.

## Como rodar

```bash
npm install
npm run dev
npm run build
```

Rotas novas: `/delivery/checkout` e `/delivery/sucesso`.
Branch da v1: `delivery-v1`, em pull request para `main`, sem merge.

## Verificação

- Conferidas as importações novas contra os arquivos existentes no
  repositório (componentes de interface, contextos, máscaras e
  configuração).
- Verificação de sintaxe dos arquivos novos e alterados com esbuild.
- O build completo (`npm run build`) e o typecheck (`tsc`) NÃO foram
  executados nesta entrega, porque a cópia local completa do
  repositório não foi montada aqui. A v1 não deve ser tratada como
  verificada em execução até o Cristiano rodar `npm run build` na
  branch `delivery-v1` ou no pull request.
