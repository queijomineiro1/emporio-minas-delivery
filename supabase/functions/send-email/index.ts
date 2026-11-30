import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEFAULT_TEMPLATES: Record<string, { subject: string; content: string }> = {
  welcome: {
    subject: "Bem-vindo ao Empório Mineiro 🧀",
    content: "Olá {{nome}},\n\nSeja muito bem-vindo ao Empório Mineiro!\nAqui você encontra o melhor de Minas direto na sua casa.\n\nAbraços,\nEquipe Empório Mineiro",
  },
  order_confirmed: {
    subject: "Recebemos seu pedido #{{pedido_id}}",
    content: "Olá {{nome}},\n\nSeu pedido foi recebido com sucesso!\n\nPedido: #{{pedido_id}}\nTotal: R$ {{total}}\n\nObrigado pela preferência!",
  },
  payment_approved: {
    subject: "Pagamento aprovado ✅",
    content: "Olá {{nome}},\n\nSeu pagamento foi aprovado!\n\nPedido: #{{pedido_id}}",
  },
  payment_failed: {
    subject: "Problema no pagamento ⚠️",
    content: "Olá {{nome}},\n\nNão conseguimos processar seu pagamento.\n\nPedido: #{{pedido_id}}",
  },
  order_shipped: {
    subject: "Seu pedido está a caminho 🚚",
    content: "Olá {{nome}},\n\nSeu pedido foi enviado!\n\nRastreio: {{link_rastreamento}}",
  },
  order_delivered: {
    subject: "Seu pedido foi entregue 📦",
    content: "Olá {{nome}},\n\nSeu pedido foi entregue! Aproveite muito 😊",
  },
  password_reset: {
    subject: "Recuperação de senha",
    content: "Olá,\n\nClique no link abaixo para redefinir sua senha:\n\n{{link_recuperacao}}",
  },
};

const FROM_EMAIL = "Empório Mineiro <contato@emporioqueijomineiro.com.br>";

function renderTemplate(text: string, vars: Record<string, string>): string {
  return (text || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

function escapeHtml(s: string): string {
  return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function toHtml(text: string): string {
  const escaped = escapeHtml(text);
  return `<div style="font-family: Arial, sans-serif; font-size: 15px; color: #333; line-height: 1.6; white-space: pre-wrap;">${escaped}</div>`;
}

interface EmailBlock {
  type: "header" | "text" | "image" | "button" | "divider";
  logoUrl?: string;
  content?: string;
  url?: string;
  alt?: string;
  text?: string;
  link?: string;
  width?: string;
  align?: "left" | "center" | "right";
}

function blocksToHtml(blocks: EmailBlock[], vars: Record<string, string>): string {
  const inner = blocks
    .map((b) => {
      switch (b.type) {
        case "header": {
          const w = b.width || "60%";
          return `<tr><td style="background:#6B3E26;padding:24px;text-align:center;">${
            b.logoUrl
              ? `<img src="${b.logoUrl}" alt="Logo" style="width:${w};max-width:320px;height:auto;display:inline-block;" />`
              : `<div style="color:#F5F1EB;font-size:18px;font-weight:600;font-family:Georgia,serif;">Empório Queijo Mineiro</div>`
          }</td></tr>`;
        }
        case "text":
          return `<tr><td style="padding:16px 24px;font-size:15px;line-height:1.6;color:#333;white-space:pre-wrap;">${escapeHtml(
            renderTemplate(b.content || "", vars)
          )}</td></tr>`;
        case "image": {
          if (!b.url) return "";
          const w = b.width || "100%";
          const align = b.align || "center";
          return `<tr><td style="padding:12px 24px;text-align:${align};"><img src="${b.url}" alt="${escapeHtml(
            b.alt || ""
          )}" style="width:${w};max-width:100%;height:auto;border-radius:4px;display:inline-block;" /></td></tr>`;
        }
        case "button":
          return `<tr><td style="padding:16px 24px;text-align:center;"><a href="${
            b.link || "#"
          }" style="display:inline-block;background:#D4A017;color:#3A2418;padding:12px 24px;border-radius:4px;text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(
            renderTemplate(b.text || "Clique", vars)
          )}</a></td></tr>`;
        case "divider":
          return `<tr><td style="padding:8px 24px;"><hr style="border:none;border-top:1px solid #e5e5e5;" /></td></tr>`;
        default:
          return "";
      }
    })
    .join("");

  return `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fff;font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">${inner}<tr><td style="padding:12px 24px;border-top:1px solid #e5e5e5;background:#faf8f5;font-size:12px;color:#888;text-align:center;">Empório Queijo Mineiro · emporioqueijomineiro.com.br</td></tr></table>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const resendKey = Deno.env.get("RESEND_API_KEY");

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const body = await req.json();
    const {
      templateType,
      to,
      data = {},
      overrideSubject,
      overrideBlocks,
      isTest = false,
    }: {
      templateType?: string;
      to: string;
      data?: Record<string, string>;
      overrideSubject?: string;
      overrideBlocks?: EmailBlock[];
      isTest?: boolean;
    } = body;

    if (!to) {
      return new Response(
        JSON.stringify({ error: "to é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!resendKey) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY não configurada" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let subject: string;
    let content: string = "";
    let blocks: EmailBlock[] = [];

    // Modo teste: usa o que veio no payload sem buscar no banco
    if (overrideBlocks || overrideSubject) {
      subject = overrideSubject || "(teste)";
      blocks = Array.isArray(overrideBlocks) ? overrideBlocks : [];
    } else {
      if (!templateType) {
        return new Response(
          JSON.stringify({ error: "templateType é obrigatório" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      // 1. Buscar template no banco (incluindo blocks)
      const { data: tpl } = await supabase
        .from("email_templates")
        .select("subject, content, blocks, active")
        .eq("type", templateType)
        .maybeSingle();

      if (tpl && tpl.active !== false) {
        subject = tpl.subject;
        content = tpl.content;
        blocks = Array.isArray(tpl.blocks) ? (tpl.blocks as EmailBlock[]) : [];
      } else {
        // Fallback para template default
        const fallback = DEFAULT_TEMPLATES[templateType];
        if (!fallback) {
          await supabase.from("email_logs").insert({
            template_type: templateType,
            recipient: to,
            subject: "(sem template)",
            status: "skipped",
            error_message: tpl ? "Template inativo e sem fallback" : "Template não encontrado",
            payload: data,
          });
          return new Response(
            JSON.stringify({ skipped: true, reason: "Template não encontrado/inativo" }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        subject = fallback.subject;
        content = fallback.content;
      }
    }

    // 2. Substituir variáveis
    const renderedSubject = renderTemplate(subject, data);
    const renderedContent = renderTemplate(content, data);
    const html = blocks.length ? blocksToHtml(blocks, data) : toHtml(renderedContent);

    // 3. Enviar via Resend
    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [to],
        subject: renderedSubject,
        html,
        text: renderedContent,
      }),
    });

    const resendData = await resendRes.json();

    if (!resendRes.ok) {
      await supabase.from("email_logs").insert({
        template_type: isTest ? `test:${templateType || "custom"}` : (templateType || "unknown"),
        recipient: to,
        subject: renderedSubject,
        status: "failed",
        error_message: JSON.stringify(resendData),
        payload: data,
      });
      return new Response(
        JSON.stringify({ error: "Falha ao enviar", details: resendData }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Log de sucesso
    await supabase.from("email_logs").insert({
      template_type: isTest ? `test:${templateType || "custom"}` : (templateType || "unknown"),
      recipient: to,
      subject: renderedSubject,
      status: "sent",
      resend_id: resendData.id,
      payload: data,
    });

    return new Response(
      JSON.stringify({ success: true, id: resendData.id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("send-email error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
