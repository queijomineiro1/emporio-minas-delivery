import { useState, useEffect } from "react";
import { Coins, ShoppingCart, Users, Star, Cake, Target, Share2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { getUaiCoinConfig, updateUaiCoinConfig, getCustomers } from "@/services/adminService";

interface EarnRules {
  purchase: { enabled: boolean; coins_per_real: number };
  referral: { enabled: boolean; coins: number };
  signup: { enabled: boolean; coins: number };
  review: { enabled: boolean; coins: number };
  birthday: { enabled: boolean; coins: number };
  spending_goal: { enabled: boolean; threshold: number; coins: number };
}

interface UaiConfig {
  program_name: string;
  conversion_rate: number;
  min_redemption: number;
  description: string;
  is_active: boolean;
  earn_rules: EarnRules;
}

const defaultEarnRules: EarnRules = {
  purchase: { enabled: true, coins_per_real: 1 },
  referral: { enabled: false, coins: 50 },
  signup: { enabled: false, coins: 20 },
  review: { enabled: false, coins: 10 },
  birthday: { enabled: false, coins: 30 },
  spending_goal: { enabled: false, threshold: 500, coins: 100 },
};

const defaultConfig: UaiConfig = {
  program_name: "Uai Coin",
  conversion_rate: 1,
  min_redemption: 50,
  description: "Você ganha pontos em cada compra!",
  is_active: true,
  earn_rules: defaultEarnRules,
};

export default function AdminUaiCoinPage() {
  const [config, setConfig] = useState<UaiConfig>(defaultConfig);
  const [customers, setCustomers] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    getUaiCoinConfig().then((r) => {
      if (r.data) {
        const rules = r.data.earn_rules as any;
        setConfig({
          program_name: r.data.program_name,
          conversion_rate: Number(r.data.conversion_rate),
          min_redemption: r.data.min_redemption,
          description: r.data.description,
          is_active: r.data.is_active,
          earn_rules: {
            purchase: { ...defaultEarnRules.purchase, ...rules?.purchase },
            referral: { ...defaultEarnRules.referral, ...rules?.referral },
            signup: { ...defaultEarnRules.signup, ...rules?.signup },
            review: { ...defaultEarnRules.review, ...rules?.review },
            birthday: { ...defaultEarnRules.birthday, ...rules?.birthday },
            spending_goal: { ...defaultEarnRules.spending_goal, ...rules?.spending_goal },
          },
        });
      }
    });
    getCustomers().then((r) => setCustomers(r.data || []));
  }, []);

  const handleSave = async () => {
    const { error } = await updateUaiCoinConfig({
      ...config,
      earn_rules: config.earn_rules as any,
    });
    if (error) { toast({ title: "Erro", description: error, variant: "destructive" }); return; }
    toast({ title: "Configurações salvas!" });
  };

  const updateRule = <K extends keyof EarnRules>(key: K, field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      earn_rules: {
        ...prev.earn_rules,
        [key]: { ...prev.earn_rules[key], [field]: value },
      },
    }));
  };

  const earnRuleCards = [
    {
      key: "purchase" as const,
      icon: ShoppingCart,
      title: "Compra",
      desc: "Cliente ganha coins a cada R$ gasto em compras",
      fields: (
        <div className="space-y-2">
          <Label className="text-xs">Coins por R$ 1 gasto</Label>
          <Input type="number" step="0.1" min="0" value={config.earn_rules.purchase.coins_per_real} onChange={e => updateRule("purchase", "coins_per_real", Number(e.target.value))} />
        </div>
      ),
    },
    {
      key: "referral" as const,
      icon: Share2,
      title: "Indicação (Link Compartilhado)",
      desc: "Cliente ganha coins quando alguém compra pelo seu link de indicação",
      fields: (
        <div className="space-y-2">
          <Label className="text-xs">Coins por indicação convertida</Label>
          <Input type="number" min="0" value={config.earn_rules.referral.coins} onChange={e => updateRule("referral", "coins", Number(e.target.value))} />
        </div>
      ),
    },
    {
      key: "signup" as const,
      icon: Users,
      title: "Cadastro no Site",
      desc: "Cliente ganha coins ao criar uma conta",
      fields: (
        <div className="space-y-2">
          <Label className="text-xs">Coins ao cadastrar</Label>
          <Input type="number" min="0" value={config.earn_rules.signup.coins} onChange={e => updateRule("signup", "coins", Number(e.target.value))} />
        </div>
      ),
    },
    {
      key: "review" as const,
      icon: Star,
      title: "Avaliação de Produto",
      desc: "Cliente ganha coins ao avaliar um produto comprado",
      fields: (
        <div className="space-y-2">
          <Label className="text-xs">Coins por avaliação</Label>
          <Input type="number" min="0" value={config.earn_rules.review.coins} onChange={e => updateRule("review", "coins", Number(e.target.value))} />
        </div>
      ),
    },
    {
      key: "birthday" as const,
      icon: Cake,
      title: "Aniversário",
      desc: "Cliente ganha coins automaticamente no dia do aniversário",
      fields: (
        <div className="space-y-2">
          <Label className="text-xs">Coins no aniversário</Label>
          <Input type="number" min="0" value={config.earn_rules.birthday.coins} onChange={e => updateRule("birthday", "coins", Number(e.target.value))} />
        </div>
      ),
    },
    {
      key: "spending_goal" as const,
      icon: Target,
      title: "Meta de Compras",
      desc: "Bônus ao atingir um valor acumulado em compras",
      fields: (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label className="text-xs">A cada R$</Label>
            <Input type="number" min="0" value={config.earn_rules.spending_goal.threshold} onChange={e => updateRule("spending_goal", "threshold", Number(e.target.value))} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs">Bônus de coins</Label>
            <Input type="number" min="0" value={config.earn_rules.spending_goal.coins} onChange={e => updateRule("spending_goal", "coins", Number(e.target.value))} />
          </div>
        </div>
      ),
    },
  ];

  return (
    <Tabs defaultValue="config" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-serif font-bold">Uai Coin</h2>
        <TabsList>
          <TabsTrigger value="config">Configurações</TabsTrigger>
          <TabsTrigger value="earn">Formas de Ganho</TabsTrigger>
          <TabsTrigger value="balances">Saldo dos Clientes</TabsTrigger>
          <TabsTrigger value="history">Histórico</TabsTrigger>
        </TabsList>
      </div>

      {/* ── Config Tab ── */}
      <TabsContent value="config">
        <div className="grid lg:grid-cols-[1fr_400px] gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Configurar Programa</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Ativar Uai Coin</Label>
                <Switch checked={config.is_active} onCheckedChange={(v) => setConfig({ ...config, is_active: v })} />
              </div>
              <div className="space-y-2"><Label>Nome do Programa</Label><Input value={config.program_name} onChange={(e) => setConfig({ ...config, program_name: e.target.value })} /></div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2"><Label>Conversão (R$ por coin)</Label><Input type="number" step="0.1" value={config.conversion_rate} onChange={(e) => setConfig({ ...config, conversion_rate: Number(e.target.value) })} /></div>
                <div className="space-y-2"><Label>Mínimo para Resgate</Label><Input type="number" value={config.min_redemption} onChange={(e) => setConfig({ ...config, min_redemption: Number(e.target.value) })} /></div>
              </div>
              <div className="space-y-2"><Label>Texto para o Cliente</Label><Textarea rows={4} value={config.description} onChange={(e) => setConfig({ ...config, description: e.target.value })} /></div>
              <Button onClick={handleSave}>Salvar Configurações</Button>
            </CardContent>
          </Card>
          <Card className="h-fit sticky top-20">
            <CardHeader><CardTitle className="text-base">Preview do Cliente</CardTitle></CardHeader>
            <CardContent>
              <div className="rounded-xl border border-border bg-gradient-to-br from-secondary/10 to-accent/10 p-6 space-y-4">
                <div className="flex items-center gap-2"><Coins className="h-6 w-6 text-secondary" /><span className="font-serif font-bold text-lg">{config.program_name || "Uai Coin"}</span></div>
                {config.is_active ? (
                  <>
                    <p className="text-sm leading-relaxed">{config.description}</p>
                    <div className="bg-card rounded-lg p-3 space-y-1"><p className="text-xs text-muted-foreground">Conversão</p><p className="font-bold">R$ {config.conversion_rate.toFixed(2).replace(".", ",")} = 1 {config.program_name}</p></div>
                    <div className="bg-card rounded-lg p-3 space-y-1"><p className="text-xs text-muted-foreground">Mínimo para resgate</p><p className="font-bold">{config.min_redemption} {config.program_name}s</p></div>
                  </>
                ) : <p className="text-sm text-muted-foreground">Programa desativado</p>}
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      {/* ── Earn Rules Tab ── */}
      <TabsContent value="earn">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Configure como os clientes podem ganhar {config.program_name}.</p>
            <Button onClick={handleSave}>Salvar Regras</Button>
          </div>
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {earnRuleCards.map(({ key, icon: Icon, title, desc, fields }) => (
              <Card key={key} className={`transition-opacity ${config.earn_rules[key].enabled ? "" : "opacity-60"}`}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon size={18} className="text-secondary" />
                      <span className="font-semibold text-sm">{title}</span>
                    </div>
                    <Switch checked={config.earn_rules[key].enabled} onCheckedChange={v => updateRule(key, "enabled", v)} />
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
                  {config.earn_rules[key].enabled && fields}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </TabsContent>

      {/* ── Balances Tab ── */}
      <TabsContent value="balances">
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader><TableRow><TableHead>Cliente</TableHead><TableHead>Email</TableHead><TableHead className="hidden md:table-cell">Cadastro</TableHead></TableRow></TableHeader>
              <TableBody>
                {customers.length === 0 && <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-8">Nenhum cliente.</TableCell></TableRow>}
                {customers.map((c: any) => (
                  <TableRow key={c.id}><TableCell className="font-medium">{c.full_name || "—"}</TableCell><TableCell className="text-sm text-muted-foreground">{c.email}</TableCell><TableCell className="hidden md:table-cell text-sm text-muted-foreground">{new Date(c.created_at).toLocaleDateString("pt-BR")}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── History Tab ── */}
      <TabsContent value="history">
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Coins className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Histórico de pontos</p>
            <p className="text-sm">As transações aparecerão aqui conforme os clientes acumularem e resgatarem pontos.</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
