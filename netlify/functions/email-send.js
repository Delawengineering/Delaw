// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: email-send
// Secure server-side transactional & campaign email dispatcher (Resend, Brevo, Amazon SES).
// Never exposes API keys or SMTP credentials to the frontend.

const crypto = require('crypto');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-internal-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderVariables(template, vars, escapeValues = true) {
  return String(template || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    const raw = vars[key];
    if (raw === undefined || raw === null) return '';
    const isUrlKey = /link|url/i.test(key);
    if (!escapeValues || isUrlKey) return String(raw);
    return escapeHtml(raw);
  });
}

async function sendViaResend({ apiKey, from, replyTo, to, subject, html }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, reply_to: replyTo || undefined, subject, html }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `Resend HTTP ${res.status}`);
  return {
    provider: 'resend',
    messageId: data.id || null,
    status: 'accepted',
    detail: 'Accepted by Resend API; awaiting delivery webhook.',
  };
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
  return {
    provider: 'brevo',
    messageId: data.messageId || null,
    status: 'accepted',
    detail: 'Accepted by Brevo API; awaiting delivery webhook.',
  };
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
  return {
    provider: 'ses',
    messageId: data.MessageId || null,
    status: 'accepted',
    detail: 'Accepted by Amazon SES v2 API; awaiting SNS delivery notification.',
  };
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase server environment variables are not configured.' }) };
  }

  try {
    // 1. Authenticate caller: internal secret OR verified Supabase admin JWT
    const headers = event.headers || {};
    const internalSecret = headers['x-internal-secret'] || headers['X-Internal-Secret'];
    const expectedInternal = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
    let callerUserId = null;

    if (!internalSecret || internalSecret !== expectedInternal) {
      const authHeader = headers.authorization || headers.Authorization || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return { statusCode: 401, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Missing Authorization header.' }) };
      }
      const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
      });
      if (!userRes.ok) {
        return { statusCode: 401, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Invalid or expired session token.' }) };
      }
      const user = await userRes.json();
      callerUserId = user.id;

      const profRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${callerUserId}&select=role`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      });
      const profRows = await profRes.json();
      if (!Array.isArray(profRows) || profRows[0]?.role !== 'admin') {
        return { statusCode: 403, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Admin role required.' }) };
      }
    }

    const body = JSON.parse(event.body || '{}');
    const { to, toName = '', templateKey, subject: overrideSubject, html: overrideHtml, variables = {}, isTest = false, provider: overrideProvider } = body;

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Valid recipient email (to) is required.' }) };
    }

    // 2. Load email_settings
    const setRes = await fetch(`${SUPABASE_URL}/rest/v1/email_settings?id=eq.default&limit=1`, {
      headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
    });
    const setRows = await setRes.json().catch(() => []);
    const settings = (Array.isArray(setRows) && setRows[0]) || {
      provider: 'resend',
      sender_name: 'DE LAW Electrical & Rewinding Engineering Services',
      sender_email: 'delawjoseph0@gmail.com',
      reply_to_email: 'delawjoseph0@gmail.com',
    };
    const provider = overrideProvider || settings.provider || 'resend';

    // 3. Load template if needed
    let rawSubject = overrideSubject || 'Message from DE LAW Electrical & Rewinding Engineering Services';
    let rawHtml = overrideHtml || '';
    if (templateKey && (!overrideHtml || !overrideSubject)) {
      const tplRes = await fetch(`${SUPABASE_URL}/rest/v1/email_templates?template_key=eq.${encodeURIComponent(templateKey)}&limit=1`, {
        headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
      });
      const tplRows = await tplRes.json().catch(() => []);
      if (Array.isArray(tplRows) && tplRows[0]) {
        if (!overrideSubject) rawSubject = tplRows[0].subject;
        if (!overrideHtml) rawHtml = tplRows[0].html_content;
      }
    }

    if (!rawHtml) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Email HTML content or valid templateKey is required.' }) };
    }

    const mergedVars = {
      website_name: 'DE LAW Electrical & Rewinding Engineering Services',
      user_email: to,
      user_name: toName || String(to).split('@')[0],
      ...variables,
    };
    const finalSubject = (isTest ? '[TEST] ' : '') + renderVariables(rawSubject, mergedVars, false);
    const finalHtml = renderVariables(rawHtml, mergedVars, true);
    const fromFormatted = `${settings.sender_name} <${settings.sender_email}>`;

    let dispatchResult;
    try {
      if (provider === 'resend') {
        const key = process.env.RESEND_API_KEY;
        if (!key) throw new Error('RESEND_API_KEY environment variable is not configured.');
        dispatchResult = await sendViaResend({ apiKey: key, from: fromFormatted, replyTo: settings.reply_to_email, to: [to], subject: finalSubject, html: finalHtml });
      } else if (provider === 'brevo') {
        const key = process.env.BREVO_API_KEY;
        if (!key) throw new Error('BREVO_API_KEY environment variable is not configured.');
        dispatchResult = await sendViaBrevo({ apiKey: key, senderName: settings.sender_name, senderEmail: settings.sender_email, replyTo: settings.reply_to_email, toEmail: to, toName, subject: finalSubject, html: finalHtml });
      } else if (provider === 'ses') {
        const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
        const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
        const region = process.env.AWS_REGION || 'us-east-1';
        if (!accessKeyId || !secretAccessKey) throw new Error('AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY are not configured.');
        dispatchResult = await sendViaSesV2({ accessKeyId, secretAccessKey, region, from: fromFormatted, replyTo: settings.reply_to_email, toEmail: to, subject: finalSubject, html: finalHtml });
      } else {
        throw new Error('Supabase Custom SMTP is used natively by Supabase Auth. Select Resend, Brevo, or Amazon SES for transactional API dispatch.');
      }

      const logRes = await fetch(`${SUPABASE_URL}/rest/v1/email_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          template_key: templateKey || 'custom',
          provider: dispatchResult.provider,
          provider_message_id: dispatchResult.messageId,
          recipient_email: to,
          recipient_name: toName || null,
          subject: finalSubject,
          status: dispatchResult.status,
          status_detail: dispatchResult.detail,
          metadata: { variables: mergedVars },
          is_test: Boolean(isTest),
          sent_by: callerUserId,
        }),
      });
      const logRows = await logRes.json().catch(() => []);
      return {
        statusCode: 200,
        headers: CORS_HEADERS,
        body: JSON.stringify({ ok: true, status: dispatchResult.status, detail: dispatchResult.detail, messageId: dispatchResult.messageId, log: logRows[0] || null }),
      };
    } catch (sendErr) {
      await fetch(`${SUPABASE_URL}/rest/v1/email_logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
        body: JSON.stringify({
          template_key: templateKey || 'custom',
          provider,
          recipient_email: to,
          recipient_name: toName || null,
          subject: finalSubject,
          status: 'failed',
          status_detail: 'Provider rejected or failed to accept email.',
          error_message: sendErr.message,
          metadata: { variables: mergedVars },
          is_test: Boolean(isTest),
          sent_by: callerUserId,
        }),
      });
      return { statusCode: 502, headers: CORS_HEADERS, body: JSON.stringify({ ok: false, status: 'failed', error: sendErr.message }) };
    }
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
