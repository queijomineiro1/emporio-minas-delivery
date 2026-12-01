import { useState, useEffect } from "react";
import { Search, Eye } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getCustomers, getOrders } from "@/services/adminService";
import { loadDeliveryOrders, type DeliveryOrder } from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";

// Histórico por cliente, só com dados já disponíveis: pedidos do
// delivery salvos neste navegador (localStorage) e pedidos da loja
// (Supabase). Nenhum dado é inventado: sem pedido, os campos de
// histórico ficam vazios.
interface CustomerHistory {
  orders: number;
  totalSpent: number;
  lastOrder: string | null;
  averageTicket: number;
  deliveryOrders: DeliveryOrder[];
}

function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z ]/g, "")
    .trim();
}

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [customers, setCustomers] = useState<any[]>([]);
  const [storeOrders, setStoreOrders] = useState<any[]>([]);
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [detailCustomer, setDetailCustomer] = useState<any | null>(null);

  useEffect(() => {
    getCustomers().then((r) => setCustomers(r.data || []));
    getOrders().then((r) => setStoreOrders(r.data || []));
    setDeliveryOrders(loadDeliveryOrders());
  }, []);

  const historyFor = (customer: any): CustomerHistory => {
    const phone = customer.phone ? phoneDigits(String(customer.phone)) : "";
    const name = normalizeName(String(customer.full_name || ""));
    const matched = deliveryOrders.filter((o) => {
      const orderPhone = phoneDigits(o.customerPhone);
      if (phone && orderPhone && orderPhone === phone) return true;
      if (phone && orderPhone && phone.length >= 8 && orderPhone.endsWith(phone.slice(-8))) return true;
      return name !== "" && normalizeName(o.customerName) === name;
    });
    const total = matched.reduce((sum, o) => sum + o.total, 0);
    const last = matched.length
      ? matched.map((o) => o.createdAt).sort().reverse()[0]
      : null;
    return {
      orders: matched.length,
      totalSpent: total,
      lastOrder: last,
      averageTicket: matched.length ? total / matched.length : 0,
      deliveryOrders: matched,
    };
  };

  // Clientes só do delivery (pedido neste navegador, sem cadastro):
  // aparecem com selo "Delivery", sem inventar e-mail ou cadastro.
  const deliveryOnly = deliveryOrders
    .filter((o) => {
      const phone = phoneDigits(o.customerPhone);
      const name = normalizeName(o.customerName);
      return !customers.some((c: any) => {
        const cPhone = c.phone ? phoneDigits(String(c.phone)) : "";
        if (phone && cPhone && phone === cPhone) return true;
        return name !== "" && normalizeName(String(c.full_name || "")) === name;
      });
    })
    .reduce((acc: any[], o) => {
      const key = phoneDigits(o.customerPhone) || normalizeName(o.customerName);
      if (!acc.some((a) => (phoneDigits(a.phone || "") || normalizeName(a.full_name)) === key)) {
        acc.push({
          id: `delivery-${key}`,
          full_name: o.customerName,
          email: "",
          phone: o.customerPhone,
          created_at: o.createdAt,
          deliveryOnly: true,
        });
      }
      return acc;
    }, []);

  const rows = [...customers, ...deliveryOnly];
  const filtered = rows.filter(
    (c: any) =>
      (c.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || "").includes(search)
  );

  const detailHistory = detailCustomer ? historyFor(detailCustomer) : null;
  const detailStoreOrders = detailCustomer && !detailCustomer.deliveryOnly
    ? storeOrders.filter((o: any) => o.user_id === detailCustomer.id)
    : [];

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-serif font-bold">Clientes</h2>
      <p className="text-xs text-muted-foreground">
        O histórico usa os pedidos do delivery salvos neste navegador e os
        pedidos da loja. Clientes sem pedido ficam com o histórico vazio.
      </p>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome, e-mail ou telefone..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden md:table-cell">Email</TableHead>
                <TableHead className="hidden lg:table-cell">Cadastro</TableHead>
                <TableHead>Pedidos</TableHead>
                <TableHead className="hidden md:table-cell">Total gasto</TableHead>
                <TableHead className="hidden lg:table-cell">Último pedido</TableHead>
                <TableHead className="hidden xl:table-cell">Ticket médio</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Nenhum cliente encontrado.</TableCell></TableRow>
              )}
              {filtered.map((c: any) => {
                const h = historyFor(c);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      {c.full_name || "—"}
                      {c.deliveryOnly && <Badge variant="outline" className="ml-2 text-xs">Delivery</Badge>}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{c.email || "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{c.created_at ? new Date(c.created_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                    <TableCell>{h.orders}</TableCell>
                    <TableCell className="hidden md:table-cell text-sm">{h.orders ? formatBRL(h.totalSpent) : "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{h.lastOrder ? new Date(h.lastOrder).toLocaleDateString("pt-BR") : "—"}</TableCell>
                    <TableCell className="hidden xl:table-cell text-sm">{h.orders ? formatBRL(h.averageTicket) : "—"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailCustomer(c)}>
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!detailCustomer} onOpenChange={(open) => !open && setDetailCustomer(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailCustomer?.full_name || "Cliente"}</DialogTitle>
          </DialogHeader>
          {detailCustomer && detailHistory && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-3">
                <div><p className="text-xs text-muted-foreground">Pedidos (delivery)</p><p className="font-medium">{detailHistory.orders}</p></div>
                <div><p className="text-xs text-muted-foreground">Total gasto</p><p className="font-medium">{formatBRL(detailHistory.totalSpent)}</p></div>
                <div><p className="text-xs text-muted-foreground">Ticket médio</p><p className="font-medium">{detailHistory.orders ? formatBRL(detailHistory.averageTicket) : "—"}</p></div>
              </div>
              {detailHistory.deliveryOrders.length === 0 && detailStoreOrders.length === 0 && (
                <p className="text-muted-foreground text-xs">Nenhum pedido encontrado para este cliente.</p>
              )}
              {detailHistory.deliveryOrders.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pedidos do delivery</p>
                  {detailHistory.deliveryOrders.map((o) => (
                    <div key={o.code} className="flex justify-between rounded-lg bg-muted/30 p-2">
                      <span>{o.code} · {new Date(o.createdAt).toLocaleDateString("pt-BR")} · {o.status}</span>
                      <span className="font-medium">{formatBRL(o.total)}</span>
                    </div>
                  ))}
                </div>
              )}
              {detailStoreOrders.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pedidos da loja</p>
                  {detailStoreOrders.map((o: any) => (
                    <div key={o.id} className="flex justify-between rounded-lg bg-muted/30 p-2">
                      <span>{o.order_number || o.id} · {new Date(o.created_at).toLocaleDateString("pt-BR")} · {o.status}</span>
                      <span className="font-medium">{formatBRL(Number(o.total) || 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
