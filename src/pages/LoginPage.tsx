import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { LogIn, UserPlus, Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";

type Tab = "login" | "register" | "forgot" | "check-email";

export default function LoginPage() {
  const { user, loading, signIn, signUp } = useAuth();
  const { cartCount, cartBounce } = useCart();
  const { toast } = useToast();
  const location = useLocation();
  const [tab, setTab] = useState<Tab>("login");
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Smart redirect: go back to where user came from
  const redirectTo = (location.state as { from?: string })?.from || "/minha-conta";

  if (!loading && user) return <Navigate to={redirectTo} replace />;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);
    if (error) {
      toast({ title: "Erro ao entrar", description: error, variant: "destructive" });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Senhas não conferem", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "A senha deve ter pelo menos 6 caracteres", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await signUp(email, password, fullName);
    if (error) {
      setSubmitting(false);
      toast({ title: "Erro no cadastro", description: error, variant: "destructive" });
      return;
    }

    // Auto sign-in immediately so user is not blocked from completing purchase
    const loginRes = await signIn(email, password);
    setSubmitting(false);
    if (!loginRes.error) {
      toast({ title: "Conta criada com sucesso!", description: "Você já está conectado." });
    } else {
      setTab("check-email");
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Erro", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "E-mail enviado", description: "Verifique sua caixa de entrada para redefinir a senha." });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />
      <div className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md bg-card rounded-2xl shadow-sm border border-border/50 p-8">

          {/* Check email confirmation screen */}
          {tab === "check-email" && (
            <div className="text-center space-y-4 py-4">
              <div className="w-16 h-16 rounded-full bg-accent/15 flex items-center justify-center mx-auto">
                <CheckCircle2 size={32} className="text-accent" />
              </div>
              <h2 className="font-serif-display text-xl text-foreground">Verifique seu e-mail</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Enviamos um link de confirmação para <strong className="text-foreground">{email}</strong>.
                <br />Clique no link do e-mail para ativar sua conta.
              </p>
              <p className="text-xs text-muted-foreground">
                Não recebeu? Verifique a pasta de spam ou{" "}
                <button type="button" onClick={() => setTab("register")} className="text-accent hover:underline">
                  tente novamente
                </button>.
              </p>
              <Button variant="outline" className="mt-4" onClick={() => setTab("login")}>
                Voltar ao login
              </Button>
            </div>
          )}

          {tab !== "check-email" && (
            <>
              {/* Tab switcher */}
              <div className="flex gap-1 mb-8 bg-muted/50 p-1 rounded-xl">
                <button
                  onClick={() => setTab("login")}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${tab === "login" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Entrar
                </button>
                <button
                  onClick={() => setTab("register")}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${tab === "register" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  Criar conta
                </button>
              </div>

              {tab === "login" && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">E-mail</Label>
                    <Input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password">Senha</Label>
                    <Input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
                  </div>
                  <Button type="submit" className="w-full gap-2" disabled={submitting}>
                    <LogIn size={16} />
                    {submitting ? "Entrando…" : "Entrar"}
                  </Button>
                  <button type="button" onClick={() => setTab("forgot")} className="text-sm text-accent hover:underline w-full text-center mt-2">
                    Esqueci minha senha
                  </button>
                </form>
              )}

              {tab === "register" && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Nome completo</Label>
                    <Input id="reg-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="João Mineiro" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">E-mail</Label>
                    <Input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password">Senha</Label>
                    <Input id="reg-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-confirm">Confirmar senha</Label>
                    <Input id="reg-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Repita a senha" required />
                  </div>
                  <Button type="submit" className="w-full gap-2" disabled={submitting}>
                    <UserPlus size={16} />
                    {submitting ? "Criando…" : "Criar conta"}
                  </Button>
                </form>
              )}

              {tab === "forgot" && (
                <form onSubmit={handleForgot} className="space-y-4">
                  <p className="text-sm text-muted-foreground">Informe seu e-mail para receber o link de redefinição de senha.</p>
                  <div className="space-y-1.5">
                    <Label htmlFor="forgot-email">E-mail</Label>
                    <Input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" required />
                  </div>
                  <Button type="submit" className="w-full gap-2" disabled={submitting}>
                    <Mail size={16} />
                    {submitting ? "Enviando…" : "Enviar link"}
                  </Button>
                  <button type="button" onClick={() => setTab("login")} className="text-sm text-accent hover:underline w-full text-center mt-2">
                    Voltar ao login
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
