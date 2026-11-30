import { supabase } from "@/integrations/supabase/client";
import type { PageContent, PCDetailItem } from "@/components/admin/product-form/page-content-types";

export interface AISettings {
  provider: "openai" | "gemini";
  openaiApiKey: string;
  openaiModel: string;
  geminiApiKey: string;
  geminiModel: string;
}

const STORAGE_KEY = "emporio_admin_ai_settings";

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: "openai",
  openaiApiKey: "",
  openaiModel: "gpt-4o-mini",
  geminiApiKey: "",
  geminiModel: "gemini-1.5-flash",
};

/**
 * Lê as configurações de IA do localStorage e/ou Supabase
 */
export async function getAISettings(): Promise<AISettings> {
  let localData: Partial<AISettings> = {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) localData = JSON.parse(raw);
  } catch (e) {
    console.warn("Erro ao ler localStorage de IA:", e);
  }

  // Tenta ler do Supabase na tabela de configurações da loja se existir
  try {
    const { data } = await supabase
      .from("uai_coin_config" as any)
      .select("earn_rules")
      .limit(1)
      .single();

    if (data?.earn_rules?.ai_settings) {
      const dbSettings = data.earn_rules.ai_settings as Partial<AISettings>;
      return {
        ...DEFAULT_AI_SETTINGS,
        ...localData,
        ...dbSettings,
      };
    }
  } catch (e) {
    // Silently fallback to local
  }

  return {
    ...DEFAULT_AI_SETTINGS,
    ...localData,
  };
}

/**
 * Salva configurações de IA no localStorage e no Supabase
 */
export async function saveAISettings(settings: AISettings): Promise<void> {
  // Salva no localStorage para acesso imediato
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

  // Tenta sincronizar no Supabase dentro da tabela de configuração
  try {
    const { data: existing } = await supabase
      .from("uai_coin_config" as any)
      .select("id, earn_rules")
      .limit(1)
      .single();

    if (existing) {
      const currentRules = existing.earn_rules || {};
      await supabase
        .from("uai_coin_config" as any)
        .update({
          earn_rules: {
            ...currentRules,
            ai_settings: settings,
          },
        })
        .eq("id", existing.id);
    }
  } catch (e) {
    console.warn("Não foi possível salvar no banco, mantendo em localStorage:", e);
  }
}

/**
 * Testa se a chave de API fornecida está válida e funcionando
 */
export async function testAIConnection(settings: AISettings): Promise<{ success: boolean; message: string }> {
  try {
    if (settings.provider === "openai") {
      if (!settings.openaiApiKey?.trim()) {
        return { success: false, message: "Token da OpenAI não informado." };
      }
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.openaiApiKey.trim()}`,
        },
        body: JSON.stringify({
          model: settings.openaiModel || "gpt-4o-mini",
          messages: [{ role: "user", content: "Diga 'Conexao OK' em uma palavra." }],
          max_tokens: 10,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          message: errJson?.error?.message || `Erro HTTP ${res.status}: Chave da OpenAI inválida ou sem saldo.`,
        };
      }
      return { success: true, message: "Conexão com a OpenAI estabelecida com sucesso!" };
    } else {
      // Gemini
      if (!settings.geminiApiKey?.trim()) {
        return { success: false, message: "Token do Google Gemini não informado." };
      }
      const model = settings.geminiModel || "gemini-1.5-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${settings.geminiApiKey.trim()}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Diga 'Conexao OK' em uma palavra." }] }],
          }),
        }
      );

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          message: errJson?.error?.message || `Erro HTTP ${res.status}: Chave do Gemini inválida.`,
        };
      }
      return { success: true, message: "Conexão com o Google Gemini estabelecida com sucesso!" };
    }
  } catch (err: any) {
    return { success: false, message: `Falha de rede ao conectar: ${err.message}` };
  }
}

/**
 * Helper interno para executar prompt de texto ou multimodal
 */
async function callAI(systemPrompt: string, userPrompt: string, imageUrl?: string): Promise<string> {
  const settings = await getAISettings();

  if (settings.provider === "openai") {
    if (!settings.openaiApiKey?.trim()) {
      throw new Error("Token da OpenAI não configurado. Acesse Configurações > Conexão com IA.");
    }

    const messages: any[] = [{ role: "system", content: systemPrompt }];

    if (imageUrl && (imageUrl.startsWith("http://") || imageUrl.startsWith("https://"))) {
      messages.push({
        role: "user",
        content: [
          { type: "text", text: userPrompt },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      });
    } else {
      messages.push({ role: "user", content: userPrompt });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.openaiApiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.openaiModel || "gpt-4o-mini",
        messages,
        temperature: 0.7,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Erro da OpenAI (${res.status})`);
    }

    const data = await res.json();
    return data.choices?.[0]?.message?.content?.trim() || "";
  } else {
    // Gemini
    if (!settings.geminiApiKey?.trim()) {
      throw new Error("Token do Google Gemini não configurado. Acesse Configurações > Conexão com IA.");
    }
    const model = settings.geminiModel || "gemini-1.5-flash";

    let parts: any[] = [{ text: `${systemPrompt}\n\n${userPrompt}` }];

    // Se houver imagem, tenta carregar como base64 para o Gemini
    if (imageUrl && (imageUrl.startsWith("http://") || imageUrl.startsWith("https://"))) {
      try {
        const imgRes = await fetch(imageUrl);
        if (imgRes.ok) {
          const blob = await imgRes.blob();
          const base64 = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = reader.result as string;
              resolve(res.split(",")[1] || "");
            };
            reader.readAsDataURL(blob);
          });

          if (base64) {
            parts.push({
              inlineData: {
                mimeType: blob.type || "image/jpeg",
                data: base64,
              },
            });
          }
        }
      } catch (e) {
        console.warn("Não foi possível carregar imagem para o Gemini, seguindo com texto:", e);
      }
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${settings.geminiApiKey.trim()}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.7 },
        }),
      }
    );

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Erro do Gemini (${res.status})`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
  }
}

// ─────────────────────────────────────────────────────────────
// FUNÇÕES ESPECÍFICAS DE GERAÇÃO PARA PRODUTOS
// ─────────────────────────────────────────────────────────────

const MINEIRO_CONTEXT =
  "Você é o especialista em produtos artesanais e copywriter do 'Empório Minas' (antigo Empório Queijo Mineiro). Sua escrita valoriza a autenticidade, o sabor artesanal, o afeto, a tradição familiar e o prestígio das terras mineiras (Serra da Canastra, Serro, Mantiqueira, etc.). Nunca invente certificados ou prêmios falsos. Use português do Brasil elegante e comercial.";

/**
 * Melhora o nome de um produto com foco comercial e gastronômico
 */
export async function improveProductName(currentName: string): Promise<string> {
  const system = `${MINEIRO_CONTEXT} Sua tarefa é aprimorar o título de um produto artesanal mineiro para deixá-lo mais atrativo, apetitoso e profissional no e-commerce. Retorne APENAS o novo nome do produto, sem aspas, sem explicações.`;
  const user = `Aprimore este nome de produto: "${currentName}"`;
  const result = await callAI(system, user);
  return result.replace(/^["']|["']$/g, "").trim();
}

/**
 * Gera ou aprimora a descrição de um produto
 */
export async function improveProductDescription(params: {
  currentDescription?: string;
  productName?: string;
  imageUrl?: string;
  mode: "text" | "name" | "image";
}): Promise<string> {
  const system = `${MINEIRO_CONTEXT} Crie uma descrição envolvente, rica em detalhes sensoriais (aroma, textura, sabor, modo de servir). Escreva de 2 a 3 parágrafos fluídos e acolhedores. IMPORTANTE: Use formatação em negrito (com **palavra ou expressão**) em 3 a 5 termos-chave marcantes (por exemplo: **maturação artesanal**, **textura amanteigada**, **Serra da Canastra**, **leite cru**, **sabor inconfundível**) para deixar o texto visualmente estiloso, sofisticado e fácil de ler.`;

  let user = "";
  if (params.mode === "text" && params.currentDescription) {
    user = `Aprimore e expanda a seguinte descrição de produto mantendo sua essência e aplicando termos em negrito (**termo**) nos pontos mais importantes:\n\n"${params.currentDescription}"\n\nProduto: ${params.productName || "Produto artesanal mineiro"}`;
  } else if (params.mode === "image" && params.imageUrl) {
    user = `Analise a foto do produto artesanal mineiro em anexo${params.productName ? ` (Nome: ${params.productName})` : ""}. Descreva visualmente suas características marcantes, textura aparente e sabor esperado, destacando os pontos fortes em negrito (**termo**) para encantar o cliente.`;
  } else {
    user = `Crie uma descrição completa e apetitosa para o seguinte produto do Empório Minas, destacando os diferenciais artesanais em negrito (**termo**): "${params.productName || "Produto Artesanal"}"`;
  }

  const imgToUse = params.mode === "image" ? params.imageUrl : undefined;
  return await callAI(system, user, imgToUse);
}

/**
 * Estima dimensões e peso para frete baseado em nome, descrição e imagem
 */
export async function estimateShippingDimensions(params: {
  productName: string;
  description?: string;
  imageUrl?: string;
}): Promise<{ weight: string; length: string; width: string; height: string }> {
  const system = `Você é um especialista em logística de e-commerce de produtos alimentícios artesanais mineiros (queijos inteiros ou fracionados, doces em lata/pote de vidro, cafés em grão/moído, kits).
Retorne SEMPRE e EXCLUSIVAMENTE um objeto JSON válido no formato:
{
  "weight": 500,
  "length": 15,
  "width": 15,
  "height": 10
}
O campo "weight" deve ser um número inteiro em gramas (ex: 500 para meio quilo, 1000 para 1kg).
Comprimento (length), largura (width) e altura (height) devem ser números inteiros em centímetros adequados para a embalagem segura do item nos Correios/transportadoras. Não inclua texto fora do JSON.`;

  const user = `Estime o peso em gramas e as dimensões da embalagem para o seguinte produto:
Nome: ${params.productName}
Descrição: ${params.description || "Não informada"}`;

  const raw = await callAI(system, user, params.imageUrl);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);

    let weightStr = String(parsed.weight || "500").trim();
    if (weightStr.toLowerCase().includes("kg")) {
      const num = parseFloat(weightStr.replace(/[^0-9.,]/g, "").replace(",", "."));
      weightStr = isNaN(num) ? "1000" : String(Math.round(num * 1000));
    } else {
      weightStr = weightStr.replace(/[^0-9]/g, "") || "500";
    }

    const lengthStr = String(parsed.length || "15").replace(/[^0-9]/g, "") || "15";
    const widthStr = String(parsed.width || "15").replace(/[^0-9]/g, "") || "15";
    const heightStr = String(parsed.height || "10").replace(/[^0-9]/g, "") || "10";

    return {
      weight: weightStr,
      length: lengthStr,
      width: widthStr,
      height: heightStr,
    };
  } catch (e) {
    return {
      weight: "500",
      length: "15",
      width: "15",
      height: "10",
    };
  }
}

/**
 * Gera frase institucional/emocional (Story)
 */
export async function generateStorySection(params: {
  productName: string;
  description?: string;
  category?: string;
}): Promise<{ title: string; text: string }> {
  const system = `${MINEIRO_CONTEXT}
Sua missão é gerar uma frase poética e um parágrafo acolhedor sobre a história e tradição deste produto artesanal.
Retorne EXCLUSIVAMENTE um JSON válido:
{
  "title": "Frase curta, poética e marcante sobre a tradição deste produto",
  "text": "Um parágrafo afetivo contando como este produto nasce do trabalho artesanal e do carinho mineiro"
}`;
  const user = `Produto: ${params.productName}\nCategoria: ${params.category || "Artesanal Mineiro"}\nDescrição: ${params.description || ""}`;
  const raw = await callAI(system, user);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    return {
      title: parsed.title || "A tradição que nasce nas montanhas de Minas.",
      text: parsed.text || "Cada lote deste produto carrega o carinho das receitas passadas de geração em geração.",
    };
  } catch {
    return {
      title: "O autêntico sabor das montanhas mineiras.",
      text: "Feito com paciência, respeito ao tempo e ingredientes selecionados com o mais alto padrão artesanal.",
    };
  }
}

/**
 * Gera lista de características detalhadas do produto
 */
export async function generateDetailsSection(params: {
  productName: string;
  description?: string;
  category?: string;
}): Promise<PCDetailItem[]> {
  const system = `${MINEIRO_CONTEXT}
Gere de 3 a 5 especificações técnicas e artesanais do produto.
Escolha o melhor ícone entre: map-pin, milk, clock, flame, layers, utensils, mountain, hand, award, leaf.
Retorne EXCLUSIVAMENTE um JSON válido:
[
  { "label": "Origem", "value": "Serra da Canastra, MG", "icon": "mountain" },
  { "label": "Maturação", "value": "22 dias em tábua de cedro", "icon": "clock" },
  { "label": "Textura", "value": "Massa prensada à mão, casca amarelada", "icon": "hand" }
]`;
  const user = `Produto: ${params.productName}\nCategoria: ${params.category || "Artesanal Mineiro"}\nDescrição: ${params.description || ""}`;
  const raw = await callAI(system, user);
  try {
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    const validIcons = ["map-pin", "milk", "clock", "flame", "layers", "utensils", "mountain", "hand", "award", "leaf"];
    return (Array.isArray(parsed) ? parsed : []).map((d: any) => ({
      id: Math.random().toString(36).slice(2, 10),
      label: d.label || d.title || "Característica",
      value: d.value || "",
      icon: validIcons.includes(d.icon) ? d.icon : "mountain",
    }));
  } catch {
    return [
      { id: "1", label: "Origem", value: "Produtores rurais de Minas Gerais", icon: "map-pin" },
      { id: "2", label: "Produção", value: "100% Artesanal e familiar", icon: "hand" },
      { id: "3", label: "Conservação", value: "Armazenar em local fresco e arejado", icon: "leaf" },
    ];
  }
}

/**
 * Gera títulos e sugestão de harmonização
 */
export async function generateHarmonizationSection(params: {
  productName: string;
  description?: string;
  category?: string;
}): Promise<{ title: string; subtitle: string }> {
  const system = `${MINEIRO_CONTEXT}
Sua missão é sugerir um título e subtítulo inspiradores para a seção de harmonização gastronômica deste produto.
Retorne EXCLUSIVAMENTE um JSON:
{
  "title": "Harmoniza perfeitamente com",
  "subtitle": "Combine com cafés especiais da Mantiqueira, doces de leite cremosos e pão de queijo quentinho."
}`;
  const user = `Produto: ${params.productName}\nCategoria: ${params.category || "Artesanal Mineiro"}`;
  const raw = await callAI(system, user);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    return {
      title: parsed.title || "Harmoniza perfeitamente com",
      subtitle: parsed.subtitle || "Combine sabores da roça e eleve sua experiência gastronômica.",
    };
  } catch {
    return {
      title: "Harmoniza perfeitamente com",
      subtitle: "Combine sabores da roça e eleve sua experiência gastronômica.",
    };
  }
}

/**
 * Gera conteúdo rico completo para a página do produto (Frase, Detalhes e Harmonização)
 */
export async function generateProductPageContent(params: {
  productName: string;
  description?: string;
  category?: string;
}): Promise<{
  storyTitle: string;
  storyText: string;
  details: PCDetailItem[];
  harmonizationTitle: string;
  harmonizationSubtitle: string;
}> {
  const [story, details, harm] = await Promise.all([
    generateStorySection(params),
    generateDetailsSection(params),
    generateHarmonizationSection(params),
  ]);

  return {
    storyTitle: story.title,
    storyText: story.text,
    details,
    harmonizationTitle: harm.title,
    harmonizationSubtitle: harm.subtitle,
  };
}

/**
 * Gera de 5 a 8 tags otimizadas para busca e SEO
 */
export async function generateProductTags(params: {
  productName: string;
  category?: string;
  description?: string;
}): Promise<string> {
  const system = `${MINEIRO_CONTEXT}
Sua missão é gerar de 5 a 8 tags ou palavras-chave relevantes para busca e SEO deste produto no e-commerce, separadas por vírgula.
Exemplo de formato esperado: artesanal, queijo minas, canastra, maturado, legítimo, fazenda, tradição mineira
Retorne APENAS as palavras-chave separadas por vírgula, sem explicações adicionais, sem aspas.`;

  const user = `Produto: ${params.productName}\nCategoria: ${params.category || ""}\nDescrição: ${params.description || ""}`;
  const raw = await callAI(system, user);
  return raw.replace(/^["']|["']$/g, "").trim();
}

/**
 * Gera uma descrição curta (1 a 2 frases atraentes)
 */
export async function generateShortDescription(params: {
  productName: string;
  description?: string;
  category?: string;
}): Promise<string> {
  const system = `${MINEIRO_CONTEXT}
Gere uma descrição curta (máximo 2 linhas ou 140 caracteres) apetitosa e direta para o card do produto no catálogo.
Retorne apenas o texto da descrição curta, sem aspas.`;

  const user = `Produto: ${params.productName}\nCategoria: ${params.category || ""}\nDetalhes: ${params.description || ""}`;
  const raw = await callAI(system, user);
  return raw.replace(/^["']|["']$/g, "").trim();
}

/**
 * Gera títulos e descrições para SEO
 */
export async function generateSeoMetadata(params: {
  productName: string;
  category?: string;
  description?: string;
}): Promise<{ seoTitle: string; metaDescription: string }> {
  const system = `${MINEIRO_CONTEXT}
Gere meta-tags para Google Search:
- seoTitle: Título amigável para busca (máx 60 caracteres). Ex: "Queijo Canastra Artesanal Curado | Empório Minas"
- metaDescription: Descrição atraente com gatilhos de sabor e frete seguro (máx 155 caracteres).
Retorne EXCLUSIVAMENTE um JSON válido:
{
  "seoTitle": "Título SEO aqui",
  "metaDescription": "Descrição SEO aqui"
}`;

  const user = `Produto: ${params.productName}\nCategoria: ${params.category || ""}\nDescrição: ${params.description || ""}`;
  const raw = await callAI(system, user);
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    return {
      seoTitle: parsed.seoTitle || `${params.productName} | Empório Minas`,
      metaDescription: parsed.metaDescription || (params.description || "").slice(0, 155),
    };
  } catch {
    return {
      seoTitle: `${params.productName} | Empório Minas`,
      metaDescription: (params.description || "").slice(0, 155),
    };
  }
}


