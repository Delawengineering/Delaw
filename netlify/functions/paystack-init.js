const crypto = require('crypto');
const referralCore = require('../lib/referral-core');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !PAYSTACK_SECRET) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server payment/database environment variables are not configured.' })
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const items = Array.isArray(body.items) ? body.items : [];
    const customer = body.customer || {};
    if (!items.length || !customer.email) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Cart items and customer email are required.' }) };
    }

    const cfg = referralCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY, PAYSTACK_SECRET });

    // Optional verified user session for server-side store-credit deduction
    let authUser = null;
    try { authUser = await referralCore.requireUser(event, cfg); } catch (_) {}

    // 1. Validate product prices & accepted service quotes from Supabase DB (never trust raw client prices)
    const ids = items.map(i => String(i.id));
    const prodRes = await fetch(
      `${SUPABASE_URL}/rest/v1/products?id=in.(${ids.map(id => `"${id}"`).join(',')})&select=id,name,price_ngn,stock_qty,is_active`,
      { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` } }
    );
    const dbProducts = await prodRes.json();
    const prodMap = new Map((Array.isArray(dbProducts) ? dbProducts : []).map(p => [p.id, p]));

    const quoteCodes = items.map(i => String(i.quoteCode || '').trim()).filter(Boolean);
    let quoteMap = new Map();
    if (quoteCodes.length) {
      const qRes = await fetch(
        `${SUPABASE_URL}/rest/v1/service_quotes?quote_code=in.(${quoteCodes.map(q => `"${q}"`).join(',')})&select=quote_code,client_token,product_id,service_name,quoted_price_ngn,status`,
        { headers: { apikey: SUPABASE_SERVICE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_KEY}` } }
      );
      const dbQuotes = await qRes.json();
      if (Array.isArray(dbQuotes)) {
        quoteMap = new Map(dbQuotes.map(q => [q.quote_code, q]));
      }
    }

    let subtotal = 0;
    const verifiedItems = [];
    for (const item of items) {
      const dbProd = prodMap.get(String(item.id));
      const qty = Math.max(1, parseInt(item.qty || item.quantity, 10) || 1);
      const qCode = String(item.quoteCode || '').trim();
      const dbQuote = qCode ? quoteMap.get(qCode) : null;

      let unitPrice = 0;
      let itemName = dbProd ? dbProd.name : (item.name || 'DE LAW Engineering Service');

      if (dbQuote && ['quoted', 'accepted', 'added_to_cart', 'ordered'].includes(dbQuote.status) && Number(dbQuote.quoted_price_ngn) > 0) {
        if (item.quoteToken && dbQuote.client_token && String(item.quoteToken) !== String(dbQuote.client_token)) {
          return { statusCode: 403, body: JSON.stringify({ error: `Invalid quotation verification for ${qCode}` }) };
        }
        unitPrice = Number(dbQuote.quoted_price_ngn);
        itemName = dbQuote.service_name || itemName;
      } else {
        if (!dbProd || !dbProd.is_active) {
          return { statusCode: 400, body: JSON.stringify({ error: `Unavailable service or missing approved quotation: ${item.id}` }) };
        }
        if (dbProd.stock_qty < qty) {
          return { statusCode: 400, body: JSON.stringify({ error: `Insufficient capacity for ${dbProd.name}` }) };
        }
        unitPrice = Number(dbProd.price_ngn);
        if (unitPrice <= 0) {
          return { statusCode: 400, body: JSON.stringify({ error: `Please obtain and accept a DE LAW price quotation for "${dbProd.name}" before payment.` }) };
        }
      }

      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      verifiedItems.push({
        product_id: String(item.id),
        product_name: itemName,
        size: String(item.size || 'Standard Spec'),
        color: String(item.color || 'Workshop / Site'),
        unit_price_ngn: unitPrice,
        quantity: qty,
        line_total_ngn: lineTotal
      });
    }

    const logistics = 2500; // Standard nationwide courier for online prepaid orders
    let appliedStoreCredit = 0;
    if (authUser && Number(body.applyStoreCreditNGN) > 0) {
      const creditRes = await referralCore.validateAndComputeStoreCreditRedemption(cfg, {
        userId: authUser.id,
        requestedCreditNGN: Number(body.applyStoreCreditNGN),
        subtotalNGN: subtotal,
        logisticsNGN: logistics,
      });
      appliedStoreCredit = creditRes.allowedCredit;
    }

    const total = Math.max(0, subtotal + logistics - appliedStoreCredit);
    const orderCode = 'DLW-' + Date.now().toString().slice(-7);
    const reference = 'PSK-' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const buyerUserId = authUser ? authUser.id : (body.userId || null);

    // 2. Insert order into Supabase
    const orderRes = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        apikey: SUPABASE_SERVICE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
      },
      body: JSON.stringify({
        order_code: orderCode,
        user_id: buyerUserId,
        customer_name: `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'DE LAW Client',
        customer_email: customer.email,
        customer_phone: customer.phone || '',
        shipping_address: customer.address || '',
        city_state: customer.cityState || '',
        tailoring_notes: customer.fitNotes || '',
        subtotal_ngn: subtotal,
        logistics_ngn: logistics,
        applied_store_credit_ngn: appliedStoreCredit,
        total_ngn: total,
        currency: 'NGN',
        payment_method: 'PAYSTACK',
        payment_reference: reference,
        payment_status: total === 0 && appliedStoreCredit > 0 ? 'paid' : 'pending',
        delivery_status: 'Processing'
      })
    });
    const [createdOrder] = await orderRes.json();

    if (createdOrder && createdOrder.id) {
      await fetch(`${SUPABASE_URL}/rest/v1/order_items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`
        },
        body: JSON.stringify(verifiedItems.map(vi => ({ ...vi, order_id: createdOrder.id })))
      });
    }

    if (authUser && appliedStoreCredit > 0) {
      await referralCore.sbRequest(cfg, '/rest/v1/reward_transactions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: authUser.id,
          order_id: createdOrder?.id || null,
          order_code: orderCode,
          reward_type: 'store_credit',
          tx_reference: `CRD-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
          tx_type: 'apply_order_credit',
          tx_status: 'completed',
          amount_ngn: -appliedStoreCredit,
          balance_bucket: 'store_credit',
          note: `Applied store credit to Paystack order #${orderCode}`,
          created_by: authUser.id,
        }
      });
      await referralCore.recomputeWallet(cfg, authUser.id);
    }

    if (total === 0 && appliedStoreCredit > 0) {
      try {
        if (createdOrder?.id) {
          await referralCore.processOrderReferralLifecycle(cfg, { orderId: createdOrder.id, orderCode });
          const commissionCore = require('../lib/commission-core');
          await commissionCore.processOrderCommissionLifecycle(
            commissionCore.getEnvConfig({ SUPABASE_URL, SERVICE_KEY: SUPABASE_SERVICE_KEY }),
            {
              orderId: createdOrder.id,
              orderCode,
              paymentReference: reference,
              verificationSource: 'store_credit_settlement',
              verifiedAmountNGN: subtotal,
            }
          );
        }
      } catch (e) {
        console.error('[paystack-init] Post-settlement hook error:', e.message);
      }
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settledByStoreCredit: true,
          reference,
          orderCode,
          appliedStoreCredit,
          totalNGN: 0
        })
      };
    }

    // 3. Initialize Paystack transaction for remaining balance
    const callbackUrl = body.callbackUrl || 'https://delawengineering.netlify.app/checkout.html';
    const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PAYSTACK_SECRET}`
      },
      body: JSON.stringify({
        email: customer.email,
        amount: Math.round(total * 100),
        currency: 'NGN',
        reference,
        callback_url: `${callbackUrl}?paystack_ref=${encodeURIComponent(reference)}`,
        metadata: { orderCode, appliedStoreCredit, customerName: `${customer.firstName || ''} ${customer.lastName || ''}`.trim() }
      })
    });
    const psData = await psRes.json();

    if (!psData.status) {
      return { statusCode: 400, body: JSON.stringify({ error: psData.message || 'Paystack initialization failed.' }) };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        authorization_url: psData.data.authorization_url,
        access_code: psData.data.access_code,
        reference,
        orderCode,
        appliedStoreCredit,
        totalNGN: total
      })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
