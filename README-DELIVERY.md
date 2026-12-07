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
  nome, telefone com validação, e-mail opcional, observação do pedido,
  opção de enviar no WhatsApp, agendamento com data e hora, endereço só
  na entrega e pagamento em Dinheiro (com campo de troco), Cartão na
  maquininha ou Online.
- Confirmação em `/delivery/sucesso`: pedido com status Solicitado, resumo
  completo, botão para enviar o pedido no WhatsApp e botão para copiar
  o texto do pedido. Nenhum envio é feito automaticamente.
- O pedido do delivery fica salvo neste navegador (localStorage), com
  status Solicitado, para consulta na tela de sucesso. Ele ainda não vai
  para a tabela de pedidos do Supabase nem para o painel de pedidos
  do admin. Veja "O que a v1 não faz".
- Identidade visual mantida: vídeo do Hero, logo da vaquinha, fundo
  creme, títulos serifados e botões dourados e vermelhos. O checkout
  antigo do e-commerce (`/checkout`, com login, CPF, frete por CEP e
  Mercado Pago) não foi reescrito e continua disponível.

## Produtos de teste (SOMENTE TESTE)

13 produtos vistos no site https://emporiominas300.com.br/ em
30/11/2026, somente leitura, sem compra, com os preços e pesos
exibidos no site naquela data. Eles ficam em
`src/data/deliveryTestProducts.ts`, marcados como TESTE, e só
aparecem quando a consulta de produtos ao Supabase retorna erro ou
retorna vazia (fallback em `src/services/productsService.ts`). Se o
Supabase tiver produtos, os produtos do Supabase são usados. Nada
foi inserido no banco de dados, que continua sendo o banco
compartilhado com o e-commerce original. As fotos são
`/placeholder.svg` até as fotos reais serem ligadas, e o estoque é
um valor de teste.

- Queijos: Queijo Capelavelha Artesanal da Serra (peso "600", sem
  unidade visível no site, R$ 200,00 por R$ 179,90), Queijo Minas
  Artesanal Canastra (620g, R$ 93,00 por R$ 58,00), Trança
  Tradicional de Queijo (400g, R$ 59,00 por R$ 38,00) e Queijo
  Artesanal de Alagoa Tradicional – Sítio Pinheirinho (550g,
  R$ 130,00 por R$ 87,00).
- Doces: Fondant de Leite em Tabletes Tenére (500g, R$ 38,00 por
  R$ 25,99), Doce de Leite Viçosa Tradicional (400g, R$ 58,00 por
  R$ 39,90) e Cocada em Tabletes Tenére (500g, R$ 38,00 por
  R$ 25,99).
- Charcutaria: Picanha Temperada Cozida e Defumada Sullatto (520g,
  R$ 89,90 por R$ 55,00), Salame Tipo Italiano Fatiado – Vila
  Caipira (100g, R$ 32,00 por R$ 19,90) e Copa Fatiada Juliatto
  (100g, R$ 35,00 por R$ 21,90).
- Cachaças: Cachaça Vale da Canastra 720ml – Embalagem de Palha
  (720ml, R$ 210,00 por R$ 129,90), Cachaça Vale da Canastra 720ml
  – Filtrada no Carvão Vegetal (720ml, R$ 120,00 por R$ 89,90) e
  Cachaça Vale da Canastra Original 750ml (750ml, R$ 190,00 por
  R$ 119,90).

`supabase/seed-delivery-test-products.sql` tem os mesmos 13 produtos
em INSERTs, só para um futuro projeto Supabase separado do delivery.
NÃO EXECUTAR contra o banco da loja original. O arquivo não foi
executado em nenhum banco de dados.

## Configurações de teste aplicadas (30/11/2026)

Valores pedidos pelo Cristiano só para os testes, em
`src/config/delivery.ts`:

- Horário: "Aberto 24 horas". Nenhum horário foi encontrado no site.
- Taxa de entrega: R$ 10,00 (valor FICTÍCIO DE TESTE, um pouco
  acima para a loja não sair perdendo). A partir de R$ 150,00 de subtotal a
  entrega fica grátis, regra já usada no carrinho do e-commerce e
  mantida aqui. Na retirada não há taxa.
- Pedido mínimo: R$ 20,00. Verificado no checkout do delivery e
  avisado no carrinho, que desabilita o botão Finalizar Pedido
  abaixo do mínimo.
- Área de entrega: "Brasília inteiro".
- Endereço de retirada: "SQSW 300, Projeção 01, Setor Sudoeste,
  Brasília, DF, CEP 70673-020", valor informado pelo Cristiano em
  30/11/2026. Ele é o padrão em `src/config/delivery.ts` e pode ser
  alterado no painel do admin, sem editar código. Veja
  "Configurações editáveis no painel" abaixo.
- WhatsApp de pedidos: número pessoal do Cristiano, só para os
  testes. Ele não é o número da loja e precisa ser substituído
  pelo número da loja antes de ir ao ar. O número completo está
  só em `src/config/delivery.ts`, com comentário de teste, e não é
  divulgado como número da loja neste README.
- Impressora: segue sem integração. Só o TODO em
  `src/config/delivery.ts`.

## Configurações editáveis no painel

As configurações do delivery (endereço de retirada, CEP, cidade e
estado, horário, taxa de entrega, frete grátis acima de, pedido
mínimo, área de entrega e número do WhatsApp de pedidos) são
editáveis no painel do admin, em
`/painel/admin/definicoes` (menu Definições, com as abas Geral,
Endereço, Opções de Entrega, Horário de Funcionamento, Redes
Sociais e Formas de Pagamento). A rota antiga
`/painel/admin/entregas/delivery` redireciona para cá. A página salva no navegador, na
chave de localStorage `emporio-delivery-settings`, e as telas da
loja passam a usar os valores salvos na hora, sem editar código.
O botão "Restaurar padrões de teste" volta aos padrões de
`src/config/delivery.ts`. Nada é salvo no Supabase ainda: ao
limpar os dados do navegador, as configurações voltam aos padrões.

## Prévia no GitHub Pages (ainda não habilitada)

`.github/workflows/pages.yml` faz o build do Vite (Node 20,
`npm ci --legacy-peer-deps` e `npm run build`) e publica a pasta
`dist` no GitHub Pages, somente em push na branch `delivery-v1`.
O Pages ainda NÃO foi habilitado nas configurações do repositório
e nenhum link de prévia existe ainda: o link será habilitado
depois, em outra etapa. O domínio final fica com o Cristiano no
Antigravity. O workflow de FTP da Hostinger (`deploy.yml`) não
foi alterado.

## Arquivos criados ou alterados

Criados (v1 + testes):

- `src/config/delivery.ts`: todas as configurações do delivery em um
  só lugar, com os padrões de teste pedidos pelo Cristiano e o
  endereço de retirada informado por ele em 30/11/2026. Inclui
  carregar, salvar, validar e restaurar as configurações salvas
  no painel do admin (chave `emporio-delivery-settings`).
- `src/pages/admin/AdminDeliverySettingsPage.tsx`: página de
  Definições no painel do admin, rota
  `/painel/admin/definicoes`, com os campos editáveis e
  validação de CEP, taxa e pedido mínimo.
- `src/data/deliveryTestProducts.ts`: catálogo de teste com os 13
  produtos do site, usado só como fallback quando o Supabase
  retorna erro ou vazio.
- `supabase/seed-delivery-test-products.sql`: INSERTs dos mesmos
  13 produtos, só para um futuro Supabase separado do delivery.
  Não executar contra o banco da loja original.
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
  observação por item, aviso de pedido mínimo com o botão
  desabilitado abaixo do mínimo e botão Finalizar Pedido para o
  checkout do delivery.
- `src/pages/DeliveryCheckoutPage.tsx`: frase desatualizada sobre a
  taxa removida. O restante do checkout não mudou.
- `src/services/productsService.ts`: fallback de teste para o
  catálogo local quando o Supabase retorna erro ou vazio. Com
  produtos no Supabase, nada muda.
- `src/App.tsx`: `DeliveryProvider` e as rotas `/delivery/checkout` e
  `/delivery/sucesso`.
- `index.html`: título da aba passa a ser Empório Minas Delivery.

Não alterados: `src/components/HeroSection.tsx`, o vídeo
`public/videos/video-hero2.mp4`, a logo, as funções do Mercado Pago
em `supabase/functions/` e o checkout antigo do e-commerce.

## Pendências a confirmar com o Cristiano

1. Retirada em 3 lojas (desde 03/12/2026): Sudoeste SQSW 105,
   Sudoeste SQSW 300 (Projeção 01, Setor Sudoeste, Brasília, DF,
   CEP 70673-020) e Asa Norte CLN 115 (Bloco D, Loja 60). A
   escolha é do cliente, na vitrine, no carrinho e no checkout; a
   loja vai para o pedido e para o texto do WhatsApp. Editáveis em
   `/painel/admin/definicoes` (aba Lojas).
2. Número do WhatsApp da loja, para substituir o número de teste
   em `src/config/delivery.ts` antes de ir ao ar. O número que
   recebe o delivery é o da proprietária (ela mesma atende); qual
   número é esse ainda não foi passado.
3. Impressora. Modelo e conexão ainda não informados. Nenhuma
   integração foi implementada. Há um TODO em
   `src/config/delivery.ts`.
4. Cashback e UaiCoin. O resgate de UaiCoin do checkout antigo depende
   de login e não foi levado para o checkout do delivery. Decidir se
   o delivery usa UaiCoin, cashback ou nenhum dos dois, e com quais
   regras.
5. Confirmar se os valores de teste (24 horas, taxa promocional de
   R$ 10,00, pedido mínimo de R$ 20,00 e área "Brasília inteiro")
   valem também para ir ao ar, ou se mudam. As duas taxas são
   FICTÍCIAS DE TESTE (programada R$ 10,00, imediata R$ 25,00) e
   precisam ser confirmadas com a cliente, assim como o horário de
   corte do lote (12h) e o texto do aviso vermelho.
6. WhatsApp da loja SQSW 105 CONFIRMADO como (61) 99136-3395 em
   04/12/2026: na arte estava com 8 dígitos ((61) 9136-3395), e a
   descrição do cadastro da CLN 115 lista "61991363395". Os
   CEPs das lojas SQSW 105 e CLN 115 também não foram informados.
7. Horários das lojas CONFIGURADOS em 04/12/2026 (ver seção
   "Horários das lojas (04/12/2026)" no fim do arquivo), com duas
   divergências a confirmar com a cliente. O horário GLOBAL do
   delivery continua 24 horas (valor de teste, em Definições >
   Horário): horário de loja e horário de delivery são coisas
   diferentes, e o que vale para o delivery ir ao ar ainda é
   decisão pendente para a Nila.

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
- Pedidos continuam só no navegador (localStorage), com status Solicitado,
  e o pagamento Online continua bloqueado, com aviso na tela.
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

## Prévia no GitHub Pages (subcaminho)

A prévia é servida em `https://queijomineiro1.github.io/emporio-minas-delivery/`,
ou seja, num subcaminho, e não na raiz do domínio. Por isso o build da
prévia PRECISA usar a flag de base:

```bash
npm run build -- --base=/emporio-minas-delivery/
```

O deploy no domínio correto, na raiz, DEVE usar o build normal, sem
essa flag:

```bash
npm run build
```

O código já usa `import.meta.env.BASE_URL` no roteador (`basename` do
`BrowserRouter`) e nos caminhos de arquivos públicos (vídeo do Hero,
poster, placeholder), então funciona nos dois casos sem mudar o
`vite.config.ts`.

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

## Ajustes de 03/12/2026 — painel exclusivo do delivery
- **Status canônicos (9, sem repetição):** Solicitado, Aceito, Preparando, Pronto, Saiu P/ Entrega, Entregue & Pendente, Entregue & Pago, Cancelado, Excluído. A causa da duplicação era dupla: o seletor da linha usava `STORE_STATUS_OPTIONS` (4 valores crus da loja — pending, pending_payment, paid, confirmed — todos com o rótulo "Aceito") e existia um status avulso "Entregue" além dos dois "Entregue & ...". Corrigido na raiz (`src/lib/deliveryOrder.ts` e `src/lib/adminOrders.ts`): não existe mais "Entregue" avulso (pedidos salvos assim migram para "Entregue & Pago") e não existe mais mapa de status da loja. Na lista, os dois "Entregue" aparecem só como "Entregue"; no menu de opções aparece o nome completo de cada um.
- **KDS removido:** sem item no menu, sem rota `/painel/admin/kds` e sem botão "Monitor" em Ver Pedidos. O arquivo `src/pages/admin/AdminKDSPage.tsx` ficou órfão no repositório (sem import), para excluir numa limpeza futura.
- **Seção "Loja (e-commerce)" removida:** sem Páginas do Site, Marketplaces, Uai Coin, Marketing, Emails, Configurações, Entregas e Pagamentos do e-commerce no menu e sem as rotas. O painel mostra SÓ pedidos do delivery (origem Catálogo, Painel Lojista ou WhatsApp). Produtos, Categorias e Estoque ficam, porque o catálogo do delivery é o mesmo do Supabase e a vitrine lê dele. Cupons ficam e continuam na mesma tabela `coupons` que o checkout do delivery valida.
- **Clientes automáticos:** a tela de Clientes é montada só a partir dos pedidos do delivery salvos neste navegador (identificados por telefone, ou por nome quando não há telefone). Cada pedido novo cria/atualiza o cliente com nº de pedidos, total gasto, último pedido e ticket médio. Sem cadastro manual, sem e-mail inventado (mostra "—") e sem data de cadastro inventada (mostra a data do primeiro pedido).

## Alerta de pedido novo (piscar + som) — 03/12/2026
- **O que existe em Ver Pedidos:** a lista verifica pedidos novos a cada 30 s (respeita o toggle de atualização automática das Definições da tela; 0 = desligado). Quando chega um pedido novo (código que ainda não foi visto nesta sessão do painel, com status Solicitado), a linha dele fica destacada e piscando em dourado suave com o selo NOVO, aparece o aviso "Novo pedido!" e toca o som de alerta escolhido (Web Audio API, sem arquivo externo), em LOOP a cada 4 s até alguém dar andamento no pedido (abrir o pedido ou mudar o status) ou desligar som/notificação. O destaque some ao abrir o pedido ou ao mudar o status. Os toggles "Som de notificação" e "Notificação de novos pedidos" das Definições são respeitados, e há um botão "Testar som" para ouvir o alerta.
- **6 sons de alerta (03/12/2026):** nas Definições da tela de pedidos há uma lista com 6 sons, cada um com botão "Ouvir" para testar, e o som escolhido fica salvo como padrão (neste navegador): (1) Bipe duplo — o original, lá 880 Hz e si 1174,66 Hz; (2) Bipe triplo agudo — 1318,51 / 1567,98 / 2093 Hz, três bipes curtos; (3) Sinal longo — dó 1046,5 Hz por 0,9 s; (4) Dois tons alternados — sol 783,99 Hz e dó 1046,5 Hz, 4 vezes; (5) Campainha (3 notas) — dó 523,25 / mi 659,25 / sol 783,99 Hz; (6) Alarme suave (2 notas) — lá 440 Hz e ré sustenido 554,37 Hz, duas vezes. Ganho de pico 0,6 (o bipe anterior usava 0,15 e foi considerado fraco), com ataque/decaimento suaves. O "Testar som" toca o som selecionado. O loop nunca duplica intervalos: se outro pedido novo chegar com o loop tocando, o mesmo intervalo continua.
- **Auditoria:** antes desta entrega já existiam a atualização automática (30 s) e os toggles de som/notificação, mas os toggles eram mortos: não havia detecção de pedido novo, nem destaque, nem som. A detecção, o blink, o som e o botão de teste foram implementados agora (`src/pages/admin/AdminOrdersPage.tsx`, animação `.order-new-blink` em `src/index.css`).
- **Limite honesto — o alerta NÃO sincroniza entre aparelhos:** os pedidos do delivery vivem só no localStorage do navegador que fez o pedido. O alerta só dispara no painel aberto NESSE MESMO navegador (ex.: o pedido de teste DLV-MX7Y970H, feito no navegador da nuvem, só apitaria no painel aberto nesse mesmo navegador). Um pedido feito no celular do cliente NÃO aparece nem apita no painel de outro aparelho até os pedidos migrarem para o Supabase (passo separado, ainda pendente). O som também só toca depois que o usuário já clicou em algum lugar da página (regra do navegador contra som automático). Não foi criada notificação de navegador (Notification API).

- **Deploy do alerta (03/12/2026):** a execução #16 (commit f660779) falhou duas vezes no passo de deploy — primeiro sem artefato, depois com artefato duplicado no re-run. Este commit mínimo dispara uma execução nova do workflow, com um único artefato.

## Vitrine 2 — ofertas, cartão da loja, carrinho lateral (03/12/2026)
Replicado do painel e da vitrine da Pizzaria Master, observados ao vivo em 03/12/2026 (somente leitura, nada alterado lá). Vale para mobile e desktop.

- **Modal "Definições da tela de pedidos" mais largo (`src/pages/admin/AdminOrdersPage.tsx`):** diálogo `sm:max-w-2xl`, dividido em duas colunas — visualização/atualização/impressão, telefone, nome e notificação numa coluna; som de notificação, lista de sons e "Testar som" na outra. Conteúdo idêntico, só o layout mudou.
- **Oferta no cadastro do produto (`src/components/admin/product-form/GeneralTab.tsx`, `types.ts`, `src/pages/admin/AdminProductsPage.tsx`):** seção PROMOÇÕES no fim da aba Geral, como no modelo: UM interruptor "Oferta"; ao ligar, aparecem só mais dois campos — "Preço da oferta (R$)" (o mesmo preço promocional da seção Preços) e "Imagem da Oferta (370 x 220)" com botão SELECIONAR (upload para o bucket `product-images` do Supabase, mesmo da aba Imagens; sem imagem própria, usa a foto do produto). Não há % de desconto, data de início/fim, agendamento nem dias da semana — os campos `sale_start`, `sale_end` e `offer_days` já existiam no cadastro e foram mantidos como estavam. A marcação e a imagem ficam em `page_content` (`is_offer`, `offer_image_url`), sem coluna nova no banco. A lista de produtos mostra o selo OFERTA no produto em oferta.
- **Oferta na vitrine — pop-up, não seção fixa (`src/components/OffersPopup.tsx`, `src/lib/offers.ts`):** ao abrir a vitrine, na primeira visita da sessão, abre o pop-up "Ofertas Imperdíveis": uma oferta por vez, foto grande, selo vermelho "OFERTA", preço antigo riscado em cinza, preço novo em verde grande e negrito, botão "Quero este!" (abre o modal de detalhe do produto), setas circulares brancas nas laterais e X para fechar (clicar fora também fecha). Não foi criada seção fixa de ofertas no meio da página, nem tela/lista só de ofertas. Regra de oferta: marcado como oferta E preço promocional menor que o normal; sem marcação explícita, preço promocional menor que o normal também conta (compatibilidade com o catálogo que já tem `sale_price`); marcação explícita "não é oferta" desliga. Só entram produtos com estoque. No cardápio, o produto em oferta mostra os dois preços (já existia no `ProductCard`) e agora também o selo OFERTA.
- **Cartão da loja (`src/components/StoreCard.tsx`):** cartão branco arredondado sobre a capa, logo abaixo do hero (o vídeo continua no topo): logo à esquerda, nome em negrito grande com selo verde "● ABERTO" (ou vermelho "FECHADO") ao lado, linha com cidade | taxa de entrega | botão "Mais informações", 5 estrelas vazias + "(0)" — sem avaliação inventada — e botão de WhatsApp (círculo verde) no canto direito. Aberto/Fechado é calculado do horário DA LOJA do selo (Retirada: loja escolhida; Entrega: loja que atende a entrega) e do interruptor "Loja ativa" (`storeBadgeStatus` / `badgeStatus`, em `src/config/delivery.ts` e `src/contexts/DeliveryContext.tsx`). O horário global (aba Horário das Definições) não move mais o selo nem trava pedidos. "Mais informações" abre modal com horário, formas de pagamento, pedido mínimo, tempo estimado e endereço de retirada, todos lidos das Definições.
- **"Seu Pedido" fixo à direita (`src/components/DeliverySideCart.tsx`):** só no desktop (`hidden lg:block`), painel branco fixo com ícone de sacola, título "Seu Pedido", "Ver tempo de entrega" abaixo (mostra o tempo estimado das Definições), estado vazio ("Carrinho vazio / Explore nosso menu..."), itens com quantidade e remoção, subtotal, taxa, desconto (quando há cupom) e total, e botão grande "Finalizar Pedido" no rodapé (vai para `/delivery/checkout`). Sem cartão "Cashback Ativo" (cashback não decidido na Empório). No mobile, nada muda: o carrinho continua no botão do cabeçalho. A grade do cardápio passou a 3 colunas no desktop (4 no xl) para caber ao lado do painel.
- **Categorias com ícone (`src/components/ProductGrid.tsx`, `src/components/CategoryIcon.tsx`):** os filtros passam a ser bolinhas/círculos com ícone dentro e o texto abaixo (Queijos, Doces, Charcutaria, Cachaças, Todas), com os ícones já usados no projeto (queijo e cachaça têm SVGs próprios; doces e charcutaria usam lucide). O Cristiano pediu ícone E texto abaixo — seguido o pedido dele, não o modelo (no modelo não há texto abaixo).
- **Seções ocultas com volta pelo painel (`src/pages/Index.tsx`, `src/pages/admin/AdminDefinitionsPage.tsx`, `src/config/delivery.ts`):** "Descubra nossos sabores" e o banner "Tem mais que queijo, tem história" começam ocultos; a nova aba **Vitrine** das Definições tem um interruptor para cada um (padrão desligado). A faixa de confiança ("Compra 100% segura", "Entrega em Brasília", pagamento, atendimento humanizado) NÃO foi ocultada: foi movida para logo abaixo de "Quem experimenta recomenda" (antes ficava antes de "Novidades do Empório").
- **Verificação:** esbuild nos arquivos alterados e releitura no head novo; tsc/build completo NÃO rodado (sem checkout com node_modules aqui) — a confirmação real vem do build do Pages e da conferência visual. Não verificado visualmente nesta entrega.

## Vitrine 3 — largura, categorias à esquerda, painel fixo, grade/lista, adicionais, modal e resumo fixo

- **Largura com respiro (desktop):** o conteúdo da vitrine passa a ter no máximo 1200 px de largura, com padding lateral (Header, cartão da loja, cardápio, seções e rodapé alinhados no mesmo limite). O hero (vídeo) continua de largura total. No mobile, nada muda no essencial.
- **Categorias alinhadas à esquerda:** as bolinhas de categoria no cardápio deixam de ser centralizadas no desktop; no mobile, continua a rolagem horizontal.
- **"Seu Pedido" fixo de verdade:** a causa era o `items-start` no flex do cardápio — o painel só tinha a própria altura, então o `sticky` não tinha onde grudar e o card subia com a rolagem. Sem o `items-start`, o painel estica na altura da coluna do cardápio e fica visível o tempo todo enquanto se rola os produtos.
- **Dois modos de visualização:** botão no canto direito, acima do cardápio, alterna entre grade (cartões) e lista (foto à esquerda, nome/descrição/preço e botão + à direita; o clique abre o mesmo modal de detalhe). A escolha vale só nesta sessão.
- **Adicionais — NÃO existia nada antes:** o formulário do produto não tinha grupos de adicionais, o catálogo não tinha dados e o carrinho só guardava produto, quantidade e observação. Implementado agora: no cadastro do produto, seção **Adicionais** (aba Geral, após Promoções) com grupos (ex.: "Quer adicionar um refrigerante?") e itens com nome e preço, guardados em `page_content.addons` (sem coluna nova no banco); no modal do produto, a seção aparece abaixo do preço e acima da observação, com quantidade por adicional e soma no total do botão; o mesmo produto com adicionais diferentes vira outra linha no carrinho; subtotal, checkout, tela de sucesso, texto do WhatsApp e detalhe do pedido no painel mostram os adicionais. Sem grupos configurados, a seção simplesmente não aparece (nenhum item inventado).
- **Modal do produto:** tinha DOIS X (o do Dialog base + um próprio no cabeçalho) — ficou só o do Dialog. O botão "ADICIONAR AO CARRINHO · R$ ..." era cortado porque o `Button` base tem `whitespace-nowrap` e o texto não quebrava: agora permite quebra de linha e o rodapé (quantidade + botão) continua fixo e inteiro, com altura máxima 90dvh e foto menor no desktop.
- **Resumo do checkout fixo:** a mesma causa do "Seu Pedido" — o grid do checkout tinha `items-start`, então o `sticky` do resumo não tinha onde grudar. Sem ele, o resumo acompanha a rolagem.
- **Verificação:** esbuild nos arquivos alterados e releitura no head novo; tsc/build completo NÃO rodado (sem checkout com node_modules aqui) — a confirmação real vem do build do Pages e da conferência visual. Não verificado visualmente nesta entrega.

## 3 lojas, 2 taxas e aviso de corte (03/12/2026)

Pedido da proprietária Nila (áudios de 01/12/2026, transcritos em
`~/workspace/transcripts/emporio-*.txt`, arte "Visite nossas lojas").

- **3 lojas, só retirada.** Sudoeste SQSW 105, Sudoeste SQSW 300 e
  Asa Norte CLN 115 (endereços e WhatsApps da arte). Quem escolhe
  Retirada vê as 3 como cartões e escolhe uma, na vitrine, no
  carrinho e no checkout; a loja escolhida fica salva no pedido
  (campos `pickupStoreId`/`pickupStoreName`/`pickupStoreAddress`/
  `pickupStoreWhatsapp`) e aparece no checkout, na tela de sucesso,
  no detalhe do pedido no painel e no texto do WhatsApp. A aba
  Endereço (endereço único) foi substituída pela aba **Lojas** em
  Definições; o endereço antigo migrou para a loja SQSW 300 e o
  endereço único não vence mais sobre a escolha. Sem loja ativa, a
  retirada cai no endereço único antigo (legado).
- **Entregador varia** (terceirizado, Uber ou funcionário dela):
  sem cadastro de entregador, como ela pediu.
- **Taxa em dois níveis.** Programada (lote, taxa promocional de
  R$ 10,00, com frete grátis acima de R$ 150) e imediata (taxa cheia
  de **R$ 25,00, FICTÍCIA DE TESTE**, sempre cobrada, sem frete
  grátis). Ambas as taxas são valores fictícios de teste, um pouco
  acima para a loja não sair perdendo, a confirmar com a Nila.
  O cliente escolhe no checkout; a escolha (`deliveryType`) fica
  no pedido e aparece no resumo, na tela de sucesso, no painel e
  no WhatsApp. Padrão: programada. A condição do frete grátis
  ("Grátis em pedidos acima de R$ 150") aparece junto à opção
  "Entrega programada" no checkout e no resumo do carrinho; o
  interruptor "Frete grátis" das Definições liga/desliga a regra
  no cálculo (antes o cálculo ignorava o interruptor).
- **Corte do lote (12h).** Pedidos feitos até as 12h entram no lote
  do dia e são entregues à tarde; depois das 12h, só na manhã
  seguinte — salvo com taxa cheia. O motoboy recolhe tudo de manhã
  e sai entregando de uma vez; na imediata ele se desloca só para
  aquele pedido. O prazo aparece no checkout ("Receba hoje à
  tarde" / "Receba amanhã de manhã" / "Receba hoje, a qualquer
  hora") e muda com o horário e com o agendamento.
- **Aviso vermelho.** Faixa de atenção em vermelho ao abrir o app,
  abaixo do cartão da loja e acima do cardápio (não é pop-up):
  "Atenção: pedidos feitos até as 12h são entregues no mesmo dia,
  à tarde. Pedidos feitos após as 12h são entregues na manhã do
  dia seguinte. Precisa receber hoje fora desse horário? Escolha a
  entrega imediata no checkout." Texto, corte e mostrar/ocultar
  ficam em Definições > Opções de Entrega; `{hora}` no texto vira
  o corte ("12h").
- **Onde editar no painel** (`/painel/admin/definicoes`): aba
  **Lojas** (nome, endereço, complemento, WhatsApp, ativa por loja,
  botão "Restaurar lojas padrão"); aba **Opções de Entrega**, card
  "Entrega imediata e corte do lote" (taxa cheia com selo de valor
  provisório e caixa "confirmada com a cliente", corte, texto do
  aviso e interruptor do aviso). Tudo na mesma chave localStorage
  de settings de sempre.
- **Verificação:** esbuild nos arquivos alterados e simulação em
  Node da migração de settings antigos (endereço antigo preservado
  na SQSW 300; round-trip das lojas; validação de nenhuma loja
  ativa, corte inválido e taxa negativa). tsc/build completo NÃO
  rodado (sem checkout com node_modules aqui) — a confirmação real
  vem do build do Pages e da conferência visual. Não verificado
  visualmente nesta entrega.

## "Onde você está?" — escolha leve de região (04/12/2026)

Versão leve aprovada pelo Cristiano (não a porta de entrada
obrigatória): a vitrine continua abrindo direto, sem travar nada.

- **Campo na vitrine.** Barra discreta "Onde você está?" logo
  abaixo do cartão da loja, com um seletor de região e um X para
  limpar. Opcional: sem escolher nada, tudo funciona como antes.
  Regiões iniciais (PROVISÓRIAS, a confirmar com a cliente):
  Sudoeste, Asa Norte, Asa Sul, Lago Sul, Águas Claras,
  Taguatinga, Guará, Outra região. A região escolhida é lembrada
  neste navegador (localStorage, chave `emporio-delivery-region`).
- **Para que serve.** Em Retirada, a loja mais perto da região já
  vem pré-selecionada nos cartões (o cliente pode trocar para
  qualquer uma das 3). No checkout de Entrega, a região
  pré-preenche o bairro e a cidade do endereço (editável, sem
  travar) e aparece a linha "Entrega para {região}: programada
  R$ 10,00 · imediata R$ 25,00 — taxa única por enquanto."
- **Mapeamento região → loja mais perto (provisório).** Sudoeste →
  SQSW 300; Asa Norte → CLN 115; todas as demais → SQSW 300
  (loja original, de onde o motoboy busca, conforme os áudios da
  Nila). Editável no painel (`/painel/admin/definicoes`, aba
  **Lojas**, card "Regiões e loja mais perto": troca a loja de
  cada região, adiciona/remove região, botão "Restaurar regiões
  padrão"). Tudo na mesma chave localStorage de settings.
- **Taxas por região ainda NÃO existem.** Hoje a taxa é ÚNICA
  (programada R$ 10,00, imediata R$ 25,00, fictícias de teste) e
  não varia por região; a linha do checkout deixa isso claro.
  Quando a Nila passar a tabela por região, este campo vira o
  gancho: o mapeamento já existe e o checkout já recebe a região.

## Contraste do checkout, CEP com busca e som de pedido recente (04/12/2026)

Três correções pedidas pelo Cristiano depois de testar ele mesmo.

- **Contraste do formulário.** Causa: o fundo creme da página
  (#FAF7F2) e o `bg-background` dos blocos eram quase iguais, e o
  campo com borda pálida sumia — o formulário parecia vazio. Os
  blocos do checkout (modo, seus dados, endereços, agendamento,
  pagamento) e o resumo passam a cartão branco com borda quente
  visível (`#E7DCC6`) e sombra mais forte; os campos, fundo branco
  com borda visível (`#D9CFC0`) e anel dourado no foco; os rótulos
  ficam em negrito. O carrinho recebeu o mesmo tratamento (cards
  dos itens, cupom, resumo e barra fixa). Só visual: nada de
  conteúdo ou ordem mudou.
- **CEP com busca automática (ViaCEP).** Ordem nova do endereço:
  CEP → Rua → Número → Bairro → Cidade → Estado, com o ponto de
  referência por último (complemento fica junto ao número). Ao
  digitar os 8 dígitos, busca `https://viacep.com.br/ws/{cep}/json/`
  (sem chave) e preenche rua, bairro, cidade e estado; o foco vai
  para o Número. Se o CEP não for encontrado ou a busca falhar,
  mostra "CEP não encontrado, preencha o endereço." e não apaga
  nada do que o cliente digitou. Regra de precedência: o
  preenchimento pelo telefone (cadastro silencioso) é o mais
  específico e define o endereço direto, sem disparar o ViaCEP;
  o ViaCEP só dispara quando o cliente DIGITA o CEP e nunca toca
  em número, complemento e referência; se o cliente digitar um
  CEP diferente do preenchido pelo telefone, o ViaCEP preenche o
  novo endereço (intenção explícita dele), mantendo
  número/complemento/referência.
- **Som de pedido novo que não tocou.** Causa diagnosticada: na
  primeira carga o painel marcava todos os pedidos existentes
  como "vistos", sem alertar — o alerta só disparava para pedidos
  que chegavam com o painel já aberto. O Cristiano fez o pedido
  e abriu o painel depois: o pedido apareceu na lista, mas sem
  piscar e sem som. Correção: na abertura, pedidos Solicitados
  criados nos últimos 10 minutos contam como novos (piscar + som
  em loop + aviso), como se tivessem chegado com o painel aberto.
  Pedidos mais antigos ou sem data de criação continuam sem
  alertar na abertura. A data de criação é o `createdAt` (ISO)
  gravado no checkout. O loop existente não mudou (som a cada 4 s
  até dar andamento no pedido) nem o botão "Testar som". Limite
  conhecido: o som só toca depois que alguém clicou na página
  do painel (regra de autoplay do navegador); antes disso, só o
  destaque visual funciona. Lógica validada por simulação em Node
  (10 casos, incluindo o caso do Cristiano e as bordas de 10 min).

## Status inicial "Solicitado" (04/12/2026)
- O pedido nasce "Solicitado" e a loja muda para "Aceito" quando
  confirma que viu e pegou o pedido. Antes, o pedido já nascia
  "Aceito" e ficava piscando, sem um passo de confirmação. Fluxo
  agora: Solicitado, Aceito, Preparando, Pronto, Saiu P/ Entrega,
  Entregue & Pendente, Entregue & Pago, Cancelado, Excluído (9
  status canônicos). O modelo do painel lojista observado começa
  em "Aceito"; o "Solicitado" é um passo a mais do Empório, antes
  dele.
- O alerta de pedido novo (piscar + som em loop + regra dos 10
  minutos ao abrir o painel) vale para "Solicitado": é ele que
  chega piscando. Quando a loja muda para "Aceito" (ou qualquer
  outro status), o alerta para. O loop e o botão "Testar som"
  não mudaram.
- Lado do cliente: a tela de sucesso mostra "Status: Solicitado"
  e "aguarda a confirmação da loja"; o texto do pedido no
  WhatsApp traz o status real do pedido (dinâmico). Pedidos
  salvos antigos com "Aceito" continuam "Aceito" — nenhuma
  migração de dados.

## Limpeza de textos internos e restos do e-commerce (04/12/2026)
- Textos internos removidos da aplicação (vitrine + painel):
  Definições sem "salvo neste navegador", "valores fictícios a
  confirmar", "confirmar com a cliente" e "como aparece"; as taxas
  R$ 10,00 / R$ 25,00 continuam como valores no painel, só sem o
  rótulo de fictício. Os checkboxes "taxa confirmada com a
  cliente" e os avisos âmbar ligados a eles foram removidos, junto
  com as flags `deliveryFeeConfirmed` /
  `expressDeliveryFeeConfirmed` do código. O checkout não mostra
  mais o aviso de "valor provisório" da taxa imediata. Notas de
  Dashboard, Relatórios, Ver Pedidos, Cupons e da tela de sucesso
  reescritas de forma neutra, sem vocabulário de desenvolvimento.
- Lojas: WhatsApp da SQSW 105 agora é (61) 99136-3395 (com o 9).
  Os 3 WhatsApps aparecem com máscara (61) 99999-9999 na aba
  Lojas e já apareciam mascarados nos cartões de retirada, no
  checkout e no modal "Mais informações".
- Tela de carregamento: novo campo "Tempo mínimo da tela de
  carregamento" em Definições > Vitrine (0 a 5 s, padrão 2 s). A
  tela fica visível por pelo menos esse tempo, mesmo que os
  produtos carreguem mais rápido.
- Lista de produtos: sem "Visualizar na loja" e sem "Gerar com
  IA". As ações da linha agora são só dois ícones: lápis (editar)
  e lixeira (excluir), sem menu de três pontos. O botão "Gerar
  com IA" em lote também saiu.
- Formulário de produto: removidas as abas Marketplace, Página do
  produto e SEO e a aba Entrega (dimensões e peso de envio,
  classe de frete, frete especial e observações logísticas).
  Removidos o campo SKU (só do formulário; a coluna e os dados
  no banco ficam), o código de barras/GTIN e o "Produto virtual".
  O campo "Peso/volume" da aba Geral continua — é o "620g" que
  aparece no cartão da vitrine. Os arquivos das abas removidas
  (ShippingTab, SeoTab, ProductPageTab, MarketplacesTab,
  ProductPagePreview) ficaram órfãos no repositório, sem uso.

## Horários das lojas (04/12/2026)
- Cada loja ganhou horários editáveis no painel (Definições >
  Lojas, junto aos dados da loja): modelo compacto "Segunda a
  sábado" (abertura/fechamento) + "Domingo" (abertura/fechamento
  ou fechado). Os horários aparecem para o cliente no modal "Mais
  informações" (lista das 3 lojas) e no cartão de cada loja na
  escolha da retirada. Fonte: post da própria loja no Instagram
  (@emporio_minas300, 19/10/2026, arte "Horário de Funcionamento").
- Horários configurados (padrão, editável no painel):
  - SQSW 105: segunda a sábado 8h–20h, domingo 8h–14h.
  - SQSW 300: segunda a sábado 9h–21h, domingo FECHADO.
  - CLN 115: segunda a sábado 8h–20h, domingo FECHADO.
- DIVERGÊNCIAS a confirmar com a cliente (Nila): o cadastro do
  Google/Instagram lista o sábado da SQSW 300 como 8h–20h (não
  9h–21h) e o domingo da CLN 115 como 8h–13h (não fechado). Um
  post no Facebook de 14/11/2026 também diz segunda a sábado
  8h–20h para a SQSW 300. As divergências ficam registradas só
  aqui, no README; não aparecem no painel nem na vitrine. Nada
  foi resolvido por conta própria.
- WhatsApp da SQSW 105 corrigido para (61) 99136-3395
  (confirmado pela descrição do cadastro da CLN 115, que lista
  "61991363395"; na arte estava com 8 dígitos).
- O horário GLOBAL do delivery NÃO mudou: continua "Aberto 24
  horas" (Definições > Horário, valor de teste) e NÃO trava
  pedidos em lugar nenhum. Mas o selo ABERTO/FECHADO da vitrine
  passou a seguir o horário DA LOJA (04/12/2026, ver seção
  "Selo de aberto/fechado segue a loja"): na Retirada, a loja de
  retirada escolhida; na Entrega, a loja que atende a entrega
  (a mais perto da região escolhida, ou a SQSW 300 sem região).
  Decidir com a Nila o que vale para o delivery ir ao ar.

## Selo de aberto/fechado segue a loja (04/12/2026)
- O selo no topo da vitrine, ao lado do seletor Entrega/Retirada
  e no cabeçalho do modal "Mais informações" seguia o horário
  global do delivery ("Aberto 24 horas", valor de teste) e
  contradizia os horários das lojas. Agora ele segue o horário
  da loja: `storeBadgeStatus` em `src/config/delivery.ts`
  (`isStoreOpenAt` + `storeTodayHoursLabel`) e `badgeStore` /
  `badgeStatus` em `src/contexts/DeliveryContext.tsx`.
- Qual loja vale: Retirada → a loja de retirada escolhida
  (resolvida como sempre: salva → região → padrão); Entrega →
  a loja que atende a entrega, `regionStore(settings, region) ??
  defaultPickupStore(settings)` (sem região, SQSW 300). Nenhuma
  nova resolução de loja foi criada.
- Textos do selo: aberto → "Aberto agora · Hoje: 8h–20h";
  fechado e ainda abre hoje → "Fechado · abre às 8h"; fechado
  sem horário hoje → "Fechado hoje"; fechado após o horário →
  "Fechado agora · Hoje: 8h–20h". A bolinha do topo fica verde
  quando aberto e vermelha quando fechado. O cabeçalho do modal
  mostra o horário da semana da loja do selo
  (`formatStoreHours`) e o "Hoje:" dela.
- Com a loja desativada em Definições > Geral, o selo mostra
  "Fechado agora". Sem nenhuma loja ativa, o selo volta ao
  horário global. A aba Horário do painel continua existindo,
  mas não move mais o selo nem trava pedidos.

## Re-disparo da publicação (04/12/2026)

O run #41 do workflow Preview (Pages) falhou na etapa "Deploy to
GitHub Pages" com o erro genérico "Deployment failed, try again
later.". O build passou e o artefato subiu; só a publicação falhou,
no lado do GitHub (erro transitório, mesmo padrão do run #16). A
prévia continuou na versão dos horários (deploy #40). Este commit,
só de documentação, re-dispara a publicação com um push novo — nunca
fazer re-run de um run falhado deste workflow, porque o re-run
duplica o artefato.

## Previsão de entrega/retirada na tela de sucesso (04/12/2026)

Os pedidos são aceitos mesmo fora do horário da loja (decisão do
Cristiano, 04/12/2026), então a tela de sucesso (`/delivery/sucesso`)
agora deixa claro quando o cliente recebe, num bloco "Previsão" em
destaque logo abaixo do cartão do pedido (`orderEstimateLabel` em
`src/config/delivery.ts`, bloco em `src/pages/DeliverySuccessPage.tsx`).
A previsão é calculada da data de criação do pedido (não da hora em
que a tela é vista), dos horários da loja e do corte do lote — nada
inventado; sem dados para calcular, o bloco não aparece.
- Retirada: loja aberta agora → "Retire hoje até 20h"; ainda abre
  hoje → "Retire hoje a partir das 8h"; fechada → a próxima abertura
  ("Retire amanhã a partir das 8h (sábado, 05/12)"), pulando dias
  fechados (ex.: CLN 115 no sábado à noite → segunda-feira, porque
  domingo ela não abre). Loja desconhecida no pedido → loja padrão
  (SQSW 300). Helper `nextPickupLabel`.
- Entrega programada: reaproveita a lógica do checkout, com o dia
  por extenso — "Receba hoje à tarde (sexta-feira, 04/12)" antes do
  corte (12h) e "Receba amanhã de manhã (sábado, 05/12)" depois.
- Entrega imediata: "Receba hoje, a qualquer hora (sexta-feira,
  04/12)".
- Pedido agendado: "Entrega agendada para sábado, 05/12 às 14:00"
  (ou "Retirada agendada para ...").
- O checkout já mostrava o prazo nas duas opções
  (`deliveryEstimateLabel`); agora ele inclui o dia por extenso
  ("Receba amanhã de manhã (sábado, 05/12)"), com o mesmo texto da
  tela de sucesso. Preços, taxas e regras não mudaram; o aviso
  vermelho do topo e o selo de horário da loja não foram tocados.
- Simulação por Node com 20 casos (retirada aberta/fechada/domingo
  fechado, programada antes/depois do corte, imediata, agendada,
  loja sem horário → sem bloco, loja desconhecida → padrão): 20/20.
- Ressalva conhecida, fora do escopo: o agendamento aceita qualquer
  data futura em até 7 dias, inclusive um dia em que a loja de
  retirada está fechada (ex.: domingo na CLN 115); a validação do
  agendamento não confere o horário da loja.

## E-mail opcional no checkout (07/12/2026)

O checkout ganhou o campo "E-mail (opcional)", junto de nome e
telefone, com a ajuda "Para receber a confirmação do pedido". O
formato só é validado quando o campo é preenchido; vazio não bloqueia
o pedido. O endereço fica guardado no pedido (`customerEmail`, no
localStorage) e aparece no detalhe do pedido e no detalhe do cliente
em Clientes quando existe. No cadastro silencioso, digitar um telefone
com pedido anterior que tenha e-mail preenche o campo, sem sobrescrever
um e-mail já digitado manualmente. Nenhum e-mail é enviado por enquanto:
o envio será configurado depois da subida para o domínio.
