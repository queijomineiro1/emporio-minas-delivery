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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify user via JWT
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
    const userId = user.id;

    // Parse body
    const body = await req.json();
    const { order_id, payment_method, card_token, installments, payer_email, payer_name, payer_cpf, payment_method_id, issuer_id } = body;

    if (!order_id || !payment_method) {
      return new Response(
        JSON.stringify({ error: "order_id e payment_method são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Service-role client — bypasses RLS for all reads/writes below
    const adminClient = createClient(supabaseUrl, serviceKey);

    // ── 1. Buscar gateway config ──────────────────────────────────────
    const { data: config, error: configError } = await adminClient
      .from("payment_gateway_config")
      .select("*")
      .eq("id", "mercado_pago")
      .single();

    if (configError || !config?.access_token) {
      return new Response(
        JSON.stringify({ error: "Gateway de pagamento não configurado" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── 2. Buscar pedido (garante que pertence ao usuário logado) ──────
    const { data: order, error: orderError } = await adminClient
      .from("orders")
      .select("id, order_number, user_id, status, delivery_fee, coupon_id, total, uai_coins_used")
      .eq("id", order_id)
      .eq("user_id", userId)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: "Pedido não encontrado" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Não reprocessar pedidos já pagos ou em status final
    const terminalStatuses = ["paid", "shipped", "delivered", "cancelled", "refunded"];
    if (terminalStatuses.includes(order.status)) {
      return new Response(
        JSON.stringify({ error: `Pedido já está com status '${order.status}'` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── 3. RECALCULAR TOTAL SERVER-SIDE ──────────────────────────────
    // Busca itens do pedido + preço vigente dos produtos no banco (considera sale_price)
    const { data: orderItems, error: itemsError } = await adminClient
      .from("order_items")
      .select("quantity, product_id, unit_price, products(price, sale_price)")
      .eq("order_id", order_id);

    if (itemsError || !orderItems || orderItems.length === 0) {
      return new Response(
        JSON.stringify({ error: "Itens do pedido não encontrados" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Subtotal recalculado com preços vigentes no banco (considerando preço promocional quando ativo)
    let serverSubtotal = 0;
    for (const item of orderItems) {
      const prod = item.products as any;
      const effectivePrice = prod?.sale_price != null && Number(prod.sale_price) > 0
        ? Number(prod.sale_price)
        : Number(prod?.price ?? item.unit_price ?? 0);

      if (effectivePrice <= 0) {
        return new Response(
          JSON.stringify({ error: `Produto ID ${item.product_id} com preço inválido no catálogo` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      serverSubtotal += effectivePrice * item.quantity;
    }

    // Desconto do cupom buscado no banco (nunca do cliente)
    let serverDiscount = 0;
    if (order.coupon_id) {
      const { data: coupon } = await adminClient
        .from("coupons")
        .select("type, value, is_active, expires_at, max_uses, used_count")
        .eq("id", order.coupon_id)
        .single();

      if (coupon && coupon.is_active) {
        const expired = coupon.expires_at ? new Date(coupon.expires_at) < new Date() : false;
        const maxedOut = coupon.max_uses !== null && coupon.used_count >= coupon.max_uses;

        if (!expired && !maxedOut) {
          if (coupon.type === "percentage") {
            serverDiscount = serverSubtotal * (Number(coupon.value) / 100);
          } else {
            serverDiscount = Number(coupon.value);
          }
          serverDiscount = Math.min(serverDiscount, serverSubtotal);
        }
      }
    }

    // Desconto de Uai Coins recalculado e validado no servidor
    let serverCoinsDiscount = 0;
    if (order.uai_coins_used && Number(order.uai_coins_used) > 0 && order.user_id) {
      const { data: txs } = await adminClient
        .from("uai_coin_transactions")
        .select("amount")
        .eq("user_id", order.user_id);
      const userBalance = (txs || []).reduce((sum: number, t: any) => sum + Number(t.amount), 0);

      const { data: coinCfg } = await adminClient
        .from("uai_coin_config")
        .select("is_active, conversion_rate, min_redemption")
        .limit(1)
        .single();

      if (coinCfg?.is_active && userBalance >= (coinCfg.min_redemption || 0)) {
        const coinsToRedeem = Math.min(Number(order.uai_coins_used), userBalance);
        const rate = Number(coinCfg.conversion_rate) || 0.5;
        serverCoinsDiscount = coinsToRedeem * rate;
        serverCoinsDiscount = Math.min(serverCoinsDiscount, Math.max(serverSubtotal - serverDiscount, 0));
      }
    }

    // Frete buscado do banco (já está em delivery_fee salvo pelo checkout real)
    const serverDeliveryFee = Number(order.delivery_fee ?? 0);

    // Total calculado no servidor
    const serverTotal = Math.max(serverSubtotal - serverDiscount - serverCoinsDiscount + serverDeliveryFee, 0);

    // ── 4. VALIDAR DIVERGÊNCIA ────────────────────────────────────────
    const storedTotal = Number(order.total);
    const divergence = Math.abs(serverTotal - storedTotal);

    console.log(
      `[price-check] order=${order_id} | ` +
      `server=${serverTotal.toFixed(2)} | stored=${storedTotal.toFixed(2)} | diff=${divergence.toFixed(2)}`
    );

    // Tolerância de R$ 0,01 para arredondamento de ponto flutuante
    if (divergence > 0.01) {
      // Corrige o total no banco com o valor calculado pelo servidor
      await adminClient
        .from("orders")
        .update({
          total: serverTotal,
          subtotal: serverSubtotal,
          discount: serverDiscount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order_id);

      console.warn(
        `[price-check] TAMPERING DETECTED on order ${order_id}. ` +
        `Client sent R$${storedTotal.toFixed(2)}, server calculated R$${serverTotal.toFixed(2)}.`
      );

      return new Response(
        JSON.stringify({
          error: "Divergência de valor detectada. O pedido foi recalculado. Por favor, confirme novamente.",
          server_total: serverTotal,
          success: false,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Valor validado — usar o valor calculado no servidor
    const chargeAmount = serverTotal;

    if (chargeAmount <= 0) {
      return new Response(
        JSON.stringify({ error: "Valor do pedido inválido" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mpBaseUrl = "https://api.mercadopago.com";
    const notificationUrl = `${supabaseUrl}/functions/v1/mercadopago-webhook`;

    // ── 5. Montar payload do Mercado Pago ─────────────────────────────
    let mpBody: Record<string, unknown>;

    if (payment_method === "pix") {
      const nameParts = (payer_name || "").trim().split(/\s+/);
      const firstName = nameParts[0] || "Cliente";
      const lastName = nameParts.slice(1).join(" ") || "Minas";
      const cleanCpf = (payer_cpf || "").replace(/\D/g, "");

      const payerObj: Record<string, unknown> = {
        email: payer_email || "cliente@emporiominas.com",
        first_name: firstName,
        last_name: lastName,
      };

      if (cleanCpf.length === 11) {
        payerObj.identification = {
          type: "CPF",
          number: cleanCpf,
        };
      }

      mpBody = {
        transaction_amount: Number(chargeAmount.toFixed(2)),
        payment_method_id: "pix",
        payer: payerObj,
        description: `Pedido #${order.order_number} - Empório Minas 300`,
        external_reference: String(order.id),
        notification_url: notificationUrl,
      };
    } else if (payment_method === "credit_card") {
      if (!card_token) {
        return new Response(
          JSON.stringify({ error: "Token do cartão é obrigatório" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      mpBody = {
        transaction_amount: chargeAmount,
        token: card_token,
        installments: installments || 1,
        payment_method_id: payment_method_id || "visa",
        issuer_id: issuer_id || undefined,
        payer: {
          email: payer_email || "",
        },
        description: `Pedido #${order.order_number} - Empório Minas 300`,
        external_reference: String(order.id),
        notification_url: notificationUrl,
      };
    } else {
      return new Response(
        JSON.stringify({ error: "Método de pagamento não suportado" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── 6. Criar pagamento no Mercado Pago ────────────────────────────
    const mpResponse = await fetch(`${mpBaseUrl}/v1/payments`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.access_token}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `order-${order.id}-${Date.now()}`,
      },
      body: JSON.stringify(mpBody),
    });

    const mpData = await mpResponse.json();

    if (!mpResponse.ok) {
      console.error("MP Error:", JSON.stringify(mpData));

      const rawMsg = mpData.message || mpData.cause?.[0]?.description || "";
      const rawCode = mpData.cause?.[0]?.code;
      let userFriendlyError = "Erro ao processar pagamento com o Mercado Pago";

      if (
        rawMsg.toLowerCase().includes("collector user without key enabled") ||
        rawMsg.toLowerCase().includes("key enabled for qr") ||
        rawCode === 13253
      ) {
        userFriendlyError = "A conta Mercado Pago do vendedor ainda não possui uma Chave Pix cadastrada. Para receber via Pix, cadastre uma Chave Pix no app ou site do Mercado Pago.";
      } else if (rawMsg.toLowerCase().includes("invalid_token") || mpResponse.status === 401) {
        userFriendlyError = "Credenciais do Mercado Pago inválidas ou expiradas. Atualize no painel admin.";
      } else if (rawMsg.toLowerCase().includes("unauthorized") || mpResponse.status === 403) {
        userFriendlyError = "Acesso não autorizado pelo Mercado Pago. Verifique as credenciais no painel admin.";
      } else if (rawMsg.toLowerCase().includes("payer.identification")) {
        userFriendlyError = "CPF do comprador inválido ou não informado.";
      } else if (rawMsg) {
        userFriendlyError = rawMsg;
      }

      return new Response(
        JSON.stringify({
          success: false,
          error: userFriendlyError,
          details: rawMsg || "Erro desconhecido",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── 7. Atualizar status do pedido e salvar transação ──────────────
    const statusMap: Record<string, string> = {
      approved: "paid",
      pending: "pending_payment",
      in_process: "pending_payment",
      rejected: "payment_failed",
    };
    const orderStatus = statusMap[mpData.status] || "pending_payment";

    await adminClient
      .from("orders")
      .update({ status: orderStatus, updated_at: new Date().toISOString() })
      .eq("id", order.id);

    const transactionData: Record<string, unknown> = {
      order_id: order.id,
      external_id: String(mpData.id),
      gateway: "mercado_pago",
      method: payment_method,
      status: mpData.status,
      amount: chargeAmount,
      raw_response: mpData,
    };

    if (payment_method === "pix" && mpData.point_of_interaction?.transaction_data) {
      const txData = mpData.point_of_interaction.transaction_data;
      transactionData.pix_qr_code = txData.qr_code || "";
      transactionData.pix_qr_code_base64 = txData.qr_code_base64 || "";
      transactionData.pix_copy_paste = txData.qr_code || "";
    }

    await adminClient.from("payment_transactions").insert(transactionData);

    // ── 8. Montar resposta ────────────────────────────────────────────
    const responseData: Record<string, unknown> = {
      success: true,
      payment_id: mpData.id,
      status: mpData.status,
      order_status: orderStatus,
    };

    if (payment_method === "pix" && mpData.point_of_interaction?.transaction_data) {
      const txData = mpData.point_of_interaction.transaction_data;
      responseData.pix = {
        qr_code: txData.qr_code || "",
        qr_code_base64: txData.qr_code_base64 || "",
        copy_paste: txData.qr_code || "",
        expiration: mpData.date_of_expiration || "",
      };
    }

    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Payment error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
