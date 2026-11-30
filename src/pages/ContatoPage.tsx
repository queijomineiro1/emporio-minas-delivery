import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { sendContactEmail } from "@/services/emailService";
import { Mail, Phone, MapPin, Send, CheckCircle } from "lucide-react";

export default function ContatoPage() {
  const { toast } = useToast();
  const { cartCount, cartBounce } = useCart();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast({ title: "Preencha todos os campos", variant: "destructive" });
      return;
    }

    setLoading(true);
    const result = await sendContactEmail(form);
    setLoading(false);

    if (result.success) {
      setSent(true);
      setForm({ name: "", email: "", message: "" });
      toast({ title: "Mensagem enviada!", description: "Retornaremos em breve." });
    } else {
      toast({ title: "Erro ao enviar", description: result.error, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />
      <main className="flex-1 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h1 className="text-3xl md:text-4xl font-bold font-serif-display text-[hsl(20,30%,18%)]">
              Fale <span className="text-[hsl(40,50%,42%)]">Conosco</span>
            </h1>
            <div className="w-10 h-[2px] bg-[hsl(40,50%,42%)] mt-2 mx-auto rounded-full" />
            <p className="text-muted-foreground mt-3">Estamos prontos para te atender</p>
          </div>

          <div className="grid md:grid-cols-5 gap-8">
            {/* Info */}
            <div className="md:col-span-2 space-y-6">
              <div
                className="rounded-xl p-6 space-y-5"
                style={{ background: "rgba(255,248,235,0.65)", backdropFilter: "blur(3px)" }}
              >
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[hsl(40,50%,42%)] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-[hsl(20,30%,18%)]">Endereço</p>
                    <p className="text-sm text-muted-foreground">Minas Gerais, Brasil</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[hsl(40,50%,42%)] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-[hsl(20,30%,18%)]">Telefone / WhatsApp</p>
                    <p className="text-sm text-muted-foreground">(61) 99122-7441</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[hsl(40,50%,42%)] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-[hsl(20,30%,18%)]">Email</p>
                    <p className="text-sm text-muted-foreground">emporioqueijomineirobr@gmail.com</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Form */}
            <div className="md:col-span-3">
              {sent ? (
                <div
                  className="rounded-xl p-10 text-center space-y-4"
                  style={{ background: "rgba(255,248,235,0.65)", backdropFilter: "blur(3px)" }}
                >
                  <CheckCircle className="w-12 h-12 text-green-600 mx-auto" />
                  <h2 className="text-xl font-bold text-[hsl(20,30%,18%)]">Mensagem enviada!</h2>
                  <p className="text-muted-foreground">Retornaremos o mais breve possível.</p>
                  <Button variant="outline" onClick={() => setSent(false)}>
                    Enviar outra mensagem
                  </Button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-xl p-6 space-y-4"
                  style={{ background: "rgba(255,248,235,0.65)", backdropFilter: "blur(3px)" }}
                >
                  <div className="space-y-2">
                    <Label htmlFor="name">Nome</Label>
                    <Input
                      id="name"
                      placeholder="Seu nome completo"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      maxLength={200}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="seu@email.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Mensagem</Label>
                    <Textarea
                      id="message"
                      placeholder="Como podemos ajudar?"
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      maxLength={5000}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full gap-2">
                    <Send className="w-4 h-4" />
                    {loading ? "Enviando..." : "Enviar mensagem"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
