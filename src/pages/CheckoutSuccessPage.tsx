import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, XCircle, User, ShoppingBag, Copy, Check, MessageCircle, HeartHandshake } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

type PaymentStatus = "approved" | "pending" | "rejected";

const statusConfig: Record<PaymentStatus, {
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  title: string;
  subtitle: string;
  badge: string;
  message: string;
}> = {
  approved: {
    icon: CheckCircle2,
    iconBg: "bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600",
    iconColor: "text-emerald-600",
    badge: "Pagamento Aprovado",
    title: "Obrigado pela sua compra! 🧀",
    subtitle: "Seu pedido foi confirmado com sucesso!",
    message: "Recebemos seu pedido com todo o carinho mineiro! A nossa equipe já está separando seus produtos artesanais para que cheguem bem fresquinhos e saborosos até a sua mesa.",
  },
  pending: {
    icon: Clock,
    iconBg: "bg-amber-100 dark:bg-amber-950/40 text-amber-600",
    iconColor: "text-amber-600",
    badge: "Pagamento em Análise",
    title: "Obrigado pelo seu pedido! ⏳",
    subtitle: "Aguardando confirmação do pagamento",
    message: "Seu pedido foi registrado no sistema e estamos aguardando a compensação pela operadora financeira. Assim que aprovado, você receberá a confirmação no e-mail.",
  },
  rejected: {
    icon: XCircle,
    iconBg: "bg-red-100 dark:bg-red-950/40 text-red-600",
    iconColor: "text-red-600",
    badge: "Pagamento Não Aprovado",
    title: "Ops, algo não deu certo 😔",
    subtitle: "O pagamento não pôde ser processado",
    message: "Infelizmente a transação não foi autorizada pela operadora do cartão ou banco emissor. Você pode tentar novamente escolhendo outro cartão ou pagando via Pix.",
  },
};

const CheckoutSuccessPage = () => {
  const { cartCount, cartBounce, clearCart } = useCart();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const rawStatus = searchParams.get("status") || "approved";
  const orderNumber = searchParams.get("pedido") || "";
  const status: PaymentStatus = (["approved", "pending", "rejected"].includes(rawStatus) ? rawStatus : "approved") as PaymentStatus;

  const config = statusConfig[status];
  const IconComp = config.icon;

  // Limpa o carrinho de compras após aprovação/registro do pedido
  useEffect(() => {
    if (status !== "rejected") {
      clearCart();
    }
  }, [status, clearCart]);

  const handleCopyOrderNumber = () => {
    if (!orderNumber) return;
    navigator.clipboard.writeText(orderNumber);
    setCopied(true);
    toast({ title: "Número do pedido copiado!" });
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 flex items-center justify-center px-4 py-12 md:py-20">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="bg-white rounded-3xl p-6 sm:p-10 md:p-14 shadow-lg border border-[#EAE2D5] text-center max-w-xl mx-auto w-full"
        >
          {/* Status Badge & Icon */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 220 }}
            className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-5 ${config.iconBg}`}
          >
            <IconComp size={48} className={config.iconColor} />
          </motion.div>

          <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#F3ECE0] text-[#7C2D12] mb-3">
            {config.badge}
          </span>

          <h1 className="font-serif-display text-2xl sm:text-3xl md:text-4xl text-[#1A1613] mb-2">
            {config.title}
          </h1>
          <p className="font-sans-body text-base sm:text-lg text-[#786C60] mb-6">
            {config.subtitle}
          </p>

          {/* Box com Número do Pedido */}
          {orderNumber && (
            <div className="bg-[#FAF7F2] border border-[#EAE2D5] rounded-2xl p-4 sm:p-5 mb-6 text-left flex flex-col sm:flex-row items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#786C60] uppercase tracking-wider">Identificador do Pedido</p>
                <p className="font-mono text-xl sm:text-2xl font-bold text-[#1A1613] tracking-tight">{orderNumber}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyOrderNumber}
                className="w-full sm:w-auto rounded-full border-[#D9CFC0] hover:bg-white text-xs gap-1.5"
              >
                {copied ? (
                  <>
                    <Check size={14} className="text-emerald-600" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    <span>Copiar Número</span>
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Mensagem principal */}
          <p className="font-sans-body text-sm sm:text-base text-[#4A4036] mb-6 leading-relaxed">
            {config.message}
          </p>

          {/* Informações adicionais */}
          {status !== "rejected" && (
            <div className="bg-amber-50/80 border border-amber-200/70 rounded-xl p-4 mb-8 text-left text-xs sm:text-sm text-amber-900 flex items-start gap-3">
              <HeartHandshake className="shrink-0 text-amber-700 mt-0.5" size={20} />
              <div>
                <p className="font-semibold text-amber-950 mb-0.5">Atendimento e Acompanhamento</p>
                <p className="text-amber-800 leading-relaxed">
                  Você pode acompanhar as etapas do seu pedido a qualquer momento na sua conta. Caso tenha qualquer dúvida, nossa equipe está à disposição no WhatsApp!
                </p>
              </div>
            </div>
          )}

          {/* Botões de Ação */}
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            {status === "rejected" ? (
              <>
                <Button asChild className="rounded-full px-8 py-3 bg-[#1A1613] hover:bg-[#8B1E1E] text-white">
                  <Link to="/checkout">
                    Tentar Novamente
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full px-8 py-3 border-[#D9CFC0]">
                  <Link to="/loja">
                    <ShoppingBag size={16} className="mr-2" />
                    Voltar à Loja
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild className="rounded-full px-8 py-3 bg-[#1A1613] hover:bg-[#8B1E1E] text-white font-medium shadow-sm transition-all">
                  <Link to="/minha-conta/pedidos">
                    <User size={16} className="mr-2" />
                    Acompanhar Pedido
                  </Link>
                </Button>
                <Button asChild variant="outline" className="rounded-full px-8 py-3 border-[#D9CFC0] text-[#1A1613] hover:bg-[#FAF7F2]">
                  <Link to="/loja">
                    <ShoppingBag size={16} className="mr-2" />
                    Continuar Comprando
                  </Link>
                </Button>
              </>
            )}
          </div>

          {/* Link para suporte WhatsApp */}
          <div className="mt-8 pt-6 border-t border-[#EAE2D5]">
            <a
              href="https://wa.me/5561991227441?text=Ol%C3%A1%2C%20acabei%20de%20fazer%20o%20pedido%20no%20site%20e%20gostaria%20de%20informa%C3%A7%C3%B5es"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#7C2D12] hover:text-[#5B210B] transition-colors"
            >
              <MessageCircle size={15} />
              <span>Precisa de ajuda com o seu pedido? Chame no WhatsApp</span>
            </a>
          </div>
        </motion.div>
      </main>

      <Footer />
    </div>
  );
};

export default CheckoutSuccessPage;
