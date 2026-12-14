// Jude IntelliSoft Limited — Netlify Function: seo-payment-verify
// Verifies Paystack/Flutterwave payment server-side and moves status to AWAITING ADMIN CONFIRMATION.
// Never auto-activates paid SEO/GEO services; administrator confirmation is mandatory.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase credentials missing.' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const reference = String(body.reference || '').trim();
    const gateway = String(body.gateway || 'paystack').toLowerCase();
    if (!reference) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Transaction reference is required.' }) };
    }

    const payRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_payments?transaction_reference=eq.${encodeURIComponent(reference)}&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const payRows = await payRes.json().catch(() => []);
    const payment = Array.isArray(payRows) ? payRows[0] : null;
    if (!payment) {
      return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: 'Payment record not found.' }) };
    }

    // Prevent duplicate re-verification if already confirmed
    if (payment.status === 'confirmed' || payment.status === 'awaiting_admin_confirmation') {
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ verified: true, status: payment.status, reference }) };
    }

    let verificationResult = {};
    if (gateway === 'flutterwave') {
      const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY;
      if (!FLW_SECRET) return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'FLUTTERWAVE_SECRET_KEY missing.' }) };
      const flwRes = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${FLW_SECRET}` },
      });
      const flwData = await flwRes.json().catch(() => ({}));
      if (flwData.status !== 'success' || flwData.data?.status !== 'successful' || Number(flwData.data?.amount) < Number(payment.amount_ngn)) {
        return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: 'Flutterwave verification failed.' }) };
      }
      verificationResult = flwData.data;
    } else {
      const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
      if (!PAYSTACK_SECRET) return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'PAYSTACK_SECRET_KEY missing.' }) };
      const psRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` },
      });
      const psData = await psRes.json().catch(() => ({}));
      if (!psData.status || psData.data?.status !== 'success' || (Number(psData.data.amount) / 100) < Number(payment.amount_ngn)) {
        return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ verified: false, error: psData.message || 'Paystack verification failed.' }) };
      }
      verificationResult = { id: psData.data.id, channel: psData.data.channel, paid_at: psData.data.paid_at, amount: psData.data.amount / 100 };
    }

    const nowIso = new Date().toISOString();
    await fetch(`${SUPABASE_URL}/rest/v1/seo_payments?id=eq.${payment.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        gateway_verified: true,
        verification_result: verificationResult,
        status: 'awaiting_admin_confirmation',
        paid_at: nowIso,
      }),
    });

    await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${payment.subscription_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ status: 'awaiting_admin_confirmation', updated_at: nowIso }),
    });

    await fetch(`${SUPABASE_URL}/rest/v1/seo_activity_logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        subscription_id: payment.subscription_id,
        action: 'PAYMENT_VERIFIED_AWAITING_ADMIN',
        details: { reference, gateway, amount_ngn: payment.amount_ngn },
      }),
    });

    // Notify Jude IntelliSoft Limited admin via email-send (best-effort)
    try {
      const origin = process.env.URL || 'https://delawengineering.netlify.app';
      const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
      await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({
          to: 'Oladelejude@yahoo.com',
          toName: 'Jude IntelliSoft Limited',
          subject: `[Action Required] SEO/GEO Payment Received (${reference}) — Awaiting Confirmation`,
          html: `<p>A website owner payment of <strong>₦${Number(payment.amount_ngn).toLocaleString()}</strong> (Ref: <code>${reference}</code>) has been verified via ${gateway} and is awaiting your confirmation in the SEO/GEO Admin Payment Confirmation Console.</p>`,
        }),
      });
    } catch (_) {}

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ verified: true, status: 'awaiting_admin_confirmation', reference }),
    };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
