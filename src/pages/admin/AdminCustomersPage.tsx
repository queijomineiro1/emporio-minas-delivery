import { useEffect, useMemo, useState } from "react";
import { Search, Eye } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { loadDeliveryOrders, type DeliveryOrder } from "@/lib/deliveryOrder";
import { formatBRL } from "@/config/delivery";

// Clientes do delivery — alimentados AUTOMATICAMENTE pelos pedidos.
//
// Não há cadastro manual de clientes neste painel e nenhum cliente
// vem da loja (e-commerce). Cada pedido novo do delivery cria ou
// atualiza o cliente na hora: o cliente é identificado pelo telefone
// (quando houver) e, sem telefone, pelo nome normalizado. Os números
// da tabela (nº de pedidos, total gasto, último pedido, ticket médio)
// são sempre recalculados a partir dos pedidos salvos neste navegador
// (localStorage). Nada é inventado: o e-mail opcional só aparece no
// detalhe quando foi informado em algum pedido; sem data de cadastro,
// mostra-se a data do primeiro pedido do cliente.
interface DeliveryCustomer {
  key: string;
  name: string;
  phone: string;
  email?: string;
  firstOrder: string;
  orders: number;
  totalSpent: number;
  lastOrder: string;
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

/** Monta a lista de clientes a partir dos pedidos do delivery. */
export function buildDeliveryCustomers(orders: DeliveryOrder[]): DeliveryCustomer[] {
  const map = new Map<string, DeliveryCustomer>();
  const sorted = [...orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  sorted.forEach((o) => {
    const phone = phoneDigits(o.customerPhone);
    const name = normalizeName(o.customerName);
    const key = phone || `nome:${name}`;
    if (!key || key === "nome:") return;
    const existing = map.get(key);
    if (existing) {
      existing.orders += 1;
      existing.totalSpent += o.total;
      existing.lastOrder = o.createdAt;
      existing.averageTicket = existing.totalSpent / existing.orders;
      if (o.customerEmail) existing.email = o.customerEmail;
      existing.deliveryOrders.push(o);
    } else {
      map.set(key, {
        key,
        name: o.customerName,
        phone: o.customerPhone,
        email: o.customerEmail,
        firstOrder: o.createdAt,
        orders: 1,
        totalSpent: o.total,
        lastOrder: o.createdAt,
        averageTicket: o.total,
        deliveryOrders: [o],
      });
    }
  });
  return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
}

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [detailCustomer, setDetailCustomer] = useState<DeliveryCustomer | null>(null);

  useEffect(() => {
    setDeliveryOrders(loadDeliveryOrders());
  }, []);

  const rows = useMemo(() => buildDeliveryCustomers(deliveryOrders), [deliveryOrders]);

  const filtered = rows.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-serif font-bold">Clientes</h2>
      <p className="text-xs text-muted-foreground">
        Os clientes aparecem automaticamente quando fazem um pedido no
        delivery, com o histórico de pedidos, total gasto e último pedido.
        Não há cadastro manual e nenhum cliente da loja (e-commerce) entra
        aqui.
      </p>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome ou telefone..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden md:table-cell">Telefone</TableHead>
                <TableHead className="hidden lg:table-cell">Primeiro pedido</TableHead>
                <TableHead>Pedidos</TableHead>
                <TableHead className="hidden md:table-cell">Total gasto</TableHead>
                <TableHead className="hidden lg:table-cell">Último pedido</TableHead>
                <TableHead className="hidden xl:table-cell">Ticket médio</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Nenhum cliente encontrado. Os clientes aparecem aqui quando fizerem o primeiro pedido no delivery.</TableCell></TableRow>
              )}
              {filtered.map((c) => (
                <TableRow key={c.key}>
                  <TableCell className="font-medium">
                    {c.name || "—"}
                    <Badge variant="outline" className="ml-2 text-xs">Delivery</Badge>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">{c.phone || "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{new Date(c.firstOrder).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>{c.orders}</TableCell>
                  <TableCell className="hidden md:table-cell text-sm">{formatBRL(c.totalSpent)}</TableCell>
                  <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{new Date(c.lastOrder).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell className="hidden xl:table-cell text-sm">{formatBRL(c.averageTicket)}</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailCustomer(c)}>
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!detailCustomer} onOpenChange={(open) => !open && setDetailCustomer(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailCustomer?.name || "Cliente"}</DialogTitle>
          </DialogHeader>
          {detailCustomer && (
            <div className="space-y-4 text-sm">
              <div className="space-y-1">
                <p><span className="text-xs text-muted-foreground">Telefone: </span>{detailCustomer.phone || "—"}</p>
                {detailCustomer.email && (
                  <p><span className="text-xs text-muted-foreground">E-mail: </span>{detailCustomer.email}</p>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><p className="text-xs text-muted-foreground">Pedidos (delivery)</p><p className="font-medium">{detailCustomer.orders}</p></div>
                <div><p className="text-xs text-muted-foreground">Total gasto</p><p className="font-medium">{formatBRL(detailCustomer.totalSpent)}</p></div>
                <div><p className="text-xs text-muted-foreground">Ticket médio</p><p className="font-medium">{formatBRL(detailCustomer.averageTicket)}</p></div>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pedidos do delivery</p>
                {detailCustomer.deliveryOrders.map((o) => (
                  <div key={o.code} className="flex justify-between rounded-lg bg-muted/30 p-2">
                    <span>{o.code} · {new Date(o.createdAt).toLocaleDateString("pt-BR")} · {o.status}</span>
                    <span className="font-medium">{formatBRL(o.total)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
