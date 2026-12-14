#!/usr/bin/env node
/**
 * Automated Verification Suite — Developer 10% Commission & Shop Owner Notification System
 * Tests: calculation accuracy, shipping/tax exclusion, discounted subtotal, Paystack verify/webhook,
 * pending/failed exclusion, idempotent deduplication, refund/chargeback reversals, daily reminders,
 * exact Shop Owner & Developer email formatting, and strict Developer vs Shop Owner role controls.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const core = require('../netlify/lib/commission-core');
const commissionAdmin = require('../netlify/functions/commission-admin');
const paystackVerify = require('../netlify/functions/paystack-verify');
const paystackWebhook = require('../netlify/functions/paystack-webhook');
const referralOrder = require('../netlify/functions/referral-process-order');
const cronFn = require('../netlify/functions/commission-reminders-cron');

function createMockBackend() {
  const db = {
    profiles: [
      { id: 'dev-uuid-1', email: 'Oladelejude@yahoo.com', full_name: 'Jude IntelliSoft', role: 'admin', admin_role: 'developer' },
      { id: 'owner-uuid-2', email: 'delawjoseph0@gmail.com', full_name: 'DE LAW Shop Owner', role: 'admin', admin_role: 'shop_owner' },
      { id: 'cust-uuid-3', email: 'customer@example.com', full_name: 'Tunde Client', role: 'customer', admin_role: null },
    ],
    orders: [
      {
        id: 'ord-100',
        order_code: 'DLW-100001',
        user_id: 'cust-uuid-3',
        customer_name: 'Adebayo Kunle',
        customer_email: 'adebayo@example.com',
        customer_phone: '08030000001',
        subtotal_ngn: 100000,
        discount_ngn: 0,
        logistics_ngn: 5000,
        tax_ngn: 7500,
        total_ngn: 112500,
        payment_method: 'PAYSTACK',
        payment_reference: 'PSK-TEST-100',
        payment_status: 'pending',
        delivery_status: 'Processing',
      },
      {
        id: 'ord-200',
        order_code: 'DLW-200002',
        user_id: 'cust-uuid-3',
        customer_name: 'Chioma Okafor',
        customer_email: 'chioma@example.com',
        customer_phone: '08030000002',
        subtotal_ngn: 120000,
        discount_ngn: 20000,
        logistics_ngn: 3500,
        tax_ngn: 5000,
        total_ngn: 108500,
        payment_method: 'PAYSTACK',
        payment_reference: 'PSK-TEST-200',
        payment_status: 'paid',
        delivery_status: 'Processing',
      },
      {
        id: 'ord-300-fail',
        order_code: 'DLW-300003',
        customer_name: 'Failed Order Client',
        customer_email: 'fail@example.com',
        subtotal_ngn: 50000,
        discount_ngn: 0,
        logistics_ngn: 2500,
        tax_ngn: 0,
        total_ngn: 52500,
        payment_method: 'PAYSTACK',
        payment_reference: 'PSK-FAIL-300',
        payment_status: 'pending',
        delivery_status: 'Processing',
      },
    ],
    order_items: [
      { id: 'oi-1', order_id: 'ord-100', product_id: 'p1', product_name: '5HP Motor Rewinding', quantity: 1, unit_price_ngn: 100000, line_total_ngn: 100000 },
      { id: 'oi-2a', order_id: 'ord-200', product_id: 'p2', product_name: '5kVA Inverter Service', quantity: 1, unit_price_ngn: 80000, line_total_ngn: 80000 },
      { id: 'oi-2b', order_id: 'ord-200', product_id: 'p3', product_name: '2HP Submersible Pump Seal', quantity: 2, unit_price_ngn: 20000, line_total_ngn: 40000 },
      { id: 'oi-3', order_id: 'ord-300-fail', product_id: 'p4', product_name: 'Generator AVR Replacement', quantity: 1, unit_price_ngn: 50000, line_total_ngn: 50000 },
    ],
    developer_commissions: [],
    commission_settlement_payments: [],
    commission_notification_logs: [],
    commission_settings: [
      {
        id: 'default',
        commission_rate: 10,
        developer_email: 'Oladelejude@yahoo.com',
        shop_owner_email: 'delawjoseph0@gmail.com',
        overdue_after_days: 3,
        reminder_frequency_hours: 24,
        reminders_enabled: true,
      },
    ],
    email_settings: [
      { id: 'default', provider: 'resend', sender_name: 'DE LAW Engineering', sender_email: 'delawjoseph0@gmail.com', reply_to_email: 'delawjoseph0@gmail.com' },
    ],
    email_logs: [],
    referral_settings: [],
    referrals: [],
    reward_transactions: [],
  };

  const sentEmails = [];
  let seq = 1;

  function parseFilters(searchParams, tableRows) {
    let rows = tableRows.slice();
    for (const [k, raw] of searchParams.entries()) {
      if (['select', 'order', 'limit'].includes(k)) continue;
      if (raw.startsWith('eq.')) {
        const val = raw.slice(3);
        rows = rows.filter((r) => String(r[k]) === val);
      } else if (raw.startsWith('in.(') && raw.endsWith(')')) {
        const vals = raw.slice(4, -1).split(',').map((s) => s.replace(/^"|"$/g, '').trim());
        rows = rows.filter((r) => vals.includes(String(r[k])));
      } else if (raw.startsWith('neq.')) {
        const val = raw.slice(4);
        rows = rows.filter((r) => String(r[k]) !== val);
      }
    }
    const orderParam = searchParams.get('order');
    if (orderParam && orderParam.includes('.desc')) {
      const col = orderParam.split('.')[0];
      rows.sort((a, b) => new Date(b[col] || 0) - new Date(a[col] || 0));
    }
    const limitParam = parseInt(searchParams.get('limit') || '0', 10);
    if (limitParam > 0) rows = rows.slice(0, limitParam);
    return rows;
  }

  const mockFetch = async (url, opts = {}) => {
    const u = String(url);
    const method = (opts.method || 'GET').toUpperCase();

    // Paystack verify mock
    if (u.startsWith('https://api.paystack.co/transaction/verify/')) {
      const ref = decodeURIComponent(u.split('/').pop());
      const ord = db.orders.find((o) => o.payment_reference === ref);
      if (!ord || ref === 'PSK-FAIL-300') {
        return { ok: true, status: 200, text: async () => JSON.stringify({ status: false, message: 'Transaction failed' }), json: async () => ({ status: false, message: 'Transaction failed' }) };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ status: true, data: { status: 'success', amount: ord.total_ngn * 100, currency: 'NGN', reference: ref } }),
        json: async () => ({ status: true, data: { status: 'success', amount: ord.total_ngn * 100, currency: 'NGN', reference: ref } }),
      };
    }

    // Resend email mock
    if (u === 'https://api.resend.com/emails') {
      const body = JSON.parse(opts.body || '{}');
      const id = `msg-${seq++}`;
      sentEmails.push({ ...body, id });
      return { ok: true, status: 200, text: async () => JSON.stringify({ id }), json: async () => ({ id }) };
    }

    // Supabase Auth user lookup mock
    if (u.endsWith('/auth/v1/user')) {
      const auth = (opts.headers && (opts.headers.Authorization || opts.headers.authorization)) || '';
      const token = auth.replace(/^Bearer\s+/i, '').trim();
      const map = {
        'token-dev': { id: 'dev-uuid-1', email: 'Oladelejude@yahoo.com' },
        'token-owner': { id: 'owner-uuid-2', email: 'delawjoseph0@gmail.com' },
        'token-cust': { id: 'cust-uuid-3', email: 'customer@example.com' },
      };
      if (!map[token]) {
        return { ok: false, status: 401, text: async () => JSON.stringify({ error: 'Invalid token' }), json: async () => ({ error: 'Invalid token' }) };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify(map[token]), json: async () => map[token] };
    }

    // Supabase PostgREST mock
    if (u.includes('/rest/v1/')) {
      const parsed = new URL(u);
      const table = parsed.pathname.split('/rest/v1/')[1];
      if (!db[table]) db[table] = [];

      if (method === 'GET') {
        const resRows = parseFilters(parsed.searchParams, db[table]);
        return { ok: true, status: 200, text: async () => JSON.stringify(resRows), json: async () => resRows };
      }

      if (method === 'POST') {
        const payload = JSON.parse(opts.body || '{}');
        const arr = Array.isArray(payload) ? payload : [payload];
        const inserted = [];
        for (const item of arr) {
          // Enforce DB unique constraints for developer_commissions & notification logs
          if (table === 'developer_commissions' && item.entry_type === 'commission') {
            if (db.developer_commissions.some((r) => r.entry_type === 'commission' && (r.order_id === item.order_id || r.payment_reference === item.payment_reference))) {
              return { ok: false, status: 409, text: async () => JSON.stringify({ message: 'duplicate key value violates unique constraint' }), json: async () => ({ message: 'duplicate' }) };
            }
          }
          if (table === 'commission_notification_logs' && db.commission_notification_logs.some((r) => r.event_key === item.event_key)) {
            return { ok: false, status: 409, text: async () => JSON.stringify({ message: 'duplicate notification event_key' }), json: async () => ({ message: 'duplicate' }) };
          }
          const rec = { id: item.id || `${table}-${seq++}`, created_at: item.created_at || new Date().toISOString(), ...item };
          db[table].push(rec);
          inserted.push(rec);
        }
        return { ok: true, status: 201, text: async () => JSON.stringify(inserted), json: async () => inserted };
      }

      if (method === 'PATCH') {
        const patch = JSON.parse(opts.body || '{}');
        const matched = parseFilters(parsed.searchParams, db[table]);
        matched.forEach((row) => Object.assign(row, patch));
        return { ok: true, status: 200, text: async () => JSON.stringify(matched), json: async () => matched };
      }
    }

    throw new Error(`Unexpected fetch URL in mock: ${method} ${u}`);
  };

  return { db, sentEmails, mockFetch };
}

test('1. Calculation basis: 10% per item, discounted product subtotal excluding shipping & tax', () => {
  const simple = core.calculateCommissionBreakdown([
    { product_id: 'a', product_name: 'Motor Rewind', quantity: 1, unit_price_ngn: 100000 },
  ]);
  assert.equal(simple.productSubtotalNGN, 100000);
  assert.equal(simple.developerCommissionAmount, 10000);
  assert.equal(simple.shopOwnerRemainingAmount, 90000);

  // Multi-product with ₦20,000 discount on ₦120,000 gross = ₦100,000 net subtotal (shipping & tax excluded)
  const multi = core.calculateCommissionBreakdown(
    [
      { product_id: 'p1', product_name: 'Item A', quantity: 1, unit_price_ngn: 80000 },
      { product_id: 'p2', product_name: 'Item B', quantity: 2, unit_price_ngn: 20000 },
    ],
    { discountNGN: 20000 }
  );
  assert.equal(multi.grossSubtotalNGN, 120000);
  assert.equal(multi.productSubtotalNGN, 100000);
  assert.equal(multi.developerCommissionAmount, 10000);
  assert.equal(multi.shopOwnerRemainingAmount, 90000);
  assert.equal(multi.productDetails.length, 2);
});

test('2. Verified payment creates 10% commission, sends exact Shop Owner + Developer emails, and is strictly idempotent', async () => {
  const { db, sentEmails, mockFetch } = createMockBackend();
  const prevFetch = global.fetch;
  global.fetch = mockFetch;
  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_mock_secret';
  process.env.RESEND_API_KEY = 're_test_mock';
  process.env.INTERNAL_EMAIL_SECRET = 'mock-internal-secret';

  try {
    // 2a. Verify Paystack transaction for ord-100 (₦100,000 product + ₦5,000 shipping + ₦7,500 tax = ₦112,500 paid)
    const verifyRes = await paystackVerify.handler({
      httpMethod: 'GET',
      queryStringParameters: { reference: 'PSK-TEST-100' },
    });
    assert.equal(verifyRes.statusCode, 200);
    const verifyJson = JSON.parse(verifyRes.body);
    assert.equal(verifyJson.verified, true);
    assert.equal(verifyJson.commissionRecorded, true);

    assert.equal(db.developer_commissions.length, 1);
    const comm = db.developer_commissions[0];
    assert.equal(comm.order_code, 'DLW-100001');
    assert.equal(comm.product_subtotal_ngn, 100000);
    assert.equal(comm.commission_percentage, 10);
    assert.equal(comm.developer_commission_amount, 10000);
    assert.equal(comm.shop_owner_remaining_amount, 90000);
    assert.equal(comm.commission_payment_status, 'Pending');
    assert.equal(comm.developer_email, 'Oladelejude@yahoo.com');
    assert.equal(comm.shop_owner_email, 'delawjoseph0@gmail.com');

    // Verify exact Shop Owner & Developer emails dispatched
    assert.equal(sentEmails.length, 2);
    const ownerEmail = sentEmails.find((e) => e.to.includes('delawjoseph0@gmail.com'));
    const devEmail = sentEmails.find((e) => e.to.includes('Oladelejude@yahoo.com'));
    assert.ok(ownerEmail, 'Shop Owner email sent');
    assert.equal(ownerEmail.subject, "New Successful Order – Developer's 10% Commission Payable");
    assert.match(ownerEmail.text, /Transaction Reference: PSK-TEST-100/);
    assert.match(ownerEmail.text, /Order Number: DLW-100001/);
    assert.match(ownerEmail.text, /Total Product Amount: ₦100,000/);
    assert.match(ownerEmail.text, /Developer Commission Rate: 10%/);
    assert.match(ownerEmail.text, /Developer Commission Payable: ₦10,000/);
    assert.match(ownerEmail.text, /Shop Owner's Remaining Amount: ₦90,000/);
    assert.match(ownerEmail.text, /Payment Status: SUCCESSFUL/);
    assert.match(ownerEmail.text, /IMPORTANT PAYMENT NOTICE:/);

    assert.ok(devEmail, 'Developer email sent');
    assert.match(devEmail.text, /Customer Order Number: DLW-100001/);
    assert.match(devEmail.text, /10% Commission Earned: ₦10,000/);
    assert.match(devEmail.text, /Shop Owner's Commission Payment Status: Pending/);

    // 2b. Duplicate Paystack webhook replay MUST NOT duplicate commission or emails
    const payload = JSON.stringify({ event: 'charge.success', data: { reference: 'PSK-TEST-100', amount: 11250000 } });
    const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(payload).digest('hex');
    const webhookRes = await paystackWebhook.handler({
      httpMethod: 'POST',
      headers: { 'x-paystack-signature': sig },
      body: payload,
    });
    assert.equal(webhookRes.statusCode, 200);
    assert.equal(db.developer_commissions.length, 1, 'No duplicate commission created');
    assert.equal(sentEmails.length, 2, 'No duplicate emails sent');
  } finally {
    global.fetch = prevFetch;
  }
});

test('3. Failed and pending orders never create commissions or send notifications', async () => {
  const { db, sentEmails, mockFetch } = createMockBackend();
  const prevFetch = global.fetch;
  global.fetch = mockFetch;
  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_mock_secret';
  process.env.RESEND_API_KEY = 're_test_mock';

  try {
    // Pending order direct check
    const cfg = core.getEnvConfig();
    const pendingRes = await core.processOrderCommissionLifecycle(cfg, { orderId: 'ord-300-fail' });
    assert.equal(pendingRes.action, 'skipped_unpaid');
    assert.equal(db.developer_commissions.length, 0);
    assert.equal(sentEmails.length, 0);

    // Webhook charge.failed
    const payload = JSON.stringify({ event: 'charge.failed', data: { reference: 'PSK-FAIL-300' } });
    const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(payload).digest('hex');
    const res = await paystackWebhook.handler({
      httpMethod: 'POST',
      headers: { 'x-paystack-signature': sig },
      body: payload,
    });
    assert.equal(res.statusCode, 200);
    assert.equal(db.orders.find((o) => o.id === 'ord-300-fail').payment_status, 'failed');
    assert.equal(db.developer_commissions.length, 0);
    assert.equal(sentEmails.length, 0);
  } finally {
    global.fetch = prevFetch;
  }
});

test('4. Refund & chargeback reverse commissions cleanly and zero out net payable without double-reversal', async () => {
  const { db, mockFetch } = createMockBackend();
  const prevFetch = global.fetch;
  global.fetch = mockFetch;
  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_mock_secret';
  process.env.RESEND_API_KEY = 're_test_mock';

  try {
    const cfg = core.getEnvConfig();
    // Record commission for discounted multi-item paid order ord-200 (₦120k - ₦20k discount = ₦100k -> ₦10k comm)
    const recRes = await core.processOrderCommissionLifecycle(cfg, { orderId: 'ord-200', verificationSource: 'paystack_verify' });
    assert.equal(recRes.commission.developer_commission_amount, 10000);

    // Refund webhook triggers reversal
    const payload = JSON.stringify({ event: 'refund.processed', data: { transaction_reference: 'PSK-TEST-200' } });
    const sig = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(payload).digest('hex');
    await paystackWebhook.handler({ httpMethod: 'POST', headers: { 'x-paystack-signature': sig }, body: payload });

    // Replay refund webhook -> idempotent, must NOT add second reversal
    await paystackWebhook.handler({ httpMethod: 'POST', headers: { 'x-paystack-signature': sig }, body: payload });

    const reversals = db.developer_commissions.filter((r) => r.entry_type === 'reversal');
    assert.equal(reversals.length, 1);
    assert.equal(reversals[0].developer_commission_amount, -10000);

    const summary = core.summarizeLedger(db.developer_commissions, []);
    assert.equal(summary.outstandingDeveloperCommission, 0);
  } finally {
    global.fetch = prevFetch;
  }
});

test('5. Role separation & security: Shop Owner cannot alter 10% rate or mark Paid; Developer confirms settlement; daily reminders deduplicated', async () => {
  const { db, sentEmails, mockFetch } = createMockBackend();
  const prevFetch = global.fetch;
  global.fetch = mockFetch;
  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  process.env.RESEND_API_KEY = 're_test_mock';
  process.env.INTERNAL_EMAIL_SECRET = 'mock-internal-secret';

  try {
    const cfg = core.getEnvConfig();
    const res = await core.processOrderCommissionLifecycle(cfg, { orderId: 'ord-200' });
    const commId = res.commission.id;

    // Make due_date past due to test Overdue + daily reminder deduplication
    db.developer_commissions[0].due_date = new Date(Date.now() - 86400000).toISOString();
    sentEmails.length = 0;

    // Run daily reminder cron twice on same day -> marks Overdue and sends ONLY 1 reminder
    const rem1 = await cronFn.handler({ headers: { 'x-internal-secret': 'mock-internal-secret' }, httpMethod: 'POST', body: '{}' });
    assert.equal(rem1.statusCode, 200);
    assert.equal(JSON.parse(rem1.body).remindersSent, 1);
    assert.equal(db.developer_commissions[0].commission_payment_status, 'Overdue');

    const rem2 = await cronFn.handler({ headers: { 'x-internal-secret': 'mock-internal-secret' }, httpMethod: 'POST', body: '{}' });
    assert.equal(JSON.parse(rem2.body).remindersSent, 0);

    // Unauthenticated rejected 401
    const unauth = await commissionAdmin.handler({ httpMethod: 'GET', headers: {} });
    assert.equal(unauth.statusCode, 401);

    // Customer rejected 403
    const cust = await commissionAdmin.handler({ httpMethod: 'GET', headers: { Authorization: 'Bearer token-cust' } });
    assert.equal(cust.statusCode, 403);

    // Shop Owner rejected if trying to tamper with rate or confirm_paid
    const rateTamper = await commissionAdmin.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-owner' },
      body: JSON.stringify({ action: 'update_commission_settings', commissionRate: 5 }),
    });
    assert.equal(rateTamper.statusCode, 403);

    const ownerTryPaid = await commissionAdmin.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-owner' },
      body: JSON.stringify({ action: 'confirm_paid', commissionIds: [commId] }),
    });
    assert.equal(ownerTryPaid.statusCode, 403);

    // Shop Owner submits payment proof -> pending_verification (not Paid yet)
    const submitRes = await commissionAdmin.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-owner' },
      body: JSON.stringify({
        action: 'submit_settlement_payment',
        commissionIds: [commId],
        paymentReference: 'OPAY-SETTLE-777',
        paymentMethod: 'OPay Transfer',
      }),
    });
    assert.equal(submitRes.statusCode, 200);
    const submitBody = JSON.parse(submitRes.body);
    assert.equal(submitBody.settlement.status, 'pending_verification');
    assert.equal(db.developer_commissions[0].commission_payment_status, 'Overdue');

    // Developer confirms settlement -> marks commission Paid & updates settlement history
    const devConfirm = await commissionAdmin.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-dev' },
      body: JSON.stringify({ action: 'confirm_paid', settlementId: submitBody.settlement.id }),
    });
    assert.equal(devConfirm.statusCode, 200);
    assert.equal(db.developer_commissions[0].commission_payment_status, 'Paid');
    assert.equal(db.developer_commissions[0].commission_payment_reference, 'OPAY-SETTLE-777');
    assert.equal(db.commission_settlement_payments[0].status, 'confirmed');
  } finally {
    global.fetch = prevFetch;
  }
});

test('6. Manual transfer order verified by Shop Owner via admin_order_lifecycle creates 10% commission and sends both emails; admin refund reverses it', async () => {
  const { db, sentEmails, mockFetch } = createMockBackend();
  const prevFetch = global.fetch;
  global.fetch = mockFetch;
  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock-service-key';
  process.env.RESEND_API_KEY = 're_test_mock';
  process.env.INTERNAL_EMAIL_SECRET = 'mock-internal-secret';

  db.orders.push({
    id: 'ord-400-bank',
    order_code: 'DLW-400004',
    customer_name: 'Sadiq Ibrahim',
    customer_email: 'sadiq@example.com',
    subtotal_ngn: 250000,
    discount_ngn: 0,
    logistics_ngn: 10000,
    tax_ngn: 0,
    total_ngn: 260000,
    payment_method: 'TRANSFER',
    payment_reference: 'DLW-400004-REF',
    payment_status: 'pending',
    delivery_status: 'Processing',
  });
  db.order_items.push({
    id: 'oi-4',
    order_id: 'ord-400-bank',
    product_id: 'p-solar',
    product_name: '10kVA Solar Hybrid Installation',
    quantity: 1,
    unit_price_ngn: 250000,
    line_total_ngn: 250000,
  });

  try {
    // Shop Owner marks transfer order paid
    const markPaid = await referralOrder.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-owner' },
      body: JSON.stringify({
        action: 'admin_order_lifecycle',
        orderCode: 'DLW-400004',
        paymentStatus: 'paid',
        deliveryStatus: 'Processing',
      }),
    });
    assert.equal(markPaid.statusCode, 200);
    const body = JSON.parse(markPaid.body);
    assert.equal(body.commission.action, 'commission_recorded');
    assert.equal(db.developer_commissions.length, 1);
    assert.equal(db.developer_commissions[0].developer_commission_amount, 25000);
    assert.equal(db.developer_commissions[0].shop_owner_remaining_amount, 225000);
    assert.equal(sentEmails.length, 2);

    // Admin marks order refunded -> creates negative reversal row
    const markRefund = await referralOrder.handler({
      httpMethod: 'POST',
      headers: { Authorization: 'Bearer token-owner' },
      body: JSON.stringify({
        action: 'admin_order_lifecycle',
        orderCode: 'DLW-400004',
        paymentStatus: 'refunded',
        deliveryStatus: 'Cancelled',
      }),
    });
    assert.equal(markRefund.statusCode, 200);
    const reversals = db.developer_commissions.filter((r) => r.entry_type === 'reversal');
    assert.equal(reversals.length, 1);
    assert.equal(reversals[0].developer_commission_amount, -25000);
  } finally {
    global.fetch = prevFetch;
  }
});

