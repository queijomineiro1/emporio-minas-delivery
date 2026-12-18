import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Banknote, Check, Clock, Copy, CreditCard, MapPin, MessageCircle, Navigation, QrCode, RefreshCw, Store, Truck } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useDelivery } from "@/contexts/DeliveryContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { maskPhone, maskCep } from "@/lib/masks";
import {
  composeStoreAddress,
  deliveryEstimateLabel,
  deliveryFeeFor,
  deliveryFeeLabel,
  formatBRL,
  formatPhoneDisplay,
  isBelowMinimumOrder,
  minimumOrderMessage,
  orderEstimateLabel,
  regionNeighborhood,
  regionStore,
  shortStoreName,
  storeMapsUrl,
  storeStatusLabel,
  type DeliveryType,
} from "@/config/delivery";
import {
  findLastDeliveryOrderByPhone,
  generateDeliveryOrderCode,
  saveDeliveryOrder,
  validateDeliveryEmail,
  validateDeliveryPhone,
  validateSchedule,
  type DeliveryAddress,
  type DeliveryOrder,
  type DeliveryPaymentMethod,
} from "@/lib/deliveryOrder";
import { lineUnitPrice } from "@/lib/addons";
import PickupStoreSelector from "@/components/delivery/PickupStoreSelector";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { generatePixAttemptCode } from "@/lib/deliveryPix";

const STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

const PAYMENT_OPTIONS: { id: DeliveryPaymentMethod; label: string; hint: string }[] = [
  { id: "dinheiro", label: "Dinheiro", hint: "Pagamento na entrega ou na retirada" },
  { id: "cartao_maquininha", label: "Cartão na maquininha", hint: "Pagamento na entrega ou na retirada" },
  { id: "online", label: "Pix online", hint: "Pague agora pelo Mercado Pago" },
];

// Contraste do formulário (04/12/2026): o fundo creme da página
// (#FAF7F2) e o bg-background dos blocos eram quase iguais, e o
// campo com borda pálida sumia — o formulário parecia vazio. Os
// blocos passam a cartão branco com borda quente visível e sombra
// mais forte; os campos, fundo branco com borda visível e anel
// dourado no foco. Só visual: nada de conteúdo ou ordem mudou.
const SECTION_CLASS =
  "bg-white rounded-2xl border border-[#E7DCC6] p-5 md:p-6 shadow-md";
const FIELD_CLASS = "border-[#D9CFC0] bg-white focus-visible:ring-[#C98D1B]";
const LABEL_CLASS = "font-semibold text-foreground";

const DeliveryCheckoutPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    items, cartCount, cartBounce, subtotal, discount,
    appliedCoupon, couponLoading, applyCoupon, removeCoupon,
    clearCart, updateQuantity, removeItem,
  } = useCart();
  const { mode, settings, pickupStore, region } = useDelivery();

  // Tipo da entrega (só na entrega): programada (lote, taxa
  // promocional) ou imediata (taxa cheia). Padrão: programada.
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("programada");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [sendViaWhatsApp, setSendViaWhatsApp] = useState(true);
  const [schedule, setSchedule] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<DeliveryPaymentMethod>("dinheiro");
  const [changeFor, setChangeFor] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);
  const orderPlacedRef = useRef(false);
  const [pixConfigured, setPixConfigured] = useState<boolean | null>(null);
  const [pixAttempt, setPixAttempt] = useState<any | null>(null);
  const [pixOpen, setPixOpen] = useState(false);
  const [pixChecking, setPixChecking] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);

  const [address, setAddress] = useState<DeliveryAddress>({
    cep: "",
    street: "",
    number: "",
    complement: "",
    referencePoint: "",
    neighborhood: "",
    city: "",
    state: "",
  });

  // Busca de CEP no ViaCEP (04/12/2026): ao digitar os 8 dígitos,
  // busca https://viacep.com.br/ws/{cep}/json/ (sem chave) e
  // preenche rua, bairro, cidade e estado; o foco vai para o
  // Número. Nunca apaga o que o cliente já digitou (número,
  // complemento e referência nunca são tocados) e, se o CEP não
  // for encontrado ou a busca falhar, só avisa — o cliente digita.
  const [cepStatus, setCepStatus] = useState<string | null>(null);
  const [cepLoading, setCepLoading] = useState(false);
  const cepLookupRef = useRef("");
  const cepRequestRef = useRef(0);
  const numberInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    supabase.functions.invoke("mercadopago-public-config")
      .then(({ data, error }) => {
        if (alive) setPixConfigured(!error && Boolean((data as any)?.is_configured));
      })
      .catch(() => { if (alive) setPixConfigured(false); });
    try {
      const raw = localStorage.getItem("emporio-pending-pix");
      if (raw) setPixAttempt(JSON.parse(raw));
    } catch { /* sem retomada */ }
    return () => { alive = false; };
  }, []);

  // Região escolhida na vitrine ("Onde você está?"): quando há
  // região e o endereço ainda está vazio, sugere o bairro e a
  // cidade (Brasília/DF) — só sugestão, o cliente pode corrigir.
  // O preenchimento pelo telefone (cadastro silencioso, abaixo)
  // é mais específico e sobrescreve quando houver pedido anterior.
  const regionPrefilledRef = useRef(false);
  useEffect(() => {
    if (regionPrefilledRef.current) return;
    if (!region || mode !== "entrega") return;
    regionPrefilledRef.current = true;
    const neighborhood = regionNeighborhood(region);
    setAddress((prev) => ({
      ...prev,
      neighborhood: prev.neighborhood || neighborhood,
      city: prev.city || "Brasília",
      state: prev.state || "DF",
    }));
  }, [region, mode]);

  // Cadastro silencioso: quem pede sem se cadastrar fica registrado
  // a partir do pedido (nome + telefone + endereço salvos no pedido).
  // Na próxima vez, digitar o telefone preenche nome e endereço do
  // pedido mais recente daquele telefone. Sem tela de cadastro nem
  // login; o cliente pode corrigir qualquer campo preenchido.
  const autofilledPhoneRef = useRef("");
  const emailEditedRef = useRef(false);
  const [autofilled, setAutofilled] = useState(false);

  const handlePhoneChange = (value: string) => {
    const masked = maskPhone(value);
    setPhone(masked);
    const digits = masked.replace(/\D/g, "");
    if (digits !== autofilledPhoneRef.current) setAutofilled(false);
    if (digits.length < 10 || digits.length > 11) return;
    if (autofilledPhoneRef.current === digits) return;
    const last = findLastDeliveryOrderByPhone(masked);
    if (!last) return;
    autofilledPhoneRef.current = digits;
    setName(last.customerName);
    if (last.customerEmail && !emailEditedRef.current) {
      setEmail(last.customerEmail);
    }
    if (last.address) {
      setAddress({
        cep: last.address.cep ?? "",
        street: last.address.street ?? "",
        number: last.address.number ?? "",
        complement: last.address.complement ?? "",
        referencePoint: last.address.referencePoint ?? "",
        neighborhood: last.address.neighborhood ?? "",
        city: last.address.city ?? "",
        state: last.address.state ?? "",
      });
    }
    setAutofilled(true);
    toast({
      title: "Bem-vindo de volta!",
      description: "Preenchemos seus dados do último pedido. Confira e ajuste se precisar.",
    });
  };

  // Regra de precedência do endereço (04/12/2026): o preenchimento
  // pelo telefone (cadastro silencioso, acima) é o mais específico
  // — traz o endereço completo do último pedido — e por isso ele
  // define o endereço direto via setAddress, sem passar por aqui
  // e sem disparar o ViaCEP. O ViaCEP só dispara quando o cliente
  // DIGITA o CEP; se ele digitar um CEP diferente do preenchido
  // pelo telefone, é intenção explícita dele, e o ViaCEP preenche
  // o novo endereço (só rua/bairro/cidade/estado), mantendo
  // número, complemento e referência.
  const handleCepChange = (value: string) => {
    const masked = maskCep(value);
    setAddressField("cep", masked);
    setCepStatus(null);
    if (errors.cep) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.cep;
        return next;
      });
    }
    const digits = masked.replace(/\D/g, "");
    if (digits.length !== 8) {
      cepLookupRef.current = "";
      return;
    }
    if (cepLookupRef.current === digits) return;
    cepLookupRef.current = digits;
    const requestId = ++cepRequestRef.current;
    setCepLoading(true);
    fetch(`https://viacep.com.br/ws/${digits}/json/`)
      .then((res) => {
        if (!res.ok) throw new Error("viacep");
        return res.json();
      })
      .then((data: { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string }) => {
        if (requestId !== cepRequestRef.current) return;
        setCepLoading(false);
        if (!data || data.erro) {
          setCepStatus("CEP não encontrado, preencha o endereço.");
          return;
        }
        setAddress((prev) => ({
          ...prev,
          street: data.logradouro || prev.street,
          neighborhood: data.bairro || prev.neighborhood,
          city: data.localidade || prev.city,
          state: data.uf || prev.state,
        }));
        setCepStatus(null);
        numberInputRef.current?.focus();
      })
      .catch(() => {
        if (requestId !== cepRequestRef.current) return;
        setCepLoading(false);
        setCepStatus("CEP não encontrado, preencha o endereço.");
      });
  };

  const deliveryFee = deliveryFeeFor(subtotal, mode, settings, deliveryType);
  const total = Math.max(subtotal + deliveryFee - discount, 0);
  const originStore = mode === "entrega" ? regionStore(settings, region) : null;
  const belowMinimumOrder = isBelowMinimumOrder(settings, subtotal, discount);
  const minimumMessage = minimumOrderMessage(settings, subtotal, discount);
  const summaryEstimate = orderEstimateLabel(settings, {
    mode,
    pickupStoreId: pickupStore?.id,
    deliveryType,
    scheduledAt: schedule ? scheduledAt || null : null,
    createdAt: new Date().toISOString(),
  });
  const confirmLabel =
    paymentMethod === "online"
      ? "Gerar Pix e pagar"
      : mode === "retirada" && pickupStore
        ? `Confirmar pedido · retirar na ${shortStoreName(pickupStore)}`
        : "Confirmar Pedido";

  useEffect(() => {
    if (items.length === 0 && !orderPlacedRef.current) {
      navigate("/carrinho", { replace: true });
    }
  }, [items.length, navigate]);

  const setAddressField = (field: keyof DeliveryAddress, value: string) => {
    setAddress((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyCoupon = async () => {
    const message = await applyCoupon(couponInput);
    if (message) {
      setCouponError(message);
    } else {
      setCouponError(null);
      setCouponInput("");
      toast({ title: "Cupom aplicado!" });
    }
  };

  const handleConfirm = async () => {
    if (processing) return;
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 3) nextErrors.name = "Informe seu nome.";
    const phoneError = validateDeliveryPhone(phone);
    if (phoneError) nextErrors.phone = phoneError;
    const emailError = validateDeliveryEmail(email);
    if (emailError) nextErrors.email = emailError;
    if (paymentMethod === "online" && !email.trim()) {
      nextErrors.email = "Informe seu e-mail para pagar com Pix online.";
    }

    if (mode === "entrega") {
      if (address.cep.replace(/\D/g, "").length !== 8) nextErrors.cep = "Informe o CEP.";
      if (address.street.trim().length < 2) nextErrors.street = "Informe a rua.";
      if (address.number.trim().length < 1) nextErrors.number = "Informe o número.";
      if (address.neighborhood.trim().length < 2) nextErrors.neighborhood = "Informe o bairro.";
      if (address.city.trim().length < 2) nextErrors.city = "Informe a cidade.";
      if (!address.state) nextErrors.state = "Selecione o estado.";
    }

    if (schedule) {
      const scheduleError = validateSchedule(scheduledAt);
      if (scheduleError) nextErrors.scheduledAt = scheduleError;
    }

    if (belowMinimumOrder && minimumMessage) {
      nextErrors.minimum = minimumMessage;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast({
        title: "Confira seus dados",
        description: "Preencha os campos destacados para confirmar o pedido.",
        variant: "destructive",
      });
      return;
    }

    if (paymentMethod === "online") {
      if (!pixConfigured) {
        toast({
          title: "Pix online indisponível",
          description: "O Mercado Pago ainda não está configurado. Escolha Dinheiro ou Cartão na maquininha.",
          variant: "destructive",
        });
        return;
      }
      // Retoma a mesma cobrança pendente, sem gerar outra.
      if (pixAttempt?.code && pixAttempt?.payment_id && pixAttempt?.payment_status === "pending") {
        setPixOpen(true);
        return;
      }
      setProcessing(true);
      try {
        const attemptCode = generatePixAttemptCode();
        const { data, error } = await supabase.functions.invoke(
          "delivery-mercadopago-create-payment",
          { body: {
            code: attemptCode,
            customer: { name: name.trim(), phone: phone.trim(), email: email.trim() },
            mode,
            pickupStoreId: mode === "retirada" ? pickupStore?.id : undefined,
            deliveryType: mode === "entrega" ? deliveryType : undefined,
            address: mode === "entrega" ? address : undefined,
            notes: notes.trim() || undefined,
            scheduledAt: schedule ? scheduledAt : undefined,
            couponCode: appliedCoupon?.code,
            items: items.map((item) => ({
              productId: item.product.id,
              quantity: item.quantity,
              observation: item.observation,
              addons: (item.addons ?? []).map((a) => ({
                name: a.name, price: a.price, quantity: a.quantity,
              })),
            })),
          } },
        );
        if (error || !(data as any)?.success) {
          throw new Error((data as any)?.error || "Pix online indisponível no momento. Tente outra forma de pagamento.");
        }
        const attempt = data as any;
        setPixAttempt(attempt);
        try { localStorage.setItem("emporio-pending-pix", JSON.stringify(attempt)); } catch { /* ignore */ }
        if (attempt.payment_status === "approved") {
          finishPixOrder(attempt);
        } else {
          setPixOpen(true);
        }
      } catch (err) {
        toast({
          title: "Não foi possível gerar o Pix",
          description: err instanceof Error ? err.message : "Tente novamente ou escolha outra forma de pagamento.",
          variant: "destructive",
        });
      } finally {
        setProcessing(false);
      }
      return;
    }

    setProcessing(true);
    const code = generateDeliveryOrderCode();
    const order: DeliveryOrder = {
      code,
      status: "Solicitado",
      items: items.map((item) => {
        const unitPrice = lineUnitPrice(item.product, item.addons);
        return {
          productId: item.product.id,
          name: item.product.name,
          weight: item.product.weight,
          quantity: item.quantity,
          unitPrice,
          totalPrice: unitPrice * item.quantity,
          observation: item.observation,
          addons: (item.addons ?? []).map((a) => ({
            name: a.name,
            price: a.price,
            quantity: a.quantity,
          })),
        };
      }),
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: email.trim() || undefined,
      mode,
      pickupStoreId: mode === "retirada" ? pickupStore?.id : undefined,
      pickupStoreName: mode === "retirada" ? pickupStore?.name : undefined,
      pickupStoreAddress:
        mode === "retirada" && pickupStore ? composeStoreAddress(pickupStore) : undefined,
      pickupStoreWhatsapp: mode === "retirada" ? pickupStore?.whatsapp : undefined,
      deliveryType: mode === "entrega" ? deliveryType : undefined,
      address: mode === "entrega" ? { ...address, cep: address.cep.trim() } : null,
      subtotal,
      deliveryFee,
      discount,
      total,
      paymentMethod,
      couponCode: appliedCoupon?.code,
      changeFor: paymentMethod === "dinheiro" && changeFor.trim() ? changeFor.trim() : undefined,
      notes: notes.trim() || undefined,
      scheduledAt: schedule ? scheduledAt : null,
      sendViaWhatsApp,
      createdAt: new Date().toISOString(),
    };

    // O texto do pedido fica disponível na tela de sucesso para envio
    // no WhatsApp. Nenhum envio automático é feito aqui.
    saveDeliveryOrder(order);
    orderPlacedRef.current = true;
    clearCart();
    navigate(`/delivery/sucesso?pedido=${code}`, { replace: true });
  };

  const finishPixOrder = (attempt: any) => {
    const order: DeliveryOrder = {
      code: attempt.code,
      status: "Solicitado",
      items: attempt.items?.length ? attempt.items : items.map((item) => {
        const unitPrice = lineUnitPrice(item.product, item.addons);
        return {
          productId: item.product.id, name: item.product.name, weight: item.product.weight,
          quantity: item.quantity, unitPrice, totalPrice: unitPrice * item.quantity,
          observation: item.observation,
          addons: (item.addons ?? []).map((a) => ({ name: a.name, price: a.price, quantity: a.quantity })),
        };
      }),
      customerName: name.trim(),
      customerPhone: phone.trim(),
      customerEmail: email.trim() || undefined,
      mode,
      pickupStoreId: mode === "retirada" ? pickupStore?.id : undefined,
      pickupStoreName: mode === "retirada" ? (attempt.pickup_store?.name || pickupStore?.name) : undefined,
      pickupStoreAddress: mode === "retirada" ? (attempt.pickup_store?.address || (pickupStore ? composeStoreAddress(pickupStore) : undefined)) : undefined,
      pickupStoreWhatsapp: mode === "retirada" ? (attempt.pickup_store?.whatsapp || pickupStore?.whatsapp) : undefined,
      deliveryType: mode === "entrega" ? deliveryType : undefined,
      address: mode === "entrega" ? { ...address, cep: address.cep.trim() } : null,
      subtotal: Number(attempt.subtotal ?? subtotal),
      deliveryFee: Number(attempt.delivery_fee ?? deliveryFee),
      discount: Number(attempt.discount ?? discount),
      total: Number(attempt.total ?? total),
      paymentMethod: "online",
      paymentStatus: "approved",
      mpPaymentId: String(attempt.payment_id),
      couponCode: appliedCoupon?.code,
      notes: notes.trim() || undefined,
      scheduledAt: schedule ? scheduledAt : null,
      sendViaWhatsApp,
      createdAt: new Date().toISOString(),
    };
    saveDeliveryOrder(order);
    try { localStorage.removeItem("emporio-pending-pix"); } catch { /* ignore */ }
    setPixAttempt(null);
    setPixOpen(false);
    orderPlacedRef.current = true;
    clearCart();
    navigate(`/delivery/sucesso?pedido=${attempt.code}`, { replace: true });
  };

  const checkPixPayment = async (silent = false) => {
    if (!pixAttempt?.code || !pixAttempt?.payment_id || pixChecking) return;
    setPixChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke(
        "delivery-mercadopago-check-payment",
        { body: { code: pixAttempt.code, payment_id: pixAttempt.payment_id } },
      );
      if (error || !(data as any)?.success) throw new Error((data as any)?.error || "Não foi possível conferir o pagamento agora.");
      const result = data as any;
      if (result.payment_status === "approved") {
        toast({ title: "Pix aprovado!" });
        finishPixOrder({ ...pixAttempt, ...result });
      } else if (["rejected", "cancelled", "refunded", "failed"].includes(result.payment_status)) {
        const next = { ...pixAttempt, payment_status: result.payment_status, status: result.status };
        setPixAttempt(next);
        try { localStorage.removeItem("emporio-pending-pix"); } catch { /* ignore */ }
        if (!silent) toast({ title: "Pix não aprovado", description: "Você pode gerar um novo Pix ou escolher outra forma de pagamento.", variant: "destructive" });
      } else if (!silent) {
        toast({ title: "Ainda aguardando o Pix", description: "Se você já pagou, aguarde alguns segundos e verifique de novo." });
      }
    } catch (err) {
      if (!silent) toast({ title: "Não foi possível conferir", description: err instanceof Error ? err.message : "Tente de novo em instantes.", variant: "destructive" });
    } finally {
      setPixChecking(false);
    }
  };

  useEffect(() => {
    if (!pixOpen || pixAttempt?.payment_status !== "pending") return;
    const timer = window.setInterval(() => { void checkPixPayment(true); }, 5000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pixOpen, pixAttempt?.code, pixAttempt?.payment_status]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2]">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 py-8 px-4">
        <div className="mx-auto w-full max-w-[1200px]">
          <Link
            to="/carrinho"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
          >
            <ArrowLeft size={14} />
            Voltar ao carrinho
          </Link>

          <h1 className="font-serif-display text-3xl md:text-4xl text-foreground mb-1">
            Concluir Pedido
          </h1>
          <p className="font-sans-body text-sm text-muted-foreground mb-6">
            Empório Minas Delivery: sem login e sem CPF. Digite seu
            telefone e, se você já pediu antes, preenchemos seu nome e
            endereço automaticamente.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
            <div className="space-y-6">
              {/* Modo de entrega */}
              <section className={SECTION_CLASS}>
                <h2 className="font-serif-display text-lg text-foreground mb-3">Como você quer receber?</h2>
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  {mode === "retirada" ? <Store size={16} /> : <Truck size={16} />}
                  {mode === "retirada"
                    ? pickupStore
                      ? `Retirada no local · ${pickupStore.name}`
                      : "Retirada no local"
                    : "Entrega"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Para trocar o modo, use o seletor no topo da página.{" "}
                  {mode === "retirada"
                    ? pickupStore
                      ? `${composeStoreAddress(pickupStore)} · ${storeStatusLabel(pickupStore)}`
                      : "Escolha a loja de retirada abaixo."
                    : originStore
                      ? `Sai da loja ${originStore.name}.`
                      : settings.deliveryAreaLabel}
                </p>
                {/* Retirada: escolha da loja (as 3 ativas). Sem loja
                    ativa, cai no endereço único antigo. */}
                {mode === "retirada" && (
                  <div className="mt-4">
                    {pickupStore ? (
                      <PickupStoreSelector />
                    ) : (
                      settings.pickupAddress && (
                        <p className="text-xs text-muted-foreground mt-1">{settings.pickupAddress}</p>
                      )
                    )}
                  </div>
                )}
                {/* Entrega: programada (lote, taxa promocional) ou
                    imediata (taxa cheia). O prazo da programada
                    depende do corte do lote (padrão: 12h). */}
                {mode === "entrega" && (
                  <>
                    {/* Região escolhida na vitrine: mostra a loja
                        de origem mapeada e os valores das duas
                        entregas para o cliente comparar. */}
                    {region && (
                      <p className="mt-4 text-xs text-muted-foreground">
                        Entrega para {region}
                        {originStore ? ` · sai da loja ${originStore.name}` : ""}:
                        programada{" "}
                        {formatBRL(deliveryFeeFor(subtotal, "entrega", settings, "programada"))}
                        {" · "}imediata{" "}
                        {formatBRL(deliveryFeeFor(subtotal, "entrega", settings, "imediata"))}
                        .
                      </p>
                    )}
                    <div className="mt-4 space-y-2" role="radiogroup" aria-label="Tipo de entrega">
                    {(
                      [
                        {
                          id: "programada" as DeliveryType,
                          title: "Entrega programada",
                          hint: "No lote do motoboy, com a taxa promocional.",
                        },
                        {
                          id: "imediata" as DeliveryType,
                          title: "Entrega imediata",
                          hint: "O motoboy busca só o seu pedido, a qualquer hora.",
                        },
                      ]
                    ).map((option) => {
                      const fee = deliveryFeeFor(subtotal, "entrega", settings, option.id);
                      return (
                        <label
                          key={option.id}
                          className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                            deliveryType === option.id
                              ? "border-[#C98D1B] bg-[#C98D1B]/10"
                              : "border-border hover:border-[#D9CFC0]"
                          }`}
                        >
                          <input
                            type="radio"
                            name="delivery-type"
                            value={option.id}
                            checked={deliveryType === option.id}
                            onChange={() => setDeliveryType(option.id)}
                            className="mt-1 h-4 w-4 accent-[#C98D1B]"
                          />
                          <span className="flex-1">
                            <span className="flex items-center justify-between gap-2 text-sm font-semibold text-foreground">
                              {option.title}
                              <span>
                                {fee === 0 ? "Grátis" : formatBRL(fee)}
                              </span>
                            </span>
                            <span className="block text-xs text-muted-foreground">{option.hint}</span>
                            {/* Frete grátis da programada: a condição
                                aparece junto à opção, para o cliente
                                saber antes de escolher. */}
                            {option.id === "programada" && settings.freeDeliveryEnabled && (
                              <span className="block text-xs font-medium text-[#2E7D32] mt-0.5">
                                Grátis em pedidos acima de {formatBRL(settings.freeDeliveryThreshold)}
                              </span>
                            )}
                            <span className="block text-xs font-medium text-[#2E7D32] mt-0.5">
                              {deliveryEstimateLabel(settings, option.id, new Date(), schedule)}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                    </div>
                  </>
                )}
              </section>

              {/* Seus dados: o telefone vem primeiro porque é ele que
                  identifica o cliente e preenche o resto (cadastro
                  silencioso, a partir dos pedidos anteriores). */}
              <section className={SECTION_CLASS + " space-y-4"}>
                <h2 className="font-serif-display text-lg text-foreground">Seus dados</h2>
                <div>
                  <Label htmlFor="delivery-phone" className={LABEL_CLASS}>Seu telefone</Label>
                  <Input
                    id="delivery-phone"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="(61) 99999-9999"
                    inputMode="tel"
                    autoComplete="tel"
                      className={FIELD_CLASS}
                    />
                  {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
                  <p className="text-xs text-muted-foreground mt-1">
                    Já pediu antes? Digite o mesmo telefone e preenchemos
                    seu nome e endereço automaticamente.
                  </p>
                  {autofilled && (
                    <p className="text-xs text-accent mt-1">
                      Dados preenchidos do seu último pedido. Confira e ajuste se precisar.
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="delivery-name" className={LABEL_CLASS}>Seu nome</Label>
                  <Input
                    id="delivery-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome completo"
                    autoComplete="name"
                      className={FIELD_CLASS}
                    />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
                <div>
                  <Label htmlFor="delivery-email" className={LABEL_CLASS}>{paymentMethod === "online" ? "E-mail (obrigatório para Pix)" : "E-mail (opcional)"}</Label>
                  <Input
                    id="delivery-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      emailEditedRef.current = true;
                      setEmail(e.target.value);
                      if (errors.email) {
                        setErrors((prev) => {
                          const next = { ...prev };
                          delete next.email;
                          return next;
                        });
                      }
                    }}
                    placeholder="voce@email.com"
                    inputMode="email"
                    autoComplete="email"
                    className={FIELD_CLASS}
                  />
                  {errors.email && <p className="text-xs text-destructive mt-1">{errors.email}</p>}
                  <p className="text-xs text-muted-foreground mt-1">
                    {paymentMethod === "online" ? "Necessário para gerar o Pix no Mercado Pago." : "Para receber a confirmação do pedido."}
                  </p>
                </div>
                <div>
                  <Label htmlFor="delivery-notes" className={LABEL_CLASS}>Alguma observação?</Label>
                  <Textarea
                    id="delivery-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Observação do pedido"
                    maxLength={500}
                      className={FIELD_CLASS}
                    />
                </div>
                <label className="flex items-start gap-2 text-sm text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendViaWhatsApp}
                    onChange={(e) => setSendViaWhatsApp(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#C98D1B]"
                  />
                  <span className="flex items-center gap-2">
                    <MessageCircle size={15} />
                    Enviar pedido no WhatsApp
                  </span>
                </label>
              </section>

              {/* Endereço de retirada, só na retirada */}
              {mode === "retirada" && (
                <section className={SECTION_CLASS + " space-y-2"}>
                  <h2 className="font-serif-display text-lg text-foreground">Endereço de retirada</h2>
                  {pickupStore ? (
                    <>
                      <p className="flex items-start gap-2 text-sm font-semibold text-foreground">
                        <Store size={16} className="mt-0.5 shrink-0" />
                        {pickupStore.name}
                      </p>
                      <p className="text-sm text-foreground pl-6">
                        {composeStoreAddress(pickupStore)}
                      </p>
                      <p className="flex items-center gap-1.5 pl-6 text-xs font-semibold text-muted-foreground">
                        <Clock size={13} /> {storeStatusLabel(pickupStore)}
                      </p>
                      {pickupStore.whatsapp && (
                        <p className="text-sm text-[#2E7D32]">
                          WhatsApp da loja: {formatPhoneDisplay(pickupStore.whatsapp)}
                        </p>
                      )}
                      <a
                        href={storeMapsUrl(composeStoreAddress(pickupStore))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#D9CFC0] bg-white px-3 py-1.5 text-xs font-semibold text-foreground hover:border-[#C98D1B]"
                      >
                        <Navigation size={13} /> Como chegar
                      </a>
                    </>
                  ) : (
                    <p className="flex items-start gap-2 text-sm text-foreground">
                      <Store size={16} className="mt-0.5 shrink-0" />
                      {settings.pickupAddress}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Retire seu pedido no balcão da loja. Leve o código do
                    pedido, que aparece na próxima tela.
                  </p>
                </section>
              )}

              {/* Endereço, só na entrega. Ordem (04/12/2026): CEP →
                  Rua → Número → Bairro → Cidade → Estado, com o
                  ponto de referência por último. O CEP busca o
                  endereço no ViaCEP ao completar 8 dígitos. */}
              {mode === "entrega" && (
                <section className={SECTION_CLASS + " space-y-4"}>
                  <h2 className="font-serif-display text-lg text-foreground">Endereço de entrega</h2>
                  <p className="text-xs text-muted-foreground">
                    Digite o CEP que buscamos o endereço
                    automaticamente. Todos os campos são obrigatórios,
                    exceto complemento e ponto de referência.
                  </p>
                  <div>
                    <Label htmlFor="delivery-cep" className={LABEL_CLASS}>CEP</Label>
                    <Input
                      id="delivery-cep"
                      value={address.cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      placeholder="00000-000"
                      inputMode="numeric"
                      className={FIELD_CLASS}
                    />
                    {errors.cep && <p className="text-xs text-destructive mt-1">{errors.cep}</p>}
                    {cepLoading && (
                      <p className="text-xs text-muted-foreground mt-1">Buscando endereço...</p>
                    )}
                    {!cepLoading && cepStatus && (
                      <p className="text-xs text-amber-700 mt-1">{cepStatus}</p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="delivery-street" className={LABEL_CLASS}>Rua</Label>
                    <Input
                      id="delivery-street"
                      value={address.street}
                      onChange={(e) => setAddressField("street", e.target.value)}
                      placeholder="Rua, avenida"
                      className={FIELD_CLASS}
                    />
                    {errors.street && <p className="text-xs text-destructive mt-1">{errors.street}</p>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="delivery-number" className={LABEL_CLASS}>Número</Label>
                      <Input
                        id="delivery-number"
                        ref={numberInputRef}
                        value={address.number}
                        onChange={(e) => setAddressField("number", e.target.value)}
                        placeholder="Número"
                        className={FIELD_CLASS}
                      />
                      {errors.number && <p className="text-xs text-destructive mt-1">{errors.number}</p>}
                    </div>
                    <div>
                      <Label htmlFor="delivery-complement" className={LABEL_CLASS}>Complemento (opcional)</Label>
                      <Input
                        id="delivery-complement"
                        value={address.complement}
                        onChange={(e) => setAddressField("complement", e.target.value)}
                        placeholder="Apartamento, bloco, sala"
                        className={FIELD_CLASS}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="delivery-neighborhood" className={LABEL_CLASS}>Bairro</Label>
                      <Input
                        id="delivery-neighborhood"
                        value={address.neighborhood}
                        onChange={(e) => setAddressField("neighborhood", e.target.value)}
                        placeholder="Bairro"
                        className={FIELD_CLASS}
                      />
                      {errors.neighborhood && (
                        <p className="text-xs text-destructive mt-1">{errors.neighborhood}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="delivery-city" className={LABEL_CLASS}>Cidade</Label>
                      <Input
                        id="delivery-city"
                        value={address.city}
                        onChange={(e) => setAddressField("city", e.target.value)}
                        placeholder="Cidade"
                        className={FIELD_CLASS}
                      />
                      {errors.city && <p className="text-xs text-destructive mt-1">{errors.city}</p>}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="delivery-state" className={LABEL_CLASS}>Estado</Label>
                    <select
                      id="delivery-state"
                      value={address.state}
                      onChange={(e) => setAddressField("state", e.target.value)}
                      className="flex h-10 w-full rounded-md border border-[#D9CFC0] bg-white px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C98D1B]"
                    >
                      <option value="">Selecione</option>
                      {STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>
                    {errors.state && <p className="text-xs text-destructive mt-1">{errors.state}</p>}
                  </div>
                  <div>
                    <Label htmlFor="delivery-reference-point" className={LABEL_CLASS}>Ponto de referência (opcional)</Label>
                    <Input
                      id="delivery-reference-point"
                      value={address.referencePoint ?? ""}
                      onChange={(e) => setAddressField("referencePoint", e.target.value)}
                      placeholder="Ex.: em frente à padaria, portão verde"
                      className={FIELD_CLASS}
                    />
                  </div>
                </section>
              )}

              {/* Agendamento */}
              <section className={SECTION_CLASS + " space-y-4"}>
                <label className="flex items-start gap-2 text-sm font-medium text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={schedule}
                    onChange={(e) => setSchedule(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#C98D1B]"
                  />
                  <span className="flex items-center gap-2">
                    <Clock size={15} />
                    Agendar esse pedido
                  </span>
                </label>
                {schedule && (
                  <div>
                    <Label htmlFor="delivery-scheduled-at" className={LABEL_CLASS}>Data e hora</Label>
                    <Input
                      id="delivery-scheduled-at"
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className={FIELD_CLASS}
                    />
                    {errors.scheduledAt && (
                      <p className="text-xs text-destructive mt-1">{errors.scheduledAt}</p>
                    )}
                  </div>
                )}
              </section>

              {/* Pagamento */}
              <section className={SECTION_CLASS + " space-y-4"}>
                <h2 className="font-serif-display text-lg text-foreground">Formas de pagamento</h2>
                <div className="space-y-2" role="radiogroup" aria-label="Formas de pagamento">
                  {PAYMENT_OPTIONS.map((option) => (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                        paymentMethod === option.id
                          ? "border-[#C98D1B] bg-[#C98D1B]/10"
                          : "border-border hover:border-[#D9CFC0]"
                      } ${option.id === "online" && pixConfigured === false ? "opacity-60" : ""}`}
                    >
                      <input
                        type="radio"
                        name="delivery-payment"
                        value={option.id}
                        checked={paymentMethod === option.id}
                        disabled={option.id === "online" && pixConfigured === false}
                        onChange={() => setPaymentMethod(option.id)}
                        className="mt-1 h-4 w-4 accent-[#C98D1B]"
                      />
                      <span>
                        <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                          {option.id === "dinheiro" && <Banknote size={16} />}
                          {option.id === "cartao_maquininha" && <CreditCard size={16} />}
                          {option.id === "online" && <QrCode size={16} />}
                          {option.label}
                        </span>
                        <span className="block text-xs text-muted-foreground">{option.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {paymentMethod === "dinheiro" && (
                  <div>
                    <Label htmlFor="delivery-change" className={LABEL_CLASS}>Troco para quanto? (opcional)</Label>
                    <Input
                      id="delivery-change"
                      value={changeFor}
                      onChange={(e) => setChangeFor(e.target.value)}
                      placeholder="Ex.: 100,00. Deixe vazio se não precisar de troco."
                      inputMode="decimal"
                      className={FIELD_CLASS}
                    />
                  </div>
                )}
                {pixConfigured === false && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Pix online indisponível no momento. Escolha Dinheiro ou
                    Cartão na maquininha para concluir o pedido.
                  </p>
                )}
                {paymentMethod === "online" && pixConfigured && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    Ao confirmar, geramos o QR Code Pix do Mercado Pago.
                    O pedido só é confirmado depois que o pagamento aprovar.
                  </p>
                )}
                {pixAttempt?.payment_status === "pending" && (
                  <Button type="button" variant="outline" className="w-full rounded-full" onClick={() => setPixOpen(true)}>
                    Retomar Pix pendente {pixAttempt.code}
                  </Button>
                )}
              </section>
            </div>

            {/* Resumo: o aside é só o item do grid (esticado até a
                altura da coluna do formulário pelo stretch padrão).
                O sticky vai no cartão INTERNO, com altura natural,
                como no "Seu Pedido" da vitrine (DeliverySideCart):
                sticky no próprio item do grid não desliza — o item
                esticado ocupa a trilha inteira, então não há espaço
                para ele viajar, e o max-h/overflow no mesmo elemento
                também atrapalha. A lista de itens rola internamente
                (max-h só nela), então o total e o botão Confirmar
                ficam sempre visíveis mesmo com muitos itens. */}
            <aside>
              <div className="lg:sticky lg:top-24 bg-white rounded-2xl border border-[#E7DCC6] p-6 shadow-md">
                <h2 className="font-serif-display text-lg text-foreground mb-4">Resumo do pedido</h2>
                <div className="space-y-4 mb-5 lg:max-h-[40vh] lg:overflow-y-auto lg:pr-1">
                  {items.map((item) => {
                    const unitPrice = lineUnitPrice(item.product, item.addons);
                    const lineKey = item.key ?? String(item.product.id);
                    return (
                      <div key={lineKey} className="flex gap-3">
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          className="h-14 w-14 shrink-0 rounded-lg object-cover bg-[#FAF7F2]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {item.product.name}
                          </p>
                          <p className="text-xs text-muted-foreground">{item.product.weight}</p>
                          {item.addons && item.addons.length > 0 && (
                            <div className="mt-0.5 space-y-px">
                              {item.addons.map((a) => (
                                <p key={a.itemId} className="text-xs text-muted-foreground">
                                  + {a.quantity}x {a.name} ({formatBRL(a.price * a.quantity)})
                                </p>
                              ))}
                            </div>
                          )}
                          {item.observation && (
                            <p className="text-xs text-muted-foreground">Obs.: {item.observation}</p>
                          )}
                          <div className="mt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.product.id, item.quantity - 1, lineKey)}
                              className="h-6 w-6 rounded-full border border-border text-sm"
                              aria-label="Diminuir quantidade"
                            >
                              -
                            </button>
                            <span className="text-sm font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.product.id, item.quantity + 1, lineKey)}
                              className="h-6 w-6 rounded-full border border-border text-sm"
                              aria-label="Aumentar quantidade"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(item.product.id, lineKey)}
                              className="text-xs text-destructive hover:underline"
                            >
                              Remover
                            </button>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-foreground">
                          {formatBRL(unitPrice * item.quantity)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mb-5 rounded-xl border border-[#E7DCC6] bg-[#FFF8E7] p-3 text-sm">
                  {mode === "retirada" ? (
                    <>
                      <p className="flex items-start gap-2 font-semibold text-foreground">
                        <Store size={16} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                        {pickupStore
                          ? `Retirada em ${pickupStore.name}`
                          : "Retirada no local"}
                      </p>
                      {pickupStore && (
                        <p className="mt-1 flex items-start gap-2 text-xs text-muted-foreground">
                          <MapPin size={13} className="mt-0.5 shrink-0" />
                          {composeStoreAddress(pickupStore)}
                        </p>
                      )}
                      {pickupStore && (
                        <a
                          href={storeMapsUrl(composeStoreAddress(pickupStore))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#C98D1B] hover:underline"
                        >
                          <Navigation size={13} /> Como chegar
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="flex items-start gap-2 font-semibold text-foreground">
                      <Truck size={16} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                      {originStore
                        ? `Sai da loja ${originStore.name}`
                        : "Entrega no endereço informado"}
                    </p>
                  )}
                  {summaryEstimate && (
                    <p className="mt-2 flex items-start gap-2 text-xs font-medium text-foreground">
                      <Clock size={13} className="mt-0.5 shrink-0 text-[#C98D1B]" />
                      Previsão: {summaryEstimate}
                    </p>
                  )}
                </div>

                <div className="space-y-3 border-t border-border pt-4 text-sm">
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Cupom de desconto"
                      disabled={couponLoading}
                      className={FIELD_CLASS}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleApplyCoupon}
                      disabled={couponLoading || !couponInput.trim()}
                    >
                      Aplicar
                    </Button>
                  </div>
                  {couponError && <p className="text-xs text-destructive">{couponError}</p>}
                  {appliedCoupon && (
                    <p className="flex items-center justify-between text-xs">
                      <span>
                        Cupom {appliedCoupon.code} aplicado
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        className="text-destructive hover:underline"
                      >
                        Remover
                      </button>
                    </p>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatBRL(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      {mode === "retirada" ? "Retirada" : "Taxa de entrega"}
                    </span>
                    <span>
                      {mode === "retirada"
                        ? "Sem taxa"
                        : deliveryFeeLabel(subtotal, mode, settings, deliveryType)}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Desconto</span>
                      <span className="text-accent">-{formatBRL(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
                    <span>Total</span>
                    <span>{formatBRL(total)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {cartCount} {cartCount === 1 ? "item" : "itens"} no pedido.
                  </p>
                  {(minimumMessage || errors.minimum) && (
                    <p className="rounded-xl bg-[#FDECEC] px-3 py-2 text-xs font-semibold text-[#7C1D1D]">
                      {minimumMessage || errors.minimum}
                    </p>
                  )}
                </div>

                <Button
                  type="button"
                  onClick={handleConfirm}
                  disabled={processing || belowMinimumOrder || (paymentMethod === "online" && !pixConfigured)}
                  className="mt-6 h-auto w-full whitespace-normal rounded-full bg-primary px-4 py-3.5 text-center text-base font-semibold leading-tight text-primary-foreground hover:bg-wood-light"
                >
                  {processing ? (paymentMethod === "online" ? "Gerando Pix..." : "Confirmando...") : confirmLabel}
                </Button>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  O pedido fica com status Solicitado e o envio no WhatsApp é
                  feito por você na próxima tela. Nada é enviado sozinho.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Dialog open={pixOpen} onOpenChange={setPixOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pague com Pix</DialogTitle>
            <DialogDescription>
              Pedido {pixAttempt?.code} · {pixAttempt ? formatBRL(Number(pixAttempt.total)) : ""}
              {pixAttempt?.pix?.expiration ? ` · vence em ${new Date(pixAttempt.pix.expiration).toLocaleString("pt-BR")}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 text-center">
            {pixAttempt?.pix?.qr_code_base64 ? (
              <img
                src={`data:image/png;base64,${pixAttempt.pix.qr_code_base64}`}
                alt="QR Code Pix"
                className="mx-auto h-56 w-56 rounded-xl border border-[#E7DCC6] bg-white p-2"
              />
            ) : (
              <p className="text-sm text-muted-foreground">Use o Pix copia e cola abaixo.</p>
            )}
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E7DCC6] p-3 text-left">
              <p className="text-xs font-semibold text-muted-foreground">Pix copia e cola</p>
              <p className="mt-1 break-all text-xs">{pixAttempt?.pix?.copy_paste || pixAttempt?.pix?.qr_code}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full rounded-full"
              onClick={async () => {
                await navigator.clipboard.writeText(pixAttempt?.pix?.copy_paste || pixAttempt?.pix?.qr_code || "");
                setPixCopied(true);
                window.setTimeout(() => setPixCopied(false), 2500);
              }}
            >
              {pixCopied ? <Check size={16} className="mr-2" /> : <Copy size={16} className="mr-2" />}
              {pixCopied ? "Copiado!" : "Copiar código Pix"}
            </Button>
            <Button type="button" className="w-full rounded-full" disabled={pixChecking} onClick={() => void checkPixPayment(false)}>
              <RefreshCw size={16} className="mr-2" />
              {pixChecking ? "Verificando..." : "Já paguei, verificar"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Conferimos automaticamente a cada 5 segundos com esta tela aberta.
              Se fechar, seu carrinho fica salvo e você pode retomar este Pix sem gerar outra cobrança.
            </p>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default DeliveryCheckoutPage;
