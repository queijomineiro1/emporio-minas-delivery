import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Helper: Credit Uai Coins on purchase
async function creditUaiCoins(
  adminClient: any,
  order: { user_id: string | null; total: number; referral_code: string | null },
  orderId: number
) {
  try {
    const { data: uaiConfig } = await adminClient
      .from("uai_coin_config")
      .select("is_active, earn_rules")
      .limit(1)
      .single();

    if (!uaiConfig?.is_active) return;

    const rules = uaiConfig.earn_rules as any;

    // 1. Purchase coins
    if (rules?.purchase?.enabled && order.user_id) {
      const coinsPerReal = rules.purchase.coins_per_real || 1;
      const coins = Math.floor(Number(order.total) * coinsPerReal);
      if (coins > 0) {
        const { data: existing } = await adminClient
          .from("uai_coin_transactions")
          .select("id")
          .eq("order_id", orderId)
          .eq("user_id", order.user_id)
          .eq("type", "earn")
          .maybeSingle();

        if (!existing) {
          await adminClient.from("uai_coin_transactions").insert({
            user_id: order.user_id,
            order_id: orderId,
            amount: coins,
            type: "earn",
            description: `Compra #${orderId}`,
          });
          console.log(`Credited ${coins} Uai Coins to ${order.user_id} for order ${orderId}`);
        }
      }
    }

    // 2. Referral coins
    if (rules?.referral?.enabled && order.referral_code) {
      const { data: referrer } = await adminClient
        .from("referral_codes")
        .select("user_id")
        .eq("code", order.referral_code)
        .maybeSingle();

      if (referrer && referrer.user_id !== order.user_id) {
        const refCoins = rules.referral.coins || 50;
        const { data: existingRef } = await adminClient
          .from("uai_coin_transactions")
          .select("id")
          .eq("order_id", orderId)
          .eq("user_id", referrer.user_id)
          .eq("type", "earn")
          .maybeSingle();

        if (!existingRef) {
          await adminClient.from("uai_coin_transactions").insert({
            user_id: referrer.user_id,
            order_id: orderId,
            amount: refCoins,
            type: "earn",
            description: `Indicação - Pedido #${orderId}`,
          });

          await adminClient
            .rpc("increment_referral_uses_by_code", { p_code: order.referral_code })
            .catch((e: Error) =>
              console.error("[check-payment] Could not increment referral uses:", e?.message)
            );

          console.log(`Credited ${refCoins} referral coins to ${referrer.user_id} for order ${orderId}`);
        }
      }
    }
  } catch (err) {
    console.error("Uai Coin credit error:", err);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceKey);

    const body = await req.json().catch(() => ({}));
    const { order_id, payment_id } = body;

    if (!order_id) {
      return new Response(
        JSON.stringify({ error: "order_id é obrigatório" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 1. Verificar se o pedido já está pago no banco
    const { data: order, error: orderError } = await adminClient
      .from("orders")
      .select("id, status, order_number, user_id, total, referral_code, coupon_id, uai_coins_used")
      .eq("id", order_id)
      .maybeSingle();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: "Pedido não encontrado" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (order.status === "paid") {
      return new Response(
        JSON.stringify({
          success: true,
          status: "approved",
          order_status: "paid",
          order_number: order.order_number,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Obter payment_id (do body ou da tabela payment_transactions)
    let mpPaymentId = payment_id;
    if (!mpPaymentId) {
      const { data: tx } = await adminClient
        .from("payment_transactions")
        .select("external_id, status")
        .eq("order_id", order_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (tx?.status === "approved") {
        return new Response(
          JSON.stringify({
            success: true,
            status: "approved",
            order_status: "paid",
            order_number: order.order_number,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      mpPaymentId = tx?.external_id;
    }

    if (!mpPaymentId) {
      return new Response(
        JSON.stringify({
          success: true,
          status: "pending",
          order_status: order.status,
          message: "Nenhuma transação do Mercado Pago vinculada ainda.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Buscar credenciais do Mercado Pago
    const { data: config } = await adminClient
      .from("payment_gateway_config")
      .select("access_token")
      .eq("id", "mercado_pago")
      .maybeSingle();

    if (!config?.access_token) {
      return new Response(
        JSON.stringify({ error: "Gateway Mercado Pago não configurado" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Consultar status em tempo real na API do Mercado Pago
    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${mpPaymentId}`,
      { headers: { Authorization: `Bearer ${config.access_token}` } }
    );

    if (!mpRes.ok) {
      const errorText = await mpRes.text();
      console.error("[check-payment] MP error:", errorText);
      return new Response(
        JSON.stringify({
          success: true,
          status: "pending",
          order_status: order.status,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mpPayment = await mpRes.json();
    console.log(`[check-payment] MP Payment ${mpPaymentId} status: ${mpPayment.status}`);

    const isApproved = mpPayment.status === "approved";

    if (isApproved) {
      // 5. Atualizar pedido para pago
      await adminClient
        .from("orders")
        .update({
          status: "paid",
          payment_method: mpPayment.payment_method_id || "pix",
          updated_at: new Date().toISOString(),
        })
        .eq("id", order_id);

      // Atualizar transação
      await adminClient
        .from("payment_transactions")
        .update({
          status: "approved",
          raw_response: mpPayment,
          updated_at: new Date().toISOString(),
        })
        .eq("external_id", String(mpPaymentId));

      // Deduzir estoque
      try {
        await adminClient.rpc("decrement_stock_for_order", { p_order_id: order_id });
      } catch (e: any) {
        console.error("[check-payment] Stock error:", e?.message);
      }

      // Cupom
      if (order.coupon_id) {
        try {
          await adminClient.rpc("increment_coupon_uses", { p_coupon_id: order.coupon_id });
        } catch (e: any) {
          console.error("[check-payment] Coupon error:", e?.message);
        }
      }

      // Uai coins debit
      if (order.uai_coins_used && Number(order.uai_coins_used) > 0 && order.user_id) {
        try {
          await adminClient.rpc("redeem_uai_coins", {
            p_user_id: order.user_id,
            p_order_id: order_id,
            p_amount: Number(order.uai_coins_used),
            p_description: `Resgate de moedas no pedido #${order.order_number || order_id}`,
          });
        } catch (e: any) {
          console.error("[check-payment] Uai coins redeem error:", e?.message);
        }
      }

      // Uai coins earn
      await creditUaiCoins(adminClient, order, order_id);

      // Enviar e-mail de confirmação
      if (order.user_id) {
        try {
          const { data: profile } = await adminClient
            .from("profiles")
            .select("email, full_name")
            .eq("id", order.user_id)
            .maybeSingle();

          if (profile?.email) {
            fetch(`${supabaseUrl}/functions/v1/send-email`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${serviceKey}`,
              },
              body: JSON.stringify({
                templateType: "payment_approved",
                to: profile.email,
                data: {
                  nome: profile.full_name || "",
                  pedido_id: String(order.order_number || order_id),
                  total: Number(order.total || 0).toFixed(2).replace(".", ","),
                },
              }),
            }).catch((e: any) => console.error("[check-payment] Email send error:", e?.message));
          }
        } catch (err: any) {
          console.error("[check-payment] Profile lookup error:", err?.message);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          status: "approved",
          order_status: "paid",
          order_number: order.order_number,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: mpPayment.status,
        order_status: order.status,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[check-payment] error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
