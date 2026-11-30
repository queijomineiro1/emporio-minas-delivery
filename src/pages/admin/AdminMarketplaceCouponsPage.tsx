import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, ExternalLink, Copy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { PlatformBadge, PlatformIcon, PLATFORMS } from "@/components/admin/marketplace/PlatformConfig";

interface Campaign {
  id: number;
  platform: string;
  campaign_name: string;
  affiliate_url: string;
  affiliate_code: string;
  is_active: boolean;
  notes: string;
  created_at: string;
}

const emptyCampaign = {
  platform: "shopee",
  campaign_name: "",
  affiliate_url: "",
  affiliate_code: "",
  is_active: true,
  notes: "",
};

export default function AdminMarketplaceCouponsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyCampaign);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    const { data } = await supabase.from("affiliate_campaigns").select("*").order("created_at", { ascending: false });
    setCampaigns((data as Campaign[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openNew = () => {
    setForm(emptyCampaign);
    setEditingId(null);
    setDialogOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setForm({
      platform: c.platform,
      campaign_name: c.campaign_name,
      affiliate_url: c.affiliate_url,
      affiliate_code: c.affiliate_code,
      is_active: c.is_active,
      notes: c.notes,
    });
    setEditingId(c.id);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.campaign_name.trim() || !form.affiliate_url.trim()) {
      toast({ title: "Preencha campanha e link", variant: "destructive" });
      return;
    }
    setSaving(true);
    if (editingId) {
      const { error } = await supabase.from("affiliate_campaigns")
        .update({ ...form, updated_at: new Date().toISOString() })
        .eq("id", editingId);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); setSaving(false); return; }
      toast({ title: "Campanha atualizada!" });
    } else {
      const { error } = await supabase.from("affiliate_campaigns").insert(form);
      if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); setSaving(false); return; }
      toast({ title: "Campanha criada!" });
    }
    setSaving(false);
    setDialogOpen(false);
    fetchData();
  };

  const handleDelete = async (id: number) => {
    const { error } = await supabase.from("affiliate_campaigns").delete().eq("id", id);
    if (error) { toast({ title: "Erro ao excluir", variant: "destructive" }); return; }
    toast({ title: "Campanha excluída" });
    fetchData();
  };

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast({ title: "Link copiado!" });
  };

  const filtered = search.trim()
    ? campaigns.filter((c) =>
        c.campaign_name.toLowerCase().includes(search.toLowerCase()) ||
        c.platform.toLowerCase().includes(search.toLowerCase())
      )
    : campaigns;

  const activeCount = campaigns.filter((c) => c.is_active).length;

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-serif font-bold">Cupons de Afiliado</h2>
          <p className="text-sm text-muted-foreground">Links afiliados genéricos, não vinculados a produtos específicos</p>
        </div>
        <Button onClick={openNew} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Campanha
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <ExternalLink className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{campaigns.length}</p>
                <p className="text-xs text-muted-foreground">Campanhas cadastradas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                <ExternalLink className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{activeCount}</p>
                <p className="text-xs text-muted-foreground">Campanhas ativas</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <PlatformIcon platform="shopee" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold">{new Set(campaigns.map((c) => c.platform)).size}</p>
                <p className="text-xs text-muted-foreground">Plataformas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4">
            <CardTitle className="text-lg">Todas as Campanhas</CardTitle>
            <Input
              placeholder="Buscar campanha..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-56 h-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Carregando...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              {campaigns.length === 0 ? "Nenhuma campanha cadastrada. Clique em \"Nova Campanha\" para começar." : "Nenhuma campanha encontrada."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plataforma</TableHead>
                  <TableHead>Campanha</TableHead>
                  <TableHead>Link afiliado</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Data</TableHead>
                  <TableHead className="text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell><PlatformBadge platform={c.platform} /></TableCell>
                    <TableCell>
                      <div>
                        <span className="font-medium text-sm">{c.campaign_name}</span>
                        {c.affiliate_code && (
                          <p className="text-[11px] text-muted-foreground font-mono">Código: {c.affiliate_code}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5 max-w-[220px]">
                        <span className="text-xs text-muted-foreground truncate">{c.affiliate_url}</span>
                        <button onClick={() => copyLink(c.affiliate_url)} className="text-muted-foreground hover:text-foreground flex-shrink-0">
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={c.is_active ? "default" : "secondary"}>
                        {c.is_active ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground">{formatDate(c.created_at)}</TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)}>
                          <Edit2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(c.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {editingId ? "Editar Campanha" : "Nova Campanha de Afiliado"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Plataforma</Label>
              <Select value={form.platform} onValueChange={(v) => setForm((f) => ({ ...f, platform: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((p) => (
                    <SelectItem key={p.key} value={p.key}>
                      <span className="flex items-center gap-2">
                        <PlatformIcon platform={p.key} size={14} />
                        {p.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Nome da campanha</Label>
              <Input
                placeholder="Ex: Promoção Semana do Cliente"
                value={form.campaign_name}
                onChange={(e) => setForm((f) => ({ ...f, campaign_name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Link afiliado</Label>
              <Input
                placeholder="https://shope.ee/xxxx"
                value={form.affiliate_url}
                onChange={(e) => setForm((f) => ({ ...f, affiliate_url: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Código de afiliado <span className="text-muted-foreground">(opcional)</span></Label>
              <Input
                placeholder="Ex: EMPORIO2026"
                value={form.affiliate_code}
                onChange={(e) => setForm((f) => ({ ...f, affiliate_code: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Observações <span className="text-muted-foreground">(opcional)</span></Label>
              <Textarea
                placeholder="Notas internas sobre a campanha..."
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Campanha ativa</Label>
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar campanha"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
