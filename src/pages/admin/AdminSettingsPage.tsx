import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Eye, EyeOff, CheckCircle2, AlertCircle, Loader2, Bot, ExternalLink } from "lucide-react";
import { getAISettings, saveAISettings, testAIConnection, type AISettings, DEFAULT_AI_SETTINGS } from "@/services/aiService";

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const save = () => toast({ title: "Salvo!", description: "Estrutura preparada para integração." });

  // AI Settings State
  const [aiSettings, setAiSettings] = useState<AISettings>(DEFAULT_AI_SETTINGS);
  const [loadingAI, setLoadingAI] = useState(true);
  const [savingAI, setSavingAI] = useState(false);
  const [testingAI, setTestingAI] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  useEffect(() => {
    getAISettings()
      .then((settings) => setAiSettings(settings))
      .finally(() => setLoadingAI(false));
  }, []);

  const handleSaveAI = async () => {
    setSavingAI(true);
    try {
      await saveAISettings(aiSettings);
      toast({
        title: "Configurações de IA salvas!",
        description: "Os tokens e preferências foram atualizados com sucesso.",
      });
    } catch (err: any) {
      toast({
        title: "Erro ao salvar",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSavingAI(false);
    }
  };

  const handleTestAI = async () => {
    setTestingAI(true);
    setTestResult(null);
    try {
      const result = await testAIConnection(aiSettings);
      setTestResult(result);
      if (result.success) {
        toast({
          title: "Conexão bem-sucedida!",
          description: result.message,
        });
      } else {
        toast({
          title: "Falha na conexão",
          description: result.message,
          variant: "destructive",
        });
      }
    } finally {
      setTestingAI(false);
    }
  };

  return (
    <Tabs defaultValue="store" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h2 className="text-2xl font-serif font-bold">Configurações</h2>
        <TabsList className="flex-wrap h-auto p-1">
          <TabsTrigger value="store">Loja</TabsTrigger>
          <TabsTrigger value="shipping">Frete</TabsTrigger>
          <TabsTrigger value="payments">Pagamentos</TabsTrigger>
          <TabsTrigger value="emails">Emails</TabsTrigger>
          <TabsTrigger value="ai" className="gap-1.5 font-semibold text-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Conexão com IA</span>
          </TabsTrigger>
        </TabsList>
      </div>

      {/* ── LOJA ── */}
      <TabsContent value="store">
        <Card>
          <CardHeader><CardTitle className="text-base">Informações da Loja</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Nome da Loja</Label><Input defaultValue="Empório Queijo Mineiro" /></div>
              <div className="space-y-2"><Label>CNPJ</Label><Input placeholder="00.000.000/0001-00" /></div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Telefone</Label><Input placeholder="(31) 9999-9999" /></div>
              <div className="space-y-2"><Label>Email</Label><Input defaultValue="contato@emporio.com" /></div>
            </div>
            <div className="space-y-2"><Label>Endereço</Label><Input placeholder="Rua das Minas, 100 - BH/MG" /></div>
            <div className="space-y-2"><Label>Sobre a Loja</Label><Textarea rows={3} defaultValue="Produtos artesanais mineiros selecionados com carinho." /></div>
            <Button onClick={save}>Salvar</Button>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── FRETE ── */}
      <TabsContent value="shipping">
        <Card>
          <CardHeader><CardTitle className="text-base">Configurações de Frete</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Frete Fixo (R$)</Label><Input type="number" defaultValue="15.90" /></div>
              <div className="space-y-2"><Label>Frete Grátis acima de (R$)</Label><Input type="number" defaultValue="150" /></div>
            </div>
            <div className="space-y-2"><Label>CEPs Atendidos</Label><Input placeholder="30000-000 a 39999-999" /></div>
            <Button onClick={save}>Salvar</Button>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── PAGAMENTOS ── */}
      <TabsContent value="payments">
        <Card>
          <CardHeader><CardTitle className="text-base">Meios de Pagamento</CardTitle></CardHeader>
          <CardContent className="text-center text-muted-foreground py-8">
            <p className="font-medium">Integração de Pagamento</p>
            <p className="text-sm">Preparado para Stripe, Mercado Pago ou PIX.</p>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── EMAILS ── */}
      <TabsContent value="emails">
        <Card>
          <CardHeader><CardTitle className="text-base">Emails Transacionais</CardTitle></CardHeader>
          <CardContent className="text-center text-muted-foreground py-8">
            <p className="font-medium">Templates de Email</p>
            <p className="text-sm">Confirmação de pedido, envio, etc. Preparado para Edge Functions.</p>
          </CardContent>
        </Card>
      </TabsContent>

      {/* ── CONEXÃO COM IA ── */}
      <TabsContent value="ai" className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-serif font-bold flex items-center gap-2">
                  <Bot className="h-5 w-5 text-primary" />
                  <span>Provedores de Inteligência Artificial</span>
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-1">
                  Configure as chaves do OpenAI (ChatGPT) e do Google Gemini para auxiliar na criação de nomes, descrições, dimensões e páginas de produto.
                </CardDescription>
              </div>
              {testResult && (
                <Badge variant={testResult.success ? "outline" : "destructive"} className={testResult.success ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1.5" : "gap-1.5"}>
                  {testResult.success ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                  <span>{testResult.success ? "Conectado" : "Erro de Conexão"}</span>
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 1. Seleção do Motor Ativo */}
            <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
              <Label className="text-sm font-semibold text-foreground">Motor de IA Ativo na Loja</Label>
              <RadioGroup
                value={aiSettings.provider}
                onValueChange={(val: "openai" | "gemini") => setAiSettings({ ...aiSettings, provider: val })}
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <div
                  onClick={() => setAiSettings({ ...aiSettings, provider: "openai" })}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border transition-all cursor-pointer ${
                    aiSettings.provider === "openai"
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <RadioGroupItem value="openai" id="provider-openai" className="mt-0.5" />
                  <div className="space-y-1">
                    <Label htmlFor="provider-openai" className="font-semibold text-sm cursor-pointer">
                      OpenAI (ChatGPT)
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Modelos GPT-4o-mini e GPT-4o com excelente capacidade de copy e visão de imagens.
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => setAiSettings({ ...aiSettings, provider: "gemini" })}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border transition-all cursor-pointer ${
                    aiSettings.provider === "gemini"
                      ? "border-primary bg-primary/5 shadow-xs"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <RadioGroupItem value="gemini" id="provider-gemini" className="mt-0.5" />
                  <div className="space-y-1">
                    <Label htmlFor="provider-gemini" className="font-semibold text-sm cursor-pointer">
                      Google Gemini
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Modelos Gemini 1.5 Flash e Pro com geração ultrarrápida e suporte nativo multimodal.
                    </p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            {/* 2. Configurações OpenAI (ChatGPT) */}
            <div className={`p-4 rounded-xl border space-y-4 transition-opacity ${aiSettings.provider === "openai" ? "border-border bg-card" : "opacity-60 border-border/50 bg-muted/10"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    GPT
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Configuração OpenAI</h4>
                    <p className="text-[11px] text-muted-foreground">Utilizado quando o ChatGPT estiver selecionado como motor ativo.</p>
                  </div>
                </div>
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-primary hover:underline flex items-center gap-1"
                >
                  <span>Obter chave OpenAI</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label className="text-xs font-medium">Token da API (sk-...)</Label>
                  <div className="relative">
                    <Input
                      type={showOpenAIKey ? "text" : "password"}
                      placeholder="sk-proj-..."
                      value={aiSettings.openaiApiKey}
                      onChange={(e) => setAiSettings({ ...aiSettings, openaiApiKey: e.target.value.trim() })}
                      className="pr-10 text-xs font-mono h-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showOpenAIKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Modelo</Label>
                  <Select
                    value={aiSettings.openaiModel}
                    onValueChange={(val) => setAiSettings({ ...aiSettings, openaiModel: val })}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Modelo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gpt-4o-mini">gpt-4o-mini (Recomendado)</SelectItem>
                      <SelectItem value="gpt-4o">gpt-4o (Avançado)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* 3. Configurações Google Gemini */}
            <div className={`p-4 rounded-xl border space-y-4 transition-opacity ${aiSettings.provider === "gemini" ? "border-border bg-card" : "opacity-60 border-border/50 bg-muted/10"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-md bg-blue-500/10 text-blue-600 flex items-center justify-center font-bold text-xs">
                    GEM
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">Configuração Google Gemini</h4>
                    <p className="text-[11px] text-muted-foreground">Utilizado quando o Gemini estiver selecionado como motor ativo.</p>
                  </div>
                </div>
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-primary hover:underline flex items-center gap-1"
                >
                  <span>Obter chave Gemini</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label className="text-xs font-medium">API Key do Gemini (AIza...)</Label>
                  <div className="relative">
                    <Input
                      type={showGeminiKey ? "text" : "password"}
                      placeholder="AIzaSy..."
                      value={aiSettings.geminiApiKey}
                      onChange={(e) => setAiSettings({ ...aiSettings, geminiApiKey: e.target.value.trim() })}
                      className="pr-10 text-xs font-mono h-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowGeminiKey(!showGeminiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Modelo</Label>
                  <Select
                    value={aiSettings.geminiModel}
                    onValueChange={(val) => setAiSettings({ ...aiSettings, geminiModel: val })}
                  >
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Modelo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gemini-1.5-flash">gemini-1.5-flash (Rápido)</SelectItem>
                      <SelectItem value="gemini-1.5-pro">gemini-1.5-pro (Avançado)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* 4. Ações de Teste e Salvar */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestAI}
                disabled={testingAI}
                className="gap-2 text-xs h-9"
              >
                {testingAI ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Sparkles className="h-4 w-4 text-primary" />}
                <span>{testingAI ? "Testando conexão..." : "Testar Conexão"}</span>
              </Button>

              <Button
                type="button"
                onClick={handleSaveAI}
                disabled={savingAI}
                className="gap-2 text-xs h-9 font-semibold"
              >
                {savingAI ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                <span>Salvar Configurações de IA</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
