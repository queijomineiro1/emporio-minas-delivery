import { useState, useEffect, useRef } from "react";
import { Package, AlertTriangle, XCircle, Check } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { updateProduct } from "@/services/adminService";

type StockFilter = "all" | "low" | "out";

export default function AdminStockPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [filter, setFilter] = useState<StockFilter>("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const loadData = async () => {
    const { data } = await supabase.from("products").select("id, name, stock, image_url, category_id, sku").order("stock");
    setProducts(data || []);
  };

  useEffect(() => { loadData(); }, []);

  const filtered = products.filter((p) => {
    if (filter === "low") return p.stock > 0 && p.stock < 10;
    if (filter === "out") return p.stock < 1;
    return true;
  });

  const counts = {
    all: products.length,
    low: products.filter((p) => p.stock > 0 && p.stock < 10).length,
    out: products.filter((p) => p.stock < 1).length,
  };

  const startEdit = (id: number, currentStock: number) => {
    setEditingId(id);
    setEditValue(String(currentStock));
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const saveEdit = async () => {
    if (editingId === null) return;
    const newStock = Math.max(0, parseInt(editValue) || 0);
    const { error } = await updateProduct(editingId, { stock: newStock } as any);
    if (error) { toast({ title: "Erro ao atualizar", description: error, variant: "destructive" }); return; }
    toast({ title: "Estoque atualizado!" });
    setEditingId(null);
    loadData();
  };

  const cancelEdit = () => setEditingId(null);

  const getStatusInfo = (stock: number) => {
    if (stock < 1) return { label: "Esgotado", variant: "destructive" as const, color: "bg-destructive", icon: XCircle };
    if (stock < 10) return { label: "Baixo", variant: "secondary" as const, color: "bg-yellow-500", icon: AlertTriangle };
    return { label: "Normal", variant: "default" as const, color: "bg-green-500", icon: Check };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Package className="h-6 w-6 text-accent" />
          <h2 className="text-2xl font-serif font-bold">Controle de Estoque</h2>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-xs gap-1"><span className="h-2 w-2 rounded-full bg-green-500" />{counts.all - counts.low - counts.out} normal</Badge>
          <Badge variant="secondary" className="text-xs gap-1"><AlertTriangle className="h-3 w-3" />{counts.low} baixo</Badge>
          <Badge variant="destructive" className="text-xs gap-1"><XCircle className="h-3 w-3" />{counts.out} esgotado</Badge>
        </div>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as StockFilter)}>
        <TabsList>
          <TabsTrigger value="all">Todos ({counts.all})</TabsTrigger>
          <TabsTrigger value="low">Estoque baixo ({counts.low})</TabsTrigger>
          <TabsTrigger value="out">Esgotados ({counts.out})</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[280px]">Produto</TableHead>
                <TableHead className="hidden md:table-cell">Categoria</TableHead>
                <TableHead className="hidden md:table-cell">SKU</TableHead>
                <TableHead>Quantidade</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const status = getStatusInfo(p.stock);
                const isEditing = editingId === p.id;
                return (
                  <TableRow key={p.id} className={`group ${p.stock < 1 ? "bg-destructive/5" : p.stock < 10 ? "bg-yellow-500/5" : ""}`}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          <img src={p.image_url} alt="" className="h-9 w-9 rounded-lg object-cover border border-border" />
                        ) : (
                          <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center"><Package className="h-4 w-4 text-muted-foreground" /></div>
                        )}
                        <span className="font-medium text-sm line-clamp-1">{p.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline" className="text-xs capitalize">{p.category_id}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {p.sku ? <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{p.sku}</code> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            ref={inputRef}
                            type="number"
                            min="0"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") cancelEdit(); }}
                            className="w-20 h-8 text-sm"
                          />
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-accent" onClick={saveEdit}><Check className="h-3.5 w-3.5" /></Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={cancelEdit}><XCircle className="h-3.5 w-3.5" /></Button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(p.id, p.stock)}
                          className="font-semibold text-sm px-2 py-1 rounded hover:bg-muted transition-colors cursor-pointer"
                        >
                          <span className={`inline-flex items-center gap-1.5 ${p.stock < 1 ? "text-destructive" : p.stock < 10 ? "text-yellow-600" : "text-foreground"}`}>
                            <span className={`h-2 w-2 rounded-full ${status.color}`} />
                            {p.stock} un.
                          </span>
                        </button>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={status.variant} className="text-[10px] gap-1">
                        <status.icon className="h-3 w-3" />
                        {status.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum produto encontrado com este filtro.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
