// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: referral-process-order
// Server-side order sync + store-credit validation & deduction,
// paid + delivered reward calculation, and cancellation/refund reversal with recovery protection.

const crypto = require('crypto');
const core = require('../lib/referral-core');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: core.CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Server database configuration missing.' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const action = body.action || 'evaluate_order';

    const internalSecret = event.headers['x-internal-secret'] || event.headers['X-Internal-Secret'];
    const isInternal = Boolean(internalSecret && internalSecret === cfg.INTERNAL_SECRET);

    if (action === 'sync_checkout_order') {
      let authUser = null;
      try { authUser = await core.requireUser(event, cfg); } catch (_) {}

      const o = body.order || {};
      const orderCode = String(o.orderId || o.order_code || '').trim();
      if (!orderCode || !o.customerDetails?.email) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Order code and email are required.' }) };
      }

      const email = String(o.customerDetails.email).trim().toLowerCase();
      let buyerUserId = authUser ? authUser.id : null;
      if (!buyerUserId) {
        const profs = await core.sbRequest(cfg, `/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id`).catch(() => []);
        if (Array.isArray(profs) && profs[0]) buyerUserId = profs[0].id;
      }

      const rawItems = Array.isArray(o.items) ? o.items : [];
      let subtotal = 0;
      const pids = rawItems.map((i) => String(i.id || '')).filter(Boolean);
      const dbProds = pids.length
        ? await core.sbRequest(cfg, `/rest/v1/products?id=in.(${pids.map((id) => `"${id}"`).join(',')})&select=id,price_ngn,category`).catch(() => [])
        : [];
      const dbMap = new Map((Array.isArray(dbProds) ? dbProds : []).map((p) => [p.id, p]));

      const qCodes = rawItems.map((i) => String(i.quoteCode || '').trim()).filter(Boolean);
      const dbQuotes = qCodes.length
        ? await core.sbRequest(cfg, `/rest/v1/service_quotes?quote_code=in.(${qCodes.map((q) => `"${q}"`).join(',')})&select=quote_code,quoted_price_ngn,status`).catch(() => [])
        : [];
      const qMap = new Map((Array.isArray(dbQuotes) ? dbQuotes : []).map((q) => [q.quote_code, q]));

      const normalizedItems = rawItems.map((i) => {
        const dbp = dbMap.get(String(i.id || ''));
        const dbq = i.quoteCode ? qMap.get(String(i.quoteCode).trim()) : null;
        const qty = Math.max(1, parseInt(i.qty || i.quantity, 10) || 1);
        const approvedQuotePrice = (dbq && ['quoted', 'accepted', 'added_to_cart', 'ordered'].includes(dbq.status) && Number(dbq.quoted_price_ngn) > 0)
          ? Number(dbq.quoted_price_ngn)
          : null;
        const unit = approvedQuotePrice !== null
          ? approvedQuotePrice
          : ((dbp && Number(dbp.price_ngn) > 0) ? Number(dbp.price_ngn) : Math.max(0, Number(i.price) || 0));
        const line = unit * qty;
        subtotal += line;
        return {
          product_id: String(i.id || i.name || 'item'),
          product_name: String(i.name || 'DE LAW Engineering Service'),
          size: String(i.size || 'Standard Spec'),
          color: String(i.color || 'Workshop / Site'),
          unit_price_ngn: unit,
          quantity: qty,
          line_total_ngn: line,
          category: dbp?.category || i.category || '',
        };
      });

      const logistics = Math.max(0, Number(o.logistics) || 0);
      let appliedCredit = 0;
      let creditValidationReason = null;

      if (authUser && Number(body.applyStoreCreditNGN) > 0) {
        const creditRes = await core.validateAndComputeStoreCreditRedemption(cfg, {
          userId: authUser.id,
          requestedCreditNGN: Number(body.applyStoreCreditNGN),
          subtotalNGN: subtotal,
          logisticsNGN: logistics,
        });
        appliedCredit = creditRes.allowedCredit;
        creditValidationReason = creditRes.reason;
      }

      const total = Math.max(0, subtotal + logistics - appliedCredit);
      const methodMap = { PAYSTACK: 'PAYSTACK', POD: 'POD', BANK: 'TRANSFER', TRANSFER: 'TRANSFER', PI: 'PI', CRYPTO: 'CRYPTO' };
      const payMethod = methodMap[String(o.paymentMethod || 'TRANSFER').toUpperCase()] || 'TRANSFER';

      const existingOrd = await core.sbRequest(cfg, `/rest/v1/orders?order_code=eq.${encodeURIComponent(orderCode)}&select=id,applied_store_credit_ngn`).catch(() => []);
      let orderRow;
      let isNewOrder = false;
      if (Array.isArray(existingOrd) && existingOrd[0]) {
        orderRow = existingOrd[0];
        appliedCredit = Number(orderRow.applied_store_credit_ngn) || 0;
      } else {
        isNewOrder = true;
        const inserted = await core.sbRequest(cfg, '/rest/v1/orders', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: {
            order_code: orderCode,
            user_id: buyerUserId,
            customer_name: `${o.customerDetails.firstName || ''} ${o.customerDetails.lastName || ''}`.trim() || 'DE LAW Client',
            customer_email: email,
            customer_phone: String(o.customerDetails.phone || ''),
            shipping_address: String(o.customerDetails.address || 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State'),
            city_state: String(o.customerDetails.cityState || 'Nigeria'),
            tailoring_notes: String(o.customerDetails.fitNotes || ''),
            subtotal_ngn: subtotal,
            logistics_ngn: logistics,
            applied_store_credit_ngn: appliedCredit,
            total_ngn: total,
            currency: String(o.currency || 'NGN'),
            payment_method: payMethod,
            payment_reference: o.paymentReference ? `${orderCode}-${String(o.paymentReference).slice(0, 40)}` : `${orderCode}-REF`,
            payment_status: total === 0 && appliedCredit > 0 ? 'paid' : 'pending',
            delivery_status: 'Processing',
          },
        });
        orderRow = Array.isArray(inserted) ? inserted[0] : inserted;
        if (orderRow?.id && normalizedItems.length) {
          await core.sbRequest(cfg, '/rest/v1/order_items', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: normalizedItems.map(({ category: _c, ...dbItem }) => ({ ...dbItem, order_id: orderRow.id })),
          }).catch(() => {});
        }
      }

      if (isNewOrder && authUser && appliedCredit > 0) {
        await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: authUser.id,
            order_id: orderRow?.id || null,
            order_code: orderCode,
            reward_type: 'store_credit',
            tx_reference: `CRD-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
            tx_type: 'apply_order_credit',
            tx_status: 'completed',
            amount_ngn: -appliedCredit,
            balance_bucket: 'store_credit',
            note: `Applied store credit to order #${orderCode}`,
            created_by: authUser.id,
          },
        });
        await core.recomputeWallet(cfg, authUser.id);
      }

      const refResult = orderRow?.id
        ? await core.processOrderReferralLifecycle(cfg, { orderId: orderRow.id, orderCode })
        : { ok: true, action: 'skipped' };

      let commissionResult = null;
      if (orderRow?.id && total === 0 && appliedCredit > 0) {
        try {
          const commissionCore = require('../lib/commission-core');
          commissionResult = await commissionCore.processOrderCommissionLifecycle(
            commissionCore.getEnvConfig(cfg),
            {
              orderId: orderRow.id,
              orderCode,
              verificationSource: 'checkout_credit_settlement',
              verifiedAmountNGN: subtotal,
            }
          );
        } catch (_) {}
      }

      return {
        statusCode: 200,
        headers: core.CORS_HEADERS,
        body: JSON.stringify({
          ok: true,
          orderId: orderRow?.id || null,
          appliedStoreCredit: appliedCredit,
          creditValidationReason,
          referral: refResult,
          commission: commissionResult,
        }),
      };
    }

    if (action === 'admin_order_lifecycle') {
      const admin = await core.requireAdmin(event, cfg);
      const orderCode = String(body.orderCode || '').trim();
      if (!orderCode) return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'orderCode is required.' }) };

      const patch = { updated_at: new Date().toISOString() };
      if (['pending', 'paid', 'failed', 'refunded'].includes(body.paymentStatus)) {
        patch.payment_status = body.paymentStatus;
      }
      if (['Processing', 'Tailoring', 'Dispatched', 'In Transit', 'Delivered', 'Cancelled'].includes(body.deliveryStatus)) {
        patch.delivery_status = body.deliveryStatus;
      }

      const ordRows = await core.sbRequest(cfg, `/rest/v1/orders?order_code=eq.${encodeURIComponent(orderCode)}&select=id,payment_reference`, {}).catch(() => []);
      if (Array.isArray(ordRows) && ordRows[0]) {
        await core.sbRequest(cfg, `/rest/v1/orders?id=eq.${encodeURIComponent(ordRows[0].id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: patch,
        });
        const refRes = await core.processOrderReferralLifecycle(cfg, {
          orderId: ordRows[0].id,
          orderCode,
          actorUserId: admin.user.id,
          actorEmail: admin.profile.email,
        });
        let commRes = null;
        try {
          const commissionCore = require('../lib/commission-core');
          commRes = await commissionCore.processOrderCommissionLifecycle(
            commissionCore.getEnvConfig(cfg),
            {
              orderId: ordRows[0].id,
              orderCode,
              paymentReference: ordRows[0].payment_reference || '',
              verificationSource: 'admin_order_verification',
            }
          );
        } catch (commErr) {
          console.error('[referral-process-order] Commission lifecycle error:', commErr.message);
        }
        return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, ...refRes, commission: commRes }) };
      }
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, action: 'local_only_order' }) };
    }

    if (action === 'evaluate_order') {
      if (!isInternal) {
        await core.requireAdmin(event, cfg);
      }
      const res = await core.processOrderReferralLifecycle(cfg, {
        orderId: body.orderId || null,
        orderCode: body.orderCode || '',
      });
      let commRes = null;
      try {
        const commissionCore = require('../lib/commission-core');
        commRes = await commissionCore.processOrderCommissionLifecycle(
          commissionCore.getEnvConfig(cfg),
          {
            orderId: body.orderId || null,
            orderCode: body.orderCode || '',
            verificationSource: 'evaluate_order',
          }
        );
      } catch (_) {}
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ...res, commission: commRes }) };
    }

    return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Unsupported action.' }) };
  } catch (err) {
    return { statusCode: err.statusCode || 500, headers: core.CORS_HEADERS, body: JSON.stringify({ error: err.message || 'Failed to process referral order lifecycle.' }) };
  }
};
