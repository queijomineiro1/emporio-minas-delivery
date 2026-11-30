import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useNavigate, Navigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft, ShieldCheck, CreditCard, QrCode, FileText,
  ChevronRight, MapPin, Store, Truck, Globe, Lock, Loader2,
  Copy, CheckCircle2, Receipt, Banknote, Package, Clock, Coins,
  Plus, Minus, Trash2,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { maskCpf, maskPhone, maskCep } from "@/lib/masks";
import { useToast } from "@/hooks/use-toast";
import CreditCardForm, { type CardTokenData } from "@/components/checkout/CreditCardForm";
import { parseShippingDimensions } from "@/lib/shippingHelper";

// ── Validation ──
const phoneRegex = /^\(?\d{2}\)?\s?\d{4,5}-?\d{4}$/;

/** Algoritmo oficial de validação de CPF (Módulo 11) */
function validateCpf(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 11) return false;
  // Rejeita sequências repetidas (ex: 000.000.000-00, 111.111.111-11, ...)
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const calcDigit = (slice: number[]): number => {
    const sum = slice.reduce((acc, d, i) => acc + d * (slice.length + 1 - i), 0);
    const rem = (sum * 10) % 11;
    return rem === 10 ? 0 : rem;
  };

  const nums = digits.split("").map(Number);
  const d1 = calcDigit(nums.slice(0, 9));
  const d2 = calcDigit(nums.slice(0, 10));
  return nums[9] === d1 && nums[10] === d2;
}

const checkoutSchema = z.object({
  name: z.string().trim().min(3, "Nome deve ter ao menos 3 caracteres").max(100),
  cpf: z
    .string()
    .trim()
    .min(11, "CPF inválido")
    .refine(validateCpf, { message: "CPF inválido" }),
  email: z.string().trim().email("E-mail inválido").max(255),
  phone: z.string().trim().regex(phoneRegex, "Celular inválido (ex: (61) 99999-9999)"),
  cep: z.string().trim().min(8, "CEP inválido").max(10),
  street: z.string().trim().min(2, "Preencha a rua"),
  number: z.string().trim().min(1, "Preencha o número"),
  complement: z.string().trim().max(100).optional(),
  neighborhood: z.string().trim().min(2, "Preencha o bairro"),
  city: z.string().trim().min(2, "Preencha a cidade"),
  state: z.string().min(2, "Selecione o estado"),
  notes: z.string().trim().max(500).optional(),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

type ShippingQuote = {
  id: string;
  name: string;
  description: string;
  price: number;
  delivery_days: number;
  type: "melhor_envio" | "manual";
};

const STATES = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG",
  "PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

const iconMap: Record<string, React.ElementType> = {
  "qr-code": QrCode,
  "credit-card": CreditCard,
  "banknote": Banknote,
  "receipt": Receipt,
};

const shippingIconMap: Record<string, React.ElementType> = {
  pac: Package,
  sedex: Truck,
  jadlog: Truck,
  retirada: Store,
  frete_fixo: Globe,
  frete_gratis: CheckCircle2,
};

type PaymentMethodOption = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

type PixData = {
  qr_code_base64: string;
  copy_paste: string;
  expiration: string;
};

// Current order ID for polling
let currentOrderId: number | null = null;

const CheckoutPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user, profile, loading: authLoading } = useAuth();
  const { items, cartCount, cartBounce, subtotal, discount, total: cartTotal, appliedCoupon, couponLoading, applyCoupon, removeCoupon, clearCart, updateQuantity, removeItem } = useCart();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [cepLoading, setCepLoading] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  // Shipping state
  const [shippingQuotes, setShippingQuotes] = useState<ShippingQuote[]>([]);
  const [selectedShipping, setSelectedShipping] = useState<string>("");
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);

  // Payment state
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodOption[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<string>("");
  const [gatewayConfigured, setGatewayConfigured] = useState(false);
  const [publicKey, setPublicKey] = useState("");
  const [processing, setProcessing] = useState(false);
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [pixData, setPixData] = useState<PixData | null>(null);
  const [pixCopied, setPixCopied] = useState(false);
  const [currentOrderNumber, setCurrentOrderNumber] = useState("");
  const [pixOrderId, setPixOrderId] = useState<number | null>(null);
  const [pixPaymentId, setPixPaymentId] = useState<string | number | null>(null);
  const [checkingPix, setCheckingPix] = useState(false);
  const [cardTokenData, setCardTokenData] = useState<CardTokenData | null>(null);
  const [triggerCardTokenize, setTriggerCardTokenize] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<CheckoutForm | null>(null);

  // Uai Coins state
  const [uaiBalance, setUaiBalance] = useState(0);
  const [uaiConfig, setUaiConfig] = useState<{ is_active: boolean; conversion_rate: number; min_redemption: number; program_name: string } | null>(null);
  const [useUaiCoins, setUseUaiCoins] = useState(false);

  const selectedShippingQuote = shippingQuotes.find(q => q.id === selectedShipping);
  const shippingFee = selectedShippingQuote?.price ?? 0;

  const canRedeemUai = !!(
    uaiConfig?.is_active &&
    uaiBalance >= (uaiConfig.min_redemption || 50)
  );
  const maxCoinsNeeded = uaiConfig?.conversion_rate && uaiConfig.conversion_rate > 0
    ? Math.ceil(Math.max(subtotal - discount, 0) / uaiConfig.conversion_rate)
    : 0;
  const coinsToUse = useUaiCoins && canRedeemUai ? Math.min(uaiBalance, maxCoinsNeeded) : 0;
  const uaiDiscount = useUaiCoins && canRedeemUai
    ? Math.min(coinsToUse * (uaiConfig?.conversion_rate || 0.5), Math.max(subtotal - discount, 0))
    : 0;

  const total = Math.max(subtotal + shippingFee - discount - uaiDiscount, 0);

  const {
    register, handleSubmit, setValue, watch, formState: { errors, isSubmitting },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      state: "",
      complement: "",
      notes: "",
    },
  });

  // Load payment methods and gateway config
  useEffect(() => {
    const loadPaymentConfig = async () => {
      // Load enabled payment methods
      const { data: methods } = await supabase
        .from("payment_methods")
        .select("id, title, description, icon")
        .eq("is_enabled", true)
        .order("sort_order");

      if (methods && methods.length > 0) {
        setPaymentMethods(methods as PaymentMethodOption[]);
        setSelectedPayment(methods[0].id);
      }

      // Check if gateway is configured via edge function (never exposes access_token)
      const { data: config } = await supabase.functions.invoke("mercadopago-public-config");
      if (config) {
        setGatewayConfigured(config.is_configured || false);
        setPublicKey(config.public_key || "");
      }
    };
    loadPaymentConfig();
  }, []);

  const isOrderCompletedRef = useRef(false);

  // Redirect if cart empty (only if an order was not just completed)
  useEffect(() => {
    if (items.length === 0 && !pixModalOpen && !isOrderCompletedRef.current) {
      navigate("/carrinho", { replace: true });
    }
  }, [items.length, navigate, pixModalOpen]);

  // Pre-fill from profile + default address
  useEffect(() => {
    if (prefilled || !user || !profile) return;
    setValue("name", profile.full_name || "", { shouldValidate: false });
    setValue("email", profile.email || user.email || "", { shouldValidate: false });
    if (profile.phone) setValue("phone", profile.phone, { shouldValidate: false });
    if (profile.cpf) setValue("cpf", profile.cpf, { shouldValidate: false });

    supabase
      .from("addresses")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_default", true)
      .maybeSingle()
      .then(({ data: addr }) => {
        if (addr) {
          setValue("cep", addr.zip_code, { shouldValidate: false });
          setValue("street", addr.street, { shouldValidate: false });
          setValue("number", addr.number, { shouldValidate: false });
          setValue("complement", addr.complement || "", { shouldValidate: false });
          setValue("neighborhood", addr.neighborhood, { shouldValidate: false });
          setValue("city", addr.city, { shouldValidate: false });
          setValue("state", addr.state, { shouldValidate: false });
        }
      });

    setPrefilled(true);
  }, [user, profile, prefilled, setValue]);

  // Load Uai Coins balance and config
  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("uai_coin_transactions").select("amount").eq("user_id", user.id),
      supabase.from("uai_coin_config").select("is_active, conversion_rate, min_redemption, program_name").limit(1).single(),
    ]).then(([txRes, cfgRes]) => {
      if (txRes.data) {
        const bal = txRes.data.reduce((sum, t) => sum + Number(t.amount), 0);
        setUaiBalance(bal);
      }
      if (cfgRes.data) {
        setUaiConfig({
          is_active: cfgRes.data.is_active,
          conversion_rate: Number(cfgRes.data.conversion_rate) || 0.5,
          min_redemption: cfgRes.data.min_redemption || 50,
          program_name: cfgRes.data.program_name || "Uai Coin",
        });
      }
    });
  }, [user]);

  // Calculate shipping when CEP changes
  const handleCalculateShipping = async (cep: string) => {
    const cleanCep = cep.replace(/\D/g, "");
    if (cleanCep.length !== 8) return;

    setShippingLoading(true);
    setShippingError(null);
    setShippingQuotes([]);
    setSelectedShipping("");

    try {
      const productPayloads = items.map(item => {
        const dims = parseShippingDimensions(
          item.product.weight,
          (item.product as any).length_cm,
          (item.product as any).width_cm,
          (item.product as any).height_cm,
          item.product.category_id
        );

        const effectivePrice = (item.product.sale_price != null && Number(item.product.sale_price) > 0)
          ? Number(item.product.sale_price)
          : item.product.price;

        return {
          weight: dims.weightGrams,
          length_cm: dims.lengthCm,
          width_cm: dims.widthCm,
          height_cm: dims.heightCm,
          price: effectivePrice,
          quantity: item.quantity,
        };
      });

      const { data, error } = await supabase.functions.invoke("melhor-envio-quote", {
        body: { postal_code: cleanCep, products: productPayloads },
      });

      if (error) {
        setShippingError("Erro ao calcular frete. Tente novamente.");
      } else if (data?.error === "blocked") {
        setShippingError(data.message || "Envio não disponível para sua região.");
      } else if (data?.quotes?.length > 0) {
        setShippingQuotes(data.quotes);
        // Pre-select: prefer delivery options or first available
        setSelectedShipping((prev) => {
          if (prev && data.quotes.some((q: any) => q.id === prev)) return prev;
          const deliveryOption = data.quotes.find((q: any) => q.id !== "retirada") || data.quotes[0];
          return deliveryOption.id;
        });
      } else {
        setShippingError("Nenhuma opção de entrega encontrada para este CEP.");
      }
    } catch {
      setShippingError("Erro ao calcular frete.");
    }
    setShippingLoading(false);
  };

  // Recalcula o frete automaticamente se o cliente alterar as quantidades e já tiver inserido CEP
  const totalQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const prevQuantityRef = useRef(totalQuantity);
  useEffect(() => {
    if (prevQuantityRef.current !== totalQuantity) {
      prevQuantityRef.current = totalQuantity;
      const cep = watch("cep")?.replace(/\D/g, "");
      if (cep && cep.length === 8 && items.length > 0) {
        handleCalculateShipping(cep);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalQuantity]);

  const handleCepLookup = async (overrideCep?: string) => {
    const rawCep = overrideCep || watch("cep") || "";
    const cep = rawCep.replace(/\D/g, "");
    if (!cep || cep.length !== 8) return;
    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setValue("street", data.logradouro || "", { shouldValidate: true });
        setValue("neighborhood", data.bairro || "", { shouldValidate: true });
        setValue("city", data.localidade || "", { shouldValidate: true });
        setValue("state", data.uf || "", { shouldValidate: true });
      }
    } catch { /* ignore */ }
    setCepLoading(false);
    // Also calculate shipping
    handleCalculateShipping(cep);
  };

  const createOrder = async (formData: CheckoutForm) => {
    if (!user) return null;

    // Capture referral code from URL
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get("ref") || localStorage.getItem("referral_code") || "";

    const orderNumber = `EQM-${Date.now().toString(36).toUpperCase()}`;
    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        subtotal,
        discount,
        delivery_fee: shippingFee,
        total,
        status: "pending",
        payment_method: selectedPayment,
        notes: formData.notes || "",
        shipping_method_id: selectedShippingQuote?.id || "",
        shipping_method_name: selectedShippingQuote?.name || "",
        shipping_carrier: (selectedShippingQuote as any)?.carrier || "",
        shipping_service_code: (selectedShippingQuote as any)?.service_code || "",
        shipping_estimated_days: selectedShippingQuote?.delivery_days || 0,
        shipping_cep: formData.cep.replace(/\D/g, ""),
        shipping_street: formData.street,
        shipping_number: formData.number,
        shipping_complement: formData.complement || "",
        shipping_neighborhood: formData.neighborhood,
        shipping_city: formData.city,
        shipping_state: formData.state,
        coupon_id: appliedCoupon?.id || null,
        referral_code: refCode,
        uai_coins_used: coinsToUse,
        uai_coins_discount: uaiDiscount,
      } as any)
      .select()
      .single();

    if (error || !order) {
      console.error("Order creation error:", error);
      return null;
    }

    // Insert order items
    const orderItems = items.map((item) => {
      const effectivePrice = (item.product.sale_price != null && Number(item.product.sale_price) > 0)
        ? Number(item.product.sale_price)
        : item.product.price;
      return {
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: effectivePrice,
        total_price: effectivePrice * item.quantity,
      };
    });

    await supabase.from("order_items").insert(orderItems);

    return order;
  };

  const onSubmit = async (formData: CheckoutForm) => {
    if (processing) return;

    if (!gatewayConfigured || paymentMethods.length === 0) {
      toast({
        title: "Pagamento indisponível",
        description: "O gateway de pagamento ainda não foi configurado.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedPayment) {
      toast({ title: "Selecione um método de pagamento", variant: "destructive" });
      return;
    }

    if (!selectedShipping) {
      const shippingSection = document.getElementById("shipping-options-section");
      if (shippingSection) {
        shippingSection.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      toast({ title: "Selecione uma opção de entrega", description: "Informe o CEP e escolha o método de frete.", variant: "destructive" });
      return;
    }

    // For credit card: tokenize first, then proceed
    if (selectedPayment === "credit_card" && !cardTokenData) {
      setPendingFormData(formData);
      setTriggerCardTokenize(true);
      return;
    }

    setProcessing(true);

    try {
      // 1. Create order
      const order = await createOrder(formData);
      if (!order) {
        toast({ title: "Erro ao criar pedido", variant: "destructive" });
        setProcessing(false);
        return;
      }

      // 2. Build payment body
      const paymentBody: Record<string, unknown> = {
        order_id: order.id,
        payment_method: selectedPayment === "credit_card" ? "credit_card" : "pix",
        payer_email: formData.email,
        payer_name: formData.name,
        payer_cpf: formData.cpf,
      };

      if (selectedPayment === "credit_card" && cardTokenData) {
        paymentBody.card_token = cardTokenData.token;
        paymentBody.payment_method_id = cardTokenData.payment_method_id;
        paymentBody.installments = cardTokenData.installments;
        paymentBody.issuer_id = cardTokenData.issuer_id;
      }

      // 3. Process payment via edge function
      const { data: paymentResult, error: paymentError } = await supabase.functions.invoke(
        "mercadopago-create-payment",
        { body: paymentBody }
      );

      if (paymentError) {
        let errorMsg = paymentError.message;
        try {
          if ((paymentError as any).context && typeof (paymentError as any).context.json === "function") {
            const errJson = await (paymentError as any).context.json();
            if (errJson?.error) errorMsg = errJson.error;
          }
        } catch {}
        toast({
          title: "Erro no pagamento",
          description: errorMsg,
          variant: "destructive",
        });
        setProcessing(false);
        return;
      }

      if (!paymentResult?.success) {
        toast({
          title: "Pagamento não processado",
          description: paymentResult?.error || paymentResult?.details || "Erro desconhecido",
          variant: "destructive",
        });
        setProcessing(false);
        return;
      }

      // 4. Handle result based on payment method
      if (selectedPayment === "pix" && paymentResult.pix) {
        isOrderCompletedRef.current = true;
        setPixData({
          qr_code_base64: paymentResult.pix.qr_code_base64,
          copy_paste: paymentResult.pix.copy_paste,
          expiration: paymentResult.pix.expiration,
        });
        setCurrentOrderNumber(order.order_number);
        setPixOrderId(order.id);
        setPixPaymentId(paymentResult.payment_id);
        setPixModalOpen(true);
        clearCart();
      } else if (paymentResult.status === "approved") {
        isOrderCompletedRef.current = true;
        clearCart();
        navigate(`/checkout/sucesso?status=approved&pedido=${order.order_number}`, { replace: true });
      } else if (paymentResult.status === "pending" || paymentResult.status === "in_process") {
        isOrderCompletedRef.current = true;
        clearCart();
        navigate(`/checkout/sucesso?status=pending&pedido=${order.order_number}`, { replace: true });
      } else {
        isOrderCompletedRef.current = true;
        navigate(`/checkout/sucesso?status=rejected&pedido=${order.order_number}`, { replace: true });
      }
    } catch (err) {
      console.error("Checkout error:", err);
      toast({ title: "Erro inesperado", description: "Tente novamente.", variant: "destructive" });
    }

    setProcessing(false);
    setCardTokenData(null);
  };

  // Card token callback — once tokenized, proceed with checkout
  const handleCardTokenReady = useCallback((data: CardTokenData) => {
    setCardTokenData(data);
  }, []);

  const handleCardTokenError = useCallback((msg: string) => {
    toast({ title: "Erro no cartão", description: msg, variant: "destructive" });
    setProcessing(false);
  }, [toast]);

  // When cardTokenData is set and we have pending form data, continue onSubmit
  useEffect(() => {
    if (cardTokenData && pendingFormData) {
      const fd = pendingFormData;
      setPendingFormData(null);
      onSubmit(fd);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardTokenData, pendingFormData]);

  const fallbackCopy = (text: string) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-9999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);
      if (successful) {
        setPixCopied(true);
        toast({ title: "Código Pix copiado!", description: "Cole no app do seu banco para pagar." });
        setTimeout(() => setPixCopied(false), 3000);
      } else {
        toast({ title: "Não foi possível copiar automaticamente", description: "Selecione o código para copiar.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erro ao copiar", description: "Selecione o código para copiar.", variant: "destructive" });
    }
  };

  const handleCopyPix = () => {
    if (!pixData?.copy_paste) return;
    const text = pixData.copy_paste;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => {
        setPixCopied(true);
        toast({ title: "Código Pix copiado!", description: "Cole no app do seu banco para pagar." });
        setTimeout(() => setPixCopied(false), 3000);
      }).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  };

  const onInvalid = (formErrors: any) => {
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const firstField = document.querySelector(`[name="${errorKeys[0]}"]`);
      if (firstField) {
        firstField.scrollIntoView({ behavior: "smooth", block: "center" });
        (firstField as HTMLElement).focus?.();
      }
      toast({
        title: "Confira seus dados",
        description: "Por favor, preencha os campos obrigatórios destacados.",
        variant: "destructive",
      });
      return;
    }
    if (!selectedShipping) {
      const shippingSection = document.getElementById("shipping-options-section");
      if (shippingSection) {
        shippingSection.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      toast({
        title: "Selecione uma opção de entrega",
        description: "Informe o CEP e escolha o método de envio.",
        variant: "destructive",
      });
    }
  };

  const handleManualCheckPix = async () => {
    if (!pixOrderId || checkingPix) return;
    setCheckingPix(true);
    try {
      const { data } = await supabase.functions.invoke("mercadopago-check-payment", {
        body: { order_id: pixOrderId, payment_id: pixPaymentId },
      });
      if (data?.status === "approved") {
        isOrderCompletedRef.current = true;
        setPixModalOpen(false);
        navigate(`/checkout/sucesso?status=approved&pedido=${currentOrderNumber}`, { replace: true });
        return;
      }
      toast({
        title: "Aguardando compensação",
        description: "O pagamento ainda está sendo processado pelo banco. O sistema continuará verificando automaticamente!",
      });
    } catch {
      toast({
        title: "Verificando...",
        description: "Aguardando confirmação do banco...",
      });
    } finally {
      setCheckingPix(false);
    }
  };

  // Poll PIX payment status every 3.5s via real-time edge function
  useEffect(() => {
    if (!pixModalOpen || !pixOrderId) return;
    let isCancelled = false;

    const checkStatus = async () => {
      try {
        // 1. Consulta em tempo real na API do Mercado Pago via Edge Function
        const { data } = await supabase.functions.invoke("mercadopago-check-payment", {
          body: { order_id: pixOrderId, payment_id: pixPaymentId },
        });

        if (!isCancelled && data?.status === "approved") {
          isOrderCompletedRef.current = true;
          setPixModalOpen(false);
          navigate(`/checkout/sucesso?status=approved&pedido=${currentOrderNumber}`, { replace: true });
          return;
        }

        // 2. Fallback checando banco de dados diretamente
        const { data: orderData } = await supabase
          .from("orders")
          .select("status")
          .eq("id", pixOrderId)
          .maybeSingle();

        if (!isCancelled && orderData?.status === "paid") {
          isOrderCompletedRef.current = true;
          setPixModalOpen(false);
          navigate(`/checkout/sucesso?status=approved&pedido=${currentOrderNumber}`, { replace: true });
        }
      } catch (err) {
        console.error("Erro na verificação do Pix:", err);
      }
    };

    const initialTimer = setTimeout(checkStatus, 2000);
    const interval = setInterval(checkStatus, 3500);

    return () => {
      isCancelled = true;
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [pixModalOpen, pixOrderId, pixPaymentId, currentOrderNumber, navigate]);

  // Auth guard (after all hooks)
  if (!authLoading && !user) {
    return <Navigate to="/entrar" state={{ from: location.pathname }} replace />;
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (items.length === 0 && !pixModalOpen) return null;

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 py-6 md:py-10 px-4">
        <div className="container mx-auto max-w-6xl">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs font-sans-body text-muted-foreground mb-6">
            <Link to="/" className="hover:text-foreground transition-colors">Início</Link>
            <ChevronRight size={12} />
            <Link to="/carrinho" className="hover:text-foreground transition-colors">Carrinho</Link>
            <ChevronRight size={12} />
            <span className="text-foreground font-medium">Checkout</span>
          </nav>

          {/* Title */}
          <div className="mb-8">
            <h1 className="font-serif-display text-3xl md:text-4xl text-foreground">
              Finalizar Compra
            </h1>
            <p className="font-sans-body text-sm text-muted-foreground mt-1">
              Só falta preencher seus dados para levar um pedacinho de Minas pra casa.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6">
              {/* ════════ LEFT COLUMN ════════ */}
              <div className="space-y-6">
                {/* A) Dados do Cliente */}
                <SectionCard title="Dados do Cliente">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="Nome completo" error={errors.name?.message}>
                      <Input {...register("name")} placeholder="João da Silva" />
                    </Field>
                    <Field label="CPF" error={errors.cpf?.message}>
                      <Input
                        value={watch("cpf") || ""}
                        onChange={(e) => setValue("cpf", maskCpf(e.target.value), { shouldValidate: true })}
                        placeholder="000.000.000-00"
                        inputMode="numeric"
                      />
                    </Field>
                    <Field label="E-mail" error={errors.email?.message}>
                      <Input type="email" {...register("email")} placeholder="joao@email.com" />
                    </Field>
                    <Field label="Celular / WhatsApp" error={errors.phone?.message}>
                      <Input
                        value={watch("phone") || ""}
                        onChange={(e) => setValue("phone", maskPhone(e.target.value), { shouldValidate: true })}
                        placeholder="(61) 99999-9999"
                        inputMode="tel"
                      />
                    </Field>
                  </div>
                </SectionCard>

                {/* B) Endereço de Entrega */}
                <SectionCard title="Endereço de Entrega" icon={<MapPin size={18} />}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Field label="CEP" error={errors.cep?.message}>
                        <div className="flex gap-2">
                          <Input
                            value={watch("cep") || ""}
                            onChange={(e) => {
                              const masked = maskCep(e.target.value);
                              setValue("cep", masked, { shouldValidate: true });
                              const clean = masked.replace(/\D/g, "");
                              if (clean.length === 8) {
                                handleCepLookup(clean);
                              }
                            }}
                            onBlur={() => {
                              const clean = (watch("cep") || "").replace(/\D/g, "");
                              if (clean.length === 8 && shippingQuotes.length === 0 && !shippingLoading) {
                                handleCepLookup(clean);
                              }
                            }}
                            placeholder="70000-000"
                            inputMode="numeric"
                            className="flex-1"
                          />
                          <Button type="button" variant="outline" size="sm" onClick={() => handleCepLookup()} disabled={cepLoading || shippingLoading}>
                            {cepLoading || shippingLoading ? (
                              <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />Buscando…</>
                            ) : "Buscar CEP"}
                          </Button>
                        </div>
                      </Field>
                    </div>
                    <Field label="Rua" error={errors.street?.message} className="sm:col-span-2">
                      <Input {...register("street")} placeholder="Rua das Flores" />
                    </Field>
                    <Field label="Número" error={errors.number?.message}>
                      <Input {...register("number")} placeholder="123" />
                    </Field>
                    <Field label="Complemento" error={errors.complement?.message}>
                      <Input {...register("complement")} placeholder="Apto, bloco…" />
                    </Field>
                    <Field label="Bairro" error={errors.neighborhood?.message}>
                      <Input {...register("neighborhood")} placeholder="Sudoeste" />
                    </Field>
                    <Field label="Cidade" error={errors.city?.message}>
                      <Input {...register("city")} placeholder="Brasília" />
                    </Field>
                    <Field label="Estado" error={errors.state?.message}>
                      <Select
                        value={watch("state")}
                        onValueChange={(v) => setValue("state", v, { shouldValidate: true })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="UF" />
                        </SelectTrigger>
                        <SelectContent>
                          {STATES.map((uf) => (
                            <SelectItem key={uf} value={uf}>{uf}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </SectionCard>

                {/* C) Opções de Entrega */}
                <div id="shipping-options-section">
                  <SectionCard title="Opções de Entrega" icon={<Truck size={18} />}>
                  {shippingLoading ? (
                    <div className="flex items-center gap-2 py-6 justify-center text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm">Calculando frete...</span>
                    </div>
                  ) : shippingQuotes.length > 0 ? (
                    <RadioGroup
                      value={selectedShipping}
                      onValueChange={setSelectedShipping}
                      className="space-y-3"
                    >
                      {shippingQuotes.map((quote) => {
                        const IconComp = shippingIconMap[quote.id] || Package;
                        return (
                          <label
                            key={quote.id}
                            className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                              selectedShipping === quote.id
                                ? "border-accent bg-accent/5"
                                : "border-border bg-card hover:bg-muted/50"
                            }`}
                          >
                            <RadioGroupItem value={quote.id} className="mt-0.5" />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <IconComp size={15} className="text-muted-foreground" />
                                <span className="font-medium text-sm text-foreground">{quote.name}</span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                {quote.delivery_days > 0 && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock size={10} />
                                    {quote.description}
                                  </span>
                                )}
                                {quote.delivery_days === 0 && quote.id === "retirada" && (
                                  <span className="text-xs text-muted-foreground">{quote.description}</span>
                                )}
                              </div>
                            </div>
                            <span className={`text-sm font-semibold flex-shrink-0 ${quote.price === 0 ? "text-accent" : "text-foreground"}`}>
                              {quote.price === 0 ? "Grátis" : formatPrice(quote.price)}
                            </span>
                          </label>
                        );
                      })}
                    </RadioGroup>
                  ) : shippingError ? (
                    <div className="text-center py-4">
                      <p className="text-sm text-muted-foreground">{shippingError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => handleCalculateShipping(watch("cep") || "")}
                      >
                        Tentar novamente
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Package className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Informe o CEP acima e clique em "Buscar CEP" para ver as opções de entrega.
                      </p>
                    </div>
                  )}
                </SectionCard>
              </div>

                {/* D) Observações */}
                <SectionCard title="Observações do Pedido">
                  <Textarea
                    {...register("notes")}
                    placeholder="Alguma observação? Ex.: ponto de referência, horário, presente…"
                    rows={3}
                  />
                </SectionCard>
              </div>

              {/* ════════ RIGHT COLUMN ════════ */}
              <div className="lg:sticky lg:top-24 h-fit space-y-5">
                {/* A) Resumo do Pedido */}
                <div className="bg-background rounded-2xl p-6 shadow-sm">
                  <h2 className="font-serif-display text-lg text-foreground mb-4">Resumo do Pedido</h2>

                  <div className="space-y-4 mb-5 divide-y divide-border/40">
                    {items.map((item) => {
                      const itemEffectivePrice = (item.product.sale_price != null && Number(item.product.sale_price) > 0)
                        ? Number(item.product.sale_price)
                        : item.product.price;
                      return (
                        <div key={item.product.id} className="pt-3 first:pt-0 flex items-start gap-3">
                          <img
                            src={item.product.image_url}
                            alt={item.product.name}
                            className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-border/50"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground truncate font-medium">{item.product.name}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs font-semibold text-foreground">
                                {formatPrice(itemEffectivePrice)}
                              </span>
                              <span className="text-[11px] text-muted-foreground">cada</span>
                            </div>

                            {/* Seletor de quantidade no Checkout */}
                            <div className="flex items-center gap-2 mt-2">
                              <div className="flex items-center border border-border rounded-lg bg-card px-1 py-0.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (item.quantity <= 1) {
                                      removeItem(item.product.id);
                                    } else {
                                      updateQuantity(item.product.id, item.quantity - 1);
                                    }
                                  }}
                                  className="w-6 h-6 rounded flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                                  title="Diminuir quantidade"
                                >
                                  {item.quantity <= 1 ? <Trash2 size={12} className="text-destructive" /> : <Minus size={12} />}
                                </button>
                                <span className="text-foreground font-semibold text-xs min-w-[20px] text-center select-none">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                  className="w-6 h-6 rounded flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                                  title="Aumentar quantidade"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(item.product.id)}
                                className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                                title="Remover item"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0 pt-0.5">
                            <span className="text-sm font-bold text-foreground">
                              {formatPrice(itemEffectivePrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-border pt-4 space-y-2 text-sm font-sans-body">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="text-foreground">{formatPrice(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Frete
                        {selectedShippingQuote ? ` (${selectedShippingQuote.name})` : ""}
                      </span>
                      {selectedShippingQuote ? (
                        <span className={`${shippingFee === 0 ? "text-accent font-medium" : "text-foreground"}`}>
                          {shippingFee === 0 ? "Grátis" : formatPrice(shippingFee)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic text-xs">Informe o CEP</span>
                      )}
                    </div>

                    {/* Coupon */}
                    <div className="pt-2">
                      {appliedCoupon ? (
                        <div className="flex items-center justify-between bg-accent/10 rounded-lg px-3 py-2">
                          <span className="text-xs font-medium text-accent">
                            Cupom <span className="uppercase font-bold">{appliedCoupon.code}</span> aplicado
                            {appliedCoupon.type === "percentage" ? ` (${appliedCoupon.value}%)` : ` (-R$ ${appliedCoupon.value.toFixed(2).replace(".", ",")})`}
                          </span>
                          <Button type="button" variant="ghost" size="sm" className="h-6 text-xs text-destructive" onClick={removeCoupon}>
                            Remover
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Label className="text-xs text-muted-foreground mb-1 block">Adicionar cupom</Label>
                          <div className="flex gap-2">
                            <Input
                              value={couponInput}
                              onChange={(e) => { setCouponInput(e.target.value); setCouponError(null); }}
                              placeholder="CÓDIGO"
                              className="flex-1 h-9 text-xs uppercase"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 text-xs"
                              disabled={couponLoading || !couponInput.trim()}
                              onClick={async () => {
                                const err = await applyCoupon(couponInput);
                                if (err) setCouponError(err);
                                else { setCouponInput(""); setCouponError(null); }
                              }}
                            >
                              {couponLoading ? "…" : "Aplicar"}
                            </Button>
                          </div>
                          {couponError && <p className="text-xs text-destructive mt-1">{couponError}</p>}
                        </>
                      )}
                    </div>

                    {/* Uai Coins Redemption */}
                    {user && uaiConfig?.is_active && uaiBalance > 0 && (
                      <div className="pt-2">
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Coins size={18} className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
                              <div>
                                <p className="text-xs font-semibold text-foreground">
                                  {uaiConfig.program_name}: <span className="text-amber-700 dark:text-amber-300 font-bold">{uaiBalance} moedas</span>
                                </p>
                                {canRedeemUai ? (
                                  <p className="text-[11px] text-muted-foreground">
                                    Disponível: R$ {(Math.min(uaiBalance, maxCoinsNeeded) * uaiConfig.conversion_rate).toFixed(2).replace(".", ",")} de desconto
                                  </p>
                                ) : (
                                  <p className="text-[11px] text-muted-foreground">
                                    Mínimo de {uaiConfig.min_redemption} moedas para resgatar
                                  </p>
                                )}
                              </div>
                            </div>
                            {canRedeemUai && (
                              <Switch
                                checked={useUaiCoins}
                                onCheckedChange={setUseUaiCoins}
                                aria-label="Resgatar Uai Coins"
                              />
                            )}
                          </div>
                          {useUaiCoins && canRedeemUai && uaiDiscount > 0 && (
                            <p className="text-[11px] text-accent font-medium mt-2 pt-1 border-t border-amber-500/10">
                              ✓ Aplicando {coinsToUse} moedas (-R$ {uaiDiscount.toFixed(2).replace(".", ",")})
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {discount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Desconto do cupom</span>
                        <span className="text-accent font-medium">-{formatPrice(discount)}</span>
                      </div>
                    )}

                    {uaiDiscount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Desconto {uaiConfig?.program_name || "Uai Coin"}</span>
                        <span className="text-accent font-medium">-{formatPrice(uaiDiscount)}</span>
                      </div>
                    )}

                    <div className="border-t border-border pt-3 flex justify-between">
                      <span className="font-semibold text-foreground text-base">Total</span>
                      <span className="text-price text-xl">{formatPrice(total)}</span>
                    </div>
                  </div>
                </div>

                {/* B) Pagamento */}
                <div className="bg-background rounded-2xl p-6 shadow-sm border border-border/60">
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldCheck size={18} className="text-accent" />
                    <h2 className="font-serif-display text-lg text-foreground">Pagamento</h2>
                  </div>

                  {!gatewayConfigured || paymentMethods.length === 0 ? (
                    <div className="space-y-2.5">
                      <p className="text-xs text-muted-foreground mb-4 font-sans-body leading-relaxed">
                        O gateway de pagamento ainda não foi configurado pelo administrador.
                      </p>
                      {[
                        { icon: <QrCode size={16} />, label: "Pix" },
                        { icon: <CreditCard size={16} />, label: "Cartão de Crédito" },
                      ].map((m) => (
                        <div
                          key={m.label}
                          className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/30 opacity-60"
                        >
                          <span className="text-muted-foreground">{m.icon}</span>
                          <span className="text-sm text-muted-foreground">{m.label}</span>
                          <span className="ml-auto text-[10px] text-muted-foreground italic">indisponível</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <RadioGroup value={selectedPayment} onValueChange={setSelectedPayment} className="space-y-2.5">
                      {paymentMethods.map((method) => {
                        const IconComp = iconMap[method.icon] || CreditCard;
                        // MVP: only pix and credit_card
                        const isSupported = method.id === "pix" || method.id === "credit_card";
                        return (
                          <label
                            key={method.id}
                            className={`flex items-center gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                              selectedPayment === method.id
                                ? "border-accent bg-accent/5"
                                : "border-border bg-card hover:bg-muted/50"
                            } ${!isSupported ? "opacity-50 cursor-not-allowed" : ""}`}
                          >
                            <RadioGroupItem value={method.id} disabled={!isSupported} />
                            <IconComp size={16} className="text-muted-foreground" />
                            <div className="flex-1">
                              <span className="text-sm font-medium text-foreground">{method.title}</span>
                              <p className="text-xs text-muted-foreground">{method.description}</p>
                            </div>
                            {!isSupported && (
                              <span className="text-[10px] text-muted-foreground italic">em breve</span>
                            )}
                          </label>
                        );
                      })}
                    </RadioGroup>
                  )}

                  {/* Credit Card Form */}
                  {selectedPayment === "credit_card" && gatewayConfigured && publicKey && (
                    <CreditCardForm
                      publicKey={publicKey}
                      amount={total}
                      onTokenReady={handleCardTokenReady}
                      onError={handleCardTokenError}
                      triggerTokenize={triggerCardTokenize}
                      onTokenizeHandled={() => setTriggerCardTokenize(false)}
                    />
                  )}

                  <div className="flex items-center gap-1.5 mt-4 text-xs text-muted-foreground">
                    <Lock size={12} />
                    <span>Pagamento seguro e criptografado</span>
                  </div>
                </div>

                {/* C) Confirm Button */}
                <Button
                  type="submit"
                  className="w-full rounded-full py-6 text-base font-semibold"
                  disabled={isSubmitting || processing || !gatewayConfigured}
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Processando...
                    </>
                  ) : (
                    "Confirmar Pedido"
                  )}
                </Button>

                {/* D) Back */}
                <Link
                  to="/carrinho"
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors font-sans-body"
                >
                  <ArrowLeft size={14} />
                  Voltar ao carrinho
                </Link>
              </div>
            </div>
          </form>
        </div>
      </main>


      {/* Pix Modal */}
      <Dialog open={pixModalOpen} onOpenChange={(open) => {
        if (!open) {
          setPixModalOpen(false);
          navigate(`/checkout/sucesso?status=pending&pedido=${currentOrderNumber}`);
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <QrCode className="h-5 w-5 text-accent" />
              Pagamento Pix
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 text-center">
            <p className="text-sm text-muted-foreground">
              Escaneie o QR Code abaixo ou copie o código para pagar.
            </p>

            {pixData?.qr_code_base64 && (
              <div className="flex justify-center">
                <img
                  src={`data:image/png;base64,${pixData.qr_code_base64}`}
                  alt="QR Code Pix"
                  className="w-48 h-48 rounded-lg border"
                />
              </div>
            )}

            {pixData?.copy_paste && (
              <div className="space-y-2.5">
                <Button
                  type="button"
                  onClick={handleCopyPix}
                  className="w-full h-12 text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 rounded-xl shadow-sm transition-all"
                >
                  {pixCopied ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-white" />
                      Código Pix Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-5 w-5" />
                      Copiar Código Pix (Copia e Cola)
                    </>
                  )}
                </Button>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={pixData.copy_paste}
                    className="text-xs font-mono bg-muted"
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyPix}
                    className="shrink-0"
                    title="Copiar código Pix"
                  >
                    {pixCopied ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600"></span>
              </span>
              <span className="font-medium text-left">
                Aguardando pagamento... Assim que você pagar no app do seu banco, o sistema confirmará automaticamente!
              </span>
            </div>

            <div className="bg-accent/5 rounded-lg p-3 border border-accent/20">
              <p className="text-xs text-muted-foreground">
                O QR Code é válido por <strong>30 minutos</strong>. Não feche esta tela para receber o redirecionamento automático imediato.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <Button
                onClick={handleManualCheckPix}
                disabled={checkingPix}
                className="w-full font-medium"
              >
                {checkingPix ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Verificando pagamento...
                  </>
                ) : (
                  "Já paguei (Verificar agora)"
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPixModalOpen(false);
                  navigate(`/checkout/sucesso?status=pending&pedido=${currentOrderNumber}`);
                }}
                className="w-full text-xs text-muted-foreground hover:text-foreground"
              >
                Acompanhar status mais tarde
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

// ── Helper Components ──

function SectionCard({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-background rounded-2xl p-5 md:p-7 shadow-sm"
    >
      <h2 className="font-serif-display text-lg text-foreground mb-5 flex items-center gap-2">
        {icon}
        {title}
      </h2>
      {children}
    </motion.div>
  );
}

function Field({ label, error, className, children }: { label: string; error?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <Label className="text-xs font-medium text-foreground mb-1.5 block">{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive/80 mt-1 font-sans-body">{error}</p>}
    </div>
  );
}

export default CheckoutPage;
