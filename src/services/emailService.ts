import { supabase } from "@/integrations/supabase/client";

export type EmailTemplateType =
  | "welcome"
  | "order_confirmed"
  | "payment_approved"
  | "payment_failed"
  | "order_shipped"
  | "order_delivered"
  | "password_reset"
  | "abandoned_cart"
  | "order_cancelled"
  | "refund_processed";

export interface SendEmailParams {
  to: string;
  data?: Record<string, string>;
}

/**
 * Envia um email transacional usando um template do banco.
 * Faz fallback para template default caso o template do banco não exista/esteja inativo.
 *
 * @example
 * sendEmail("order_confirmed", "joao@email.com", {
 *   nome: "João",
 *   pedido_id: "123",
 *   total: "199,00"
 * })
 */
export async function sendEmail(
  templateType: EmailTemplateType,
  to: string,
  data: Record<string, string> = {}
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const { data: result, error } = await supabase.functions.invoke("send-email", {
      body: { templateType, to, data },
    });

    if (error) {
      console.error("[sendEmail] Erro ao invocar função:", error);
      return { success: false, error: error.message };
    }

    if (result?.error) {
      console.error("[sendEmail] Erro retornado:", result.error);
      return { success: false, error: result.error };
    }

    return { success: true, id: result?.id };
  } catch (err) {
    console.error("[sendEmail] Exceção:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro desconhecido",
    };
  }
}

export interface ContactFormData {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

/**
 * Envia mensagem do formulário de contato via Edge Function dedicada.
 */
export async function sendContactEmail(
  form: ContactFormData
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke("send-contact-email", {
      body: form,
    });
    if (error) return { success: false, error: error.message };
    if (data?.error) return { success: false, error: data.error };
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Erro desconhecido",
    };
  }
}
