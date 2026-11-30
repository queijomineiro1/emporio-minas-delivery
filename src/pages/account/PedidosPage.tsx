import { useState, useEffect } from "react";
import { Package, Eye, Truck, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Order {
  id: number;
  order_number: string;
  created_at: string;
  status: string;
  total: number;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  order_items: OrderItem[];
}

const statusColor: Record<string, string> = {
  delivered: "bg-accent/15 text-accent",
  shipped: "bg-secondary/15 text-secondary",
  cancelled: "bg-destructive/15 text-destructive",
  pending: "bg-muted text-muted-foreground",
  pending_payment: "bg-muted text-muted-foreground",
  processing: "bg-secondary/15 text-secondary",
  paid: "bg-accent/15 text-accent",
  payment_failed: "bg-destructive/15 text-destructive",
  refunded: "bg-muted text-muted-foreground",
};

const statusLabel: Record<string, string> = {
  delivered: "Entregue",
  shipped: "Em trânsito",
  cancelled: "Cancelado",
  pending: "Pendente",
  pending_payment: "Aguardando pagamento",
  processing: "Processando",
  paid: "Pago",
  payment_failed: "Falha no pagamento",
  refunded: "Reembolsado",
};

export default function PedidosPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setOrders((data as unknown as Order[]) || []);
        setLoading(false);
      });
  }, [user]);

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

  if (loading) return <p className="text-muted-foreground text-sm py-8 text-center">Carregando pedidos…</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-serif-display text-foreground flex items-center gap-2">
        <Package size={22} className="text-accent" />
        Meus Pedidos
      </h2>

      {/* Tracking placeholder */}
      <div className="bg-muted/30 rounded-xl p-4 border border-border/50 flex items-center gap-3">
        <Truck size={20} className="text-accent" />
        <p className="text-sm text-muted-foreground">
          Rastreamento de pedidos em tempo real — <span className="font-medium text-accent">em breve</span>
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <ShoppingBag size={40} className="mx-auto mb-3 opacity-40" />
          <p>Você ainda não realizou nenhum pedido.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="text-left py-3 font-medium">Pedido</th>
                <th className="text-left py-3 font-medium">Data</th>
                <th className="text-left py-3 font-medium">Itens</th>
                <th className="text-left py-3 font-medium">Status</th>
                <th className="text-right py-3 font-medium">Total</th>
                <th className="text-right py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                  <td className="py-3 font-medium">#{order.order_number}</td>
                  <td className="py-3 text-muted-foreground">{formatDate(order.created_at)}</td>
                  <td className="py-3 text-muted-foreground">{order.order_items.length} {order.order_items.length === 1 ? 'item' : 'itens'}</td>
                  <td className="py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[order.status] || statusColor["pending"]}`}>
                      {statusLabel[order.status] || order.status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-serif-display font-semibold text-secondary">
                    R$ {Number(order.total).toFixed(2).replace(".", ",")}
                  </td>
                  <td className="py-3 text-right">
                    <Button variant="ghost" size="sm" className="text-accent hover:text-accent" onClick={() => setSelectedOrder(order)}>
                      <Eye size={16} />
                      <span className="hidden sm:inline ml-1">Detalhes</span>
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Order detail modal */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Pedido #{selectedOrder?.order_number}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Data</span>
                <span>{formatDate(selectedOrder.created_at)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[selectedOrder.status] || statusColor["pending"]}`}>
                  {statusLabel[selectedOrder.status] || selectedOrder.status}
                </span>
              </div>
              <div className="border-t border-border pt-3 space-y-2">
                {selectedOrder.order_items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span className="font-medium">R$ {Number(item.total_price).toFixed(2).replace(".", ",")}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-3 space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>R$ {Number(selectedOrder.subtotal).toFixed(2).replace(".", ",")}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Frete</span><span>R$ {Number(selectedOrder.delivery_fee).toFixed(2).replace(".", ",")}</span></div>
                {Number(selectedOrder.discount) > 0 && (
                  <div className="flex justify-between"><span className="text-muted-foreground">Desconto</span><span className="text-accent">-R$ {Number(selectedOrder.discount).toFixed(2).replace(".", ",")}</span></div>
                )}
                <div className="flex justify-between font-semibold text-base pt-1"><span>Total</span><span className="text-secondary">R$ {Number(selectedOrder.total).toFixed(2).replace(".", ",")}</span></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
