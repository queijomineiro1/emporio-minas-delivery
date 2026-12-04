import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Banknote, Clock, CreditCard, MessageCircle, Store, Truck } from "lucide-react";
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
  regionNeighborhood,
  type DeliveryType,
} from "@/config/delivery";
import {
  findLastDeliveryOrderByPhone,
  generateDeliveryOrderCode,
  saveDeliveryOrder,
  validateDeliveryPhone,
  validateSchedule,
  type DeliveryAddress,
  type DeliveryOrder,
  type DeliveryPaymentMethod,
} from "@/lib/deliveryOrder";
import { lineUnitPrice } from "@/lib/addons";
import PickupStoreSelector from "@/components/delivery/PickupStoreSelector";

const STATES = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

const PAYMENT_OPTIONS: { id: DeliveryPaymentMethod; label: string; hint: string }[] = [
  { id: "dinheiro", label: "Dinheiro", hint: "Pagamento na entrega ou na retirada" },
  { id: "cartao_maquininha", label: "Cartão na maquininha", hint: "Pagamento na entrega ou na retirada" },
  { id: "online", label: "Online", hint: "Pagamento online no pedido" },
];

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

  const deliveryFee = deliveryFeeFor(subtotal, mode, settings, deliveryType);
  const total = Math.max(subtotal + deliveryFee - discount, 0);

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

  const handleConfirm = () => {
    if (processing) return;
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 3) nextErrors.name = "Informe seu nome.";
    const phoneError = validateDeliveryPhone(phone);
    if (phoneError) nextErrors.phone = phoneError;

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

    if (settings.minimumOrder > 0 && total < settings.minimumOrder) {
      nextErrors.minimum = `Pedido mínimo de ${formatBRL(settings.minimumOrder)}.`;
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
      toast({
        title: "Pagamento online indisponível",
        description:
          "O pagamento online ainda não foi conectado nesta cópia. Escolha Dinheiro ou Cartão na maquininha.",
        variant: "destructive",
      });
      return;
    }

    setProcessing(true);
    const code = generateDeliveryOrderCode();
    const order: DeliveryOrder = {
      code,
      status: "Aceito",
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
              <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm">
                <h2 className="font-serif-display text-lg text-foreground mb-3">Como você quer receber?</h2>
                <p className="flex items-center gap-2 text-sm text-foreground">
                  {mode === "retirada" ? <Store size={16} /> : <Truck size={16} />}
                  {mode === "retirada" ? "Retirada no local" : "Entrega"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Para trocar o modo, use o seletor no topo da página.
                  {mode === "retirada"
                    ? ` ${settings.pickupAddressLabel}`
                    : ` ${settings.deliveryAreaLabel}`}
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
                    {/* Taxa da região escolhida na vitrine. Hoje a
                        taxa é ÚNICA (não varia por região): a linha
                        mostra os dois valores para aquela região e
                        deixa claro que é taxa única por enquanto.
                        Quando a Nila passar a tabela por região,
                        este é o gancho das taxas por região. */}
                    {region && (
                      <p className="mt-4 text-xs text-muted-foreground">
                        Entrega para {region}: programada{" "}
                        {formatBRL(deliveryFeeFor(subtotal, "entrega", settings, "programada"))}
                        {" · "}imediata{" "}
                        {formatBRL(deliveryFeeFor(subtotal, "entrega", settings, "imediata"))}
                        {" — taxa única por enquanto."}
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
                    {!settings.expressDeliveryFeeConfirmed && (
                      <p className="text-xs text-muted-foreground">
                        A taxa da entrega imediata ainda é um valor
                        provisório, a confirmar com a loja.
                      </p>
                    )}
                    </div>
                  </>
                )}
              </section>

              {/* Seus dados: o telefone vem primeiro porque é ele que
                  identifica o cliente e preenche o resto (cadastro
                  silencioso, a partir dos pedidos anteriores). */}
              <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                <h2 className="font-serif-display text-lg text-foreground">Seus dados</h2>
                <div>
                  <Label htmlFor="delivery-phone">Seu telefone</Label>
                  <Input
                    id="delivery-phone"
                    value={phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="(61) 99999-9999"
                    inputMode="tel"
                    autoComplete="tel"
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
                  <Label htmlFor="delivery-name">Seu nome</Label>
                  <Input
                    id="delivery-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome completo"
                    autoComplete="name"
                  />
                  {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
                </div>
                <div>
                  <Label htmlFor="delivery-notes">Alguma observação?</Label>
                  <Textarea
                    id="delivery-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Observação do pedido"
                    maxLength={500}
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
                <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm space-y-2">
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
                      {pickupStore.whatsapp && (
                        <p className="text-sm text-[#2E7D32]">
                          WhatsApp da loja: {formatPhoneDisplay(pickupStore.whatsapp)}
                        </p>
                      )}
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

              {/* Endereço, só na entrega */}
              {mode === "entrega" && (
                <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                  <h2 className="font-serif-display text-lg text-foreground">Endereço de entrega</h2>
                  <p className="text-xs text-muted-foreground">
                    Todos os campos são obrigatórios, exceto complemento e
                    ponto de referência.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="delivery-cep">CEP</Label>
                      <Input
                        id="delivery-cep"
                        value={address.cep}
                        onChange={(e) => setAddressField("cep", maskCep(e.target.value))}
                        placeholder="00000-000"
                        inputMode="numeric"
                      />
                      {errors.cep && <p className="text-xs text-destructive mt-1">{errors.cep}</p>}
                    </div>
                    <div>
                      <Label htmlFor="delivery-number">Número</Label>
                      <Input
                        id="delivery-number"
                        value={address.number}
                        onChange={(e) => setAddressField("number", e.target.value)}
                        placeholder="Número"
                      />
                      {errors.number && <p className="text-xs text-destructive mt-1">{errors.number}</p>}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="delivery-street">Rua</Label>
                    <Input
                      id="delivery-street"
                      value={address.street}
                      onChange={(e) => setAddressField("street", e.target.value)}
                      placeholder="Rua, avenida"
                    />
                    {errors.street && <p className="text-xs text-destructive mt-1">{errors.street}</p>}
                  </div>
                  <div>
                    <Label htmlFor="delivery-complement">Complemento (opcional)</Label>
                    <Input
                      id="delivery-complement"
                      value={address.complement}
                      onChange={(e) => setAddressField("complement", e.target.value)}
                      placeholder="Apartamento, bloco, sala"
                    />
                  </div>
                  <div>
                    <Label htmlFor="delivery-reference-point">Ponto de referência (opcional)</Label>
                    <Input
                      id="delivery-reference-point"
                      value={address.referencePoint ?? ""}
                      onChange={(e) => setAddressField("referencePoint", e.target.value)}
                      placeholder="Ex.: em frente à padaria, portão verde"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="delivery-neighborhood">Bairro</Label>
                      <Input
                        id="delivery-neighborhood"
                        value={address.neighborhood}
                        onChange={(e) => setAddressField("neighborhood", e.target.value)}
                        placeholder="Bairro"
                      />
                      {errors.neighborhood && (
                        <p className="text-xs text-destructive mt-1">{errors.neighborhood}</p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="delivery-city">Cidade</Label>
                      <Input
                        id="delivery-city"
                        value={address.city}
                        onChange={(e) => setAddressField("city", e.target.value)}
                        placeholder="Cidade"
                      />
                      {errors.city && <p className="text-xs text-destructive mt-1">{errors.city}</p>}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="delivery-state">Estado</Label>
                    <select
                      id="delivery-state"
                      value={address.state}
                      onChange={(e) => setAddressField("state", e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                </section>
              )}

              {/* Agendamento */}
              <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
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
                    <Label htmlFor="delivery-scheduled-at">Data e hora</Label>
                    <Input
                      id="delivery-scheduled-at"
                      type="datetime-local"
                      value={scheduledAt}
                      onChange={(e) => setScheduledAt(e.target.value)}
                    />
                    {errors.scheduledAt && (
                      <p className="text-xs text-destructive mt-1">{errors.scheduledAt}</p>
                    )}
                  </div>
                )}
              </section>

              {/* Pagamento */}
              <section className="bg-background rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                <h2 className="font-serif-display text-lg text-foreground">Formas de pagamento</h2>
                <div className="space-y-2" role="radiogroup" aria-label="Formas de pagamento">
                  {PAYMENT_OPTIONS.map((option) => (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                        paymentMethod === option.id
                          ? "border-[#C98D1B] bg-[#C98D1B]/10"
                          : "border-border hover:border-[#D9CFC0]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="delivery-payment"
                        value={option.id}
                        checked={paymentMethod === option.id}
                        onChange={() => setPaymentMethod(option.id)}
                        className="mt-1 h-4 w-4 accent-[#C98D1B]"
                      />
                      <span>
                        <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                          {option.id === "dinheiro" && <Banknote size={16} />}
                          {option.id === "cartao_maquininha" && <CreditCard size={16} />}
                          {option.label}
                        </span>
                        <span className="block text-xs text-muted-foreground">{option.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {paymentMethod === "dinheiro" && (
                  <div>
                    <Label htmlFor="delivery-change">Troco para quanto? (opcional)</Label>
                    <Input
                      id="delivery-change"
                      value={changeFor}
                      onChange={(e) => setChangeFor(e.target.value)}
                      placeholder="Ex.: 100,00. Deixe vazio se não precisar de troco."
                      inputMode="decimal"
                    />
                  </div>
                )}
                {paymentMethod === "online" && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    O pagamento online ainda não foi conectado nesta cópia do
                    delivery. A conexão com o Mercado Pago será feita com a
                    cliente, como combinado. Por enquanto, escolha Dinheiro ou
                    Cartão na maquininha para concluir o pedido.
                  </p>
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
              <div className="lg:sticky lg:top-24 bg-background rounded-2xl p-6 shadow-sm">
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

                <div className="space-y-3 border-t border-border pt-4 text-sm">
                  <div className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Cupom de desconto"
                      disabled={couponLoading}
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
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span>{deliveryFeeLabel(subtotal, mode, settings, deliveryType)}</span>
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
                  {errors.minimum && <p className="text-xs text-destructive">{errors.minimum}</p>}
                </div>

                <Button
                  type="button"
                  onClick={handleConfirm}
                  disabled={processing || paymentMethod === "online"}
                  className="mt-6 w-full rounded-full bg-primary py-3.5 text-base font-semibold text-primary-foreground hover:bg-wood-light"
                >
                  {processing ? "Confirmando..." : "Confirmar Pedido"}
                </Button>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  O pedido fica com status Aceito e o envio no WhatsApp é
                  feito por você na próxima tela. Nada é enviado sozinho.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default DeliveryCheckoutPage;
