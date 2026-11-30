import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CreditCard, AlertCircle } from "lucide-react";
import { maskCpf } from "@/lib/masks";

declare global {
  interface Window {
    MercadoPago: any;
  }
}

export type CardTokenData = {
  token: string;
  payment_method_id: string;
  installments: number;
  issuer_id: string;
};

type Props = {
  publicKey: string;
  amount: number;
  onTokenReady: (data: CardTokenData) => void;
  onError: (msg: string) => void;
  triggerTokenize: boolean;
  onTokenizeHandled: () => void;
};

const maskCardNumber = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 16);
  return d.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
};

const maskExpiry = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  if (d.length >= 3) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
};

type InstallmentOption = {
  installments: number;
  installment_amount: number;
  total_amount: number;
  recommended_message: string;
};

const CreditCardForm = ({
  publicKey,
  amount,
  onTokenReady,
  onError,
  triggerTokenize,
  onTokenizeHandled,
}: Props) => {
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [installments, setInstallments] = useState("1");
  const [installmentOptions, setInstallmentOptions] = useState<InstallmentOption[]>([]);
  const [paymentMethodId, setPaymentMethodId] = useState("");
  const [issuerId, setIssuerId] = useState("");
  const [mp, setMp] = useState<any>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Initialize MP SDK
  useEffect(() => {
    if (!publicKey || !window.MercadoPago) return;
    try {
      const instance = new window.MercadoPago(publicKey, { locale: "pt-BR" });
      setMp(instance);
    } catch (e) {
      console.error("MP SDK init error:", e);
    }
  }, [publicKey]);

  // Detect payment method from card BIN (first 6 digits)
  useEffect(() => {
    if (!mp) return;
    const bin = cardNumber.replace(/\s/g, "").slice(0, 6);
    if (bin.length < 6) {
      setPaymentMethodId("");
      setIssuerId("");
      setInstallmentOptions([]);
      return;
    }

    mp.getPaymentMethods({ bin }).then((res: any) => {
      if (res.results && res.results.length > 0) {
        const pm = res.results[0];
        setPaymentMethodId(pm.id);
        setIssuerId(pm.issuer?.id || "");
      }
    }).catch(() => {});
  }, [mp, cardNumber]);

  // Fetch installments when payment method is detected
  useEffect(() => {
    if (!mp || !paymentMethodId || amount <= 0) return;
    const bin = cardNumber.replace(/\s/g, "").slice(0, 6);

    mp.getInstallments({
      amount: String(amount),
      bin,
      payment_type_id: "credit_card",
    }).then((res: any) => {
      if (res && res.length > 0) {
        const options = res[0].payer_costs || [];
        setInstallmentOptions(options);
        if (options.length > 0) setInstallments("1");
      }
    }).catch(() => {});
  }, [mp, paymentMethodId, amount, cardNumber]);

  // Tokenize card
  const tokenize = useCallback(async () => {
    if (!mp) {
      onError("SDK de pagamento não carregado. Recarregue a página.");
      return;
    }

    const errors: Record<string, string> = {};
    const rawNumber = cardNumber.replace(/\s/g, "");
    if (rawNumber.length < 13) errors.cardNumber = "Número do cartão inválido";
    if (!cardName.trim()) errors.cardName = "Nome do titular é obrigatório";
    const [mm, yy] = expiry.split("/");
    if (!mm || !yy || Number(mm) < 1 || Number(mm) > 12) errors.expiry = "Data inválida";
    if (cvv.length < 3) errors.cvv = "CVV inválido";
    const rawDoc = docNumber.replace(/\D/g, "");
    if (rawDoc.length !== 11) errors.docNumber = "CPF inválido";

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      onError("Preencha os dados do cartão corretamente.");
      return;
    }
    setFieldErrors({});

    try {
      const tokenResult = await mp.createCardToken({
        cardNumber: rawNumber,
        cardholderName: cardName.trim(),
        cardExpirationMonth: mm,
        cardExpirationYear: `20${yy}`,
        securityCode: cvv,
        identificationType: "CPF",
        identificationNumber: rawDoc,
      });

      if (tokenResult.id) {
        onTokenReady({
          token: tokenResult.id,
          payment_method_id: paymentMethodId,
          installments: Number(installments),
          issuer_id: issuerId,
        });
      } else {
        onError("Não foi possível processar os dados do cartão.");
      }
    } catch (err: any) {
      console.error("Card token error:", err);
      const msg = err?.message || err?.cause?.[0]?.description || "Erro ao processar cartão";
      onError(msg);
    }
  }, [mp, cardNumber, cardName, expiry, cvv, docNumber, installments, paymentMethodId, issuerId, onTokenReady, onError]);

  // External trigger
  useEffect(() => {
    if (triggerTokenize) {
      tokenize();
      onTokenizeHandled();
    }
  }, [triggerTokenize, tokenize, onTokenizeHandled]);

  const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

  return (
    <div className="space-y-4 mt-4 p-4 rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 mb-1">
        <CreditCard size={16} className="text-accent" />
        <span className="text-sm font-medium text-foreground">Dados do Cartão</span>
      </div>

      {/* Card Number */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Número do cartão</Label>
        <Input
          placeholder="0000 0000 0000 0000"
          value={cardNumber}
          onChange={(e) => setCardNumber(maskCardNumber(e.target.value))}
          maxLength={19}
          className={fieldErrors.cardNumber ? "border-destructive" : ""}
        />
        {fieldErrors.cardNumber && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle size={12} /> {fieldErrors.cardNumber}
          </p>
        )}
      </div>

      {/* Cardholder Name */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Nome impresso no cartão</Label>
        <Input
          placeholder="NOME COMPLETO"
          value={cardName}
          onChange={(e) => setCardName(e.target.value.toUpperCase())}
          className={fieldErrors.cardName ? "border-destructive" : ""}
        />
        {fieldErrors.cardName && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle size={12} /> {fieldErrors.cardName}
          </p>
        )}
      </div>

      {/* Expiry + CVV */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Validade</Label>
          <Input
            placeholder="MM/AA"
            value={expiry}
            onChange={(e) => setExpiry(maskExpiry(e.target.value))}
            maxLength={5}
            className={fieldErrors.expiry ? "border-destructive" : ""}
          />
          {fieldErrors.expiry && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle size={12} /> {fieldErrors.expiry}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">CVV</Label>
          <Input
            placeholder="123"
            value={cvv}
            onChange={(e) => setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
            maxLength={4}
            type="password"
            className={fieldErrors.cvv ? "border-destructive" : ""}
          />
          {fieldErrors.cvv && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle size={12} /> {fieldErrors.cvv}
            </p>
          )}
        </div>
      </div>

      {/* CPF */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">CPF do titular</Label>
        <Input
          placeholder="000.000.000-00"
          value={docNumber}
          onChange={(e) => setDocNumber(maskCpf(e.target.value))}
          maxLength={14}
          className={fieldErrors.docNumber ? "border-destructive" : ""}
        />
        {fieldErrors.docNumber && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <AlertCircle size={12} /> {fieldErrors.docNumber}
          </p>
        )}
      </div>

      {/* Installments */}
      {installmentOptions.length > 0 && (
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Parcelas</Label>
          <Select value={installments} onValueChange={setInstallments}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {installmentOptions.map((opt) => (
                <SelectItem key={opt.installments} value={String(opt.installments)}>
                  {opt.installments}x de {formatPrice(opt.installment_amount)}
                  {opt.installments > 1 && ` (Total: ${formatPrice(opt.total_amount)})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
};

export default CreditCardForm;
