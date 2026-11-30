import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { postal_code, products } = await req.json();

    if (!postal_code || !products || !Array.isArray(products) || products.length === 0) {
      return new Response(
        JSON.stringify({ error: "postal_code and products[] are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const cleanCep = postal_code.replace(/\D/g, "");

    const adminClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Load config, methods, and rules in parallel
    const [configRes, methodsRes, rulesRes] = await Promise.all([
      adminClient.from("shipping_gateway_config").select("*").eq("id", "melhor_envio").single(),
      adminClient.from("shipping_methods").select("*").eq("is_enabled", true).order("sort_order"),
      adminClient.from("shipping_rules").select("*").eq("is_enabled", true).order("sort_order"),
    ]);

    const config = configRes.data;
    const enabledMethods = methodsRes.data || [];
    const rules = (rulesRes.data || []) as Array<{ id: string; rule_type: string; config: Record<string, any> }>;

    if (!config || !config.client_id || !config.client_secret || !config.origin_zip_code) {
      return new Response(
        JSON.stringify({ error: "Melhor Envio não configurado", quotes: [] }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Auto-authenticate: get or refresh access token
    const baseUrlAuth = config.environment === "production"
      ? "https://melhorenvio.com.br"
      : "https://sandbox.melhorenvio.com.br";
    
    let accessToken = config.access_token;
    
    // Test existing token
    let tokenValid = false;
    if (accessToken) {
      const testRes = await fetch(`${baseUrlAuth}/api/v2/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
          "User-Agent": "EmporioQueijoMineiro contact@emporiqueijomineiro.com.br",
        },
      });
      tokenValid = testRes.ok;
    }

    if (!tokenValid) {
      // Try refresh token first
      let newToken = null;
      if (config.refresh_token) {
        const refreshRes = await fetch(`${baseUrlAuth}/oauth/token`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            grant_type: "refresh_token",
            client_id: config.client_id,
            client_secret: config.client_secret,
            refresh_token: config.refresh_token,
          }),
        });
        if (refreshRes.ok) {
          const tokens = await refreshRes.json();
          newToken = tokens.access_token;
          await adminClient.from("shipping_gateway_config").update({
            access_token: tokens.access_token || "",
            refresh_token: tokens.refresh_token || "",
            updated_at: new Date().toISOString(),
          }).eq("id", "melhor_envio");
        }
      }

      // Fall back to client_credentials
      if (!newToken) {
        const tokenRes = await fetch(`${baseUrlAuth}/oauth/token`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            grant_type: "client_credentials",
            client_id: config.client_id,
            client_secret: config.client_secret,
            scope: "shipping-calculate shipping-cancel shipping-checkout shipping-companies shipping-generate shipping-preview shipping-print shipping-share shipping-tracking ecommerce-shipping",
          }),
        });
        if (!tokenRes.ok) {
          console.error("ME token error:", tokenRes.status, await tokenRes.text());
          return new Response(
            JSON.stringify({ error: "Falha na autenticação com Melhor Envio", quotes: [] }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        const tokens = await tokenRes.json();
        newToken = tokens.access_token;
        await adminClient.from("shipping_gateway_config").update({
          access_token: tokens.access_token || "",
          refresh_token: tokens.refresh_token || "",
          is_configured: true,
          updated_at: new Date().toISOString(),
        }).eq("id", "melhor_envio");
      }

      accessToken = newToken;
    }

    // Check blocked regions
    const blockRule = rules.find(r => r.rule_type === "block_region");
    if (blockRule) {
      const blockedStates = blockRule.config.blocked_states || [];
      const blockedCepRanges = blockRule.config.blocked_cep_ranges || [];
      
      // Check CEP ranges
      for (const range of blockedCepRanges) {
        const [start, end] = String(range).split("-").map(s => parseInt(s.replace(/\D/g, "")));
        const cepNum = parseInt(cleanCep);
        if (start && end && cepNum >= start && cepNum <= end) {
          return new Response(
            JSON.stringify({ error: "blocked", message: "Envio não disponível para sua região.", quotes: [] }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }

      // State blocking will be checked after CEP lookup if needed
      // For now, we check based on CEP prefix mapping
      const cepToState: Record<string, string[]> = {
        "AC": ["69900"],
        "AM": ["69000", "69100", "69200", "69300", "69400", "69500", "69600", "69700", "69800"],
        "RR": ["69300", "69301"],
        "AP": ["68900"],
      };
      
      if (blockedStates.length > 0) {
        // Simple CEP-to-state prefix check for common states
        const stateFromCep = getStateFromCep(cleanCep);
        if (stateFromCep && blockedStates.includes(stateFromCep)) {
          return new Response(
            JSON.stringify({ error: "blocked", message: "Envio não disponível para sua região.", quotes: [] }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
    }

    const melhorEnvioMethods = enabledMethods.filter((m: any) => m.gateway === "melhor_envio");
    const manualMethods = enabledMethods.filter((m: any) => m.gateway === "manual");

    // Calculate totals
    let totalWeight = 0;
    let maxLength = 0;
    let maxWidth = 0;
    let totalHeight = 0;
    let totalValue = 0;
    let hasMissingDimensions = false;

    for (const p of products) {
      const qty = p.quantity || 1;
      const rawWeightStr = String(p.weight || "").toLowerCase();
      const isLiquid = rawWeightStr.includes("ml") || rawWeightStr.includes("l") || p.category_id === "cachacas";
      
      let parsedWeight = parseFloat(rawWeightStr.replace(/[^0-9.]/g, "")) || 0;
      if (rawWeightStr.includes("kg") || (rawWeightStr.includes("l") && !rawWeightStr.includes("ml"))) {
        parsedWeight = parsedWeight * 1000;
      }
      if (isLiquid && parsedWeight > 0) {
        const bottleTare = parsedWeight <= 375 ? 350 : parsedWeight <= 500 ? 450 : parsedWeight <= 750 ? 550 : 600;
        parsedWeight += bottleTare;
      }
      
      const weight = parsedWeight || (isLiquid ? 1300 : 300);
      const defaultLength = isLiquid ? 31 : 16;
      const defaultWidth = isLiquid ? 10 : 11;
      const defaultHeight = isLiquid ? 10 : 5;

      const length = parseFloat(p.length_cm) || defaultLength;
      const width = parseFloat(p.width_cm) || defaultWidth;
      const height = parseFloat(p.height_cm) || defaultHeight;
      const price = parseFloat(p.price) || 0;

      if (!p.weight || !p.length_cm || !p.width_cm || !p.height_cm) {
        hasMissingDimensions = true;
      }

      totalWeight += weight * qty;
      maxLength = Math.max(maxLength, length);
      maxWidth = Math.max(maxWidth, width);
      totalHeight += height * qty;
      totalValue += price * qty;
    }

    // Clamp to Melhor Envio minimums
    totalWeight = Math.max(totalWeight / 1000, 0.3);
    maxLength = Math.max(maxLength, 16);
    maxWidth = Math.max(maxWidth, 11);
    totalHeight = Math.max(totalHeight, 2);

    // Get handling days rule
    const handlingRule = rules.find(r => r.rule_type === "handling_time");
    const extraDays = handlingRule ? (handlingRule.config.extra_days || 0) : 0;

    const quotes: Array<{
      id: string;
      name: string;
      description: string;
      price: number;
      delivery_days: number;
      type: "melhor_envio" | "manual";
      carrier?: string;
      service_code?: string;
    }> = [];

    // Call Melhor Envio API
    if (melhorEnvioMethods.length > 0) {
      const baseUrl = config.environment === "production"
        ? "https://melhorenvio.com.br"
        : "https://sandbox.melhorenvio.com.br";

      const meResponse = await fetch(`${baseUrl}/api/v2/me/shipment/calculate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${accessToken}`,
          "Accept": "application/json",
          "User-Agent": "EmporioQueijoMineiro contact@emporiqueijomineiro.com.br",
        },
        body: JSON.stringify({
          from: { postal_code: config.origin_zip_code.replace(/\D/g, "") },
          to: { postal_code: cleanCep },
          package: { height: totalHeight, width: maxWidth, length: maxLength, weight: totalWeight },
          options: { insurance_value: totalValue, receipt: false, own_hand: false },
        }),
      });

      if (meResponse.ok) {
        const meData = await meResponse.json();

        for (const svc of meData) {
          if (svc.error) continue;

          let methodId = "";
          const svcName = (svc.name || "").toLowerCase();
          if (svcName.includes("pac")) methodId = "pac";
          else if (svcName.includes("sedex")) methodId = "sedex";
          else if (svcName.includes("jadlog") || (svc.company?.name || "").toLowerCase().includes("jadlog")) methodId = "jadlog";

          const enabledMethod = melhorEnvioMethods.find((m: any) => m.id === methodId);
          if (!enabledMethod) continue;

          const deliveryDays = (svc.delivery_time || svc.delivery_range?.max || 0) + extraDays;
          const minDays = (svc.delivery_range?.min || svc.delivery_time || 0) + extraDays;

          quotes.push({
            id: methodId,
            name: (enabledMethod as any).title || svc.name,
            description: `${minDays}-${deliveryDays} dias úteis`,
            price: parseFloat(svc.custom_price || svc.price) || 0,
            delivery_days: deliveryDays,
            type: "melhor_envio",
            carrier: svc.company?.name || "",
            service_code: String(svc.id || ""),
          });
        }
      } else {
        console.error("Melhor Envio API error:", meResponse.status, await meResponse.text());
      }
    }

    // Check free shipping rules
    const freeAboveRule = rules.find(r => r.rule_type === "free_shipping_threshold");
    const freeCepRule = rules.find(r => r.rule_type === "free_shipping_cep");
    const fixedRegionRule = rules.find(r => r.rule_type === "fixed_by_region");

    let qualifiesFreeShipping = false;

    if (freeAboveRule && totalValue >= (freeAboveRule.config.min_value || 150)) {
      qualifiesFreeShipping = true;
    }

    if (freeCepRule) {
      const cepNum = parseInt(cleanCep);
      for (const range of (freeCepRule.config.cep_ranges || [])) {
        const [start, end] = String(range).split("-").map(s => parseInt(s.replace(/\D/g, "")));
        if (start && end && cepNum >= start && cepNum <= end) {
          qualifiesFreeShipping = true;
          break;
        }
      }
    }

    // Add manual methods
    for (const m of manualMethods) {
      if ((m as any).id === "frete_gratis") {
        if (qualifiesFreeShipping) {
          quotes.push({
            id: (m as any).id,
            name: (m as any).title,
            description: (m as any).description,
            price: 0,
            delivery_days: 0,
            type: "manual",
          });
        }
      } else if ((m as any).id === "retirada") {
        quotes.push({
          id: (m as any).id,
          name: (m as any).title,
          description: (m as any).description,
          price: 0,
          delivery_days: 0,
          type: "manual",
        });
      } else if ((m as any).id === "frete_fixo") {
        // Check fixed region rule
        let fixedPrice = 15.90;
        if (fixedRegionRule) {
          const stateFromCep = getStateFromCep(cleanCep);
          const regions = fixedRegionRule.config.regions || {};
          if (stateFromCep && regions[stateFromCep] !== undefined) {
            fixedPrice = parseFloat(regions[stateFromCep]) || fixedPrice;
          }
        }
        quotes.push({
          id: (m as any).id,
          name: (m as any).title,
          description: (m as any).description,
          price: fixedPrice,
          delivery_days: 10 + extraDays,
          type: "manual",
        });
      }
    }

    quotes.sort((a, b) => a.price - b.price);

    return new Response(
      JSON.stringify({ quotes, has_missing_dimensions: hasMissingDimensions }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Shipping quote error:", err);
    return new Response(
      JSON.stringify({ error: "Erro ao calcular frete", quotes: [] }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/** Map CEP prefix to Brazilian state */
function getStateFromCep(cep: string): string | null {
  const n = parseInt(cep.substring(0, 5));
  if (n >= 1000 && n <= 19999) return "SP";
  if (n >= 20000 && n <= 28999) return "RJ";
  if (n >= 29000 && n <= 29999) return "ES";
  if (n >= 30000 && n <= 39999) return "MG";
  if (n >= 40000 && n <= 48999) return "BA";
  if (n >= 49000 && n <= 49999) return "SE";
  if (n >= 50000 && n <= 56999) return "PE";
  if (n >= 57000 && n <= 57999) return "AL";
  if (n >= 58000 && n <= 58999) return "PB";
  if (n >= 59000 && n <= 59999) return "RN";
  if (n >= 60000 && n <= 63999) return "CE";
  if (n >= 64000 && n <= 64999) return "PI";
  if (n >= 65000 && n <= 65999) return "MA";
  if (n >= 66000 && n <= 68899) return "PA";
  if (n >= 68900 && n <= 68999) return "AP";
  if (n >= 69000 && n <= 69299) return "AM";
  if (n >= 69300 && n <= 69399) return "RR";
  if (n >= 69400 && n <= 69899) return "AM";
  if (n >= 69900 && n <= 69999) return "AC";
  if (n >= 70000 && n <= 72799) return "DF";
  if (n >= 72800 && n <= 72999) return "GO";
  if (n >= 73000 && n <= 73699) return "GO";
  if (n >= 73700 && n <= 76799) return "GO";
  if (n >= 74000 && n <= 76799) return "GO";
  if (n >= 76800 && n <= 76999) return "RO";
  if (n >= 77000 && n <= 77999) return "TO";
  if (n >= 78000 && n <= 78899) return "MT";
  if (n >= 78900 && n <= 78999) return "MT";
  if (n >= 79000 && n <= 79999) return "MS";
  if (n >= 80000 && n <= 87999) return "PR";
  if (n >= 88000 && n <= 89999) return "SC";
  if (n >= 90000 && n <= 99999) return "RS";
  return null;
}
