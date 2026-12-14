// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: email-webhook
// Updates email_logs delivery status from Resend, Brevo, or Amazon SES/SNS webhooks.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, svix-id, svix-timestamp, svix-signature, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function mapProviderEvent(payload) {
  if (payload.type && String(payload.type).startsWith('email.')) {
    const type = String(payload.type);
    const msgId = payload.data?.email_id || null;
    const map = {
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

  if (payload.event && (payload['message-id'] || payload.messageId)) {
    const ev = String(payload.event).toLowerCase();
    const msgId = payload['message-id'] || payload.messageId || null;
    const map = {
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
    return { messageId: msgId, status: map[ev] || null, detail: `Brevo webhook event: ${ev}`, errorMessage: payload.reason || null };
  }

  if (payload.notificationType || payload.eventType) {
    const ev = String(payload.notificationType || payload.eventType).toLowerCase();
    const msgId = payload.mail?.messageId || null;
    const map = { send: 'sent', delivery: 'delivered', bounce: 'bounced', complaint: 'complained', reject: 'failed' };
    return { messageId: msgId, status: map[ev] || null, detail: `Amazon SES event: ${ev}`, errorMessage: payload.bounce ? JSON.stringify(payload.bounce) : null };
  }

  return { messageId: null, status: null, detail: 'Unrecognized webhook payload', errorMessage: null };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase credentials missing' }) };
  }

  try {
    let payload = JSON.parse(event.body || '{}');
    if (payload.Type === 'Notification' && typeof payload.Message === 'string') {
      try { payload = JSON.parse(payload.Message); } catch (_) {}
    }

    const mapped = mapProviderEvent(payload);
    if (!mapped.messageId || !mapped.status) {
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, ignored: true, detail: mapped.detail }) };
    }

    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/email_logs?provider_message_id=eq.${encodeURIComponent(mapped.messageId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          status: mapped.status,
          status_detail: mapped.detail,
          error_message: mapped.errorMessage,
          updated_at: new Date().toISOString(),
        }),
      }
    );
    const updated = await res.json().catch(() => []);
    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, updated: Array.isArray(updated) ? updated.length : 0, status: mapped.status }) };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
