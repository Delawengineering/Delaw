// Jude IntelliSoft Limited — Netlify Function: seo-payment-init
// Initializes Paystack (or Flutterwave) payment for a registered website's SEO/GEO subscription.

const crypto = require('crypto');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase server variables not configured.' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const subscriptionId = String(body.subscriptionId || '').trim();
    const gateway = String(body.gateway || 'paystack').toLowerCase();
    if (!subscriptionId) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'subscriptionId is required.' }) };
    }

    // Load authoritative subscription & client from Supabase
    const subRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${encodeURIComponent(subscriptionId)}&select=*,seo_clients(*)&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const subRows = await subRes.json().catch(() => []);
    const sub = Array.isArray(subRows) ? subRows[0] : null;
    if (!sub) {
      return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Subscription not found.' }) };
    }

    const amountNGN = Number(sub.monthly_price_ngn || 0);
    if (amountNGN <= 0) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Subscription monthly price must be greater than zero.' }) };
    }
    const ownerEmail = sub.seo_clients?.owner_email || 'delawjoseph0@gmail.com';
    const reference = 'JUDE-SEO-' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const callbackUrl = body.callbackUrl || `${process.env.URL || 'https://delawengineering.netlify.app'}/seo-geo-subscriptions.html?reference=${reference}&gateway=${gateway}`;

    if (gateway === 'bank_transfer' || gateway === 'manual') {
      await fetch(`${SUPABASE_URL}/rest/v1/seo_payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          subscription_id: sub.id,
          client_id: sub.client_id,
          amount_ngn: amountNGN,
          gateway,
          transaction_reference: reference,
          gateway_verified: false,
          verification_result: { note: body.transferNote || 'Manual / Bank Transfer submitted by owner' },
          status: 'awaiting_admin_confirmation',
          paid_at: new Date().toISOString(),
        }),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${sub.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({ status: 'awaiting_admin_confirmation', updated_at: new Date().toISOString() }),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/seo_activity_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          subscription_id: sub.id,
          action: 'MANUAL_PAYMENT_SUBMITTED_AWAITING_ADMIN',
          details: { reference, gateway, amount_ngn: amountNGN },
        }),
      });
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ ok: true, reference, gateway, status: 'awaiting_admin_confirmation' }),
      };
    }

    // Record pending payment for online gateway
    await fetch(`${SUPABASE_URL}/rest/v1/seo_payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        subscription_id: sub.id,
        client_id: sub.client_id,
        amount_ngn: amountNGN,
        gateway,
        transaction_reference: reference,
        status: 'pending',
      }),
    });

    if (gateway === 'flutterwave') {
      const FLW_SECRET = process.env.FLUTTERWAVE_SECRET_KEY;
      if (!FLW_SECRET) {
        return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'FLUTTERWAVE_SECRET_KEY is not configured.' }) };
      }
      const flwRes = await fetch('https://api.flutterwave.com/v3/payments', {
        method: 'POST',
        headers: { Authorization: `Bearer ${FLW_SECRET}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tx_ref: reference,
          amount: amountNGN,
          currency: 'NGN',
          redirect_url: callbackUrl,
          customer: { email: ownerEmail, name: sub.seo_clients?.owner_name || 'Website Owner' },
          customizations: { title: 'Jude IntelliSoft Limited — SEO/GEO Subscription', description: sub.seo_clients?.website_url || '' },
        }),
      });
      const flwData = await flwRes.json().catch(() => ({}));
      if (!flwRes.ok || flwData.status !== 'success') {
        throw new Error(flwData.message || 'Flutterwave initialization failed.');
      }
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, reference, authorization_url: flwData.data.link }) };
    }

    // Default: Paystack
    const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
    if (!PAYSTACK_SECRET) {
      return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'PAYSTACK_SECRET_KEY is not configured.' }) };
    }
    const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: ownerEmail,
        amount: Math.round(amountNGN * 100),
        currency: 'NGN',
        reference,
        callback_url: callbackUrl,
        metadata: { type: 'jude_seo_geo_subscription', subscription_id: sub.id, website_url: sub.seo_clients?.website_url },
      }),
    });
    const psData = await psRes.json().catch(() => ({}));
    if (!psRes.ok || !psData.status) {
      throw new Error(psData.message || 'Paystack initialization failed.');
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: true, reference, authorization_url: psData.data.authorization_url }),
    };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
