import { useState, useEffect, useRef } from "react";
import { Plus, Edit, Trash2, GripVertical, Layers, Upload, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface CategoryForm {
  name: string;
  slug: string;
  emoji: string;
  image_url: string;
  sort_order: string;
  parent_slug: string;
}

const emptyForm: CategoryForm = { name: "", slug: "", emoji: "", image_url: "", sort_order: "0", parent_slug: "" };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [productCounts, setProductCounts] = useState<Record<string, number>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryForm>({ ...emptyForm });
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const loadData = async () => {
    const [c, p] = await Promise.all([
      supabase.from("categories").select("*").order("sort_order"),
      supabase.from("products").select("category_id"),
    ]);
    setCategories(c.data || []);
    const counts: Record<string, number> = {};
    (p.data || []).forEach((prod: any) => { counts[prod.category_id] = (counts[prod.category_id] || 0) + 1; });
    setProductCounts(counts);
  };

  useEffect(() => { loadData(); }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setImagePreview("");
    setDialogOpen(true);
  };

  const openEdit = (cat: any) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      emoji: cat.emoji || "",
      image_url: cat.image_url || "",
      sort_order: String(cat.sort_order ?? 0),
      parent_slug: cat.parent_slug || "",
    });
    setImagePreview(cat.image_url || "");
    setDialogOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Selecione uma imagem válida", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Imagem muito grande", description: "Máximo 5MB", variant: "destructive" });
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { data, error } = await supabase.storage.from("categories").upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    });

    setUploading(false);
    if (error) {
      toast({ title: "Erro no upload", description: error.message, variant: "destructive" });
      return;
    }

    const { data: urlData } = supabase.storage.from("categories").getPublicUrl(data.path);
    setForm((prev) => ({ ...prev, image_url: urlData.publicUrl }));
    setImagePreview(urlData.publicUrl);
  };

  const handleRemoveImage = () => {
    setForm((prev) => ({ ...prev, image_url: "" }));
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast({ title: "Nome é obrigatório", variant: "destructive" });
      return;
    }
    const slug = form.slug || form.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const payload = {
      name: form.name.trim(),
      slug,
      emoji: form.emoji || null,
      image_url: form.image_url || null,
      sort_order: Number(form.sort_order) || 0,
    };

    if (editingId) {
      const { error } = await supabase.from("categories").update(payload).eq("id", editingId);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Categoria atualizada!" });
    } else {
      const { error } = await supabase.from("categories").insert(payload);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
      toast({ title: "Categoria criada!" });
    }
    setDialogOpen(false);
    loadData();
  };

  const handleDelete = async (id: number, name: string) => {
    const count = productCounts[categories.find((c) => c.id === id)?.slug] || 0;
    if (count > 0) {
      toast({ title: `Não é possível excluir "${name}"`, description: `${count} produto(s) vinculado(s).`, variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Categoria removida" });
    loadData();
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === categories.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(categories.map((c) => c.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    const blocked = categories.filter((c) => selectedIds.has(c.id) && (productCounts[c.slug] || 0) > 0);
    if (blocked.length > 0) {
      toast({ title: "Não é possível excluir", description: `${blocked.map((b) => b.name).join(", ")} possui produtos vinculados.`, variant: "destructive" });
      return;
    }
    if (!confirm(`Tem certeza que deseja excluir ${selectedIds.size} categoria(s)?`)) return;
    setDeleting(true);
    const ids = Array.from(selectedIds);
    const { error } = await supabase.from("categories").delete().in("id", ids);
    setDeleting(false);
    if (error) { toast({ title: "Erro ao excluir", description: error.message, variant: "destructive" }); return; }
    toast({ title: `${ids.length} categoria(s) excluída(s)` });
    setSelectedIds(new Set());
    loadData();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Layers className="h-6 w-6 text-accent" />
          <h2 className="text-2xl font-serif font-bold">Categorias</h2>
          <Badge variant="outline" className="text-xs">{categories.length} itens</Badge>
        </div>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <Button variant="destructive" size="sm" onClick={handleBulkDelete} disabled={deleting}>
              <Trash2 className="h-4 w-4 mr-2" />
              {deleting ? "Excluindo..." : `Excluir ${selectedIds.size}`}
            </Button>
          )}
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Nova categoria</Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        "No cardápio" segue a regra da vitrine: categorias com produtos
        aparecem; sem produtos, ficam ocultas. Não há um botão de
        exibir/ocultar por categoria no banco — a exibição depende dos
        produtos cadastrados.
      </p>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 px-3">
                  <Checkbox
                    checked={categories.length > 0 && selectedIds.size === categories.length}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Selecionar todas"
                  />
                </TableHead>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead className="hidden md:table-cell">Slug</TableHead>
                <TableHead className="hidden md:table-cell">Imagem</TableHead>
                <TableHead>Produtos</TableHead>
                <TableHead className="hidden md:table-cell">No cardápio</TableHead>
                <TableHead className="hidden sm:table-cell">Ordem</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c, i) => (
                <TableRow key={c.id} className={`group ${selectedIds.has(c.id) ? "bg-primary/5" : ""}`}>
                  <TableCell className="px-3">
                    <Checkbox
                      checked={selectedIds.has(c.id)}
                      onCheckedChange={() => toggleSelect(c.id)}
                      aria-label={`Selecionar ${c.name}`}
                    />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    <GripVertical className="h-4 w-4 opacity-30 group-hover:opacity-60" />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{c.emoji || "📦"}</span>
                      <span className="font-medium text-sm">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{c.slug}</code>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    {c.image_url ? (
                      <img src={c.image_url} alt="" className="h-8 w-12 rounded object-cover border border-border" />
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">{productCounts[c.slug] || 0}</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant={(productCounts[c.slug] || 0) > 0 ? "default" : "secondary"} className="text-xs">
                      {(productCounts[c.slug] || 0) > 0 ? "Exibida" : "Oculta (sem produtos)"}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">{c.sort_order}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-0.5 opacity-60 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)}><Edit className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(c.id, c.name)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {categories.length === 0 && (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Nenhuma categoria cadastrada.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">{editingId ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nome <span className="text-destructive">*</span></Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Queijos Artesanais" />
              </div>
              <div className="space-y-2">
                <Label>Slug</Label>
                <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="queijos-artesanais" />
                <p className="text-xs text-muted-foreground">Gerado automaticamente se vazio</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Emoji / Ícone</Label>
                <Input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} placeholder="🧀" />
              </div>
              <div className="space-y-2">
                <Label>Ordem de exibição</Label>
                <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} placeholder="0" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Categoria pai</Label>
              <Select value={form.parent_slug} onValueChange={(v) => setForm({ ...form, parent_slug: v })}>
                <SelectTrigger><SelectValue placeholder="Nenhuma (categoria raiz)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhuma (raiz)</SelectItem>
                  {categories.filter((c) => c.id !== editingId).map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>{c.emoji} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Imagem da categoria</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
              />
              {imagePreview ? (
                <div className="relative inline-block">
                  <img src={imagePreview} alt="" className="h-24 w-36 rounded-lg object-cover border border-border" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                    onClick={handleRemoveImage}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-24 border-dashed flex flex-col gap-1"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">
                    {uploading ? "Enviando..." : "Clique para enviar imagem"}
                  </span>
                </Button>
              )}
            </div>
            <Separator />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>{editingId ? "Salvar alterações" : "Criar categoria"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
