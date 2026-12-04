import { Instagram, Facebook, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "@/assets/logo-emporio-oficial.png";

const Footer = () => {
  return (
    <footer className="bg-[#0c0c0c] text-white pt-16 pb-8 border-t border-white/10">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Col 1 — Brand */}
          <div className="lg:col-span-1">
            <Link
              to="/"
              aria-label="Ir para a página inicial"
              className="inline-block hover:opacity-90 transition-opacity mb-4"
            >
              <img
                src={logo}
                alt="Empório Minas — Delícias De Minas Gerais"
                className="h-16 w-auto object-contain"
              />
            </Link>
            <p className="font-sans-body text-xs text-white/60 leading-relaxed max-w-xs">
              Levamos a alma e a tradição de Minas Gerais direto para a sua mesa, com queijos artesanais, doces e sabores inesquecíveis.
            </p>
          </div>

          {/* Col 2 — Institucional */}
          <div>
            <h4 className="font-serif-display text-sm font-semibold mb-4 tracking-wide text-[#C98D1B]">
              Institucional
            </h4>
            <ul className="space-y-2.5 font-sans-body text-xs text-white/70">
              <li>
                <Link to="/sobre" className="hover:text-white transition-colors">
                  Nossa História
                </Link>
              </li>
              <li>
                <Link to="/sobre" className="hover:text-white transition-colors">
                  Nossos Produtores
                </Link>
              </li>
              <li>
                <Link to="/termos" className="hover:text-white transition-colors">
                  Política de Privacidade
                </Link>
              </li>
              <li>
                <Link to="/politica-troca" className="hover:text-white transition-colors">
                  Trocas e Devoluções
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3 — Atendimento */}
          <div>
            <h4 className="font-serif-display text-sm font-semibold mb-4 tracking-wide text-[#C98D1B]">
              Atendimento
            </h4>
            <ul className="space-y-2.5 font-sans-body text-xs text-white/70">
              <li>
                <Link to="/contato" className="hover:text-white transition-colors">
                  Fale Conosco
                </Link>
              </li>
              <li>
                <Link to="/sobre" className="hover:text-white transition-colors">
                  Perguntas Frequentes
                </Link>
              </li>
              <li>
                <Link to="/minha-conta/pedidos" className="hover:text-white transition-colors">
                  Acompanhar Pedido
                </Link>
              </li>
              <li>
                <a
                  href="https://wa.me/5561991227441"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#C98D1B] transition-colors inline-flex items-center gap-1"
                >
                  WhatsApp Atendimento
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4 — Formas de Pagamento */}
          <div>
            <h4 className="font-serif-display text-sm font-semibold mb-4 tracking-wide text-[#C98D1B]">
              Formas de Pagamento
            </h4>
            <div className="flex flex-wrap gap-2 items-center">
              {/* Pix Badge */}
              <div className="bg-white rounded-md px-2.5 py-1.5 flex items-center justify-center shadow-xs">
                <span className="font-bold text-[11px] text-[#00bdae] tracking-tight">PIX</span>
              </div>
              {/* Visa Badge */}
              <div className="bg-white rounded-md px-2.5 py-1.5 flex items-center justify-center shadow-xs">
                <span className="font-extrabold italic text-[11px] text-[#1a1f71] tracking-tighter">VISA</span>
              </div>
              {/* Mastercard Badge */}
              <div className="bg-white rounded-md px-2 py-1 flex items-center justify-center gap-0.5 shadow-xs">
                <span className="w-3 h-3 rounded-full bg-[#eb001b] inline-block -mr-1.5 opacity-90"></span>
                <span className="w-3 h-3 rounded-full bg-[#f79e1b] inline-block opacity-90"></span>
              </div>
              {/* Elo Badge */}
              <div className="bg-white rounded-md px-2.5 py-1.5 flex items-center justify-center shadow-xs">
                <span className="font-black text-[11px] text-[#000000] tracking-tight">elo</span>
              </div>
            </div>
            <p className="font-sans-body text-[11px] text-white/50 mt-3">
              Ambiente 100% criptografado e seguro.
            </p>
          </div>

          {/* Col 5 — Redes Sociais & Assinatura */}
          <div>
            <h4 className="font-serif-display text-sm font-semibold mb-4 tracking-wide text-[#C98D1B]">
              Redes Sociais
            </h4>
            <div className="flex gap-2.5 mb-6">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#C98D1B] hover:text-black transition-colors"
              >
                <Instagram size={17} />
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#C98D1B] hover:text-black transition-colors"
              >
                <Facebook size={17} />
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#C98D1B] hover:text-black transition-colors"
              >
                <Youtube size={17} />
              </a>
            </div>

            {/* Assinatura Poética */}
            <div className="pt-2">
              <p className="font-script text-xl lg:text-2xl text-white/90 leading-tight">
                Leve um pedacinho de Minas para sua casa! <span className="text-[#C91F26]">♥</span>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-sans-body text-white/50">
          <span>© 2026 Empório Minas. Todos os direitos reservados.</span>
          <span className="flex items-center gap-1">
            Minas Gerais <span className="text-[#C91F26]">♥</span> Brasil
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
