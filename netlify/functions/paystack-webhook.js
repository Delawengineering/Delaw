const crypto = require('crypto');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };

  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!PAYSTACK_SECRET || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    return { statusCode: 500, body: 'Server not configured' };
  }

  const signature = event.headers['x-paystack-signature'] || event.headers['X-Paystack-Signature'];
  const hash = crypto.createHmac('sha512', PAYSTACK_SECRET).update(event.body || '').digest('hex');
  if (hash !== signature) {
    return { statusCode: 401, body: 'Invalid signature' };
  }

  const payload = JSON.parse(event.body || '{}');
  if (payload.event === 'charge.success' && payload.data && payload.data.reference) {
    const ref = payload.data.reference;
    if (String(ref).startsWith('SEO-')) {
      const nowIso = new Date().toISOString();
      const endIso = new Date(Date.now() + 30 * 86400000).toISOString();
      await fetch(`${SUPABASE_URL}/rest/v1/seo_geo_subscriptions?payment_reference=eq.${encodeURIComponent(ref)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
        },
        body: JSON.stringify({
          status: 'active',
          current_period_start: nowIso,
          current_period_end: endIso,
          updated_at: nowIso
        })
      });
    } else {
      await fetch(`${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(ref)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
        },
        body: JSON.stringify({ payment_status: 'paid', updated_at: new Date().toISOString() })
      });
      try {
        const ordRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(ref)}&select=id,order_code&limit=1`, {
          headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }
        });
        const [ord] = await ordRes.json();
        if (ord?.id) {
          const referralCore = require('../lib/referral-core');
          await referralCore.processOrderReferralLifecycle(
            referralCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
            { orderId: ord.id, orderCode: ord.order_code }
          );
          const commissionCore = require('../lib/commission-core');
          await commissionCore.processOrderCommissionLifecycle(
            commissionCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
            {
              orderId: ord.id,
              orderCode: ord.order_code,
              paymentReference: ref,
              verificationSource: 'paystack_webhook',
              verifiedAmountNGN: payload.data.amount ? Number(payload.data.amount) / 100 : null,
            }
          );
        }
      } catch (err) {
        console.error('[paystack-webhook] charge.success post-processing error:', err.message);
      }
    }
  } else if (payload.event === 'refund.processed' && payload.data && (payload.data.transaction_reference || payload.data.reference)) {
    const ref = payload.data.transaction_reference || payload.data.reference;
    await fetch(`${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(ref)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
      },
      body: JSON.stringify({ payment_status: 'refunded', updated_at: new Date().toISOString() })
    });
    try {
      const ordRes = await fetch(`${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(ref)}&select=id,order_code&limit=1`, {
        headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` }
      });
      const [ord] = await ordRes.json();
      if (ord?.id) {
        const referralCore = require('../lib/referral-core');
        await referralCore.processOrderReferralLifecycle(
          referralCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
          { orderId: ord.id, orderCode: ord.order_code }
        );
        const commissionCore = require('../lib/commission-core');
        await commissionCore.processCommissionReversal(
          commissionCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
          {
            orderId: ord.id,
            orderCode: ord.order_code,
            paymentReference: ref,
            reason: 'Paystack refund.processed webhook',
            statusType: 'refunded',
          }
        );
      }
    } catch (err) {
      console.error('[paystack-webhook] refund.processed error:', err.message);
    }
  } else if (payload.event === 'charge.dispute.create' && payload.data && (payload.data.transaction?.reference || payload.data.reference)) {
    const ref = payload.data.transaction?.reference || payload.data.reference;
    try {
      const commissionCore = require('../lib/commission-core');
      await commissionCore.processCommissionReversal(
        commissionCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
        {
          paymentReference: ref,
          reason: payload.data.reason || 'Paystack chargeback / dispute opened',
          statusType: 'chargeback',
        }
      );
    } catch (err) {
      console.error('[paystack-webhook] charge.dispute.create error:', err.message);
    }
  } else if (payload.event === 'charge.failed' && payload.data && payload.data.reference) {
    const ref = payload.data.reference;
    await fetch(`${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(ref)}&payment_status=eq.pending`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
      },
      body: JSON.stringify({ payment_status: 'failed', updated_at: new Date().toISOString() })
    }).catch(() => {});
  }

  return { statusCode: 200, body: 'OK' };
};
