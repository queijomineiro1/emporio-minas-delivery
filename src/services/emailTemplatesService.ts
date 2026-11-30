import { supabase } from "@/integrations/supabase/client";

export type ImageWidth = "100%" | "80%" | "60%" | "40%";
export type ImageAlign = "left" | "center" | "right";

export type EmailBlock =
  | { id: string; type: "header"; logoUrl: string; title?: string; width?: ImageWidth }
  | { id: string; type: "text"; content: string }
  | { id: string; type: "image"; url: string; alt?: string; width?: ImageWidth; align?: ImageAlign }
  | { id: string; type: "button"; text: string; link: string }
  | { id: string; type: "divider" };

export interface EmailTemplate {
  id: string;
  type: string;
  name: string;
  description: string;
  subject: string;
  content: string;
  blocks: EmailBlock[];
  active: boolean;
  created_at?: string;
  updated_at?: string;
}

function normalizeBlocks(raw: unknown): EmailBlock[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((b) => b && typeof b === "object" && typeof (b as any).type === "string")
    .map((b: any) => ({ id: b.id || crypto.randomUUID(), ...b })) as EmailBlock[];
}

function mapTemplate(row: any): EmailTemplate {
  return {
    ...row,
    blocks: normalizeBlocks(row?.blocks),
  } as EmailTemplate;
}

export async function listEmailTemplates() {
  const { data, error } = await supabase
    .from("email_templates")
    .select("*")
    .order("created_at", { ascending: true });
  return {
    data: ((data as any[]) || []).map(mapTemplate),
    error: error?.message || null,
  };
}

export async function getEmailTemplate(type: string) {
  const { data, error } = await supabase
    .from("email_templates")
    .select("*")
    .eq("type", type)
    .single();
  return {
    data: data ? mapTemplate(data) : null,
    error: error?.message || null,
  };
}

export async function updateEmailTemplate(
  type: string,
  updates: Partial<Pick<EmailTemplate, "subject" | "content" | "active" | "name" | "description" | "blocks">>
) {
  const payload: any = { ...updates };
  if (updates.blocks) payload.blocks = updates.blocks as any;
  const { data, error } = await supabase
    .from("email_templates")
    .update(payload)
    .eq("type", type)
    .select()
    .single();
  return {
    data: data ? mapTemplate(data) : null,
    error: error?.message || null,
  };
}

const SAMPLE_VARS: Record<string, string> = {
  nome: "Maria Silva",
  pedido_id: "10234",
  total: "189,90",
  link_rastreamento: "https://emporioqueijomineiro.com.br/rastreio/10234",
  link_recuperacao: "https://emporioqueijomineiro.com.br/reset-password?token=exemplo",
};

export function renderTemplate(text: string, vars: Record<string, string> = SAMPLE_VARS): string {
  return (text || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => vars[key] ?? `{{${key}}}`);
}

export const AVAILABLE_VARIABLES = [
  { key: "nome", label: "Nome do cliente" },
  { key: "pedido_id", label: "ID do pedido" },
  { key: "total", label: "Total do pedido" },
  { key: "link_rastreamento", label: "Link de rastreamento" },
  { key: "link_recuperacao", label: "Link de recuperação de senha" },
];

// Cria blocos default a partir do conteúdo legado (texto plano)
export function blocksFromLegacyContent(content: string): EmailBlock[] {
  const blocks: EmailBlock[] = [
    { id: crypto.randomUUID(), type: "header", logoUrl: "" },
  ];
  if (content?.trim()) {
    blocks.push({ id: crypto.randomUUID(), type: "text", content });
  }
  return blocks;
}

export function newBlock(type: EmailBlock["type"]): EmailBlock {
  const id = crypto.randomUUID();
  switch (type) {
    case "header":
      return { id, type: "header", logoUrl: "", width: "60%" };
    case "text":
      return { id, type: "text", content: "Escreva seu texto aqui..." };
    case "image":
      return { id, type: "image", url: "", alt: "", width: "100%", align: "center" };
    case "button":
      return { id, type: "button", text: "Clique aqui", link: "https://" };
    case "divider":
      return { id, type: "divider" };
  }
}

// Converte blocos em texto puro (para enviar como fallback / compatibilidade)
export function blocksToPlainText(blocks: EmailBlock[]): string {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "header":
          return "";
        case "text":
          return b.content;
        case "image":
          return b.url ? `[Imagem: ${b.url}]` : "";
        case "button":
          return `${b.text}: ${b.link}`;
        case "divider":
          return "---";
      }
    })
    .filter(Boolean)
    .join("\n\n");
}
