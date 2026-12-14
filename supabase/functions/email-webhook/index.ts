// DE LAW Electrical & Rewinding Engineering Services — Supabase Edge Function: email-webhook
// Updates email_logs delivery status from Resend, Brevo, or Amazon SES/SNS webhooks.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, svix-id, svix-timestamp, svix-signature, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function mapProviderEvent(payload: Record<string, any>): {
  messageId: string | null;
  status: string | null;
  detail: string;
  errorMessage: string | null;
} {
  // 1. Resend Webhook (https://resend.com/docs/dashboard/webhooks/event-types)
  if (payload.type && String(payload.type).startsWith('email.')) {
    const type = String(payload.type);
    const msgId = payload.data?.email_id || null;
    const map: Record<string, string> = {
      'email.sent': 'sent',
      'email.delivered': 'delivered',
      'email.delivery_delayed': 'queued',
      'email.bounced': 'bounced',
      'email.complained': 'complained',
      'email.failed': 'failed',
    };
    return {
      messageId: msgId,
      status: map[type] || null,
      detail: `Resend webhook event: ${type}`,
      errorMessage: type === 'email.bounced' || type === 'email.failed' ? JSON.stringify(payload.data?.bounce || payload.data || {}) : null,
    };
  }

  // 2. Brevo Transactional Webhook
  if (payload.event && (payload['message-id'] || payload.messageId)) {
    const ev = String(payload.event).toLowerCase();
    const msgId = payload['message-id'] || payload.messageId || null;
    const map: Record<string, string> = {
      request: 'accepted',
      sent: 'sent',
      delivered: 'delivered',
      hard_bounce: 'bounced',
      soft_bounce: 'bounced',
      blocked: 'failed',
      spam: 'complained',
      invalid_email: 'failed',
      error: 'failed',
    };
    return {
      messageId: msgId,
      status: map[ev] || null,
      detail: `Brevo webhook event: ${ev}`,
      errorMessage: payload.reason || null,
    };
  }

  // 3. Amazon SES via SNS
  if (payload.notificationType || payload.eventType) {
    const ev = String(payload.notificationType || payload.eventType).toLowerCase();
    const msgId = payload.mail?.messageId || null;
    const map: Record<string, string> = {
      send: 'sent',
      delivery: 'delivered',
      bounce: 'bounced',
      complaint: 'complained',
      reject: 'failed',
    };
    return {
      messageId: msgId,
      status: map[ev] || null,
      detail: `Amazon SES event: ${ev}`,
      errorMessage: payload.bounce ? JSON.stringify(payload.bounce) : null,
    };
  }

  return { messageId: null, status: null, detail: 'Unrecognized webhook payload', errorMessage: null };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const webhookSecret = Deno.env.get('EMAIL_WEBHOOK_SECRET');
  if (webhookSecret) {
    const provided = req.headers.get('x-webhook-secret') || new URL(req.url).searchParams.get('secret');
    if (provided !== webhookSecret) {
      return new Response(JSON.stringify({ error: 'Invalid webhook secret' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Supabase credentials missing' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const sbAdmin = createClient(supabaseUrl, serviceKey);

  try {
    let payload = await req.json();
    // Handle SNS wrapping if applicable
    if (payload.Type === 'Notification' && typeof payload.Message === 'string') {
      try {
        payload = JSON.parse(payload.Message);
      } catch (_) {}
    }

    const mapped = mapProviderEvent(payload);
    if (!mapped.messageId || !mapped.status) {
      return new Response(JSON.stringify({ ok: true, ignored: true, detail: mapped.detail }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data, error } = await sbAdmin
      .from('email_logs')
      .update({
        status: mapped.status,
        status_detail: mapped.detail,
        error_message: mapped.errorMessage,
        updated_at: new Date().toISOString(),
      })
      .eq('provider_message_id', mapped.messageId)
      .select();

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, updated: (data || []).length, status: mapped.status }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Webhook error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
