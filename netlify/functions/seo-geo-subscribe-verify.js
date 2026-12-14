// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: seo-geo-subscribe-verify
// Verifies Paystack payment for SEO/GEO subscription, activates period, and triggers confirmation email.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function computePeriodEnd(cycle) {
  const d = new Date();
  if (cycle === 'yearly') d.setFullYear(d.getFullYear() + 1);
  else if (cycle === 'quarterly') d.setMonth(d.getMonth() + 3);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

  if (!SUPABASE_URL || !SERVICE_KEY || !PAYSTACK_SECRET) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Server environment variables not configured.' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const reference = String(body.reference || '').trim();
    if (!reference) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Payment reference is required.' }) };
    }

    // 1. Verify with Paystack
    const psRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
    });
    const psData = await psRes.json().catch(() => ({}));
    if (!psData.status || psData.data?.status !== 'success') {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: psData.message || 'Payment not verified.' }) };
    }

    // 2. Fetch subscription & plan
    const subRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_subscriptions?payment_reference=eq.${encodeURIComponent(reference)}&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const subRows = await subRes.json().catch(() => []);
    const sub = Array.isArray(subRows) ? subRows[0] : null;
    if (!sub) {
      return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: 'Subscription record not found.' }) };
    }

    const paidNaira = Number(psData.data.amount) / 100;
    if (paidNaira < Number(sub.amount_ngn) || psData.data.currency !== 'NGN') {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: 'Amount or currency mismatch.' }) };
    }

    // Fetch billing cycle from plan
    let cycle = 'monthly';
    if (sub.plan_id) {
      const pRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_plans?id=eq.${sub.plan_id}&select=billing_cycle&limit=1`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      });
      const pRows = await pRes.json().catch(() => []);
      if (Array.isArray(pRows) && pRows[0]?.billing_cycle) cycle = pRows[0].billing_cycle;
    }

    const nowIso = new Date().toISOString();
    const endIso = computePeriodEnd(cycle);

    await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_subscriptions?id=eq.${sub.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        status: 'active',
        paystack_customer_code: psData.data.customer?.customer_code || null,
        current_period_start: nowIso,
        current_period_end: endIso,
        updated_at: nowIso,
      }),
    });

    // 3. Trigger confirmation email via existing email-send function (best-effort)
    try {
      const origin = process.env.URL || 'https://delawengineering.netlify.app';
      const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
      await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({
          to: sub.subscriber_email,
          toName: sub.subscriber_name || sub.subscriber_email,
          templateKey: 'payment_notification',
          variables: {
            user_name: sub.subscriber_name || sub.subscriber_email,
            user_email: sub.subscriber_email,
            order_number: reference,
            order_total: `₦${paidNaira.toLocaleString()}`,
            payment_reference: reference,
            website_name: 'DE LAW Electrical & Rewinding Engineering Services',
          },
        }),
      });
    } catch (_) {}

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ verified: true, subscriptionId: sub.id, status: 'active', periodEnd: endIso }),
    };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
