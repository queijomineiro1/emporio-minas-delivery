import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Package, MapPin, Coins, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const statusColor: Record<string, string> = {
  delivered: "bg-accent/15 text-accent",
  shipped: "bg-secondary/15 text-secondary",
  cancelled: "bg-destructive/15 text-destructive",
  pending: "bg-muted text-muted-foreground",
  processing: "bg-secondary/15 text-secondary",
};

const statusLabel: Record<string, string> = {
  delivered: "Entregue",
  shipped: "Em trânsito",
  cancelled: "Cancelado",
  pending: "Pendente",
  processing: "Processando",
};

export default function PainelPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [address, setAddress] = useState<any>(null);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("orders").select("id, order_number, created_at, status, total").eq("user_id", user.id).order("created_at", { ascending: false }).limit(3),
      supabase.from("addresses").select("*").eq("user_id", user.id).eq("is_default", true).limit(1),
      supabase.from("uai_coin_transactions").select("amount").eq("user_id", user.id),
    ]).then(([ordersRes, addrRes, coinsRes]) => {
      setOrders(ordersRes.data || []);
      setAddress(addrRes.data?.[0] || null);
      const total = (coinsRes.data || []).reduce((sum: number, t: any) => sum + Number(t.amount), 0);
      setBalance(total);
      setLoading(false);
    });
  }, [user]);

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

  if (loading) return <p className="text-muted-foreground text-sm py-8 text-center">Carregando…</p>;

  const hasOrders = orders.length > 0;

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-serif-display text-foreground">Painel</h2>

      {/* Recent orders */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold flex items-center gap-2 text-foreground">
            <Package size={18} className="text-accent" />
            Últimos Pedidos
          </h3>
          {hasOrders && (
            <Link to="/minha-conta/pedidos" className="text-sm text-accent hover:underline">
              Ver todos
            </Link>
          )}
        </div>

        {hasOrders ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left py-2 font-medium">Pedido</th>
                  <th className="text-left py-2 font-medium">Data</th>
                  <th className="text-left py-2 font-medium">Status</th>
                  <th className="text-right py-2 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-border/50">
                    <td className="py-3 font-medium">#{order.order_number}</td>
                    <td className="py-3 text-muted-foreground">{formatDate(order.created_at)}</td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor[order.status] || statusColor["pending"]}`}>
                        {statusLabel[order.status] || order.status}
                      </span>
                    </td>
                    <td className="py-3 text-right font-serif-display font-semibold text-secondary">
                      R$ {Number(order.total).toFixed(2).replace(".", ",")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            <ShoppingBag size={40} className="mx-auto mb-3 opacity-40" />
            <p>Você ainda não realizou nenhum pedido.</p>
            <Button asChild className="mt-4">
              <Link to="/loja">Ver produtos</Link>
            </Button>
          </div>
        )}
      </section>

      {/* Address + Uai Coin */}
      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-muted/30 rounded-xl p-5 border border-border/50">
          <h3 className="text-base font-semibold flex items-center gap-2 mb-3 text-foreground">
            <MapPin size={18} className="text-accent" />
            Endereço Principal
          </h3>
          {address ? (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {address.street}, {address.number}<br />
              {address.neighborhood}, {address.city} – {address.state}<br />
              CEP: {address.zip_code}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum endereço padrão cadastrado.</p>
          )}
          <Link to="/minha-conta/enderecos" className="text-sm text-accent hover:underline mt-2 inline-block">
            Gerenciar endereços
          </Link>
        </section>

        <section className="bg-muted/30 rounded-xl p-5 border border-border/50">
          <h3 className="text-base font-semibold flex items-center gap-2 mb-3 text-foreground">
            <Coins size={18} className="text-accent" />
            Uai Coin
          </h3>
          <p className="text-3xl font-serif-display font-bold text-secondary">{balance} <span className="text-base font-normal text-muted-foreground">pontos</span></p>
          <Link to="/minha-conta/uai-coin" className="text-sm text-accent hover:underline mt-2 inline-block">
            Ver detalhes
          </Link>
        </section>
      </div>
    </div>
  );
}
