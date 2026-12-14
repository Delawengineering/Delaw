// Jude IntelliSoft Limited — Netlify Function: seo-service-control
// Admin-only backend enforcement for activating/suspending individual SEO/GEO files,
// folders, categories, or entire websites. Never deletes existing SEO files.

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
  if (!uRes.ok) throw Object.assign(new Error('Invalid session.'), { statusCode: 401 });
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
    const { subscriptionId, scope, targetPath, folderName, category, enable, reason = '', notifyOwner = false, notificationType = '' } = body;

    if (!subscriptionId || !['file', 'folder', 'category', 'website'].includes(scope) || typeof enable !== 'boolean') {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Invalid control parameters.' }) };
    }

    const subRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${encodeURIComponent(subscriptionId)}&select=*,seo_clients(*)&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const subRows = await subRes.json().catch(() => []);
    const sub = Array.isArray(subRows) ? subRows[0] : null;
    if (!sub) return { statusCode: 404, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Subscription not found.' }) };

    if (enable && !sub.payment_eligible_for_activation && !body.adminOverride) {
      return {
        statusCode: 403,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Payment must be confirmed by administrator before activating SEO/GEO services.' }),
      };
    }

    const nowIso = new Date().toISOString();
    const patch = enable
      ? { is_enabled: true, execution_status: 'active', activated_at: nowIso, activated_by: admin.userId, suspension_reason: null }
      : { is_enabled: false, execution_status: 'suspended', suspended_at: nowIso, suspension_reason: reason || 'Suspended by administrator' };

    let filter = `subscription_id=eq.${encodeURIComponent(subscriptionId)}`;
    if (scope === 'file' && targetPath) filter += `&file_path=eq.${encodeURIComponent(targetPath)}`;
    if (scope === 'folder' && folderName) filter += `&folder_name=eq.${encodeURIComponent(folderName)}`;
    if (scope === 'category' && category) filter += `&category=eq.${encodeURIComponent(category)}`;

    await fetch(`${SUPABASE_URL}/rest/v1/seo_service_files?${filter}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify(patch),
    });

    if (scope === 'folder' || scope === 'category' || scope === 'website') {
      let svcFilter = `subscription_id=eq.${encodeURIComponent(subscriptionId)}`;
      if (scope === 'folder' && folderName) svcFilter += `&folder_name=eq.${encodeURIComponent(folderName)}`;
      if (scope === 'category' && category) svcFilter += `&category=eq.${encodeURIComponent(category)}`;
      await fetch(`${SUPABASE_URL}/rest/v1/seo_services?${svcFilter}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify(
          enable
            ? { is_enabled: true, activated_at: nowIso, activated_by: admin.userId, suspension_reason: null }
            : { is_enabled: false, suspended_at: nowIso, suspension_reason: reason || 'Suspended by administrator' }
        ),
      });
    }

    if (scope === 'website') {
      await fetch(`${SUPABASE_URL}/rest/v1/seo_subscriptions?id=eq.${encodeURIComponent(subscriptionId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({ status: enable ? 'active' : 'suspended', updated_at: nowIso }),
      });
    }

    await fetch(`${SUPABASE_URL}/rest/v1/seo_activity_logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      body: JSON.stringify({
        subscription_id: subscriptionId,
        actor_id: admin.userId,
        actor_email: admin.email,
        action: enable ? `SEO_SERVICE_ACTIVATED_${scope.toUpperCase()}` : `SEO_SERVICE_SUSPENDED_${scope.toUpperCase()}`,
        details: { scope, targetPath, folderName, category, reason },
      }),
    });

    // Optional Email Notification (A. Activation, F. Suspension, G. Reactivation)
    const tplKey = notificationType || (notifyOwner && scope === 'website' ? (enable ? (sub.status === 'suspended' ? 'service_reactivation' : 'subscription_activation') : 'service_suspension') : '');
    if (tplKey) {
      try {
        const origin = process.env.URL || 'https://delawengineering.netlify.app';
        const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
        const client = sub.seo_clients || {};
        const ownerEmail = client.owner_email || 'delawjoseph0@gmail.com';
        const tplRes = await fetch(`${SUPABASE_URL}/rest/v1/seo_email_templates?template_key=eq.${encodeURIComponent(tplKey)}&limit=1`, {
          headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        });
        const tplRows = await tplRes.json().catch(() => []);
        const tpl = Array.isArray(tplRows) ? tplRows[0] : null;
        if (!tpl || tpl.is_enabled !== false) {
          const vars = {
            owner_name: client.owner_name || 'Website Owner',
            website_domain: client.website_url || 'your website',
            amount_ngn: Number(sub.monthly_price_ngn || 0).toLocaleString(),
            due_date: sub.payment_due_date || '',
            payment_link: `${origin}/seo-geo-subscriptions.html?sub=${sub.id}`,
          };
          const render = (str) => String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => vars[k] ?? '');
          const defaultSubjects = {
            subscription_activation: 'Your SEO/GEO Subscription Is Now Active',
            service_suspension: 'Notice: Your SEO/GEO Maintenance Services Have Been Suspended',
            service_reactivation: 'Your SEO/GEO Services Have Been Reactivated',
          };
          const subject = tpl ? render(tpl.subject) : (defaultSubjects[tplKey] || 'SEO/GEO Service Status Update');
          const html = tpl ? render(tpl.html_body) : `<p>Dear ${vars.owner_name},</p><p>Your SEO/GEO service status for <strong>${vars.website_domain}</strong> is now <strong>${enable ? 'ACTIVE' : 'SUSPENDED'}</strong>.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`;
          const emailRes = await fetch(`${origin}/.netlify/functions/email-send`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
            body: JSON.stringify({ to: ownerEmail, toName: vars.owner_name, subject, html }),
          });
          await fetch(`${SUPABASE_URL}/rest/v1/seo_email_notifications`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
            body: JSON.stringify({
              subscription_id: subscriptionId,
              notification_type: tplKey,
              recipient_email: ownerEmail,
              subject,
              status: emailRes.ok ? 'accepted' : 'failed',
            }),
          });
        }
      } catch (_) {}
    }

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, enabled: enable, scope }) };
  } catch (err) {
    return { statusCode: err.statusCode || 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
