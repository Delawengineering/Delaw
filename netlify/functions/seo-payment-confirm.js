// Jude IntelliSoft Limited — Netlify Function: seo-payment-confirm
// Admin-only endpoint to CONFIRM or REJECT an SEO/GEO payment, update expiry,
// unlock service activation eligibility, and dispatch Payment Confirmation Email.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

async function requireAdmin(headers, SUPABASE_URL, SERVICE_KEY) {
  const authHeader = headers.authorization || headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw Object.assign(new Error('Missing Authorization header.'), { statusCode: 401 });

  const uRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!uRes.ok) throw Object.assign(new Error('Invalid or expired session.'), { statusCode: 401 });
  const user = await uRes.json();

  const pRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}&select=role,email`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  const pRows = await pRes.json().catch(() => []);
  if (!Array.isArray(pRows) || pRows[0]?.role !== 'admin') {
    throw Object.assign(new Error('Administrator role required.'), { statusCode: 403 });
  }
  return { userId: user.id, email: user.email || pRows[0]?.email };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase credentials missing.' }) };
  }

  try {
    const admin = await requireAdmin(event.headers || {}, SUPABASE_URL, SERVICE_KEY);
    const body = JSON.parse(event.body || '{}');
    const paymentId = String(body.paymentId || '').trim();
    const decision = String(body.decision || '').toLowerCase(); // 'confirm' | 'reject'
    const rejectionReason = String(body.rejectionReason || '').trim();

    if (!paymentId || !['confirm', 'reject'].includes(decision)) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'paymentId and decision (confirm|reject) are required.' }) };
    }

    const payRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_payments?id=eq.${encodeURIComponent(paymentId)}&select=*,seo_subscriptions(*,seo_clients(*))&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const payRows = await payRes.json().catch(() => []);
    const payment = Array.isArray(payRows) ? payRows[0] : null;
    if (!payment) return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Payment not found.' }) };

    const now = new Date();
    const nowIso = now.toISOString();
    const sub = payment.seo_subscriptions;
    const client = sub?.seo_clients;
    const ownerEmail = client?.owner_email || 'delawjoseph0@gmail.com';

    if (decision === 'confirm') {
      const nextDue = new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10);
      const receiptNumber = 'JUDE-RCPT-' + Date.now().toString().slice(-6);

      await fetch(`${SUPABASE_URL}/rest/v1/seo_payments?id=eq.${payment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          status: 'confirmed',
          confirmed_at: nowIso,
          confirmed_by: admin.userId,
          receipt_number: receiptNumber,
        }),
      });

      await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${payment.subscription_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          status: 'active',
          payment_eligible_for_activation: true,
          last_payment_date: nowIso,
          payment_due_date: nextDue,
          renewal_date: nextDue,
          updated_at: nowIso,
        }),
      });

      await fetch(`${SUPABASE_URL}/rest/v1/seo_activity_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          subscription_id: payment.subscription_id,
          actor_id: admin.userId,
          actor_email: admin.email,
          action: 'PAYMENT_CONFIRMED_BY_ADMIN',
          details: { paymentId: payment.id, reference: payment.transaction_reference, receiptNumber, nextDue },
        }),
      });

      // Send E. Payment Confirmation Email (using template from seo_email_templates if configured)
      try {
        const origin = process.env.URL || 'https://delawengineering.netlify.app';
        const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
        const tplRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_email_templates?template_key=eq.payment_confirmation&limit=1`, {
          headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        });
        const tplRows = await tplRes.json().catch(() => []);
        const tpl = Array.isArray(tplRows) ? tplRows[0] : null;
        if (!tpl || tpl.is_enabled !== false) {
          const vars = {
            owner_name: client?.owner_name || 'Website Owner',
            website_domain: client?.website_url || 'your website',
            amount_ngn: Number(payment.amount_ngn).toLocaleString(),
            transaction_reference: payment.transaction_reference,
            payment_date: now.toLocaleDateString(),
            receipt_number: receiptNumber,
            due_date: nextDue,
          };
          const render = (str) => String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => vars[k] ?? '');
          const subject = tpl ? render(tpl.subject) : 'Your SEO/GEO Payment Has Been Confirmed';
          const html = tpl
            ? render(tpl.html_body)
            : `<p>Dear ${vars.owner_name},</p><p>Your SEO/GEO subscription payment for <strong>${vars.website_domain}</strong> has been confirmed.</p><p><strong>Amount Received:</strong> ₦${vars.amount_ngn}<br><strong>Transaction Reference:</strong> ${vars.transaction_reference}<br><strong>Payment Date:</strong> ${vars.payment_date}<br><strong>Receipt Number:</strong> ${vars.receipt_number}<br><strong>Updated Expiry / Next Due Date:</strong> ${vars.due_date}</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`;
          const emailRes = await fetch(`${origin}/.netlify/functions/email-send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
            body: JSON.stringify({ to: ownerEmail, toName: vars.owner_name, subject, html }),
          });
          await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
            body: JSON.stringify({
              subscription_id: payment.subscription_id,
              notification_type: 'payment_confirmation',
              recipient_email: ownerEmail,
              subject,
              status: emailRes.ok ? 'accepted' : 'failed',
            }),
          });
        }
      } catch (_) {}

      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, status: 'confirmed', receiptNumber, nextDue }) };
    }

    // Reject payment
    await fetch(`${SUPABASE_URL}/rest/v1/seo_payments?id=eq.${payment.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ status: 'rejected', rejection_reason: rejectionReason || 'Rejected by administrator' }),
    });
    await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${payment.subscription_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({ status: 'pending_payment', updated_at: nowIso }),
    });
    await fetch(`${SUPABASE_URL}/rest/v1/seo_activity_logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        subscription_id: payment.subscription_id,
        actor_id: admin.userId,
        actor_email: admin.email,
        action: 'PAYMENT_REJECTED_BY_ADMIN',
        details: { paymentId: payment.id, rejectionReason },
      }),
    });

    try {
      const origin = process.env.URL || 'https://delawengineering.netlify.app';
      const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
      const subject = 'SEO/GEO Payment Verification Update — Action Required';
      const html = `<p>Dear ${client?.owner_name || 'Website Owner'},</p><p>Your payment reference <strong>${payment.transaction_reference}</strong> for <strong>${client?.website_url || 'your website'}</strong> could not be confirmed.</p><p><strong>Reason:</strong> ${rejectionReason || 'Verification rejected by administrator.'}</p><p>Please contact Jude IntelliSoft Limited on 09015092132 or Oladelejude@yahoo.com for assistance.</p>`;
      const emailRes = await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({ to: ownerEmail, toName: client?.owner_name || ownerEmail, subject, html }),
      });
      await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          subscription_id: payment.subscription_id,
          notification_type: 'payment_rejected',
          recipient_email: ownerEmail,
          subject,
          status: emailRes.ok ? 'accepted' : 'failed',
        }),
      });
    } catch (_) {}

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, status: 'rejected' }) };
  } catch (err) {
    return { statusCode: err.statusCode || 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
