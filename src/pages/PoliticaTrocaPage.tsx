import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PageSEO from "@/components/PageSEO";
import { useCart } from "@/contexts/CartContext";

const PoliticaTrocaPage = () => {
  const { cartCount, cartBounce } = useCart();

  return (
    <div className="min-h-screen flex flex-col">
      <PageSEO
        title="Política de Troca e Devolução"
        description="Conheça nossa política de troca e devolução de produtos. Sua satisfação é nossa prioridade."
        path="/politica-troca"
      />
      <Header cartCount={cartCount} cartBounce={cartBounce} />
      <main className="flex-1 py-12 px-4">
        <div className="container mx-auto max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground font-serif-display mb-2">
            Política de Troca e Devolução
          </h1>
          <p className="text-sm text-muted-foreground mb-8">Última atualização: setembro de 2025</p>

          <div className="prose prose-lg text-muted-foreground font-sans-body space-y-6">
            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">1. Direito de Arrependimento (CDC Art. 49)</h2>
              <p>
                Nos termos do Código de Defesa do Consumidor, você pode exercer o direito de arrependimento em até <strong className="text-foreground">7 (sete) dias corridos</strong> após o recebimento do produto, para compras realizadas pela internet, desde que o produto não tenha sido aberto, consumido ou danificado por mau uso.
              </p>
              <p>
                Atenção: por se tratarem de produtos alimentícios perecíveis, a solicitação de devolução por arrependimento deve ser feita <strong className="text-foreground">antes da abertura da embalagem</strong> e dentro do prazo acima.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">2. Produto com Defeito ou Avaria</h2>
              <p>Entre em contato conosco em até <strong className="text-foreground">7 dias</strong> após o recebimento nos seguintes casos:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Produto diferente do descrito ou anunciado</li>
                <li>Embalagem violada ou com dano de transporte</li>
                <li>Produto fora do prazo de validade informado</li>
                <li>Produto em quantidade incorreta</li>
              </ul>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">3. Como Solicitar a Troca ou Devolução</h2>
              <ol className="list-decimal pl-6 space-y-2">
                <li>Entre em contato pelo nosso <a href="https://wa.me/5561991227441" target="_blank" rel="noopener noreferrer" className="text-secondary hover:underline">WhatsApp</a> ou envie um e-mail para <strong className="text-foreground">emporioqueijomineirobr@gmail.com</strong></li>
                <li>Informe o número do pedido e descreva o problema</li>
                <li>Envie fotos do produto e da embalagem</li>
                <li>Nossa equipe responderá em até <strong className="text-foreground">1 dia útil</strong></li>
              </ol>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">4. Reembolso</h2>
              <p>
                Após análise e aprovação da solicitação, o reembolso será processado em até <strong className="text-foreground">5 dias úteis</strong> para pagamentos via Pix, ou em até <strong className="text-foreground">2 faturas</strong> para cartão de crédito, conforme a operadora do cartão.
              </p>
            </section>

            <section>
              <h2 className="text-foreground font-serif-display text-xl mb-2">5. Casos não contemplados</h2>
              <ul className="list-disc pl-6 space-y-1">
                <li>Produto consumido parcial ou totalmente sem defeito comprovado</li>
                <li>Solicitação após o prazo de 7 dias do recebimento</li>
                <li>Avaria causada por manuseio inadequado pelo cliente</li>
              </ul>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PoliticaTrocaPage;
