import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: isAdmin } = await adminClient.rpc("has_role", {
      _user_id: user.id,
      _role: "admin",
    });
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action } = await req.json();

    // Load config
    const { data: config } = await adminClient
      .from("shipping_gateway_config")
      .select("*")
      .eq("id", "melhor_envio")
      .single();

    if (!config || !config.client_id || !config.client_secret) {
      return new Response(
        JSON.stringify({ success: false, error: "Client ID e Client Secret não configurados." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const baseUrl = config.environment === "production"
      ? "https://melhorenvio.com.br"
      : "https://sandbox.melhorenvio.com.br";

    if (action === "test") {
      // Try to get a token using client_credentials or validate existing token
      const tokenResult = await getOrRefreshToken(adminClient, config, baseUrl);
      if (tokenResult.success) {
        return new Response(
          JSON.stringify({ success: true, message: "Autenticação realizada com sucesso." }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } else {
        return new Response(
          JSON.stringify({ success: false, error: tokenResult.error }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("melhor-envio-auth error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

/**
 * Obtain or refresh access token for Melhor Envio.
 * Uses existing access_token if valid, otherwise tries refresh_token,
 * and falls back to client_credentials grant.
 */
async function getOrRefreshToken(
  adminClient: any,
  config: any,
  baseUrl: string
): Promise<{ success: boolean; access_token?: string; error?: string }> {
  // 1. If we have an access_token, test it
  if (config.access_token) {
    const testRes = await fetch(`${baseUrl}/api/v2/me`, {
      headers: {
        Authorization: `Bearer ${config.access_token}`,
        Accept: "application/json",
        "User-Agent": "EmporioQueijoMineiro contact@emporiqueijomineiro.com.br",
      },
    });
    if (testRes.ok) {
      return { success: true, access_token: config.access_token };
    }
  }

  // 2. If we have a refresh_token, try to refresh
  if (config.refresh_token) {
    const refreshRes = await fetch(`${baseUrl}/oauth/token`, {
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
      await saveTokens(adminClient, tokens);
      return { success: true, access_token: tokens.access_token };
    }
  }

  // 3. Fall back to client_credentials
  const tokenRes = await fetch(`${baseUrl}/oauth/token`, {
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
    const errText = await tokenRes.text();
    console.error("Token request failed:", tokenRes.status, errText);
    return { success: false, error: `Falha na autenticação (${tokenRes.status}). Verifique Client ID e Client Secret.` };
  }

  const tokens = await tokenRes.json();
  if (!tokens.access_token) {
    return { success: false, error: "Resposta inválida do Melhor Envio." };
  }

  await saveTokens(adminClient, tokens);
  return { success: true, access_token: tokens.access_token };
}

async function saveTokens(adminClient: any, tokens: any) {
  await adminClient
    .from("shipping_gateway_config")
    .update({
      access_token: tokens.access_token || "",
      refresh_token: tokens.refresh_token || "",
      is_configured: true,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "melhor_envio");
}
