import { useState, useEffect } from "react";
import { Plus, Tag, Trash2, Pencil, X, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { getCoupons, createCoupon, updateCoupon, deleteCoupon } from "@/services/adminService";

export default function AdminCouponsPage() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [form, setForm] = useState({ code: "", type: "percentage", value: "", min_purchase: "", max_uses: "", expires_at: "" });
  const [editCoupon, setEditCoupon] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({ code: "", type: "percentage", value: "", min_purchase: "", max_uses: "", expires_at: "", is_active: true });

  const load = () => getCoupons().then((r) => setCoupons(r.data || []));
  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!form.code) { toast({ title: "Informe o código", variant: "destructive" }); return; }
    const { error } = await createCoupon({
      code: form.code.toUpperCase(),
      type: form.type,
      value: Number(form.value) || 0,
      min_purchase: Number(form.min_purchase) || 0,
      max_uses: Number(form.max_uses) || 100,
      expires_at: form.expires_at || new Date(Date.now() + 90 * 86400000).toISOString(),
    });
    if (error) { toast({ title: "Erro", description: error, variant: "destructive" }); return; }
    toast({ title: "Cupom criado!" });
    setForm({ code: "", type: "percentage", value: "", min_purchase: "", max_uses: "", expires_at: "" });
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteCoupon(id);
    toast({ title: "Cupom removido" });
    load();
  };

  const openEdit = (c: any) => {
    setEditCoupon(c);
    setEditForm({
      code: c.code,
      type: c.type,
      value: String(c.value),
      min_purchase: String(c.min_purchase),
      max_uses: String(c.max_uses),
      expires_at: c.expires_at ? c.expires_at.split("T")[0] : "",
      is_active: c.is_active,
    });
  };

  const handleUpdate = async () => {
    if (!editCoupon) return;
    const { error } = await updateCoupon(editCoupon.id, {
      code: editForm.code.toUpperCase(),
      type: editForm.type,
      value: Number(editForm.value) || 0,
      min_purchase: Number(editForm.min_purchase) || 0,
      max_uses: Number(editForm.max_uses) || 100,
      expires_at: editForm.expires_at ? new Date(editForm.expires_at).toISOString() : null,
      is_active: editForm.is_active,
    });
    if (error) { toast({ title: "Erro", description: error, variant: "destructive" }); return; }
    toast({ title: "Cupom atualizado!" });
    setEditCoupon(null);
    load();
  };

  return (
    <>
      <Tabs defaultValue="list" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-2xl font-serif font-bold">Cupons</h2>
          <TabsList><TabsTrigger value="list">Todos</TabsTrigger><TabsTrigger value="create">Criar Cupom</TabsTrigger></TabsList>
        </div>

        <TabsContent value="list">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead><TableHead>Desconto</TableHead>
                    <TableHead className="hidden md:table-cell">Mín. Compra</TableHead>
                    <TableHead className="hidden md:table-cell">Uso</TableHead>
                    <TableHead className="hidden md:table-cell">Validade</TableHead>
                    <TableHead>Status</TableHead><TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {coupons.map((c: any) => (
                    <TableRow key={c.id}>
                      <TableCell><div className="flex items-center gap-2"><Tag className="h-3.5 w-3.5 text-muted-foreground" /><span className="font-mono font-medium text-sm">{c.code}</span></div></TableCell>
                      <TableCell className="font-medium">{c.type === "percentage" ? `${c.value}%` : `R$ ${Number(c.value).toFixed(2).replace(".", ",")}`}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">R$ {Number(c.min_purchase).toFixed(2).replace(".", ",")}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{c.used_count}/{c.max_uses}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{c.expires_at ? new Date(c.expires_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                      <TableCell><Badge variant={c.is_active ? "default" : "secondary"}>{c.is_active ? "Ativo" : "Inativo"}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)}><Pencil className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create">
          <div className="grid lg:grid-cols-[1fr_360px] gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Novo Cupom</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label>Código do Cupom</Label><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MINAS20" className="font-mono uppercase" /></div>
                  <div className="space-y-2"><Label>Tipo de Desconto</Label>
                    <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="percentage">Percentual (%)</SelectItem><SelectItem value="fixed">Valor Fixo (R$)</SelectItem></SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-2"><Label>Valor</Label><Input type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
                  <div className="space-y-2"><Label>Mínimo (R$)</Label><Input type="number" value={form.min_purchase} onChange={(e) => setForm({ ...form, min_purchase: e.target.value })} /></div>
                  <div className="space-y-2"><Label>Uso Máximo</Label><Input type="number" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} /></div>
                </div>
                <div className="space-y-2"><Label>Data de Validade</Label><Input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></div>
                <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" />Criar Cupom</Button>
              </CardContent>
            </Card>
            <Card className="hidden lg:block h-fit sticky top-20">
              <CardHeader><CardTitle className="text-base">Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="rounded-lg border border-dashed border-border p-4 text-center space-y-2">
                  <Tag className="h-8 w-8 mx-auto text-secondary" />
                  <p className="font-mono font-bold text-lg">{form.code || "CÓDIGO"}</p>
                  <p className="text-sm text-muted-foreground">{form.type === "percentage" ? `${form.value || 0}% de desconto` : `R$ ${Number(form.value || 0).toFixed(2).replace(".", ",")} de desconto`}</p>
                  {form.min_purchase && <p className="text-xs text-muted-foreground">Compra mínima R$ {Number(form.min_purchase).toFixed(2).replace(".", ",")}</p>}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Modal */}
      <Dialog open={!!editCoupon} onOpenChange={(o) => !o && setEditCoupon(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Pencil className="h-4 w-4" /> Editar Cupom</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Código</Label><Input value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value })} className="font-mono uppercase" /></div>
              <div className="space-y-2"><Label>Tipo</Label>
                <Select value={editForm.type} onValueChange={(v) => setEditForm({ ...editForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="percentage">Percentual (%)</SelectItem><SelectItem value="fixed">Valor Fixo (R$)</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-2"><Label>Valor</Label><Input type="number" value={editForm.value} onChange={(e) => setEditForm({ ...editForm, value: e.target.value })} /></div>
              <div className="space-y-2"><Label>Mínimo (R$)</Label><Input type="number" value={editForm.min_purchase} onChange={(e) => setEditForm({ ...editForm, min_purchase: e.target.value })} /></div>
              <div className="space-y-2"><Label>Uso Máximo</Label><Input type="number" value={editForm.max_uses} onChange={(e) => setEditForm({ ...editForm, max_uses: e.target.value })} /></div>
            </div>
            <div className="space-y-2"><Label>Data de Validade</Label><Input type="date" value={editForm.expires_at} onChange={(e) => setEditForm({ ...editForm, expires_at: e.target.value })} /></div>
            <div className="flex items-center gap-3">
              <Switch checked={editForm.is_active} onCheckedChange={(v) => setEditForm({ ...editForm, is_active: v })} />
              <Label>Cupom ativo</Label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditCoupon(null)}><X className="h-4 w-4 mr-1" />Cancelar</Button>
              <Button onClick={handleUpdate}><Save className="h-4 w-4 mr-1" />Salvar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
