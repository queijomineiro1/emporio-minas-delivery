import { useState, useEffect, useCallback } from "react";
import { MapPin, Plus, Pencil, Trash2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Address {
  id: number;
  label: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zip_code: string;
  type: string;
  is_default: boolean;
}

const emptyForm = { label: "Casa", street: "", number: "", complement: "", neighborhood: "", city: "", state: "MG", zip_code: "", type: "shipping" };

export default function EnderecosPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  const fetchAddresses = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .order("is_default", { ascending: false });
    setAddresses(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

  const lookupCep = async (cep: string) => {
    const clean = cep.replace(/\D/g, "");
    if (clean.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setForm((f) => ({ ...f, street: data.logradouro || f.street, neighborhood: data.bairro || f.neighborhood, city: data.localidade || f.city, state: data.uf || f.state }));
      }
    } catch { /* ignore */ }
  };

  const openNew = () => {
    setEditId(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (a: Address) => {
    setEditId(a.id);
    setForm({ label: a.label, street: a.street, number: a.number, complement: a.complement || "", neighborhood: a.neighborhood, city: a.city, state: a.state, zip_code: a.zip_code, type: a.type });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const payload = { ...form, user_id: user.id };

    if (editId) {
      await supabase.from("addresses").update(payload).eq("id", editId);
    } else {
      await supabase.from("addresses").insert(payload);
    }
    setSaving(false);
    setDialogOpen(false);
    fetchAddresses();
    toast({ title: editId ? "Endereço atualizado" : "Endereço adicionado" });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await supabase.from("addresses").delete().eq("id", deleteId);
    setDeleteId(null);
    fetchAddresses();
    toast({ title: "Endereço removido" });
  };

  const handleSetDefault = async (id: number) => {
    if (!user) return;
    // Unset all defaults first
    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
    await supabase.from("addresses").update({ is_default: true }).eq("id", id);
    fetchAddresses();
    toast({ title: "Endereço padrão atualizado" });
  };

  const shippingAddresses = addresses.filter((a) => a.type === "shipping");
  const billingAddresses = addresses.filter((a) => a.type === "billing");

  if (loading) return <p className="text-muted-foreground text-sm py-8 text-center">Carregando endereços…</p>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-serif-display text-foreground flex items-center gap-2">
          <MapPin size={22} className="text-accent" />
          Meus Endereços
        </h2>
        <Button size="sm" className="gap-1" onClick={openNew}>
          <Plus size={16} /> Novo endereço
        </Button>
      </div>

      {addresses.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <MapPin size={40} className="mx-auto mb-3 opacity-40" />
          <p>Você ainda não cadastrou nenhum endereço.</p>
        </div>
      )}

      {shippingAddresses.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Entrega</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {shippingAddresses.map((a) => (
              <AddressCard key={a.id} address={a} onEdit={() => openEdit(a)} onDelete={() => setDeleteId(a.id)} onSetDefault={() => handleSetDefault(a.id)} />
            ))}
          </div>
        </section>
      )}

      {billingAddresses.length > 0 && (
        <section>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Cobrança</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {billingAddresses.map((a) => (
              <AddressCard key={a.id} address={a} onEdit={() => openEdit(a)} onDelete={() => setDeleteId(a.id)} onSetDefault={() => handleSetDefault(a.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Add/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editId ? "Editar" : "Adicionar"} Endereço</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleSave}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Apelido</Label>
                <Input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="Ex: Casa" />
              </div>
              <div className="space-y-1.5">
                <Label>CEP</Label>
                <Input value={form.zip_code} onChange={(e) => { const v = e.target.value; setForm((f) => ({ ...f, zip_code: v })); lookupCep(v); }} placeholder="00000-000" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Rua</Label>
                <Input value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Número</Label>
                <Input value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Complemento</Label>
              <Input value={form.complement} onChange={(e) => setForm((f) => ({ ...f, complement: e.target.value }))} placeholder="Apto, Bloco..." />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Bairro</Label>
                <Input value={form.neighborhood} onChange={(e) => setForm((f) => ({ ...f, neighborhood: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Cidade</Label>
                <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>UF</Label>
                <Input maxLength={2} value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value.toUpperCase() }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <div className="flex gap-3">
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" checked={form.type === "shipping"} onChange={() => setForm((f) => ({ ...f, type: "shipping" }))} /> Entrega
                </label>
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="radio" checked={form.type === "billing"} onChange={() => setForm((f) => ({ ...f, type: "billing" }))} /> Cobrança
                </label>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? "Salvando…" : "Salvar endereço"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover endereço?</AlertDialogTitle>
            <AlertDialogDescription>Essa ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function AddressCard({ address, onEdit, onDelete, onSetDefault }: { address: Address; onEdit: () => void; onDelete: () => void; onSetDefault: () => void }) {
  return (
    <div className="bg-muted/30 rounded-xl p-5 border border-border/50 relative">
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium text-accent bg-accent/15 px-2 py-0.5 rounded-full">{address.label}</span>
        {address.is_default && (
          <span className="text-xs font-medium text-secondary bg-secondary/15 px-2 py-0.5 rounded-full flex items-center gap-1">
            <Star size={10} /> Padrão
          </span>
        )}
      </div>
      <p className="text-sm text-foreground mt-3 leading-relaxed">
        {address.street}, {address.number}
        {address.complement && ` — ${address.complement}`}<br />
        {address.neighborhood}, {address.city} – {address.state}<br />
        CEP: {address.zip_code}
      </p>
      <div className="flex gap-2 mt-3">
        <Button variant="ghost" size="sm" onClick={onEdit} className="text-accent hover:text-accent">
          <Pencil size={14} /> Editar
        </Button>
        <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive hover:text-destructive">
          <Trash2 size={14} /> Remover
        </Button>
        {!address.is_default && (
          <Button variant="ghost" size="sm" onClick={onSetDefault} className="text-secondary hover:text-secondary">
            <Star size={14} /> Tornar padrão
          </Button>
        )}
      </div>
    </div>
  );
}
