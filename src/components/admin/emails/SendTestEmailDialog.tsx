import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { EmailBlock } from "@/services/emailTemplatesService";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templateType: string;
  subject: string;
  blocks: EmailBlock[];
  defaultEmail?: string;
}

const MOCK_DATA: Record<string, string> = {
  nome: "João Teste",
  pedido_id: "12345",
  total: "199,90",
  link_rastreamento: "https://emporioqueijomineiro.com.br/rastreio/12345",
  link_recuperacao: "https://emporioqueijomineiro.com.br/reset-password?token=teste",
};

export function SendTestEmailDialog({
  open,
  onOpenChange,
  templateType,
  subject,
  blocks,
  defaultEmail = "",
}: Props) {
  const [email, setEmail] = useState(defaultEmail);
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Informe um email válido");
      return;
    }
    if (!blocks.length) {
      toast.error("Adicione ao menos um bloco antes de testar");
      return;
    }
    setSending(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-email", {
        body: {
          templateType,
          to: trimmed,
          data: MOCK_DATA,
          overrideSubject: subject,
          overrideBlocks: blocks,
          isTest: true,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success("Email enviado com sucesso");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message || "Falha ao enviar email");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Enviar email teste</DialogTitle>
          <DialogDescription>
            Envia o template <span className="font-mono text-accent">atual</span> (sem precisar
            salvar) com dados de exemplo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div>
            <Label htmlFor="test-email" className="text-sm">
              Email destino
            </Label>
            <Input
              id="test-email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && !sending) handleSend();
              }}
            />
          </div>
          <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground mb-1">Variáveis substituídas:</p>
            <ul className="space-y-0.5 font-mono">
              <li>{"{{nome}}"} → João Teste</li>
              <li>{"{{pedido_id}}"} → 12345</li>
              <li>{"{{total}}"} → 199,90</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            Cancelar
          </Button>
          <Button onClick={handleSend} disabled={sending}>
            {sending ? (
              <>
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Enviando...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-1.5" /> Enviar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
