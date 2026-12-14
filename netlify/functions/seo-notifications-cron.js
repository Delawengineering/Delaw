// Jude IntelliSoft Limited — Netlify Function: seo-notifications-cron
// Evaluates subscription due dates & grace periods, generates payment reminders,
// dispatches automated emails (A-G) via email-send, and supports retrying failed notifications.

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-internal-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function renderTpl(str, vars) {
  return String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => vars[k] ?? '');
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST' && event.httpMethod !== 'GET') {
    return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase credentials missing.' }) };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const origin = process.env.URL || 'https://delawengineering.netlify.app';
    const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;

    // 1. Direct test / manual notification dispatch
    if (body.directNotification) {
      const { subscriptionId, to, subject, html, notificationType } = body.directNotification;
      const sendRes = await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({ to, subject, html }),
      });
      const sendData = await sendRes.json().catch(() => ({}));
      await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          subscription_id: subscriptionId || null,
          notification_type: notificationType || 'manual',
          recipient_email: to,
          subject,
          status: sendRes.ok ? 'accepted' : 'failed',
          provider_message_id: sendData.messageId || null,
          error_message: sendRes.ok ? null : (sendData.error || 'Send failed'),
        }),
      });
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: sendRes.ok, detail: sendData }) };
    }

    // 2. Retry failed notification
    if (body.retryNotificationId) {
      const nRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications?id=eq.${encodeURIComponent(body.retryNotificationId)}&limit=1`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      });
      const nRows = await nRes.json().catch(() => []);
      const notif = Array.isArray(nRows) ? nRows[0] : null;
      if (!notif) return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Notification not found.' }) };

      const html = `<p>Resent notification regarding: <strong>${notif.subject}</strong></p><p>Please log in to your <a href="${origin}/seo-geo-subscriptions.html">SEO/GEO Subscription Portal</a> to review your account.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`;
      const sendRes = await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({ to: notif.recipient_email, subject: notif.subject, html }),
      });
      const sendData = await sendRes.json().catch(() => ({}));
      await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications?id=eq.${notif.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          status: sendRes.ok ? 'accepted' : 'failed',
          provider_message_id: sendData.messageId || null,
          error_message: sendRes.ok ? null : (sendData.error || 'Retry failed'),
          sent_at: new Date().toISOString(),
        }),
      });
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: sendRes.ok }) };
    }

    // 3. Automated Batch Evaluation
    const [subRes, tplRes, setRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?select=*,seo_clients(*)`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      }),
      fetch(`${SUPABASE_URL}/rest/v1/seo_email_templates`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      }),
      fetch(`${SUPABASE_URL}/rest/v1/seo_billing_settings?id=eq.default&limit=1`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      }),
    ]);

    const subs = await subRes.json().catch(() => []);
    const tpls = await tplRes.json().catch(() => []);
    const settingsRows = await setRes.json().catch(() => []);
    const settings = Array.isArray(settingsRows) && settingsRows[0] ? settingsRows[0] : {};
    const tplMap = {};
    (Array.isArray(tpls) ? tpls : []).forEach((t) => { tplMap[t.template_key] = t; });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const recentCutoff = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

    let processed = 0;
    let remindersCreated = 0;
    let emailsSent = 0;

    for (const s of (Array.isArray(subs) ? subs : [])) {
      if (s.status === 'cancelled' || !s.payment_due_date) continue;
      processed++;
      const due = new Date(s.payment_due_date);
      due.setHours(0, 0, 0, 0);
      const diffDays = Math.round((due - today) / 86400000);
      const graceDays = Number(s.grace_period_days ?? settings.default_grace_period_days ?? 5);

      let stage = null;
      let tplKey = null;
      let defaultSubject = '';
      if (diffDays === 7) {
        stage = '7_days_before'; tplKey = 'upcoming_payment';
        defaultSubject = 'Reminder: Your SEO/GEO Subscription Is Due Soon';
      } else if (diffDays === 3) {
        stage = '3_days_before'; tplKey = 'upcoming_payment';
        defaultSubject = 'Reminder: Your SEO/GEO Subscription Is Due Soon';
      } else if (diffDays === 0) {
        stage = 'due_date'; tplKey = 'payment_due';
        defaultSubject = 'Your SEO/GEO Monthly Payment Is Due Today';
      } else if (diffDays < 0 && Math.abs(diffDays) <= graceDays) {
        stage = 'overdue'; tplKey = 'overdue_payment';
        defaultSubject = 'Action Required: Your SEO/GEO Subscription Payment Is Overdue';
        if (s.status === 'active' || s.status === 'pending_payment') {
          await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${s.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
            body: JSON.stringify({ status: 'grace_period', updated_at: new Date().toISOString() }),
          });
        }
      } else if (diffDays < 0 && Math.abs(diffDays) > graceDays) {
        stage = s.status === 'suspended' ? 'suspended' : 'grace_end';
        tplKey = s.status === 'suspended' ? 'service_suspension' : 'overdue_payment';
        defaultSubject = s.status === 'suspended'
          ? 'Notice: Your SEO/GEO Maintenance Services Have Been Suspended'
          : 'Action Required: Your SEO/GEO Subscription Payment Is Overdue';
        if (s.status !== 'suspended' && s.status !== 'overdue' && s.status !== 'awaiting_admin_confirmation') {
          await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${s.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
            body: JSON.stringify({ status: 'overdue', updated_at: new Date().toISOString() }),
          });
        }
      }

      if (!stage) continue;

      // Avoid duplicate reminder for same subscription + stage within 24 hours
      const dupRes = await fetch(
        `${SUPABASE_URL}/rest/v1/seo_payment_reminders?subscription_id=eq.${s.id}&reminder_stage=eq.${stage}&created_at=gte.${encodeURIComponent(recentCutoff)}&limit=1`,
        { headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` } }
      );
      const dupRows = await dupRes.json().catch(() => []);
      if (Array.isArray(dupRows) && dupRows.length > 0) continue;

      const tpl = tplMap[tplKey];
      const shouldSendEmail = !tpl || tpl.is_enabled !== false;

      await fetch(`${SUPABASE_URL}/rest/v1/seo_payment_reminders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({ subscription_id: s.id, reminder_stage: stage, email_sent: shouldSendEmail }),
      });
      remindersCreated++;

      if (shouldSendEmail) {
        const client = s.seo_clients || {};
        const to = client.owner_email || settings.default_owner_notification_email || 'delawjoseph0@gmail.com';
        const vars = {
          owner_name: client.owner_name || 'Website Owner',
          website_domain: client.website_url || 'your website',
          amount_ngn: Number(s.monthly_price_ngn || 0).toLocaleString(),
          due_date: s.payment_due_date,
          payment_link: `${origin}/seo-geo-subscriptions.html?sub=${s.id}`,
        };
        const subject = tpl ? renderTpl(tpl.subject, vars) : defaultSubject;
        const html = tpl
          ? renderTpl(tpl.html_body, vars)
          : `<p>Dear ${vars.owner_name},</p><p>Subscription reminder (${stage.replace(/_/g, ' ')}) for <strong>${vars.website_domain}</strong>.</p><p><strong>Amount:</strong> ₦${vars.amount_ngn}<br><strong>Due Date:</strong> ${vars.due_date}</p><p><a href="${vars.payment_link}">Open Payment Portal</a></p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`;

        const sendRes = await fetch(`${origin}/.netlify/functions/email-send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
          body: JSON.stringify({ to, toName: vars.owner_name, subject, html }),
        });
        if (sendRes.ok) emailsSent++;
        await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
          body: JSON.stringify({
            subscription_id: s.id,
            notification_type: tplKey || stage,
            recipient_email: to,
            subject,
            status: sendRes.ok ? 'accepted' : 'failed',
          }),
        });
      }
    }

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, processed, remindersCreated, emailsSent }) };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
