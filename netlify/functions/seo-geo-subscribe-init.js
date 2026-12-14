// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: seo-geo-subscribe-init
// Initializes a Paystack payment for an SEO/GEO Subscription plan using server-verified pricing.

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
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

  if (!SUPABASE_URL || !SERVICE_KEY || !PAYSTACK_SECRET) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Server payment/database environment variables are not configured.' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const planSlug = String(body.planSlug || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.fullName || '').trim();
    const businessName = String(body.businessName || '').trim();
    const targetDomain = String(body.targetDomain || '').trim();
    const targetRegions = Array.isArray(body.targetRegions) ? body.targetRegions : ['Lagos', 'Abuja'];
    const userId = body.userId || null;

    if (!planSlug || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Valid planSlug and subscriber email are required.' }) };
    }

    // 1. Fetch authoritative plan from Supabase
    const planRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_plans?slug=eq.${encodeURIComponent(planSlug)}&is_active=eq.true&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const plans = await planRes.json().catch(() => []);
    const plan = Array.isArray(plans) ? plans[0] : null;
    if (!plan) {
      return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Selected SEO/GEO plan not found or inactive.' }) };
    }

    const amountNGN = Number(plan.price_ngn);
    const reference = 'SEO-' + crypto.randomBytes(6).toString('hex').toUpperCase();

    // 2. Insert pending subscription
    const subRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_subscriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({
        user_id: userId,
        plan_id: plan.id,
        plan_slug: plan.slug,
        subscriber_email: email,
        subscriber_name: fullName || email.split('@')[0],
        business_name: businessName || null,
        target_domain: targetDomain || null,
        target_regions: targetRegions,
        status: 'pending',
        amount_ngn: amountNGN,
        payment_reference: reference,
      }),
    });
    const subRows = await subRes.json().catch(() => []);
    const subscription = Array.isArray(subRows) ? subRows[0] : null;

    // 3. Initialize Paystack transaction
    const callbackUrl = body.callbackUrl || `${process.env.URL || 'https://delawengineering.netlify.app'}/seo-geo-subscriptions.html?reference=${reference}`;
    const psPayload = {
      email,
      amount: Math.round(amountNGN * 100),
      currency: 'NGN',
      reference,
      callback_url: callbackUrl,
      metadata: {
        type: 'seo_geo_subscription',
        plan_slug: plan.slug,
        subscription_id: subscription?.id,
        target_domain: targetDomain,
      },
    };
    if (plan.paystack_plan_code) {
      psPayload.plan = plan.paystack_plan_code;
    }

    const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(psPayload),
    });
    const psData = await psRes.json().catch(() => ({}));
    if (!psRes.ok || !psData.status) {
      throw new Error(psData.message || 'Paystack initialization failed.');
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        ok: true,
        reference,
        authorization_url: psData.data.authorization_url,
        access_code: psData.data.access_code,
        subscriptionId: subscription?.id || null,
      }),
    };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
