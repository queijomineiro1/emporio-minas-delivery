import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, DollarSign, Clock, CheckCircle2, XCircle, Eye, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";

type Transaction = {
  id: number;
  order_id: number;
  external_id: string;
  method: string;
  status: string;
  amount: number;
  created_at: string;
  updated_at: string;
  gateway: string;
  raw_response: any;
  order?: { order_number: string; user_id: string };
  profile_name?: string;
};

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  approved: { label: "Aprovado", variant: "default" },
  pending: { label: "Pendente", variant: "secondary" },
  in_process: { label: "Em análise", variant: "secondary" },
  rejected: { label: "Recusado", variant: "destructive" },
  cancelled: { label: "Cancelado", variant: "destructive" },
  refunded: { label: "Estornado", variant: "outline" },
};

const methodLabels: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de Crédito",
  debit_card: "Cartão de Débito",
  boleto: "Boleto",
};

const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

export default function AdminTransactionsPage() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);

  useEffect(() => {
    const load = async () => {
      // Fetch transactions with order info
      const { data } = await supabase
        .from("payment_transactions")
        .select("*, orders!payment_transactions_order_id_fkey(order_number, user_id)")
        .order("created_at", { ascending: false });

      if (data) {
        // Get unique user_ids to fetch names
        const txList = (data as any[]).map((t) => ({
          ...t,
          order: t.orders || null,
        }));

        const userIds = [...new Set(txList.map((t) => t.order?.user_id).filter(Boolean))];
        let profileMap: Record<string, string> = {};

        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", userIds);
          if (profiles) {
            profileMap = Object.fromEntries(profiles.map((p: any) => [p.id, p.full_name || "—"]));
          }
        }

        setTransactions(
          txList.map((t) => ({
            ...t,
            profile_name: profileMap[t.order?.user_id] || "—",
          }))
        );
      }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = transactions.filter((t) => {
    if (statusFilter !== "all" && t.status !== statusFilter) return false;
    if (methodFilter !== "all" && t.method !== methodFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        t.external_id.toLowerCase().includes(q) ||
        String(t.order_id).includes(q) ||
        (t.order?.order_number || "").toLowerCase().includes(q) ||
        (t.profile_name || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalApproved = transactions.filter((t) => t.status === "approved").reduce((s, t) => s + Number(t.amount), 0);
  const pendingCount = transactions.filter((t) => t.status === "pending" || t.status === "in_process").length;
  const approvedCount = transactions.filter((t) => t.status === "approved").length;
  const rejectedCount = transactions.filter((t) => t.status === "rejected" || t.status === "cancelled").length;

  const stats = [
    { label: "Total Recebido", value: formatPrice(totalApproved), icon: DollarSign, color: "text-accent bg-accent/10" },
    { label: "Pendentes", value: String(pendingCount), icon: Clock, color: "text-secondary bg-secondary/10" },
    { label: "Aprovados", value: String(approvedCount), icon: CheckCircle2, color: "text-accent bg-accent/10" },
    { label: "Recusados", value: String(rejectedCount), icon: XCircle, color: "text-destructive bg-destructive/10" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Transações</h2>
        <p className="text-sm text-muted-foreground">Acompanhe todas as transações de pagamento.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${stat.color}`}>
                <stat.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-lg font-semibold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por pedido, cliente ou ID..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="approved">Aprovados</SelectItem>
            <SelectItem value="pending">Pendentes</SelectItem>
            <SelectItem value="rejected">Recusados</SelectItem>
            <SelectItem value="refunded">Estornados</SelectItem>
          </SelectContent>
        </Select>
        <Select value={methodFilter} onValueChange={setMethodFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pix">Pix</SelectItem>
            <SelectItem value="credit_card">Cartão</SelectItem>
            <SelectItem value="boleto">Boleto</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead className="hidden md:table-cell">Cliente</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden lg:table-cell">ID Transação</TableHead>
                <TableHead className="hidden md:table-cell">Data</TableHead>
                <TableHead className="w-[80px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="h-32 text-center text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="h-32 text-center text-muted-foreground">Nenhuma transação encontrada.</TableCell></TableRow>
              ) : (
                filtered.map((tx) => {
                  const s = statusLabels[tx.status] || { label: tx.status, variant: "outline" as const };
                  return (
                    <TableRow key={tx.id}>
                      <TableCell className="font-medium text-sm">{tx.order?.order_number || `#${tx.order_id}`}</TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{tx.profile_name}</TableCell>
                      <TableCell className="text-sm">{methodLabels[tx.method] || tx.method}</TableCell>
                      <TableCell className="font-medium">{formatPrice(Number(tx.amount))}</TableCell>
                      <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                      <TableCell className="hidden lg:table-cell font-mono text-xs text-muted-foreground truncate max-w-[140px]">{tx.external_id || "—"}</TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleString("pt-BR")}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailTx(tx)} title="Detalhes">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate("/painel/admin/pedidos")} title="Ver pedido">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Detail Modal */}
      <Dialog open={!!detailTx} onOpenChange={(open) => !open && setDetailTx(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Detalhes da Transação</DialogTitle>
          </DialogHeader>
          {detailTx && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Detail label="Pedido" value={detailTx.order?.order_number || `#${detailTx.order_id}`} />
                <Detail label="Cliente" value={detailTx.profile_name || "—"} />
                <Detail label="Gateway" value={detailTx.gateway === "mercado_pago" ? "Mercado Pago" : detailTx.gateway} />
                <Detail label="Método" value={methodLabels[detailTx.method] || detailTx.method} />
                <Detail label="Valor" value={formatPrice(Number(detailTx.amount))} />
                <Detail label="Status" value={statusLabels[detailTx.status]?.label || detailTx.status} />
                <Detail label="ID Transação" value={detailTx.external_id || "—"} mono />
                <Detail label="Data" value={new Date(detailTx.created_at).toLocaleString("pt-BR")} />
                <Detail label="Última Atualização" value={new Date(detailTx.updated_at).toLocaleString("pt-BR")} />
              </div>
              {detailTx.raw_response && Object.keys(detailTx.raw_response).length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Resposta do Gateway</p>
                  <pre className="bg-muted rounded-lg p-3 text-xs overflow-auto max-h-48 font-mono">
                    {JSON.stringify(detailTx.raw_response, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`font-medium ${mono ? "font-mono text-xs" : ""}`}>{value}</p>
    </div>
  );
}
