// Ver Pedidos — gerenciamento de pedidos do delivery. Alerta de pedido
// novo, no modelo do delivery digital: a lista verifica pedidos a
// cada 30 s (respeitando o toggle de atualização automática); quando
// chega um pedido novo, a linha fica destacada e piscando em dourado
// com o selo NOVO, aparece o aviso "Novo pedido!" e toca o som de
// alerta escolhido (6 opções em Web Audio API, sem arquivo externo),
// em LOOP a cada 4 s até alguém dar andamento no pedido (abrir ou
// mudar o status) ou desligar som/notificação. O destaque some ao
// abrir o pedido ou mudar o status. Ganho de pico 0,6 (o bipe anterior
// usava 0,15 e foi considerado fraco).
//
// Estrutura replicada do painel lojista observado ao vivo em
// 03/12/2026: uma só tabela CÓDIGO / DATA / ORIGEM / CLIENTE / TOTAL /
// STATUS / AÇÃO, com filtros Todos / Hoje / 7 dias / 30 dias, busca,
// filtros avançados, status alterável na própria linha (fluxo:
// Solicitado, Aceito, Preparando, Pronto, Saiu P/ Entrega, Entregue
// & Pendente, Entregue & Pago, Cancelado, Excluído — o pedido nasce
// "Solicitado" e a loja muda para "Aceito" ao confirmar. Na lista, os
// dois "Entregue" aparecem só como "Entregue"), botões de ação por
// pedido (ver, editar, imprimir, WhatsApp, copiar código, excluir),
// paginação. O detalhe do pedido NÃO tem funcionário responsável
// nem tempo de preparo, igual ao modelo: número, data/hora, modo,
// origem, pagamento, itens com descrição, subtotal/total e os
// botões Imprimir Pedido e Enviar no WhatsApp. Identidade Empório
// (dourado/creme/vermelho) no lugar do laranja do modelo. Sem
// Comandas/Mesas, sem Caixa, sem KDS: só delivery (Entrega/Retirada).
// SÓ pedidos do delivery: os pedidos da loja (e-commerce) não entram
// neste painel. Status canônicos, um valor por rótulo: Solicitado,
// Aceito, Preparando, Pronto, Saiu P/ Entrega, Entregue & Pendente, Entregue
// & Pago, Cancelado, Excluído — nenhum repetido no filtro nem no seletor.
//
// Fontes da lista: pedidos deste navegador (localStorage) MESCLADOS
// com os pedidos Pix online aprovados do Supabase
// (public.delivery_orders, leitura só de admin), deduplicando pelo
// código com o remoto prevalecendo — assim o Pix pago aparece no
// painel de qualquer aparelho, não só no navegador do cliente.
// Pedido Pix pendente (Aguardando pagamento) não entra: só o
// aprovado, como Solicitado ou no status já avançado no servidor.
// Se a tabela ainda não existir ou a leitura falhar, a lista local
// continua funcionando sozinha. Mudar o status de um pedido remoto
// grava no servidor e também no localStorage, quando há cópia aqui.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, Eye, Pencil, Printer, MessageCircle, Copy, Trash2,
  RefreshCw, List, LayoutGrid, Settings2, ChevronLeft,
  ChevronRight, ChevronsLeft, ChevronsRight, CheckCircle2, XCircle,
  Hourglass, Bike, BadgeCheck, SlidersHorizontal, Volume2, Play, Inbox,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  DELIVERY_ORDER_STATUSES,
  DELIVERY_PAYMENT_LABELS,
  buildWhatsAppUrl,
  loadDeliveryOrders,
  updateDeliveryOrderStatus,
  type DeliveryOrder,
  type DeliveryOrderStatus,
} from "@/lib/deliveryOrder";
import {
  fetchRemoteDeliveryOrders,
  mergeDeliveryOrders,
  updateRemoteDeliveryOrderStatus,
} from "@/lib/deliveryOrdersRemote";
import {
  byStatus,
  inPeriod,
  unifyOrders,
  type PeriodKey,
  type UnifiedOrder,
  type UnifiedOrderStatus,
} from "@/lib/adminOrders";
import { formatBRL } from "@/config/delivery";

const PAGE_SIZE = 10;

// Rótulo exibido na lista: "Entregue & Pendente" e "Entregue & Pago"
// aparecem só como "Entregue", igual ao modelo. No menu de opções
// do status aparece o nome completo.
const statusMeta: Record<UnifiedOrderStatus, { label: string; cls: string; icon: React.ElementType }> = {
  "Solicitado": { label: "Solicitado", cls: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: Inbox },
  "Aceito": { label: "Aceito", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
  "Preparando": { label: "Preparando", cls: "bg-amber-100 text-amber-800 border-amber-200", icon: Hourglass },
  "Pronto": { label: "Pronto", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: CheckCircle2 },
  "Saiu P/ Entrega": { label: "Saiu P/ Entrega", cls: "bg-sky-100 text-sky-800 border-sky-200", icon: Bike },
  "Entregue & Pendente": { label: "Entregue", cls: "bg-amber-100 text-amber-800 border-amber-200", icon: BadgeCheck },
  "Entregue & Pago": { label: "Entregue", cls: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: BadgeCheck },
  "Cancelado": { label: "Cancelado", cls: "bg-red-100 text-red-800 border-red-200", icon: XCircle },
  "Excluído": { label: "Excluído", cls: "bg-zinc-100 text-zinc-600 border-zinc-200", icon: Trash2 },
};

const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

interface OrdersSettings {
  viewType: "table" | "cards";
  autoRefreshSeconds: number;
  showPhone: boolean;
  showClientName: boolean;
  sound: boolean;
  notifyNew: boolean;
  alertSound: string;
}

const SETTINGS_KEY = "emporio-admin-orders-settings";
const DEFAULT_SETTINGS: OrdersSettings = {
  viewType: "table",
  autoRefreshSeconds: 30,
  showPhone: true,
  showClientName: true,
  sound: true,
  notifyNew: true,
  alertSound: "duplo",
};

function loadSettings(): OrdersSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function AdminOrdersPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<PeriodKey>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [originFilter, setOriginFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<OrdersSettings>(loadSettings);
  const [page, setPage] = useState(1);

  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  // Erro da última leitura dos pedidos Pix no Supabase (tabela ainda
  // não criada, sem permissão, rede). A lista local não quebra: o
  // aviso discreto no rodapé explica o que está faltando.
  const [remoteError, setRemoteError] = useState<string | null>(null);
  // Última lista remota boa e seus códigos: numa falha transitória a
  // lista mesclada mantém os Pix já conhecidos em vez de sumir com
  // eles, e a mudança de status sabe quais códigos gravar no servidor.
  const remoteOrdersRef = useRef<DeliveryOrder[]>([]);
  const remoteCodesRef = useRef<Set<string>>(new Set());
  const reloadInFlightRef = useRef(false);

  const [deliveryDetail, setDeliveryDetail] = useState<DeliveryOrder | null>(null);

  // Alerta de pedido novo (piscar + som), no modelo do delivery digital.
  // Códigos já vistos nesta sessão do painel ficam em seenCodesRef; um
  // pedido é "novo" quando seu código aparece pela primeira vez depois
  // do painel aberto — OU quando já estava lá na abertura, mas foi
  // criado nos últimos 10 minutos com status Solicitado (pedido feito
  // pouco antes de abrir o painel: antes ele nunca alertava). O
  // destaque some ao abrir o pedido ou mudar o status. O som respeita
  // os toggles "Som de notificação" e "Notificação de novos pedidos"
  // das Definições desta tela.
  const seenCodesRef = useRef<Set<string> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [newOrderCodes, setNewOrderCodes] = useState<string[]>([]);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Sons de alerta (Web Audio API, sem arquivo externo nem asset no
  // build): 6 opções bem diferentes para o Cristiano testar e escolher
  // o padrão nas Definições. Cada som é uma lista de notas
  // {frequência, início em segundos, duração}. Ganho de pico 0,6 — o
  // bipe anterior usava 0,15 e foi considerado fraco — com ataque e
  // decaimento suaves (0,02 s / fim da nota) para não estourar.
  type AlertNote = { freq: number; at: number; dur: number };
  const ALERT_SOUNDS: Array<{ id: string; name: string; hint: string; notes: AlertNote[] }> = [
    { id: "duplo", name: "Bipe duplo", hint: "O atual: lá e si, dois bipes", notes: [{ freq: 880, at: 0, dur: 0.2 }, { freq: 1174.66, at: 0.22, dur: 0.2 }] },
    { id: "triplo", name: "Bipe triplo agudo", hint: "Três bipes curtos e agudos", notes: [{ freq: 1318.51, at: 0, dur: 0.12 }, { freq: 1567.98, at: 0.15, dur: 0.12 }, { freq: 2093, at: 0.3, dur: 0.15 }] },
    { id: "longo", name: "Sinal longo", hint: "Um tom único e longo (dó, 0,9 s)", notes: [{ freq: 1046.5, at: 0, dur: 0.9 }] },
    { id: "alternado", name: "Dois tons alternados", hint: "Sol e dó alternando 4 vezes", notes: [{ freq: 783.99, at: 0, dur: 0.18 }, { freq: 1046.5, at: 0.2, dur: 0.18 }, { freq: 783.99, at: 0.4, dur: 0.18 }, { freq: 1046.5, at: 0.6, dur: 0.18 }] },
    { id: "campainha", name: "Campainha (3 notas)", hint: "Dó, mi e sol em sequência", notes: [{ freq: 523.25, at: 0, dur: 0.3 }, { freq: 659.25, at: 0.25, dur: 0.3 }, { freq: 783.99, at: 0.5, dur: 0.35 }] },
    { id: "alarme", name: "Alarme suave (2 notas)", hint: "Lá e ré sustenido, duas vezes", notes: [{ freq: 440, at: 0, dur: 0.4 }, { freq: 554.37, at: 0.45, dur: 0.4 }, { freq: 440, at: 0.9, dur: 0.4 }, { freq: 554.37, at: 1.35, dur: 0.4 }] },
  ];

  // Toca o padrão de um som (uma vez). O navegador só deixa o som
  // tocar depois que o usuário já interagiu com a página (um clique
  // qualquer); antes disso o contexto fica suspenso e o destaque
  // visual continua.
  const playSoundPattern = (soundId: string) => {
    try {
      const sound = ALERT_SOUNDS.find((s) => s.id === soundId) ?? ALERT_SOUNDS[0];
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AC();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      for (const note of sound.notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = note.freq;
        const t0 = ctx.currentTime + note.at;
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(0.6, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.dur);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + note.dur + 0.05);
      }
    } catch {
      // Sem áudio neste navegador: o destaque visual continua.
    }
  };

  // Toca o som selecionado nas Definições (padrão: "duplo").
  const playAlertSound = (soundId?: string) => {
    playSoundPattern(soundId ?? settingsRef.current.alertSound ?? "duplo");
  };

  // Loop ininterrupto do alerta: enquanto houver pedido novo sem
  // andamento, o som selecionado repete a cada 4 s. Só existe um
  // intervalo por vez — se outro pedido novo chegar com o loop já
  // tocando, nada é duplicado. O loop para quando o último pedido
  // novo é aberto, tem o status mudado/excluído, ou quando som ou
  // notificação é desligado nas Definições (ver o efeito abaixo).
  const alertLoopRef = useRef<number | null>(null);
  const stopAlertLoop = () => {
    if (alertLoopRef.current !== null) {
      window.clearInterval(alertLoopRef.current);
      alertLoopRef.current = null;
    }
  };
  const startAlertLoop = () => {
    if (alertLoopRef.current !== null) return;
    const s = settingsRef.current;
    if (!s.notifyNew || !s.sound) return;
    playAlertSound();
    alertLoopRef.current = window.setInterval(() => {
      playAlertSound();
    }, 4000);
  };

  useEffect(() => {
    if (newOrderCodes.length > 0 && settings.notifyNew && settings.sound) {
      startAlertLoop();
    } else {
      stopAlertLoop();
    }
    return () => stopAlertLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newOrderCodes, settings.notifyNew, settings.sound]);

  const clearNew = (code: string) => {
    setNewOrderCodes((prev) => prev.filter((c) => c !== code));
  };

  // Janela de "pedido recente" (04/12/2026): um pedido feito POUCO
  // ANTES de abrir o painel nunca alertava — a primeira carga só
  // marcava os códigos como vistos, e o alerta só disparava para
  // pedidos que chegavam com o painel já aberto. Foi exatamente o
  // caso do Cristiano: ele fez o pedido, abriu o painel, o pedido
  // apareceu na lista, mas sem piscar e sem som. Agora, na abertura,
  // pedidos Solicitados criados nos últimos 10 minutos contam como novos
  // (piscar + som em loop + aviso), como se tivessem chegado com o
  // painel aberto. Pedidos mais antigos ou sem data de criação
  // continuam sem alertar na abertura: já não são "novos", só
  // aguardam andamento. O pedido guarda a data de criação em
  // createdAt (ISO, gravada no checkout); sem ela, não há como
  // saber a idade e o pedido é tratado como visto.
  const RECENT_NEW_WINDOW_MS = 10 * 60 * 1000;
  const isRecentlyCreated = (o: DeliveryOrder) => {
    if (o.status !== "Solicitado") return false;
    if (!o.createdAt) return false;
    const t = new Date(o.createdAt).getTime();
    if (Number.isNaN(t)) return false;
    const age = Date.now() - t;
    return age >= 0 && age <= RECENT_NEW_WINDOW_MS;
  };

  // Recarrega mesclando localStorage + Pix aprovados do Supabase
  // (remoto prevalece no mesmo código). O alerta de pedido novo roda
  // sobre a lista mesclada: Pix aprovado que chega com o painel
  // aberto alerta igual a pedido local. Falha na leitura remota não
  // quebra nada: mantém a última lista remota boa (vazia na primeira
  // carga, ex.: tabela ainda não criada) e avisa no rodapé.
  const reload = async () => {
    if (reloadInFlightRef.current) return;
    reloadInFlightRef.current = true;
    try {
      const local = loadDeliveryOrders();
      const remote = await fetchRemoteDeliveryOrders();
      if (remote.error) {
        setRemoteError(remote.error);
      } else {
        remoteOrdersRef.current = remote.orders;
        remoteCodesRef.current = new Set(remote.orders.map((o) => o.code));
        setRemoteError(null);
      }
      const orders = mergeDeliveryOrders(local, remoteOrdersRef.current);
      const seen = seenCodesRef.current;
      if (!seen) {
        // Primeira carga da sessão: marca todos os códigos como
        // vistos, mas pedidos Solicitados recentes (últimos 10 minutos)
        // contam como novos e alertam — é o pedido feito pouco antes
        // de abrir o painel. O resto não alerta na abertura.
        seenCodesRef.current = new Set(orders.map((o) => o.code));
        const recent = orders.filter(isRecentlyCreated);
        if (recent.length > 0) {
          setNewOrderCodes((prev) =>
            Array.from(new Set([...prev, ...recent.map((o) => o.code)]))
          );
          const s = settingsRef.current;
          if (s.notifyNew) {
            toast({
              title: recent.length === 1 ? "Novo pedido!" : `${recent.length} novos pedidos!`,
              description: recent.map((o) => o.code).join(", "),
            });
            // O som é tocado pelo loop (efeito sobre newOrderCodes):
            // repete a cada 4 s até alguém dar andamento no pedido.
          }
        }
      } else {
        const fresh = orders.filter((o) => !seen.has(o.code) && o.status === "Solicitado");
        for (const o of orders) seen.add(o.code);
        if (fresh.length > 0) {
          setNewOrderCodes((prev) => Array.from(new Set([...prev, ...fresh.map((o) => o.code)])));
          const s = settingsRef.current;
          if (s.notifyNew) {
            toast({
              title: fresh.length === 1 ? "Novo pedido!" : `${fresh.length} novos pedidos!`,
              description: fresh.map((o) => o.code).join(", "),
            });
            // O som é tocado pelo loop (efeito sobre newOrderCodes):
            // repete a cada 4 s até alguém dar andamento no pedido.
          }
        }
      }
      setDeliveryOrders(orders);
      // Detalhe aberto acompanha a lista mesclada (ex.: status
      // avançado em outro aparelho aparece sem fechar o pedido).
      setDeliveryDetail((prev) =>
        prev ? orders.find((o) => o.code === prev.code) ?? prev : prev
      );
    } finally {
      reloadInFlightRef.current = false;
    }
  };

  useEffect(() => {
    // Espera a primeira mesclagem (local + remoto) para o alerta de
    // abertura julgar a lista completa, não só a local.
    void reload().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Atualização automática da lista, no modelo do painel lojista (30s).
  useEffect(() => {
    if (!settings.autoRefreshSeconds || settings.autoRefreshSeconds <= 0) return;
    const id = setInterval(() => void reload(), settings.autoRefreshSeconds * 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.autoRefreshSeconds]);

  const saveSettings = (patch: Partial<OrdersSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // sem armazenamento: a preferência só vale nesta sessão
      }
      return next;
    });
  };

  const unified = useMemo(
    () => unifyOrders(deliveryOrders),
    [deliveryOrders]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return unified.filter((o) => {
      const matchSearch =
        !q ||
        o.code.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.replace(/\D/g, "").includes(q.replace(/\D/g, ""));
      const matchStatus = statusFilter === "all" || o.status === statusFilter;
      const matchOrigin =
        originFilter === "all" || o.originKey === originFilter;
      const matchMode = modeFilter === "all" || o.mode === modeFilter;
      const matchPayment = paymentFilter === "all" || o.paymentKey === paymentFilter;
      return matchSearch && matchStatus && matchOrigin && matchMode && matchPayment && inPeriod(o.createdAt, period);
    });
  }, [unified, search, statusFilter, originFilter, modeFilter, paymentFilter, period]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const statusCounts = useMemo(() => byStatus(filtered), [filtered]);

  // Caminho único de mudança de status (linha, detalhe e excluir):
  // atualiza a tela na hora, grava no localStorage quando há cópia
  // neste navegador e, para pedido Pix remoto, grava também em
  // delivery_orders. Se o servidor não confirmar, avisa e recarrega
  // para a tela voltar ao status que está valendo lá.
  const applyStatusChange = (
    code: string,
    status: DeliveryOrderStatus,
    successTitle = "Status atualizado!"
  ) => {
    clearNew(code);
    if (loadDeliveryOrders().some((o) => o.code === code)) {
      updateDeliveryOrderStatus(code, status);
    }
    setDeliveryOrders((prev) =>
      prev.map((o) => (o.code === code ? { ...o, status } : o))
    );
    setDeliveryDetail((prev) => (prev?.code === code ? { ...prev, status } : prev));
    if (!remoteCodesRef.current.has(code)) {
      toast({ title: successTitle });
      return;
    }
    void updateRemoteDeliveryOrderStatus(code, status).then((result) => {
      if (result.ok) {
        remoteOrdersRef.current = remoteOrdersRef.current.map((o) =>
          o.code === code ? { ...o, status } : o
        );
        // Reaplica na tela: um reload no meio do caminho pode ter
        // trazido o status antigo do servidor.
        setDeliveryOrders((prev) =>
          prev.map((o) => (o.code === code ? { ...o, status } : o))
        );
        setDeliveryDetail((prev) => (prev?.code === code ? { ...prev, status } : prev));
        toast({ title: successTitle });
      } else {
        toast({
          title: "Status não salvo no servidor",
          description: result.error ?? "Tente de novo em instantes.",
          variant: "destructive",
        });
        void reload();
      }
    });
  };

  const handleStatusChange = (row: UnifiedOrder, newStatus: string) => {
    applyStatusChange(row.code, newStatus as DeliveryOrderStatus);
  };

  const handleDelete = (row: UnifiedOrder) => {
    if (!confirm(`Excluir o pedido ${row.code}? Ele ficará com o status Excluído.`)) return;
    applyStatusChange(row.code, "Excluído", "Pedido excluído!");
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    toast({ title: "Código copiado!", description: code });
  };

  const handlePrint = () => {
    toast({
      title: "Impressão não configurada",
      description: "A impressora do delivery ainda está a definir; nada foi impresso.",
    });
  };

  const openRowDetail = (row: UnifiedOrder) => {
    clearNew(row.code);
    if (row.deliveryOrder) setDeliveryDetail(row.deliveryOrder);
  };

  // Uma só lista canônica de status: no menu de opções aparece o
  // nome completo de cada um (nunca dois com o mesmo rótulo); na
  // pílula da linha, "Entregue & Pendente" e "Entregue & Pago"
  // aparecem só como "Entregue", igual ao modelo.
  const renderStatusSelect = (row: UnifiedOrder) => {
    const meta = statusMeta[row.status];
    const Icon = meta.icon;
    return (
      <Select
        value={row.status}
        onValueChange={(v) => handleStatusChange(row, v)}
      >
        <SelectTrigger
          className={`h-8 w-auto gap-1.5 rounded-full border text-xs font-semibold ${meta.cls}`}
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{meta.label}</span>
        </SelectTrigger>
        <SelectContent>
          {DELIVERY_ORDER_STATUSES.map((st) => (
            <SelectItem key={st} value={st}>
              {st}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  const renderActions = (row: UnifiedOrder) => {
    const waUrl = row.deliveryOrder ? buildWhatsAppUrl(row.deliveryOrder) : null;
    return (
      <div className="flex items-center gap-1">
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-cyan-500 hover:bg-cyan-600 text-white"
          title="Ver pedido"
          onClick={() => openRowDetail(row)}
        >
          <Eye className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-blue-600 hover:bg-blue-700 text-white"
          title="Editar pedido"
          onClick={() => openRowDetail(row)}
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-green-600 hover:bg-green-700 text-white"
          title="Imprimir pedido"
          onClick={handlePrint}
        >
          <Printer className="h-3.5 w-3.5" />
        </Button>
        {waUrl ? (
          <Button
            size="icon"
            className="h-8 w-8 rounded-md bg-green-500 hover:bg-green-600 text-white"
            title="Enviar no WhatsApp"
            asChild
          >
            <a href={waUrl} target="_blank" rel="noreferrer">
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          </Button>
        ) : (
          <Button
            size="icon"
            className="h-8 w-8 rounded-md bg-green-500/40 text-white"
            title="WhatsApp indisponível: número de WhatsApp do delivery não configurado"
            onClick={() =>
              toast({ title: "WhatsApp indisponível", description: "Configure o número de WhatsApp do delivery em Definições." })
            }
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-amber-600 hover:bg-amber-700 text-white"
          title="Copiar código do pedido"
          onClick={() => handleCopyCode(row.code)}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          className="h-8 w-8 rounded-md bg-red-600 hover:bg-red-700 text-white"
          title="Excluir pedido"
          onClick={() => handleDelete(row)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  };

  const periodPills: Array<{ value: PeriodKey; label: string }> = [
    { value: "all", label: "Todos" },
    { value: "today", label: "Hoje" },
    { value: "7d", label: "7 dias" },
    { value: "30d", label: "30 dias" },
  ];

  return (
    <div className="space-y-4">
      {/* Abas: só Pedidos (sem Comandas/Mesas, fora do escopo do delivery). */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Button className="rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white">
            Pedidos
          </Button>
          <span className="text-sm text-muted-foreground">
            {filtered.length} pedido{filtered.length === 1 ? "" : "s"} · {formatBRL(filtered.reduce((s, o) => s + o.total, 0))}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
          <Settings2 className="h-4 w-4 mr-1.5" /> Definições
        </Button>
      </div>

      {/* Filtros de período, no modelo do painel lojista. */}
      <div className="flex flex-wrap items-center gap-2">
        {periodPills.map((p) => (
          <Button
            key={p.value}
            type="button"
            size="sm"
            onClick={() => {
              setPeriod(p.value);
              setPage(1);
            }}
            className={
              period === p.value
                ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white"
                : "rounded-full bg-white border border-[#E5DDCF] text-[#1A1613] hover:bg-[#FAF7F2]"
            }
          >
            {p.label}
          </Button>
        ))}
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            placeholder="Buscar pedido, cliente ou telefone..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="max-w-xs bg-white"
          />
        </div>
        <Button
          variant="outline"
          size="icon"
          title="Filtros avançados"
          onClick={() => setShowFilters((v) => !v)}
          className={showFilters ? "bg-[#FAF7F2]" : ""}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" title="Atualizar página" onClick={() => void reload()}>
          <RefreshCw className="h-4 w-4" />
        </Button>
        <div className="flex rounded-md border overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            title="Ver como tabela"
            className={settings.viewType === "table" ? "bg-[#C98D1B] text-white hover:bg-[#B07D18] hover:text-white rounded-none" : "rounded-none"}
            onClick={() => saveSettings({ viewType: "table" })}
          >
            <List className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Ver como cartões"
            className={settings.viewType === "cards" ? "bg-[#C98D1B] text-white hover:bg-[#B07D18] hover:text-white rounded-none" : "rounded-none"}
            onClick={() => saveSettings({ viewType: "cards" })}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {showFilters && (
        <Card>
          <CardContent className="p-4 flex flex-wrap gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  {DELIVERY_ORDER_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Origem</Label>
              <Select value={originFilter} onValueChange={(v) => { setOriginFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as origens</SelectItem>
                  <SelectItem value="catalogo">Catálogo</SelectItem>
                  <SelectItem value="painel">Painel Lojista</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tipo de entrega</Label>
              <Select value={modeFilter} onValueChange={(v) => { setModeFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Entrega e retirada</SelectItem>
                  <SelectItem value="entrega">Entrega</SelectItem>
                  <SelectItem value="retirada">Retirada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Pagamento</Label>
              <Select value={paymentFilter} onValueChange={(v) => { setPaymentFilter(v); setPage(1); }}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os pagamentos</SelectItem>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao_maquininha">Cartão na maquininha</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Resumo por status</Label>
              <p className="text-xs text-muted-foreground pt-2">
                {statusCounts.map((r) => `${r.status}: ${r.count}`).join(" · ") || "Sem pedidos no filtro."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando pedidos...</p>
      ) : settings.viewType === "cards" ? (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {pageRows.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-full py-8 text-center">Nenhum pedido encontrado.</p>
          )}
          {pageRows.map((row) => (
            <Card key={row.key} className={newOrderCodes.includes(row.code) ? "order-new-blink" : undefined}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-bold">
                      {row.code}
                      {newOrderCodes.includes(row.code) && (
                        <Badge className="ml-2 bg-[#C98D1B] text-white hover:bg-[#C98D1B]">NOVO</Badge>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{fmtDateTime(row.createdAt)} · {row.origin}</p>
                  </div>
                  {renderStatusSelect(row)}
                </div>
                {settings.showClientName && (
                  <p className="text-sm font-medium">{row.customerName}</p>
                )}
                {settings.showPhone && row.customerPhone && (
                  <p className="text-xs text-muted-foreground">{row.customerPhone}</p>
                )}
                <p className="text-xs text-muted-foreground">{row.modeLabel} · {row.payment}</p>
                <div className="flex items-center justify-between">
                  <span className="font-bold">{formatBRL(row.total)}</span>
                  {renderActions(row)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#1A1613] hover:bg-[#1A1613]">
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Código</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Data</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Origem</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Cliente</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Total</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Status</TableHead>
                  <TableHead className="text-white font-bold text-xs uppercase tracking-wider">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      Nenhum pedido encontrado.
                    </TableCell>
                  </TableRow>
                )}
                {pageRows.map((row) => (
                  <TableRow key={row.key} className={newOrderCodes.includes(row.code) ? "order-new-blink" : undefined}>
                    <TableCell className="font-mono text-sm font-medium">
                      {row.code}
                      {newOrderCodes.includes(row.code) && (
                        <Badge className="ml-2 bg-[#C98D1B] text-white hover:bg-[#C98D1B]">NOVO</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm whitespace-nowrap">{fmtDateTime(row.createdAt)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.origin}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {settings.showClientName ? row.customerName : "—"}
                      {settings.showPhone && row.customerPhone && (
                        <span className="block text-xs text-muted-foreground">{row.customerPhone}</span>
                      )}
                    </TableCell>
                    <TableCell className="font-bold whitespace-nowrap">{formatBRL(row.total)}</TableCell>
                    <TableCell>{renderStatusSelect(row)}</TableCell>
                    <TableCell>{renderActions(row)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Paginação, no modelo do painel lojista. */}
      <div className="flex items-center justify-center gap-1 pt-1">
        <Button variant="ghost" size="icon" disabled={currentPage <= 1} onClick={() => setPage(1)} title="Primeira página">
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} title="Página anterior">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter((p) => Math.abs(p - currentPage) <= 2 || p === 1 || p === totalPages)
          .map((p) => (
            <Button
              key={p}
              size="sm"
              onClick={() => setPage(p)}
              className={p === currentPage ? "rounded-full bg-[#C98D1B] hover:bg-[#B07D18] text-white" : "rounded-full"}
              variant={p === currentPage ? "default" : "ghost"}
            >
              {p}
            </Button>
          ))}
        <Button variant="ghost" size="icon" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} title="Próxima página">
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" disabled={currentPage >= totalPages} onClick={() => setPage(totalPages)} title="Última página">
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Só pedidos do delivery: os deste navegador e os Pix online
        aprovados do Supabase (em qualquer aparelho). O alerta de
        pedido novo (destaque piscando + som em loop a cada 4 s até
        dar andamento) dispara para pedidos que chegam com o painel
        aberto.
      </p>
      {remoteError && (
        <p className="text-xs text-amber-700 text-center">
          Pedidos Pix online não puderam ser carregados agora;
          mostrando os pedidos deste navegador.
        </p>
      )}

      {/* Detalhe do pedido do delivery (local ou Pix remoto) */}
      <Dialog open={!!deliveryDetail} onOpenChange={(open) => !open && setDeliveryDetail(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pedido do delivery {deliveryDetail?.code}</DialogTitle>
          </DialogHeader>
          {deliveryDetail && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <Detail label="Cliente" value={deliveryDetail.customerName} />
                <Detail label="Telefone" value={deliveryDetail.customerPhone} mono />
                {deliveryDetail.customerEmail && (
                  <Detail label="E-mail" value={deliveryDetail.customerEmail} />
                )}
                <Detail label="Data" value={new Date(deliveryDetail.createdAt).toLocaleString("pt-BR")} />
                <Detail label="Modo" value={deliveryDetail.mode === "entrega" ? "Entrega" : "Retirada no local"} />
                <Detail label="Pagamento" value={DELIVERY_PAYMENT_LABELS[deliveryDetail.paymentMethod]} />
                <Detail label="Status">
                  <Select
                    value={deliveryDetail.status}
                    onValueChange={(v) =>
                      applyStatusChange(deliveryDetail.code, v as DeliveryOrderStatus)
                    }
                  >
                    <SelectTrigger className="h-8 text-xs w-full">
                      <span>{statusMeta[deliveryDetail.status].label}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {DELIVERY_ORDER_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Detail>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={handlePrint}>
                  <Printer className="h-3.5 w-3.5 mr-1.5" /> Imprimir Pedido
                </Button>
                {buildWhatsAppUrl(deliveryDetail) ? (
                  <Button size="sm" variant="outline" asChild>
                    <a href={buildWhatsAppUrl(deliveryDetail) as string} target="_blank" rel="noreferrer">
                      <MessageCircle className="h-3.5 w-3.5 mr-1.5" /> Enviar no WhatsApp
                    </a>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled>Enviar no WhatsApp</Button>
                )}
              </div>
              {deliveryDetail.mode === "entrega" && deliveryDetail.address && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Endereço de entrega</p>
                  <p className="text-sm">
                    {deliveryDetail.address.street}, {deliveryDetail.address.number}
                    {deliveryDetail.address.complement ? ` - ${deliveryDetail.address.complement}` : ""}, {deliveryDetail.address.neighborhood}, {deliveryDetail.address.city}/{deliveryDetail.address.state} - CEP {deliveryDetail.address.cep}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {deliveryDetail.deliveryType === "imediata"
                      ? "Entrega imediata (taxa cheia)"
                      : "Entrega programada (lote, taxa promocional)"}
                  </p>
                </div>
              )}
              {deliveryDetail.mode === "retirada" && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Loja de retirada</p>
                  <p className="text-sm font-medium">
                    {deliveryDetail.pickupStoreName || "Retirada no local"}
                  </p>
                  {deliveryDetail.pickupStoreAddress && (
                    <p className="text-sm">{deliveryDetail.pickupStoreAddress}</p>
                  )}
                </div>
              )}
              {deliveryDetail.scheduledAt && (
                <p className="text-sm text-muted-foreground">Agendado para: {new Date(deliveryDetail.scheduledAt).toLocaleString("pt-BR")}</p>
              )}
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Itens do pedido</p>
                <div className="space-y-2">
                  {deliveryDetail.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.quantity}x {item.weight} × {formatBRL(item.unitPrice)}
                        </p>
                        {item.addons && item.addons.length > 0 && (
                          <div className="mt-0.5 space-y-px">
                            {item.addons.map((a, aIdx) => (
                              <p key={aIdx} className="text-xs text-muted-foreground">
                                + {a.quantity}x {a.name} ({formatBRL(a.price * a.quantity)})
                              </p>
                            ))}
                          </div>
                        )}
                        {item.observation && (
                          <p className="text-xs text-muted-foreground">Observação: {item.observation}</p>
                        )}
                      </div>
                      <span className="font-medium">{formatBRL(item.totalPrice)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <Separator />
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBRL(deliveryDetail.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Taxa de entrega</span>
                  <span>{deliveryDetail.deliveryFee > 0 ? formatBRL(deliveryDetail.deliveryFee) : "Grátis"}</span>
                </div>
                {deliveryDetail.discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Desconto</span>
                    <span className="text-accent">-{formatBRL(deliveryDetail.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-base pt-1 border-t">
                  <span>Total</span>
                  <span>{formatBRL(deliveryDetail.total)}</span>
                </div>
                {deliveryDetail.paymentMethod === "dinheiro" && deliveryDetail.changeFor && (
                  <p className="text-sm text-muted-foreground">Troco para: {deliveryDetail.changeFor}</p>
                )}
                {deliveryDetail.notes && (
                  <p className="text-sm text-muted-foreground">Observação do pedido: {deliveryDetail.notes}</p>
                )}
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Resumo</p>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Total de itens</span><span>{deliveryDetail.items.reduce((sum, item) => sum + item.quantity, 0)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Taxa de entrega</span><span>{deliveryDetail.deliveryFee > 0 ? formatBRL(deliveryDetail.deliveryFee) : "Grátis"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Cupom</span><span>{deliveryDetail.couponCode || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Desconto</span><span>{deliveryDetail.discount > 0 ? `-${formatBRL(deliveryDetail.discount)}` : formatBRL(0)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatBRL(deliveryDetail.subtotal)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{formatBRL(deliveryDetail.total)}</span></div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {remoteCodesRef.current.has(deliveryDetail.code)
                  ? "Origem: Supabase (Pix online aprovado). A mudança de status fica salva no servidor e, quando há cópia, neste navegador. Nada vai à impressora."
                  : "Origem: este navegador. A mudança de status fica salva aqui e não vai ao Supabase nem à impressora."}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>


      {/* Definições da tela de pedidos, no modelo do painel lojista. */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Definições da tela de pedidos</DialogTitle>
          </DialogHeader>
          <div className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Tipo de visualização</Label>
              <div className="flex gap-2">
                <Button variant={settings.viewType === "table" ? "default" : "outline"} size="sm" onClick={() => saveSettings({ viewType: "table" })}>Tabela</Button>
                <Button variant={settings.viewType === "cards" ? "default" : "outline"} size="sm" onClick={() => saveSettings({ viewType: "cards" })}>Cartões</Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Tempo para atualização dos pedidos</Label>
              <Select
                value={String(settings.autoRefreshSeconds)}
                onValueChange={(v) => saveSettings({ autoRefreshSeconds: Number(v) })}
              >
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Desligado</SelectItem>
                  <SelectItem value="15">15 segundos</SelectItem>
                  <SelectItem value="30">30 segundos</SelectItem>
                  <SelectItem value="60">60 segundos</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Modo de impressão</Label>
              <p className="text-xs text-muted-foreground">
                Manual. A impressão automática depende da impressora, que
                ainda está a definir; nada é impresso por enquanto.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Exibir o telefone do cliente</Label>
              <Switch checked={settings.showPhone} onCheckedChange={(v) => saveSettings({ showPhone: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Exibir o nome do cliente</Label>
              <Switch checked={settings.showClientName} onCheckedChange={(v) => saveSettings({ showClientName: v })} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Notificação de novos pedidos</Label>
              <Switch checked={settings.notifyNew} onCheckedChange={(v) => saveSettings({ notifyNew: v })} />
            </div>
            </div>
            <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Label>Som de notificação</Label>
              <Switch checked={settings.sound} onCheckedChange={(v) => saveSettings({ sound: v })} />
            </div>
            <div className="space-y-1.5">
              <Label>Som do alerta de pedido novo</Label>
              <div className="rounded-lg border divide-y">
                {ALERT_SOUNDS.map((s) => (
                  <div
                    key={s.id}
                    role="button"
                    tabIndex={0}
                    className={`flex items-center justify-between gap-2 px-2 py-1.5 cursor-pointer ${settings.alertSound === s.id ? "bg-[#FAF7F2]" : ""}`}
                    onClick={() => saveSettings({ alertSound: s.id })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        saveSettings({ alertSound: s.id });
                      }
                    }}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${settings.alertSound === s.id ? "bg-[#C98D1B]" : "bg-zinc-300"}`} />
                      <span className="min-w-0">
                        <span className="block font-medium leading-tight">{s.name}</span>
                        <span className="block text-xs text-muted-foreground leading-tight">{s.hint}</span>
                      </span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        playSoundPattern(s.id);
                      }}
                    >
                      <Play className="h-3.5 w-3.5 mr-1" /> Ouvir
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Toque em um som para escolhê-lo como padrão. O som
                escolhido repete em loop até alguém dar andamento no pedido.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Label>Testar o som do alerta</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  playAlertSound();
                  toast({
                    title: "Som de teste tocado",
                    description: settings.sound
                      ? "Se não ouviu, verifique o volume do aparelho."
                      : "O som do alerta está desligado acima: o alerta automático não vai tocar.",
                  });
                }}
              >
                <Volume2 className="h-4 w-4 mr-1.5" /> Testar som
              </Button>
            </div>
            </div>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              O som do alerta repete em loop a cada 4 segundos até você
              abrir o pedido ou mudar o status dele. O som só toca depois
              que você já clicou em algum lugar da página (regra do
              navegador). O alerta dispara para pedidos que chegam com
              o painel aberto, incluindo Pix online aprovado.
            </p>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              As preferências ficam salvas.
            </p>
            <div className="flex justify-end sm:col-span-2">
              <Button variant="outline" onClick={() => setSettingsOpen(false)}>Fechar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value, mono, children }: { label: string; value?: string; mono?: boolean; children?: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      {children || <p className={`font-medium ${mono ? "font-mono text-xs" : ""}`}>{value}</p>}
    </div>
  );
}
