import { useState, useEffect } from "react";
import { UserCog, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { maskCpf, maskPhone } from "@/lib/masks";

export default function DetalhesContaPage() {
  const { toast } = useToast();
  const { profile, user, refreshProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    cpf: "",
    birthday: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (profile) {
      setForm((f) => ({
        ...f,
        fullName: profile.full_name || "",
        phone: profile.phone || "",
        cpf: profile.cpf || "",
        birthday: (profile as any).birthday || "",
      }));
    }
  }, [profile]);

  const handleChange = (field: string, value: string) => {
    if (field === "phone") value = maskPhone(value);
    if (field === "cpf") value = maskCpf(value);
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        full_name: form.fullName,
        phone: form.phone,
        cpf: form.cpf,
        birthday: form.birthday || null,
        updated_at: new Date().toISOString(),
      } as any)
      .eq("id", user.id);

    if (profileError) {
      toast({ title: "Erro ao salvar", description: profileError.message, variant: "destructive" });
      setSaving(false);
      return;
    }

    if (form.newPassword) {
      if (form.newPassword !== form.confirmPassword) {
        toast({ title: "Senhas não conferem", variant: "destructive" });
        setSaving(false);
        return;
      }
      if (form.newPassword.length < 6) {
        toast({ title: "A senha deve ter pelo menos 6 caracteres", variant: "destructive" });
        setSaving(false);
        return;
      }
      const { error: passError } = await supabase.auth.updateUser({ password: form.newPassword });
      if (passError) {
        toast({ title: "Erro ao alterar senha", description: passError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      setForm((f) => ({ ...f, newPassword: "", confirmPassword: "" }));
    }

    await refreshProfile();
    setSaving(false);
    toast({ title: "Dados atualizados", description: "Suas alterações foram salvas com sucesso." });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-serif-display text-foreground flex items-center gap-2">
        <UserCog size={22} className="text-accent" />
        Detalhes da Conta
      </h2>

      <form onSubmit={handleSubmit} className="space-y-8 max-w-lg">
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Informações Pessoais</h3>
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Nome completo</Label>
            <Input id="fullName" value={form.fullName} onChange={(e) => handleChange("fullName", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cpf">CPF</Label>
            <Input id="cpf" value={form.cpf} onChange={(e) => handleChange("cpf", e.target.value)} placeholder="000.000.000-00" inputMode="numeric" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Telefone</Label>
            <Input id="phone" value={form.phone} onChange={(e) => handleChange("phone", e.target.value)} placeholder="(00) 00000-0000" inputMode="tel" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="birthday">Data de Nascimento</Label>
            <Input id="birthday" type="date" value={form.birthday} onChange={(e) => handleChange("birthday", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" type="email" value={user?.email || ""} disabled className="opacity-60" />
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Alteração de Senha</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="newPassword">Nova senha</Label>
              <Input id="newPassword" type="password" value={form.newPassword} onChange={(e) => handleChange("newPassword", e.target.value)} placeholder="Nova senha" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirmar senha</Label>
              <Input id="confirmPassword" type="password" value={form.confirmPassword} onChange={(e) => handleChange("confirmPassword", e.target.value)} placeholder="Confirmar" />
            </div>
          </div>
        </section>

        <Button type="submit" className="gap-2" disabled={saving}>
          <Save size={16} />
          {saving ? "Salvando…" : "Salvar alterações"}
        </Button>
      </form>
    </div>
  );
}
