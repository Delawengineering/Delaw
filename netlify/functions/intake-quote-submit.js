// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: intake-quote-submit
// Securely validates, persists to Supabase (direct_intake_requests / service_quotation_requests),
// generates pre-filled WhatsApp dispatch URL, and dispatches server-side Email alerts.
// Secrets stay strictly in process.env.

const crypto = require('crypto');

const WORKSHOP_WHATSAPP = '2348167404788';
const DEFAULT_SHOP_OWNER_EMAIL = 'delawjoseph0@gmail.com';
const VALID_FORM_TYPES = new Set(['direct_intake', 'service_quotation']);
const VALID_STATUSES = new Set(['new', 'contacted', 'quoted', 'scheduled', 'closed']);

function getCorsHeaders(event, requireStrictOrigin = false) {
  const reqOrigin = (event && event.headers && (event.headers.origin || event.headers.Origin)) || '';
  const allowOrigin = reqOrigin || (requireStrictOrigin ? 'https://delawengineering.netlify.app' : '*');
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Vary': 'Origin',
    'Content-Type': 'application/json',
  };
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(val, maxLen) {
  return String(val ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim());
}

function formatWaDigits(rawPhone) {
  let digits = String(rawPhone || '').replace(/\D+/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '234' + digits.slice(1);
  }
  return digits || WORKSHOP_WHATSAPP;
}

function generateRequestCode(formType) {
  const prefix = formType === 'direct_intake' ? 'INT' : 'SQT';
  const ts = Date.now().toString(36).toUpperCase().slice(-4);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

function validateSubmission(rawBody) {
  const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
  const formType = String(body.formType || '').trim();
  if (!VALID_FORM_TYPES.has(formType)) {
    return { ok: false, error: 'Invalid formType. Must be direct_intake or service_quotation.' };
  }

  const name = cleanText(body.name, 120);
  const phone = cleanText(body.phone, 30);
  const email = cleanText(body.email, 160);
  const scope = cleanText(body.scope, 160) || 'General Engineering Service';
  const location = cleanText(body.location, 160);
  const notes = cleanText(body.notes, 2500);
  const sourcePage = cleanText(body.sourcePage, 80).replace(/[^a-zA-Z0-9._/-]/g, '')
    || (formType === 'direct_intake' ? 'home-4.html' : 'contact.html');

  if (name.length < 2) {
    return { ok: false, error: 'Please provide your full name (at least 2 characters).' };
  }
  const phoneDigits = phone.replace(/\D+/g, '');
  if (phoneDigits.length < 7 || phoneDigits.length > 16) {
    return { ok: false, error: 'Please provide a valid phone or WhatsApp number.' };
  }
  if (email && !isValidEmail(email)) {
    return { ok: false, error: 'Please provide a valid email address or leave email blank.' };
  }
  if (notes.length < 3) {
    return { ok: false, error: 'Please describe your equipment fault, rating, or project scope.' };
  }

  return {
    ok: true,
    data: { formType, name, phone, email: email || null, scope, location: location || null, notes, sourcePage },
  };
}

function buildWhatsAppUrl(data, requestCode) {
  const header = data.formType === 'direct_intake'
    ? 'Hello DE LAW Workshop (Owode Ijako 29A) — Direct Intake Request!'
    : 'Hello DE LAW Electrical & Rewinding Engineering Services — Technical Quotation Request!';
  const lines = [
    header,
    `Ref: ${requestCode}`,
    `Client: ${data.name}`,
    `Phone: ${data.phone}`,
  ];
  if (data.email) lines.push(`Email: ${data.email}`);
  lines.push(`${data.formType === 'direct_intake' ? 'Job / Equipment' : 'Service Division'}: ${data.scope}`);
  if (data.location) lines.push(`Site Location: ${data.location}`);
  lines.push(`Details: ${data.notes}`);
  return `https://wa.me/${WORKSHOP_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function buildAdminEmailPayload(data, requestCode) {
  const isIntake = data.formType === 'direct_intake';
  const label = isIntake ? 'Workshop Direct Intake Form' : 'Submit Service / Quotation Request';
  const clientWaHref = `https://wa.me/${formatWaDigits(data.phone)}?text=${encodeURIComponent(
    `Hello ${data.name}, DE LAW Engineering received your request (${requestCode}) for ${data.scope}.`
  )}`;
  const subject = isIntake
    ? `New Workshop Direct Intake [${requestCode}] — ${data.name}`
    : `New Service Quotation Request [${requestCode}] — ${data.scope}`;

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;color:#10243A;">
      <div style="background:#10243A;color:#ffffff;padding:20px 24px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#F28C28;">DE LAW Engineering Dispatch Alert</div>
        <h2 style="margin:6px 0 0;font-size:20px;">${escapeHtml(label)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:6px 0;color:#64748b;width:150px;">Reference Code</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(requestCode)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Client Name</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(data.name)}</td></tr>
          <tr><td style="padding:6px 0;color:#64748b;">Phone / WhatsApp</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(data.phone)}</td></tr>
          ${data.email ? `<tr><td style="padding:6px 0;color:#64748b;">Client Email</td><td style="padding:6px 0;">${escapeHtml(data.email)}</td></tr>` : ''}
          <tr><td style="padding:6px 0;color:#64748b;">${isIntake ? 'Equipment / Job' : 'Service Division'}</td><td style="padding:6px 0;font-weight:700;">${escapeHtml(data.scope)}</td></tr>
          ${data.location ? `<tr><td style="padding:6px 0;color:#64748b;">Site Location</td><td style="padding:6px 0;">${escapeHtml(data.location)}</td></tr>` : ''}
          <tr><td style="padding:6px 0;color:#64748b;">Source Page</td><td style="padding:6px 0;">${escapeHtml(data.sourcePage)}</td></tr>
        </table>
        <div style="margin-top:16px;padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">
          <div style="font-size:12px;font-weight:700;color:#475569;margin-bottom:4px;">Technical Fault / Scope Notes</div>
          <div>${escapeHtml(data.notes).replace(/\n/g, '<br>')}</div>
        </div>
        <div style="margin-top:20px;">
          <a href="${escapeHtml(clientWaHref)}" style="display:inline-block;background:#1E7E48;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:8px;font-size:13px;">Reply to Client on WhatsApp</a>
        </div>
      </div>
    </div>
  `;

  return { subject, html, templateKey: isIntake ? 'direct_intake_admin_alert' : 'service_quotation_admin_alert' };
}

function buildClientReceiptPayload(data, requestCode, whatsappUrl) {
  const subject = `DE LAW Engineering Received Your Request [${requestCode}]`;
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#ffffff;color:#10243A;">
      <div style="background:#10243A;color:#ffffff;padding:20px 24px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#F28C28;">DE LAW Electrical &amp; Rewinding Engineering Services</div>
        <h2 style="margin:6px 0 0;font-size:19px;">Request Logged: ${escapeHtml(requestCode)}</h2>
      </div>
      <div style="padding:24px;font-size:14px;line-height:1.6;">
        <p>Hello <strong>${escapeHtml(data.name)}</strong>,</p>
        <p>Thank you for contacting DE LAW Engineering (Owode Ijako, Sango Ota). We have stored your request for <strong>${escapeHtml(data.scope)}</strong> and alerted our lead engineer.</p>
        <div style="padding:14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin:14px 0;">
          <div><strong>Reference:</strong> ${escapeHtml(requestCode)}</div>
          ${data.location ? `<div><strong>Site Location:</strong> ${escapeHtml(data.location)}</div>` : ''}
          <div><strong>Details:</strong> ${escapeHtml(data.notes)}</div>
        </div>
        <p>If you have photos or nameplate ratings to share, continue directly on WhatsApp:</p>
        <a href="${escapeHtml(whatsappUrl)}" style="display:inline-block;background:#1E7E48;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:8px;font-size:13px;">Open WhatsApp Dispatch (+234 816 740 4788)</a>
      </div>
    </div>
  `;
  return { subject, html, templateKey: 'client_request_receipt' };
}

async function sendViaResend({ apiKey, from, replyTo, to, subject, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo || undefined, subject, html }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `Resend HTTP ${res.status}`);
  return { provider: 'resend', messageId: data.id || null };
}

async function sendViaBrevo({ apiKey, senderName, senderEmail, replyTo, toEmail, toName, subject, html }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: toEmail, name: toName || toEmail }],
      replyTo: replyTo ? { email: replyTo } : undefined,
      subject,
      htmlContent: html,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.code || `Brevo HTTP ${res.status}`);
  return { provider: 'brevo', messageId: data.messageId || null };
}

function hmac(key, str) {
  return crypto.createHmac('sha256', key).update(str).digest();
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

async function sendViaSesV2({ accessKeyId, secretAccessKey, region, from, replyTo, toEmail, subject, html }) {
  const host = `email.${region}.amazonaws.com`;
  const endpoint = `https://${host}/v2/email/outbound-emails`;
  const payload = JSON.stringify({
    FromEmailAddress: from,
    Destination: { ToAddresses: [toEmail] },
    ReplyToAddresses: replyTo ? [replyTo] : undefined,
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Html: { Data: html, Charset: 'UTF-8' } },
      },
    },
  });
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const service = 'ses';
  const payloadHash = sha256(payload);
  const canonicalHeaders = `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-date';
  const canonicalRequest = `POST\n/v2/email/outbound-emails\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256(canonicalRequest)}`;
  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Amz-Date': amzDate, Authorization: authHeader },
    body: payload,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Amazon SES HTTP ${res.status}`);
  return { provider: 'ses', messageId: data.MessageId || null };
}

async function dispatchTransactionalEmail({ supabaseUrl, serviceKey, settings, to, toName, subject, html, templateKey, metadata }) {
  const provider = (settings && settings.provider) || 'resend';
  const senderName = (settings && settings.sender_name) || 'DE LAW Electrical & Rewinding Engineering Services';
  const senderEmail = (settings && settings.sender_email) || DEFAULT_SHOP_OWNER_EMAIL;
  const replyTo = (settings && settings.reply_to_email) || DEFAULT_SHOP_OWNER_EMAIL;
  const fromFormatted = `${senderName} <${senderEmail}>`;

  let apiKeyPresent = false;
  if (provider === 'resend') apiKeyPresent = Boolean(process.env.RESEND_API_KEY);
  else if (provider === 'brevo') apiKeyPresent = Boolean(process.env.BREVO_API_KEY);
  else if (provider === 'ses') apiKeyPresent = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

  if (!apiKeyPresent) {
    return { emailStatus: 'not_configured', messageId: null, error: 'Email provider key is not configured on the server.' };
  }

  try {
    let result;
    if (provider === 'resend') {
      result = await sendViaResend({ apiKey: process.env.RESEND_API_KEY, from: fromFormatted, replyTo, to, subject, html });
    } else if (provider === 'brevo') {
      result = await sendViaBrevo({ apiKey: process.env.BREVO_API_KEY, senderName, senderEmail, replyTo, toEmail: to, toName, subject, html });
    } else {
      result = await sendViaSesV2({
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION || 'us-east-1',
        from: fromFormatted,
        replyTo,
        toEmail: to,
        subject,
        html,
      });
    }

    if (supabaseUrl && serviceKey) {
      await fetch(`${supabaseUrl}/rest/v1/email_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        body: JSON.stringify({
          template_key: templateKey,
          provider: result.provider,
          provider_message_id: result.messageId,
          recipient_email: to,
          recipient_name: toName || null,
          subject,
          status: 'accepted',
          status_detail: 'Dispatched from intake-quote-submit.',
          metadata: metadata || {},
        }),
      }).catch(() => {});
    }

    return { emailStatus: 'sent', messageId: result.messageId, error: null };
  } catch (err) {
    if (supabaseUrl && serviceKey) {
      await fetch(`${supabaseUrl}/rest/v1/email_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        body: JSON.stringify({
          template_key: templateKey,
          provider,
          recipient_email: to,
          recipient_name: toName || null,
          subject,
          status: 'failed',
          status_detail: 'Email dispatch failed.',
          error_message: err.message,
          metadata: metadata || {},
        }),
      }).catch(() => {});
    }
    return { emailStatus: 'failed', messageId: null, error: err.message };
  }
}

async function resolveOptionalUser(supabaseUrl, serviceKey, headers) {
  const authHeader = headers.authorization || headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token || !supabaseUrl || !serviceKey) return null;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = await res.json();
    return user && user.id ? user : null;
  } catch (_) {
    return null;
  }
}

async function requireAdmin(supabaseUrl, serviceKey, headers) {
  const authHeader = headers.authorization || headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return { ok: false, status: 401, error: 'Missing Authorization header.' };

  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
  });
  if (!userRes.ok) return { ok: false, status: 401, error: 'Invalid or expired session token.' };
  const user = await userRes.json();
  if (!user || !user.id) return { ok: false, status: 401, error: 'Invalid user session.' };

  const profRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role,email`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  const rows = await profRes.json().catch(() => []);
  if (!Array.isArray(rows) || rows[0]?.role !== 'admin') {
    return { ok: false, status: 403, error: 'Administrator privileges required.' };
  }
  return { ok: true, user };
}

exports.handler = async (event) => {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const corsHeaders = getCorsHeaders(event, method !== 'POST');

  if (method === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: 'ok' };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (method === 'POST') {
    let parsedBody;
    try {
      parsedBody = JSON.parse(event.body || '{}');
    } catch (_) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }) };
    }

    const validation = validateSubmission(parsedBody);
    if (!validation.ok) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: validation.error }) };
    }

    const data = validation.data;
    const requestCode = generateRequestCode(data.formType);
    const whatsappUrl = buildWhatsAppUrl(data, requestCode);
    const tableName = data.formType === 'direct_intake' ? 'direct_intake_requests' : 'service_quotation_requests';

    let persisted = false;
    let savedRow = null;
    let settings = null;
    let shopOwnerEmail = DEFAULT_SHOP_OWNER_EMAIL;

    if (supabaseUrl && serviceKey) {
      const caller = await resolveOptionalUser(supabaseUrl, serviceKey, event.headers || {});

      const [setRes, commRes] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/email_settings?id=eq.default&limit=1`, {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        }).catch(() => null),
        fetch(`${supabaseUrl}/rest/v1/commission_settings?id=eq.default&select=shop_owner_email&limit=1`, {
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        }).catch(() => null),
      ]);

      if (setRes && setRes.ok) {
        const setRows = await setRes.json().catch(() => []);
        if (Array.isArray(setRows) && setRows[0]) settings = setRows[0];
      }
      if (commRes && commRes.ok) {
        const commRows = await commRes.json().catch(() => []);
        if (Array.isArray(commRows) && commRows[0]?.shop_owner_email) {
          shopOwnerEmail = commRows[0].shop_owner_email;
        }
      }

      const rowPayload = data.formType === 'direct_intake'
        ? {
            request_code: requestCode,
            user_id: caller ? caller.id : null,
            customer_name: data.name,
            customer_phone: data.phone,
            customer_email: data.email,
            equipment_type: data.scope,
            fault_notes: data.notes,
            source_page: data.sourcePage,
            whatsapp_url: whatsappUrl,
            whatsapp_dispatched: true,
            email_status: 'pending',
            status: 'new',
          }
        : {
            request_code: requestCode,
            user_id: caller ? caller.id : null,
            customer_name: data.name,
            customer_phone: data.phone,
            customer_email: data.email,
            service_division: data.scope,
            site_location: data.location,
            request_details: data.notes,
            source_page: data.sourcePage,
            whatsapp_url: whatsappUrl,
            whatsapp_dispatched: true,
            email_status: 'pending',
            status: 'new',
          };

      const insRes = await fetch(`${supabaseUrl}/rest/v1/${tableName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify(rowPayload),
      });

      if (insRes.ok) {
        const rows = await insRes.json().catch(() => []);
        savedRow = Array.isArray(rows) ? rows[0] : rows;
        persisted = true;
      } else {
        const errData = await insRes.json().catch(() => ({}));
        return {
          statusCode: 502,
          headers: corsHeaders,
          body: JSON.stringify({ ok: false, error: errData.message || `Failed to store request in ${tableName}.` }),
        };
      }
    }

    const adminEmail = buildAdminEmailPayload(data, requestCode);
    const adminMailResult = await dispatchTransactionalEmail({
      supabaseUrl,
      serviceKey,
      settings,
      to: shopOwnerEmail,
      toName: 'DE LAW Shop Owner',
      subject: adminEmail.subject,
      html: adminEmail.html,
      templateKey: adminEmail.templateKey,
      metadata: { requestCode, formType: data.formType, customerPhone: data.phone },
    });

    let clientReceiptResult = null;
    if (data.email && isValidEmail(data.email)) {
      const clientEmail = buildClientReceiptPayload(data, requestCode, whatsappUrl);
      clientReceiptResult = await dispatchTransactionalEmail({
        supabaseUrl,
        serviceKey,
        settings,
        to: data.email,
        toName: data.name,
        subject: clientEmail.subject,
        html: clientEmail.html,
        templateKey: clientEmail.templateKey,
        metadata: { requestCode, formType: data.formType },
      });
    }

    if (persisted && savedRow && savedRow.id && supabaseUrl && serviceKey) {
      await fetch(`${supabaseUrl}/rest/v1/${tableName}?id=eq.${encodeURIComponent(savedRow.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          email_status: adminMailResult.emailStatus,
          email_message_id: adminMailResult.messageId,
          email_error: adminMailResult.error,
        }),
      }).catch(() => {});
    }

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        ok: true,
        requestCode,
        formType: data.formType,
        table: tableName,
        persisted,
        whatsappUrl,
        emailStatus: adminMailResult.emailStatus,
        emailMessageId: adminMailResult.messageId,
        clientReceiptStatus: clientReceiptResult ? clientReceiptResult.emailStatus : 'skipped',
        record: savedRow,
      }),
    };
  }

  if (!supabaseUrl || !serviceKey) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ ok: false, error: 'Supabase server environment variables are not configured.' }),
    };
  }

  const gate = await requireAdmin(supabaseUrl, serviceKey, event.headers || {});
  if (!gate.ok) {
    return { statusCode: gate.status, headers: corsHeaders, body: JSON.stringify({ ok: false, error: gate.error }) };
  }

  if (method === 'GET') {
    const reqType = String((event.queryStringParameters && event.queryStringParameters.type) || 'all').trim();
    const fetchTable = async (tbl) => {
      const res = await fetch(`${supabaseUrl}/rest/v1/${tbl}?select=*&order=created_at.desc&limit=100`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      if (!res.ok) return [];
      const rows = await res.json().catch(() => []);
      return Array.isArray(rows) ? rows : [];
    };

    const [directIntake, serviceQuotations] = await Promise.all([
      reqType === 'service_quotation' ? Promise.resolve([]) : fetchTable('direct_intake_requests'),
      reqType === 'direct_intake' ? Promise.resolve([]) : fetchTable('service_quotation_requests'),
    ]);

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ ok: true, directIntake, serviceQuotations }),
    };
  }

  if (method === 'PATCH') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch (_) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'Invalid JSON payload.' }) };
    }
    const formType = String(body.formType || '').trim();
    const id = cleanText(body.id, 64);
    const status = String(body.status || '').trim();
    const adminNotes = body.adminNotes !== undefined ? cleanText(body.adminNotes, 1500) : undefined;

    if (!VALID_FORM_TYPES.has(formType) || !id || !VALID_STATUSES.has(status)) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'Valid formType, id, and status are required.' }) };
    }

    const tableName = formType === 'direct_intake' ? 'direct_intake_requests' : 'service_quotation_requests';
    const patchPayload = { status };
    if (adminNotes !== undefined) patchPayload.admin_notes = adminNotes || null;

    const upRes = await fetch(`${supabaseUrl}/rest/v1/${tableName}?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: JSON.stringify(patchPayload),
    });

    const rows = await upRes.json().catch(() => []);
    if (!upRes.ok) {
      return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ ok: false, error: rows.message || 'Update failed.' }) };
    }
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ ok: true, record: Array.isArray(rows) ? rows[0] : rows }) };
  }

  return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'Method Not Allowed' }) };
};

exports._internals = {
  validateSubmission,
  buildWhatsAppUrl,
  buildAdminEmailPayload,
  buildClientReceiptPayload,
  escapeHtml,
  isValidEmail,
  formatWaDigits,
};
