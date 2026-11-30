import { useState, useEffect } from "react";
import { Coins, Gift, Star, TrendingUp, Share2, Copy, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface Transaction {
  id: number;
  created_at: string;
  description: string | null;
  amount: number;
  type: string;
}

export default function UaiCoinPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<{ program_name: string; description: string; conversion_rate: number; min_redemption: number; earn_rules?: any } | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("uai_coin_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("uai_coin_config").select("*").limit(1).single(),
      supabase.from("referral_codes").select("code").eq("user_id", user.id).maybeSingle(),
    ]).then(async ([txRes, cfgRes, refRes]) => {
      setTransactions(txRes.data || []);
      setConfig(cfgRes.data);

      // Generate referral code if it doesn't exist and referrals enabled
      const rules = cfgRes.data?.earn_rules as any;
      if (rules?.referral?.enabled) {
        if (refRes.data?.code) {
          setReferralCode(refRes.data.code);
        } else {
          const code = user.id.replace(/-/g, "").slice(0, 8).toUpperCase();
          const { data: inserted } = await supabase.from("referral_codes").insert({ user_id: user.id, code }).select("code").single();
          if (inserted) setReferralCode(inserted.code);
        }
      }

      setLoading(false);
    });
  }, [user]);

  const balance = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  const earned = transactions.filter((t) => t.type === "earn").reduce((sum, t) => sum + Number(t.amount), 0);
  const redeemed = transactions.filter((t) => t.type === "redeem").reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

  const referralUrl = referralCode ? `${window.location.origin}?ref=${referralCode}` : null;

  const handleCopyReferral = () => {
    if (!referralUrl) return;
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    toast({ title: "Link copiado!" });
    setTimeout(() => setCopied(false), 3000);
  };

  if (loading) return <p className="text-muted-foreground text-sm py-8 text-center">Carregando…</p>;

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-serif-display text-foreground flex items-center gap-2">
        <Coins size={22} className="text-accent" />
        {config?.program_name || "Uai Coin"}
      </h2>

      {/* Balance card */}
      <div className="bg-gradient-to-br from-secondary/10 to-accent/10 rounded-xl p-6 border border-secondary/20">
        <p className="text-sm text-muted-foreground mb-1">Seu saldo</p>
        <p className="text-4xl font-serif-display font-bold text-secondary">
          {balance} <span className="text-lg font-normal text-muted-foreground">pontos</span>
        </p>
        <div className="flex gap-4 mt-4">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <TrendingUp size={14} className="text-accent" />
            {earned} pontos ganhos
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Gift size={14} className="text-secondary" />
            {redeemed} pontos resgatados
          </div>
        </div>
      </div>

      {/* Referral link */}
      {referralUrl && (
        <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
          <div className="flex items-start gap-3">
            <Share2 size={20} className="text-secondary mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-1">Indique e ganhe!</p>
              <p className="text-sm text-muted-foreground mb-3">
                Compartilhe seu link abaixo. Quando alguém fizer uma compra pelo seu link, você ganha {(config?.earn_rules as any)?.referral?.coins || 0} {config?.program_name || "Uai Coins"}!
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-card border border-border rounded-md px-3 py-2 text-xs text-foreground truncate">{referralUrl}</code>
                <Button variant="outline" size="sm" onClick={handleCopyReferral} className="gap-1.5 shrink-0">
                  {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                  {copied ? "Copiado" : "Copiar"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info */}
      <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
        <div className="flex items-start gap-3">
          <Star size={20} className="text-secondary mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground mb-1">O que é o {config?.program_name || "Uai Coin"}?</p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {config?.description || "O Uai Coin é o programa de pontos do Empório Queijo Mineiro. Em breve você poderá acumular pontos a cada compra e trocá-los por benefícios exclusivos, descontos e brindes especiais."}
            </p>
            {config && (
              <p className="text-xs text-muted-foreground mt-2">
                Taxa de conversão: R$ 1 = {config.conversion_rate} ponto{config.conversion_rate !== 1 ? "s" : ""} · Resgate mínimo: {config.min_redemption} pontos
              </p>
            )}
          </div>
        </div>
      </div>

      {/* History */}
      <section>
        <h3 className="text-base font-semibold text-foreground mb-4">Histórico</h3>
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">Nenhuma transação encontrada.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left py-2 font-medium">Data</th>
                  <th className="text-left py-2 font-medium">Descrição</th>
                  <th className="text-right py-2 font-medium">Pontos</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((item) => (
                  <tr key={item.id} className="border-b border-border/50">
                    <td className="py-3 text-muted-foreground">{formatDate(item.created_at)}</td>
                    <td className="py-3 text-foreground">{item.description || "—"}</td>
                    <td className={`py-3 text-right font-semibold ${item.type === "earn" ? "text-accent" : "text-destructive"}`}>
                      {Number(item.amount) > 0 ? "+" : ""}{item.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
