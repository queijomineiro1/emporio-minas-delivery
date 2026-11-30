import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "emporio_cookie_consent";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(STORAGE_KEY);
    if (!consent) {
      // Pequeno delay para animação suave
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = (level: "all" | "essential") => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ level, date: new Date().toISOString() }));
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Consentimento de Cookies LGPD"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 animate-in fade-in slide-in-from-bottom-5 duration-300"
    >
      <div className="bg-background/95 backdrop-blur-md border border-border shadow-2xl rounded-2xl p-5 text-foreground">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-accent/10 text-accent flex-shrink-0 mt-0.5">
            <Cookie size={20} />
          </div>
          <div className="flex-1 space-y-1">
            <h3 className="text-sm font-semibold flex items-center gap-1.5 font-serif-display text-foreground">
              Privacidade & Cookies
              <ShieldCheck size={14} className="text-accent inline" />
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Utilizamos cookies essenciais e analíticos para aprimorar sua experiência e recomendar os melhores queijos artesanais de Minas, em conformidade com a LGPD. Saiba mais em nossos{" "}
              <Link to="/termos" className="text-accent underline underline-offset-2 hover:text-wood-light">
                Termos & Privacidade
              </Link>.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-border/50">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleAccept("essential")}
            className="text-xs h-8 text-muted-foreground hover:text-foreground"
          >
            Essenciais
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handleAccept("all")}
            className="text-xs h-8 bg-accent text-accent-foreground hover:bg-accent/90"
          >
            Aceitar Todos
          </Button>
        </div>
      </div>
    </div>
  );
}
