import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

async function verifyMercadoPagoSignature(
  secret: string,
  req: Request,
  paymentId: string | number
): Promise<{ valid: boolean; reason?: string }> {
  const xSignature = req.headers.get("x-signature");
  const xRequestId = req.headers.get("x-request-id") || "";

  if (!xSignature) {
    return { valid: false, reason: "Missing x-signature header" };
  }

  // Parse ts and v1 from x-signature (format: "ts=1711234567,v1=abcdef...")
  const parts: Record<string, string> = {};
  for (const part of xSignature.split(",")) {
    const [key, ...rest] = part.trim().split("=");
    if (key && rest.length > 0) {
      parts[key.trim()] = rest.join("=").trim();
    }
  }

  const ts = parts["ts"];
  const v1 = parts["v1"];

  if (!ts || !v1) {
    return { valid: false, reason: "Invalid x-signature format: missing ts or v1" };
  }

  // URL query params
  const url = new URL(req.url);
  const dataId = (
    url.searchParams.get("data.id") ||
    url.searchParams.get("id") ||
    String(paymentId)
  ).toLowerCase();

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret.trim()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signatureBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      enc.encode(manifest)
    );
    const hashArray = Array.from(new Uint8Array(signatureBuffer));
    const calculatedHex = hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (calculatedHex.toLowerCase() !== v1.toLowerCase()) {
      return {
        valid: false,
        reason: `Hash mismatch. Calculated: ${calculatedHex}, received: ${v1}`,
      };
    }

    return { valid: true };
  } catch (err: any) {
    return { valid: false, reason: `Verification error: ${err.message}` };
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

    // Parse webhook body safely
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }
    console.log("Webhook received:", JSON.stringify(body));

    // MP sends different webhook formats
    const paymentId = body.data?.id || body.id;
    const type = body.type || body.topic;

    if (type !== "payment" || !paymentId) {
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get gateway config to fetch payment details and webhook secret
    const { data: config } = await adminClient
      .from("payment_gateway_config")
      .select("access_token, webhook_secret")
      .eq("id", "mercado_pago")
      .single();

    if (!config?.access_token) {
      console.error("No gateway config found");
      return new Response(JSON.stringify({ error: "No config" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate webhook signature if secret is configured
    if (config?.webhook_secret && config.webhook_secret.trim().length > 0) {
      const verification = await verifyMercadoPagoSignature(
        config.webhook_secret,
        req,
        paymentId
      );

      if (!verification.valid) {
        console.error(
          `[webhook] ⚠️ Security Alert: Webhook signature verification failed: ${verification.reason}`
        );
        return new Response(
          JSON.stringify({ error: "Unauthorized: Invalid webhook signature" }),
          {
            status: 401,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      console.log("[webhook] ✅ Signature verified successfully with secret.");
    } else {
      console.log("[webhook] ℹ️ Webhook secret not configured, proceeding without signature verification.");
    }

    // Fetch payment from MP
    const mpResponse = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      { headers: { Authorization: `Bearer ${config.access_token}` } }
    );
    const mpPayment = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error("MP fetch error:", JSON.stringify(mpPayment));
      return new Response(JSON.stringify({ error: "MP fetch failed" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("MP Payment status:", mpPayment.status, "external_ref:", mpPayment.external_reference);

    const orderId = Number(mpPayment.external_reference);
    if (!orderId) {
      console.log("No valid external_reference, skipping");
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Map status
    const statusMap: Record<string, string> = {
      approved: "paid",
      pending: "pending_payment",
      in_process: "pending_payment",
      rejected: "payment_failed",
      cancelled: "cancelled",
      refunded: "refunded",
      charged_back: "refunded",
    };
    const orderStatus = statusMap[mpPayment.status] || "pending_payment";

    // Never downgrade from terminal positive statuses
    const protectedStatuses = ["paid", "shipped", "delivered"];
    const { data: currentOrder } = await adminClient
      .from("orders")
      .select("status, user_id, total, referral_code, order_number, coupon_id, uai_coins_used")
      .eq("id", orderId)
      .single();

    // Buscar e-mail do cliente para notificações
    let userEmail = "";
    let userName = "";
    if (currentOrder?.user_id) {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("email, full_name")
        .eq("id", currentOrder.user_id)
        .maybeSingle();
      userEmail = (profile as any)?.email || "";
      userName  = (profile as any)?.full_name || "";
    }

    if (currentOrder && protectedStatuses.includes(currentOrder.status) && orderStatus !== "refunded") {
      console.log(`Order ${orderId} already ${currentOrder.status}, skipping downgrade to ${orderStatus}`);
    } else {
      // Update order
      await adminClient
        .from("orders")
        .update({
          status: orderStatus,
          payment_method: mpPayment.payment_method_id || mpPayment.payment_type_id || "",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);

      // ── Baixa de Estoque: deduz produtos quando pagamento é aprovado ──
      if (orderStatus === "paid") {
        try {
          const { data: stockResult, error: stockError } = await adminClient
            .rpc("decrement_stock_for_order", { p_order_id: orderId });

          if (stockError) {
            console.error(`[webhook] Stock deduction failed for order ${orderId}:`, stockError.message);
          } else {
            console.log(`[webhook] Stock deduction for order ${orderId}:`, JSON.stringify(stockResult));
          }
        } catch (stockErr) {
          // Nunca crashar o webhook por erro de estoque; MP não deve tentar novamente
          console.error(`[webhook] Unexpected stock error for order ${orderId}:`, stockErr);
        }

        // ── ISS-09: Incremento de uso de cupom ──
        if (currentOrder?.coupon_id) {
          try {
            await adminClient.rpc("increment_coupon_uses", { p_coupon_id: currentOrder.coupon_id });
            console.log(`[webhook] Incremented uses for coupon ${currentOrder.coupon_id}`);
          } catch (couponErr) {
            console.error(`[webhook] Failed to increment coupon uses:`, couponErr);
          }
        }

        // ── ISS-07: Débito de Uai Coins resgatadas ──
        if (currentOrder?.uai_coins_used && Number(currentOrder.uai_coins_used) > 0 && currentOrder.user_id) {
          try {
            await adminClient.rpc("redeem_uai_coins", {
              p_user_id: currentOrder.user_id,
              p_order_id: orderId,
              p_amount: Number(currentOrder.uai_coins_used),
              p_description: `Resgate de moedas no pedido #${currentOrder.order_number || orderId}`,
            });
            console.log(`[webhook] Redeemed ${currentOrder.uai_coins_used} coins for user ${currentOrder.user_id}`);
          } catch (redeemErr) {
            console.error(`[webhook] Failed to redeem Uai Coins:`, redeemErr);
          }
        }
      }

      // ── Uai Coin: credit on approved payment ──
      if (orderStatus === "paid" && currentOrder) {
        await creditUaiCoins(adminClient, currentOrder, orderId);
      }

      // ── E-mail Transacional ───────────────────────────────────────────
      if (userEmail && (orderStatus === "paid" || orderStatus === "payment_failed")) {
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const templateType = orderStatus === "paid" ? "payment_approved" : "payment_failed";
        const emailVars = {
          nome: userName,
          pedido_id: String((currentOrder as any)?.order_number || orderId),
          total: Number((currentOrder as any)?.total || 0).toFixed(2).replace(".", ","),
        };

        // Fire-and-forget: não bloqueia nem derruba o webhook
        fetch(
          `${supabaseUrl}/functions/v1/send-email`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${serviceKey}`,
            },
            body: JSON.stringify({ templateType, to: userEmail, data: emailVars }),
          }
        ).then(r => console.log(`[webhook] Email ${templateType} → ${userEmail}: ${r.status}`))
         .catch(e => console.error("[webhook] Email send error:", e?.message));
      }
    }

    // Update or create transaction
    const { data: existingTx } = await adminClient
      .from("payment_transactions")
      .select("id")
      .eq("external_id", String(paymentId))
      .maybeSingle();

    if (existingTx) {
      await adminClient
        .from("payment_transactions")
        .update({
          status: mpPayment.status,
          raw_response: mpPayment,
          updated_at: new Date().toISOString(),
        })
        .eq("external_id", String(paymentId));
    } else {
      await adminClient.from("payment_transactions").insert({
        order_id: orderId,
        external_id: String(paymentId),
        gateway: "mercado_pago",
        method: mpPayment.payment_method_id || mpPayment.payment_type_id || "",
        status: mpPayment.status,
        amount: Number(mpPayment.transaction_amount || 0),
        raw_response: mpPayment,
      });
    }

    console.log(`Order ${orderId} updated to ${orderStatus}`);

    return new Response(JSON.stringify({ received: true, order_status: orderStatus }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 200, // Always 200 to MP so it doesn't retry indefinitely
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// ── Helper: Credit Uai Coins on purchase ──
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
        // Check if already credited for this order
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
        // Check if already credited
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

          // Incrementa contador de usos do código de indicação (integer, seguro)
          await adminClient
            .rpc("increment_referral_uses_by_code", { p_code: order.referral_code })
            .catch((e: Error) =>
              console.error("[webhook] Could not increment referral uses:", e?.message)
            );

          console.log(`Credited ${refCoins} referral coins to ${referrer.user_id} for order ${orderId}`);
        }
      }
    }
  } catch (err) {
    console.error("Uai Coin credit error:", err);
  }
}
