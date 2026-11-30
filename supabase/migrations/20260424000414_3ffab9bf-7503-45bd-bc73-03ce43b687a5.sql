UPDATE public.email_templates SET subject = 'Bem-vindo ao Empório Mineiro 🧀',
content = E'Olá {{nome}},\n\nSeja muito bem-vindo ao Empório Mineiro!\nAqui você encontra o melhor de Minas direto na sua casa.\n\nFique à vontade para explorar nossos produtos.\n\nAbraços,\nEquipe Empório Mineiro',
active = true WHERE type = 'welcome';

UPDATE public.email_templates SET subject = 'Recebemos seu pedido #{{pedido_id}}',
content = E'Olá {{nome}},\n\nSeu pedido foi recebido com sucesso!\n\nPedido: #{{pedido_id}}\nTotal: R$ {{total}}\n\nEm breve você receberá novas atualizações.\n\nObrigado pela preferência!',
active = true WHERE type = 'order_confirmed';

UPDATE public.email_templates SET subject = 'Pagamento aprovado ✅',
content = E'Olá {{nome}},\n\nSeu pagamento foi aprovado!\n\nAgora estamos preparando seu pedido com muito carinho.\n\nPedido: #{{pedido_id}}',
active = true WHERE type = 'payment_approved';

UPDATE public.email_templates SET subject = 'Problema no pagamento ⚠️',
content = E'Olá {{nome}},\n\nNão conseguimos processar seu pagamento.\n\nTente novamente ou utilize outro método.\n\nPedido: #{{pedido_id}}',
active = true WHERE type = 'payment_failed';

UPDATE public.email_templates SET subject = 'Seu pedido está a caminho 🚚',
content = E'Olá {{nome}},\n\nSeu pedido foi enviado!\n\nCódigo de rastreio:\n{{link_rastreamento}}',
active = true WHERE type = 'order_shipped';

UPDATE public.email_templates SET subject = 'Seu pedido foi entregue 📦',
content = E'Olá {{nome}},\n\nSeu pedido foi entregue!\n\nEsperamos que você aproveite muito 😊',
active = true WHERE type = 'order_delivered';

UPDATE public.email_templates SET subject = 'Recuperação de senha',
content = E'Olá,\n\nClique no link abaixo para redefinir sua senha:\n\n{{link_recuperacao}}',
active = true WHERE type = 'password_reset';