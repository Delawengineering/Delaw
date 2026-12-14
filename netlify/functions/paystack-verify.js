exports.handler = async (event) => {
  const reference = (event.queryStringParameters && event.queryStringParameters.reference)
    || (event.body ? JSON.parse(event.body).reference : null);

  if (!reference) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Transaction reference is required.' }) };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !PAYSTACK_SECRET) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server environment variables missing.' }) };
  }

  try {
    const psRes = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET}` }
    });
    const psData = await psRes.json();

    if (!psData.status || !psData.data || psData.data.status !== 'success') {
      return {
        statusCode: 400,
        body: JSON.stringify({ verified: false, error: psData.message || 'Payment not verified.' })
      };
    }

    // Fetch expected order total from Supabase
    const ordRes = await fetch(
      `${SUPABASE_URL}/rest/v1/orders?payment_reference=eq.${encodeURIComponent(reference)}&select=id,order_code,total_ngn,payment_status`,
      { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` } }
    );
    const [order] = await ordRes.json();
    if (!order) {
      return { statusCode: 404, body: JSON.stringify({ verified: false, error: 'Order not found.' }) };
    }

    const paidNaira = Number(psData.data.amount) / 100;
    if (paidNaira < Number(order.total_ngn) || psData.data.currency !== 'NGN') {
      return { statusCode: 400, body: JSON.stringify({ verified: false, error: 'Amount or currency mismatch.' }) };
    }

    // Mark order paid
    await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${order.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
      },
      body: JSON.stringify({ payment_status: 'paid', updated_at: new Date().toISOString() })
    });

    try {
      const referralCore = require('../lib/referral-core');
      await referralCore.processOrderReferralLifecycle(
        referralCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
        { orderId: order.id, orderCode: order.order_code }
      );
    } catch (_) {}

    let commissionResult = null;
    try {
      const commissionCore = require('../lib/commission-core');
      commissionResult = await commissionCore.processOrderCommissionLifecycle(
        commissionCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
        {
          orderId: order.id,
          orderCode: order.order_code,
          paymentReference: reference,
          verificationSource: 'paystack_verify',
          verifiedAmountNGN: paidNaira,
        }
      );
    } catch (commErr) {
      console.error('[paystack-verify] Commission processing error:', commErr.message);
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        verified: true,
        orderCode: order.order_code,
        reference,
        amountNGN: paidNaira,
        commissionRecorded: Boolean(commissionResult?.commission?.id),
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
