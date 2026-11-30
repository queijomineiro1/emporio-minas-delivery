const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const ADMIN_EMAIL = Deno.env.get('ADMIN_EMAIL') || 'emporioqueijomineirobr@gmail.com';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    if (!RESEND_API_KEY) {
      console.error('RESEND_API_KEY not configured');
      return new Response(
        JSON.stringify({ error: 'Serviço de email não configurado' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { name, email, message, template } = body;

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim().length === 0 || name.length > 200) {
      return new Response(
        JSON.stringify({ error: 'Nome inválido' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(
        JSON.stringify({ error: 'Email inválido' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    if (!message || typeof message !== 'string' || message.trim().length === 0 || message.length > 5000) {
      return new Response(
        JSON.stringify({ error: 'Mensagem inválida' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const sanitize = (s: string) => s.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c] || c));

    const htmlBody = `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #faf8f5; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #3E2A1F 0%, #5a3d2b 100%); padding: 32px 24px; text-align: center;">
          <h1 style="color: #C89B3C; margin: 0; font-size: 22px;">Empório Queijo Mineiro</h1>
          <p style="color: #d4c4a8; margin: 8px 0 0; font-size: 14px;">Nova mensagem de contato</p>
        </div>
        <div style="padding: 28px 24px;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; color: #8b7355; font-size: 13px; width: 80px; vertical-align: top;">Nome</td>
              <td style="padding: 8px 0; color: #3E2A1F; font-size: 15px; font-weight: 600;">${sanitize(name.trim())}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; color: #8b7355; font-size: 13px; vertical-align: top;">Email</td>
              <td style="padding: 8px 0; color: #3E2A1F; font-size: 15px;">
                <a href="mailto:${sanitize(email.trim())}" style="color: #5a3d2b;">${sanitize(email.trim())}</a>
              </td>
            </tr>
          </table>
          <hr style="border: none; border-top: 1px solid #e8e0d4; margin: 16px 0;" />
          <p style="color: #3E2A1F; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">${sanitize(message.trim())}</p>
        </div>
        <div style="background: #f0ebe3; padding: 16px 24px; text-align: center;">
          <p style="color: #8b7355; font-size: 12px; margin: 0;">Enviado pelo formulário de contato do site</p>
        </div>
      </div>
    `;

    console.log(`Sending contact email from ${email} (${name})`);

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'Empório Queijo Mineiro <noreply@emporioqueijomineiro.com.br>',
        to: [ADMIN_EMAIL],
        reply_to: email.trim(),
        subject: `Novo contato do site — ${sanitize(name.trim())}`,
        html: htmlBody,
      }),
    });

    const result = await res.json();

    if (!res.ok) {
      console.error('Resend API error:', JSON.stringify(result));
      return new Response(
        JSON.stringify({ error: 'Falha ao enviar email', details: result }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Email sent successfully:', result.id);

    return new Response(
      JSON.stringify({ success: true, id: result.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ error: 'Erro interno do servidor' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
