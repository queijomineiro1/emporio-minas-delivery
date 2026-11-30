import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageSEO from "@/components/PageSEO";
import { useCart } from "@/contexts/CartContext";

const TermosPage = () => {
  const { cartCount, cartBounce } = useCart();

  return (
    <div className="min-h-screen flex flex-col">
      <PageSEO
        title="Termos de Uso e Privacidade"
        description="Termos de uso, política de privacidade e tratamento de dados pessoais do Empório Minas 300."
        path="/termos"
      />
      <Header cartCount={cartCount} cartBounce={cartBounce} />
      <main className="flex-1 py-12 px-4">
        <div className="container mx-auto max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground font-serif-display mb-2">
            Termos de Uso e Privacidade
          </h1>
          <p className="text-sm text-muted-foreground mb-8">Última atualização: setembro de 2025</p>

          <div className="prose prose-lg text-muted-foreground font-sans-body space-y-6">
            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">1. Uso do Site</h2>
              <p>
                Ao acessar e utilizar o site do Empório Minas 300 ("Empório"), você concorda com os presentes Termos de Uso. O conteúdo deste site é destinado exclusivamente para fins informativos e para a compra de produtos. É proibida a reprodução, distribuição ou modificação de qualquer conteúdo sem autorização prévia e por escrito.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">2. Produtos, Preços e Disponibilidade</h2>
              <p>
                Os preços e a disponibilidade dos produtos estão sujeitos a alteração sem aviso prévio. Nos reservamos o direito de corrigir eventuais erros de precificação. A confirmação do pedido está sujeita à disponibilidade em estoque no momento da compra.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">3. Cancelamento de Pedidos</h2>
              <p>
                Pedidos podem ser cancelados <strong className="text-foreground">antes do envio</strong>. Após o envio, aplicam-se as regras da <a href="/politica-troca" className="text-secondary hover:underline">Política de Troca e Devolução</a>. Para cancelamentos, entre em contato pelo nosso WhatsApp ou e-mail.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">4. Privacidade e LGPD</h2>
              <p>
                Em cumprimento à <strong className="text-foreground">Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD)</strong>, informamos:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong className="text-foreground">Dados coletados:</strong> nome, CPF, e-mail, telefone e endereço de entrega, necessários para processamento do pedido.</li>
                <li><strong className="text-foreground">Base legal:</strong> execução de contrato (Art. 7º, V da LGPD) — seus dados são processados exclusivamente para viabilizar a compra e entrega dos produtos.</li>
                <li><strong className="text-foreground">Compartilhamento:</strong> seus dados podem ser compartilhados com operadoras de pagamento (Mercado Pago) e transportadoras (Melhor Envio), exclusivamente para execução do pedido.</li>
                <li><strong className="text-foreground">Retenção:</strong> seus dados são mantidos pelo período necessário ao cumprimento de obrigações legais e fiscais.</li>
                <li><strong className="text-foreground">Seus direitos:</strong> você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados através do e-mail <strong>emporioqueijomineirobr@gmail.com</strong>.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">5. Cookies</h2>
              <p>
                Utilizamos cookies essenciais para o funcionamento do site (sessão de login, carrinho de compras). Não utilizamos cookies de rastreamento de terceiros para publicidade.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">6. Responsabilidade</h2>
              <p>
                O Empório não se responsabiliza por atrasos causados por transportadoras, eventos de força maior ou informações de entrega incorretas fornecidas pelo cliente.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">7. Foro</h2>
              <p>
                Estes termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro da Comarca de Belo Horizonte/MG para dirimir quaisquer controvérsias.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TermosPage;
