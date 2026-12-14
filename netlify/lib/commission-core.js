// DE LAW Electrical & Rewinding Engineering Services — Server-Side 10% Developer Commission Engine
// Runs exclusively on trusted server runtimes (Netlify Functions / Node Express / Supabase Edge Bridge)
// using SUPABASE_SERVICE_ROLE_KEY. Never calculates commissions from untrusted frontend data.

const crypto = require('crypto');

const DEVELOPER_COMMISSION_RATE = 10; // Fixed 10% developer commission
const DEVELOPER_EMAIL = 'Oladelejude@yahoo.com';
const SHOP_OWNER_EMAIL = 'delawjoseph0@gmail.com';
const ALLOWED_STATUSES = ['Pending', 'Paid', 'Overdue', 'Disputed'];

function buildCorsHeaders(event) {
  const reqOrigin = (event && event.headers && (event.headers.origin || event.headers.Origin)) || '';
  const configuredOrigin = (process.env.URL || 'https://delawengineering.netlify.app').replace(/\/+$/, '');
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin);
  const allowOrigin = (reqOrigin && (reqOrigin === configuredOrigin || isLocal)) ? reqOrigin : configuredOrigin;
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization, content-type, x-internal-secret',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Content-Type': 'application/json',
  };
}

function getEnvConfig(overrides = {}) {
  return {
    SUPABASE_URL: (overrides.SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
    SERVICE_KEY: overrides.SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    PAYSTACK_SECRET: overrides.PAYSTACK_SECRET || process.env.PAYSTACK_SECRET_KEY || '',
    INTERNAL_SECRET: overrides.INTERNAL_SECRET || process.env.INTERNAL_EMAIL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    URL: (overrides.URL || process.env.URL || 'https://delawengineering.netlify.app').replace(/\/+$/, ''),
    RESEND_API_KEY: overrides.RESEND_API_KEY ?? process.env.RESEND_API_KEY ?? '',
    BREVO_API_KEY: overrides.BREVO_API_KEY ?? process.env.BREVO_API_KEY ?? '',
    AWS_ACCESS_KEY_ID: overrides.AWS_ACCESS_KEY_ID ?? process.env.AWS_ACCESS_KEY_ID ?? '',
    AWS_SECRET_ACCESS_KEY: overrides.AWS_SECRET_ACCESS_KEY ?? process.env.AWS_SECRET_ACCESS_KEY ?? '',
    AWS_REGION: overrides.AWS_REGION || process.env.AWS_REGION || 'us-east-1',
    CUSTOM_EMAIL_DISPATCHER: overrides.CUSTOM_EMAIL_DISPATCHER || null,
  };
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function formatNaira(amount) {
  const num = Number(amount) || 0;
  const formatted = num.toLocaleString('en-NG', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `₦${formatted}`;
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderTemplateVars(template, vars, escapeValues = true) {
  return String(template || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, k) => {
    const raw = vars[k];
    if (raw === undefined || raw === null) return '';
    if (!escapeValues || /link|url/i.test(k)) return String(raw);
    return escapeHtml(raw);
  });
}

async function sbRequest(cfg, path, options = {}, fetchImpl = fetch) {
  const res = await fetchImpl(`${cfg.SUPABASE_URL}${path}`, {
    method: options.method || 'GET',
    headers: {
      apikey: cfg.SERVICE_KEY,
      Authorization: `Bearer ${cfg.SERVICE_KEY}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...(options.body ? { body: typeof options.body === 'string' ? options.body : JSON.stringify(options.body) } : {}),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (_) { data = text; }
  if (!res.ok) {
    const msg = (data && (data.message || data.error_description || data.error)) || `Supabase error (${res.status})`;
    const err = new Error(msg);
    err.statusCode = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function resolveAdminRole(profile) {
  if (!profile || profile.role !== 'admin') return null;
  const email = String(profile.email || '').trim().toLowerCase();
  if (profile.admin_role === 'developer' || email === DEVELOPER_EMAIL.toLowerCase()) {
    return 'developer';
  }
  if (profile.admin_role === 'shop_owner' || email === SHOP_OWNER_EMAIL.toLowerCase()) {
    return 'shop_owner';
  }
  return null;
}

async function requireAuthorizedAdmin(event, cfg, fetchImpl = fetch) {
  const h = (event && event.headers) || {};
  const authHeader = h.authorization || h.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw Object.assign(new Error('Authentication required.'), { statusCode: 401 });

  const uRes = await fetchImpl(`${cfg.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: cfg.SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!uRes.ok) throw Object.assign(new Error('Invalid or expired session.'), { statusCode: 401 });
  const user = await uRes.json();
  if (!user || !user.id) throw Object.assign(new Error('Invalid session user.'), { statusCode: 401 });

  const rows = await sbRequest(
    cfg,
    `/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,email,full_name,role,admin_role`,
    {},
    fetchImpl
  );
  const profile = Array.isArray(rows) ? rows[0] : null;
  const adminRole = resolveAdminRole(profile);
  if (!profile || profile.role !== 'admin' || !adminRole) {
    throw Object.assign(new Error('Authorized administrator privileges required.'), { statusCode: 403 });
  }
  return { user, profile, adminRole };
}

/**
 * Computes 10% developer commission per product item and sums cleanly.
 * Basis: discounted product subtotal, excluding shipping and taxes.
 * Commission is an internal agreement between developer & shop owner (never added as a customer fee).
 */
function calculateCommissionBreakdown(orderItems = [], options = {}) {
  const rate = DEVELOPER_COMMISSION_RATE;
  const fallbackSubtotal = Math.max(0, round2(options.fallbackSubtotalNGN || 0));
  const rawItems = Array.isArray(orderItems) && orderItems.length
    ? orderItems
    : (fallbackSubtotal > 0
      ? [{
          product_id: 'order-subtotal',
          product_name: options.fallbackProductName || 'DE LAW Engineering Order',
          quantity: 1,
          unit_price_ngn: fallbackSubtotal,
          line_total_ngn: fallbackSubtotal,
        }]
      : []);

  const grossLines = rawItems.map((it) => {
    const qty = Math.max(1, parseInt(it.quantity || it.qty, 10) || 1);
    const unit = Math.max(0, round2(it.unit_price_ngn ?? it.price ?? 0));
    const explicitLine = it.line_total_ngn !== undefined && it.line_total_ngn !== null
      ? Math.max(0, round2(it.line_total_ngn))
      : round2(unit * qty);
    return {
      product_id: String(it.product_id || it.id || 'item'),
      product_name: String(it.product_name || it.name || 'DE LAW Engineering Item'),
      size: it.size || null,
      color: it.color || null,
      quantity: qty,
      unit_price_ngn: unit,
      gross_line_ngn: explicitLine,
    };
  });

  const grossSubtotal = round2(grossLines.reduce((s, l) => s + l.gross_line_ngn, 0));
  const discountNGN = Math.min(grossSubtotal, Math.max(0, round2(options.discountNGN || 0)));
  const productSubtotalNGN = Math.max(0, round2(grossSubtotal - discountNGN));

  let remainingDiscount = discountNGN;
  const productDetails = grossLines.map((line, idx) => {
    let itemDiscount = 0;
    if (discountNGN > 0 && grossSubtotal > 0) {
      itemDiscount = idx === grossLines.length - 1
        ? round2(remainingDiscount)
        : round2((line.gross_line_ngn / grossSubtotal) * discountNGN);
      itemDiscount = Math.min(line.gross_line_ngn, Math.max(0, itemDiscount));
      remainingDiscount = round2(remainingDiscount - itemDiscount);
    }
    const netLine = Math.max(0, round2(line.gross_line_ngn - itemDiscount));
    const itemCommission = round2(netLine * (rate / 100));
    const itemOwnerRemaining = round2(netLine - itemCommission);
    return {
      ...line,
      discount_allocated_ngn: itemDiscount,
      net_line_ngn: netLine,
      commission_rate: rate,
      developer_commission_ngn: itemCommission,
      owner_remaining_ngn: itemOwnerRemaining,
    };
  });

  const developerCommissionAmount = round2(
    productDetails.reduce((s, item) => s + item.developer_commission_ngn, 0)
  );
  const shopOwnerRemainingAmount = round2(productSubtotalNGN - developerCommissionAmount);

  return {
    commissionRate: rate,
    grossSubtotalNGN: grossSubtotal,
    discountNGN,
    productSubtotalNGN,
    developerCommissionAmount,
    shopOwnerRemainingAmount,
    productDetails,
    productNamesSummary: productDetails.map((i) => `${i.product_name} (x${i.quantity})`).join(', ') || 'Products',
  };
}

function buildShopOwnerOrderEmailContent(details) {
  const subject = "New Successful Order – Developer's 10% Commission Payable";
  const text = [
    'Hello Shop Owner,',
    '',
    'A new customer transaction has been successfully completed on your website.',
    '',
    'Transaction Details:',
    `- Transaction Reference: ${details.transactionReference}`,
    `- Customer Name: ${details.customerName}`,
    `- Order Number: ${details.orderNumber}`,
    `- Products Purchased: ${details.productNames}`,
    `- Total Product Amount: ${details.productSubtotalFormatted}`,
    '- Developer Commission Rate: 10%',
    `- Developer Commission Payable: ${details.commissionFormatted}`,
    `- Shop Owner's Remaining Amount: ${details.remainingFormatted}`,
    `- Transaction Date: ${details.transactionDate}`,
    '- Payment Status: SUCCESSFUL',
    '',
    'IMPORTANT PAYMENT NOTICE:',
    '',
    'According to the existing agreement between the website developer and the shop owner, the developer is entitled to 10% of every successfully completed product transaction.',
    '',
    'Please ensure that the calculated developer commission is paid accordingly.',
    '',
    'Thank you.',
  ].join('\n');

  const html = `
    <div style="font-family:'Public Sans',Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#10243A;color:#ffffff;padding:20px 24px;border-bottom:3px solid #F28C28;">
        <h2 style="margin:0;font-size:18px;font-weight:800;">New Successful Order – Developer's 10% Commission Payable</h2>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.65;">
        <p style="margin-top:0;">Hello Shop Owner,</p>
        <p>A new customer transaction has been successfully completed on your website.</p>
        <p style="font-weight:700;margin-bottom:8px;">Transaction Details:</p>
        <ul style="padding-left:18px;margin-top:0;margin-bottom:18px;">
          <li><strong>Transaction Reference:</strong> ${escapeHtml(details.transactionReference)}</li>
          <li><strong>Customer Name:</strong> ${escapeHtml(details.customerName)}</li>
          <li><strong>Order Number:</strong> ${escapeHtml(details.orderNumber)}</li>
          <li><strong>Products Purchased:</strong> ${escapeHtml(details.productNames)}</li>
          <li><strong>Total Product Amount:</strong> ${escapeHtml(details.productSubtotalFormatted)}</li>
          <li><strong>Developer Commission Rate:</strong> 10%</li>
          <li><strong>Developer Commission Payable:</strong> ${escapeHtml(details.commissionFormatted)}</li>
          <li><strong>Shop Owner's Remaining Amount:</strong> ${escapeHtml(details.remainingFormatted)}</li>
          <li><strong>Transaction Date:</strong> ${escapeHtml(details.transactionDate)}</li>
          <li><strong>Payment Status:</strong> SUCCESSFUL</li>
        </ul>
        <div style="background:#fff7ed;border:1px solid #fdba74;border-radius:12px;padding:16px;margin-bottom:18px;">
          <p style="margin:0 0 8px;font-weight:800;color:#9a3412;">IMPORTANT PAYMENT NOTICE:</p>
          <p style="margin:0;">According to the existing agreement between the website developer and the shop owner, the developer is entitled to 10% of every successfully completed product transaction.<br>Please ensure that the calculated developer commission is paid accordingly.</p>
        </div>
        <p style="margin-bottom:0;">Thank you.</p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

function buildDeveloperOrderEmailContent(details) {
  const subject = `10% Developer Commission Earned — Order ${details.orderNumber} (${details.commissionFormatted})`;
  const text = [
    'Hello Developer,',
    '',
    'A successful customer purchase has been verified on DE LAW Electrical & Rewinding Engineering Services.',
    '',
    'Commission Details:',
    `- Customer Order Number: ${details.orderNumber}`,
    `- Transaction Reference: ${details.transactionReference}`,
    `- Products Purchased: ${details.productNames}`,
    `- Total Transaction Amount: ${details.productSubtotalFormatted}`,
    `- 10% Commission Earned: ${details.commissionFormatted}`,
    `- Shop Owner's Commission Payment Status: ${details.commissionPaymentStatus}`,
    `- Transaction Date: ${details.transactionDate}`,
  ].join('\n');

  const html = `
    <div style="font-family:'Public Sans',Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#10243A;color:#ffffff;padding:20px 24px;border-bottom:3px solid #10b981;">
        <h2 style="margin:0;font-size:18px;font-weight:800;">10% Developer Commission Earned</h2>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.65;">
        <p style="margin-top:0;">Hello Developer,</p>
        <p>A successful customer transaction has been verified and recorded in the commission ledger.</p>
        <ul style="padding-left:18px;margin-bottom:16px;">
          <li><strong>Customer Order Number:</strong> ${escapeHtml(details.orderNumber)}</li>
          <li><strong>Transaction Reference:</strong> ${escapeHtml(details.transactionReference)}</li>
          <li><strong>Products Purchased:</strong> ${escapeHtml(details.productNames)}</li>
          <li><strong>Total Transaction Amount:</strong> ${escapeHtml(details.productSubtotalFormatted)}</li>
          <li><strong>10% Commission Earned:</strong> ${escapeHtml(details.commissionFormatted)}</li>
          <li><strong>Shop Owner's Commission Payment Status:</strong> ${escapeHtml(details.commissionPaymentStatus)}</li>
          <li><strong>Transaction Date:</strong> ${escapeHtml(details.transactionDate)}</li>
        </ul>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaResendDirect({ apiKey, from, replyTo, to, subject, html, text }, fetchImpl = fetch) {
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: replyTo || undefined, subject, html, text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.error || `Resend HTTP ${res.status}`);
  return { provider: 'resend', messageId: data.id || null, status: 'accepted' };
}

async function sendViaBrevoDirect({ apiKey, senderName, senderEmail, replyTo, to, toName, subject, html, text }, fetchImpl = fetch) {
  const res = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to, name: toName || to }],
      replyTo: replyTo ? { email: replyTo } : undefined,
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || data.code || `Brevo HTTP ${res.status}`);
  return { provider: 'brevo', messageId: data.messageId || null, status: 'accepted' };
}

function hmac256(key, str) {
  return crypto.createHmac('sha256', key).update(str).digest();
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

async function sendViaSesDirect({ accessKeyId, secretAccessKey, region, from, replyTo, to, subject, html, text }, fetchImpl = fetch) {
  const host = `email.${region}.amazonaws.com`;
  const endpoint = `https://${host}/v2/email/outbound-emails`;
  const payload = JSON.stringify({
    FromEmailAddress: from,
    Destination: { ToAddresses: [to] },
    ReplyToAddresses: replyTo ? [replyTo] : undefined,
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: {
          Html: { Data: html, Charset: 'UTF-8' },
          ...(text ? { Text: { Data: text, Charset: 'UTF-8' } } : {}),
        },
      },
    },
  });
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const service = 'ses';
  const payloadHash = sha256Hex(payload);
  const canonicalHeaders = `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-date';
  const canonicalRequest = `POST\n/v2/email/outbound-emails\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256Hex(canonicalRequest)}`;
  const kDate = hmac256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac256(kDate, region);
  const kService = hmac256(kRegion, service);
  const kSigning = hmac256(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
  const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Amz-Date': amzDate, Authorization: authHeader },
    body: payload,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Amazon SES HTTP ${res.status}`);
  return { provider: 'ses', messageId: data.MessageId || null, status: 'accepted' };
}

async function loadCommissionSettings(cfg, fetchImpl = fetch) {
  const rows = await sbRequest(cfg, '/rest/v1/commission_settings?id=eq.default&limit=1', {}, fetchImpl).catch(() => []);
  const row = Array.isArray(rows) ? rows[0] : null;
  return {
    id: 'default',
    commission_rate: DEVELOPER_COMMISSION_RATE,
    developer_email: row?.developer_email || DEVELOPER_EMAIL,
    shop_owner_email: row?.shop_owner_email || SHOP_OWNER_EMAIL,
    overdue_after_days: Number(row?.overdue_after_days) || 3,
    reminder_frequency_hours: Number(row?.reminder_frequency_hours) || 24,
    reminders_enabled: row?.reminders_enabled !== false,
  };
}

async function dispatchAndLogCommissionNotification(cfg, {
  commissionId,
  orderCode,
  notificationType,
  eventKey,
  to,
  toName,
  subject,
  html,
  text,
  templateKey,
  variables,
}, fetchImpl = fetch) {
  // Check strict idempotency in commission_notification_logs before sending
  const existing = await sbRequest(
    cfg,
    `/rest/v1/commission_notification_logs?event_key=eq.${encodeURIComponent(eventKey)}&select=id,email_status&limit=1`,
    {},
    fetchImpl
  ).catch(() => []);
  if (Array.isArray(existing) && existing[0] && ['accepted', 'sent', 'delivered'].includes(existing[0].email_status)) {
    return { skipped: true, reason: 'already_sent', eventKey };
  }

  let sendResult = { status: 'failed', provider: 'none', messageId: null, error: null };

  if (typeof cfg.CUSTOM_EMAIL_DISPATCHER === 'function') {
    try {
      const customRes = await cfg.CUSTOM_EMAIL_DISPATCHER({ to, toName, subject, html, text, templateKey, variables, eventKey });
      sendResult = {
        status: customRes?.status || 'accepted',
        provider: customRes?.provider || 'custom',
        messageId: customRes?.messageId || null,
        error: null,
      };
    } catch (err) {
      sendResult = { status: 'failed', provider: 'custom', messageId: null, error: err.message };
    }
  } else {
    // Load email_settings for sender identity & provider preference
    const setRows = await sbRequest(cfg, '/rest/v1/email_settings?id=eq.default&limit=1', {}, fetchImpl).catch(() => []);
    const settings = (Array.isArray(setRows) && setRows[0]) || {
      provider: 'resend',
      sender_name: 'DE LAW Electrical & Rewinding Engineering Services',
      sender_email: SHOP_OWNER_EMAIL,
      reply_to_email: SHOP_OWNER_EMAIL,
    };
    const fromFormatted = `${settings.sender_name} <${settings.sender_email}>`;
    const provider = settings.provider || 'resend';

    try {
      if (provider === 'resend' && cfg.RESEND_API_KEY) {
        sendResult = await sendViaResendDirect({
          apiKey: cfg.RESEND_API_KEY,
          from: fromFormatted,
          replyTo: settings.reply_to_email,
          to,
          subject,
          html,
          text,
        }, fetchImpl);
      } else if (provider === 'brevo' && cfg.BREVO_API_KEY) {
        sendResult = await sendViaBrevoDirect({
          apiKey: cfg.BREVO_API_KEY,
          senderName: settings.sender_name,
          senderEmail: settings.sender_email,
          replyTo: settings.reply_to_email,
          to,
          toName,
          subject,
          html,
          text,
        }, fetchImpl);
      } else if (provider === 'ses' && cfg.AWS_ACCESS_KEY_ID && cfg.AWS_SECRET_ACCESS_KEY) {
        sendResult = await sendViaSesDirect({
          accessKeyId: cfg.AWS_ACCESS_KEY_ID,
          secretAccessKey: cfg.AWS_SECRET_ACCESS_KEY,
          region: cfg.AWS_REGION || 'us-east-1',
          from: fromFormatted,
          replyTo: settings.reply_to_email,
          to,
          subject,
          html,
          text,
        }, fetchImpl);
      } else if (cfg.RESEND_API_KEY) {
        sendResult = await sendViaResendDirect({
          apiKey: cfg.RESEND_API_KEY,
          from: fromFormatted,
          replyTo: settings.reply_to_email,
          to,
          subject,
          html,
          text,
        }, fetchImpl);
      } else {
        // Fallback to Supabase Edge Function `send-email` or Netlify `email-send`
        const edgeRes = await fetchImpl(`${cfg.SUPABASE_URL}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-internal-secret': cfg.INTERNAL_SECRET,
          },
          body: JSON.stringify({ to, toName, subject, html, templateKey, variables }),
        }).catch(() => null);

        if (edgeRes && edgeRes.ok) {
          const d = await edgeRes.json().catch(() => ({}));
          sendResult = { status: d.status || 'accepted', provider: 'supabase_edge_send_email', messageId: d.messageId || null, error: null };
        } else {
          const fnRes = await fetchImpl(`${cfg.URL}/.netlify/functions/email-send`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-secret': cfg.INTERNAL_SECRET,
            },
            body: JSON.stringify({ to, toName, subject, html, templateKey, variables }),
          }).catch(() => null);
          if (fnRes && fnRes.ok) {
            const d = await fnRes.json().catch(() => ({}));
            sendResult = { status: d.status || 'accepted', provider: 'netlify_email_send', messageId: d.messageId || null, error: null };
          } else {
            const errTxt = edgeRes ? await edgeRes.text().catch(() => '') : 'No email provider configured (RESEND_API_KEY / BREVO_API_KEY / SES).';
            throw new Error(errTxt || 'Email provider unavailable.');
          }
        }
      }

      // Mirror to public.email_logs (best-effort)
      await sbRequest(cfg, '/rest/v1/email_logs', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          template_key: templateKey || notificationType,
          provider: sendResult.provider || 'resend',
          provider_message_id: sendResult.messageId || null,
          recipient_email: to,
          recipient_name: toName || null,
          subject,
          status: sendResult.status || 'accepted',
          status_detail: `Commission notification (${notificationType})`,
          metadata: { commissionId, orderCode, eventKey },
        },
      }, fetchImpl).catch(() => {});
    } catch (err) {
      sendResult = { status: 'failed', provider, messageId: null, error: err.message };
    }
  }

  const logPayload = {
    commission_id: commissionId || null,
    order_code: orderCode || null,
    notification_type: notificationType,
    event_key: eventKey,
    recipient_email: to,
    subject,
    body_preview: String(text || subject).slice(0, 500),
    email_status: sendResult.status || 'failed',
    provider_message_id: sendResult.messageId || null,
    error_message: sendResult.error || null,
    sent_at: new Date().toISOString(),
  };

  if (Array.isArray(existing) && existing[0]) {
    await sbRequest(cfg, `/rest/v1/commission_notification_logs?id=eq.${encodeURIComponent(existing[0].id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: logPayload,
    }, fetchImpl).catch(() => {});
  } else {
    await sbRequest(cfg, '/rest/v1/commission_notification_logs', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: logPayload,
    }, fetchImpl).catch(() => {});
  }

  return { skipped: false, ...sendResult, eventKey };
}

/**
 * Trusted server-side commission processor triggered ONLY on verified payment or admin payment lifecycle events.
 */
async function processOrderCommissionLifecycle(cfg, {
  orderId = null,
  orderCode = '',
  paymentReference = '',
  verificationSource = 'server_verify',
  verifiedAmountNGN = null,
} = {}, fetchImpl = fetch) {
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { ok: false, action: 'missing_supabase_config' };
  }

  // 1. Load order from Supabase DB (authoritative source of truth)
  let order = null;
  if (orderId) {
    const rows = await sbRequest(cfg, `/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&limit=1`, {}, fetchImpl).catch(() => []);
    order = Array.isArray(rows) ? rows[0] : null;
  } else if (orderCode) {
    const rows = await sbRequest(cfg, `/rest/v1/orders?order_code=eq.${encodeURIComponent(orderCode)}&limit=1`, {}, fetchImpl).catch(() => []);
    order = Array.isArray(rows) ? rows[0] : null;
  } else if (paymentReference) {
    const rows = await sbRequest(cfg, `/rest/v1/orders?payment_reference=eq.${encodeURIComponent(paymentReference)}&limit=1`, {}, fetchImpl).catch(() => []);
    order = Array.isArray(rows) ? rows[0] : null;
  }

  if (!order) {
    return { ok: true, action: 'order_not_found' };
  }

  const effectiveRef = String(paymentReference || order.payment_reference || `${order.order_code}-REF`).trim();

  // 2. If refunded, failed, or cancelled -> handle reversal / skip (never create commissions for failed/pending/cancelled)
  if (order.payment_status === 'refunded' || order.delivery_status === 'Cancelled') {
    return processCommissionReversal(cfg, {
      orderId: order.id,
      orderCode: order.order_code,
      paymentReference: effectiveRef,
      reason: order.payment_status === 'refunded' ? 'Order payment refunded' : 'Order cancelled',
      statusType: order.payment_status === 'refunded' ? 'refunded' : 'cancelled',
    }, fetchImpl);
  }

  if (order.payment_status !== 'paid') {
    return { ok: true, action: 'skipped_unpaid', paymentStatus: order.payment_status, orderCode: order.order_code };
  }

  // 3. Load DB order items and commission settings
  const [itemsRows, settings] = await Promise.all([
    sbRequest(cfg, `/rest/v1/order_items?order_id=eq.${encodeURIComponent(order.id)}`, {}, fetchImpl).catch(() => []),
    loadCommissionSettings(cfg, fetchImpl),
  ]);

  // 4. Idempotency check: has a purchase commission already been created for this order or payment reference?
  const existingRows = await sbRequest(
    cfg,
    `/rest/v1/developer_commissions?order_id=eq.${encodeURIComponent(order.id)}&entry_type=eq.commission&limit=1`,
    {},
    fetchImpl
  ).catch(() => []);
  let commission = Array.isArray(existingRows) ? existingRows[0] : null;

  if (!commission && effectiveRef) {
    const byRef = await sbRequest(
      cfg,
      `/rest/v1/developer_commissions?payment_reference=eq.${encodeURIComponent(effectiveRef)}&entry_type=eq.commission&limit=1`,
      {},
      fetchImpl
    ).catch(() => []);
    commission = Array.isArray(byRef) ? byRef[0] : null;
  }

  let createdNew = false;
  if (!commission) {
    const discountNGN = Math.max(0, round2(order.discount_ngn || 0));
    const breakdown = calculateCommissionBreakdown(itemsRows, {
      discountNGN,
      fallbackSubtotalNGN: order.subtotal_ngn,
      fallbackProductName: `DE LAW Order #${order.order_code}`,
    });

    if (breakdown.productSubtotalNGN <= 0 || breakdown.developerCommissionAmount <= 0) {
      return { ok: true, action: 'skipped_zero_subtotal', orderCode: order.order_code };
    }

    const now = new Date();
    const dueDate = new Date(now.getTime() + (settings.overdue_after_days || 3) * 86400000);
    const verifiedTotal = verifiedAmountNGN !== null && verifiedAmountNGN !== undefined
      ? round2(verifiedAmountNGN)
      : round2(order.total_ngn);

    try {
      const inserted = await sbRequest(cfg, '/rest/v1/developer_commissions', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: {
          order_id: order.id,
          order_code: order.order_code,
          payment_reference: effectiveRef,
          entry_type: 'commission',
          customer_name: order.customer_name || 'Customer',
          customer_email: order.customer_email || null,
          customer_phone: order.customer_phone || null,
          customer_details: {
            name: order.customer_name || 'Customer',
            email: order.customer_email || null,
            phone: order.customer_phone || null,
            city_state: order.city_state || null,
          },
          product_details: breakdown.productDetails,
          product_subtotal_ngn: breakdown.productSubtotalNGN,
          discount_ngn: breakdown.discountNGN,
          shipping_ngn: Math.max(0, round2(order.logistics_ngn || 0)),
          tax_ngn: Math.max(0, round2(order.tax_ngn || 0)),
          verified_total_ngn: verifiedTotal,
          commission_percentage: DEVELOPER_COMMISSION_RATE,
          developer_commission_amount: breakdown.developerCommissionAmount,
          shop_owner_remaining_amount: breakdown.shopOwnerRemainingAmount,
          developer_email: settings.developer_email || DEVELOPER_EMAIL,
          shop_owner_email: settings.shop_owner_email || SHOP_OWNER_EMAIL,
          payment_verification_status: 'verified',
          payment_verification_source: verificationSource,
          payment_verified_at: now.toISOString(),
          commission_payment_status: 'Pending',
          due_date: dueDate.toISOString(),
          created_at: now.toISOString(),
          updated_at: now.toISOString(),
        },
      }, fetchImpl);
      commission = Array.isArray(inserted) ? inserted[0] : inserted;
      createdNew = true;
    } catch (insertErr) {
      // Handle concurrent webhook/verify race safely by re-reading
      const retryRows = await sbRequest(
        cfg,
        `/rest/v1/developer_commissions?order_id=eq.${encodeURIComponent(order.id)}&entry_type=eq.commission&limit=1`,
        {},
        fetchImpl
      ).catch(() => []);
      commission = Array.isArray(retryRows) ? retryRows[0] : null;
      if (!commission) throw insertErr;
    }
  }

  // 5. Send deduplicated Shop Owner + Developer notification emails
  const productNames = Array.isArray(commission.product_details) && commission.product_details.length
    ? commission.product_details.map((i) => `${i.product_name} (x${i.quantity || 1})`).join(', ')
    : `Order #${commission.order_code}`;

  const txDateStr = new Date(commission.payment_verified_at || commission.created_at || Date.now()).toLocaleString('en-NG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const emailDetails = {
    transactionReference: commission.payment_reference,
    customerName: commission.customer_name || 'Customer',
    orderNumber: commission.order_code,
    productNames,
    productSubtotalFormatted: formatNaira(commission.product_subtotal_ngn),
    commissionFormatted: formatNaira(commission.developer_commission_amount),
    remainingFormatted: formatNaira(commission.shop_owner_remaining_amount),
    commissionPaymentStatus: commission.commission_payment_status || 'Pending',
    transactionDate: txDateStr,
  };

  const shopOwnerEmailContent = buildShopOwnerOrderEmailContent(emailDetails);
  const developerEmailContent = buildDeveloperOrderEmailContent(emailDetails);

  const [ownerNotif, devNotif] = await Promise.all([
    dispatchAndLogCommissionNotification(cfg, {
      commissionId: commission.id,
      orderCode: commission.order_code,
      notificationType: 'shop_owner_payable',
      eventKey: `shop_owner_payable:${commission.id}:${commission.payment_reference}`,
      to: commission.shop_owner_email || settings.shop_owner_email || SHOP_OWNER_EMAIL,
      toName: 'Shop Owner',
      subject: shopOwnerEmailContent.subject,
      html: shopOwnerEmailContent.html,
      text: shopOwnerEmailContent.text,
      templateKey: 'shop_owner_commission_payable',
      variables: {
        transaction_reference: emailDetails.transactionReference,
        customer_name: emailDetails.customerName,
        order_number: emailDetails.orderNumber,
        product_names: emailDetails.productNames,
        product_subtotal: emailDetails.productSubtotalFormatted,
        calculated_commission: emailDetails.commissionFormatted,
        remaining_amount: emailDetails.remainingFormatted,
        transaction_date: emailDetails.transactionDate,
      },
    }, fetchImpl),
    dispatchAndLogCommissionNotification(cfg, {
      commissionId: commission.id,
      orderCode: commission.order_code,
      notificationType: 'developer_earned',
      eventKey: `developer_earned:${commission.id}:${commission.payment_reference}`,
      to: commission.developer_email || settings.developer_email || DEVELOPER_EMAIL,
      toName: 'Website Developer',
      subject: developerEmailContent.subject,
      html: developerEmailContent.html,
      text: developerEmailContent.text,
      templateKey: 'developer_commission_earned',
      variables: {
        order_number: emailDetails.orderNumber,
        transaction_reference: emailDetails.transactionReference,
        product_names: emailDetails.productNames,
        product_subtotal: emailDetails.productSubtotalFormatted,
        calculated_commission: emailDetails.commissionFormatted,
        commission_payment_status: emailDetails.commissionPaymentStatus,
        transaction_date: emailDetails.transactionDate,
      },
    }, fetchImpl),
  ]);

  return {
    ok: true,
    action: createdNew ? 'commission_recorded' : 'commission_already_recorded',
    commission,
    notifications: { shopOwner: ownerNotif, developer: devNotif },
  };
}

/**
 * Reverses or disputes an existing commission when an order payment is refunded or charged back.
 */
async function processCommissionReversal(cfg, {
  orderId = null,
  orderCode = '',
  paymentReference = '',
  reason = 'Order refunded / reversed',
  statusType = 'refunded', // 'refunded' | 'chargeback' | 'cancelled'
} = {}, fetchImpl = fetch) {
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) return { ok: false, action: 'missing_supabase_config' };

  let commRows = [];
  if (orderId) {
    commRows = await sbRequest(
      cfg,
      `/rest/v1/developer_commissions?order_id=eq.${encodeURIComponent(orderId)}&entry_type=eq.commission&limit=1`,
      {},
      fetchImpl
    ).catch(() => []);
  } else if (paymentReference) {
    commRows = await sbRequest(
      cfg,
      `/rest/v1/developer_commissions?payment_reference=eq.${encodeURIComponent(paymentReference)}&entry_type=eq.commission&limit=1`,
      {},
      fetchImpl
    ).catch(() => []);
  } else if (orderCode) {
    commRows = await sbRequest(
      cfg,
      `/rest/v1/developer_commissions?order_code=eq.${encodeURIComponent(orderCode)}&entry_type=eq.commission&limit=1`,
      {},
      fetchImpl
    ).catch(() => []);
  }

  const parent = Array.isArray(commRows) ? commRows[0] : null;
  if (!parent) {
    return { ok: true, action: 'no_commission_to_reverse' };
  }

  // Check if reversal row already exists (strict idempotency)
  const existingRev = await sbRequest(
    cfg,
    `/rest/v1/developer_commissions?reversal_of_commission_id=eq.${encodeURIComponent(parent.id)}&entry_type=eq.reversal&limit=1`,
    {},
    fetchImpl
  ).catch(() => []);
  if (Array.isArray(existingRev) && existingRev[0]) {
    return { ok: true, action: 'already_reversed', reversal: existingRev[0] };
  }

  const verificationStatus = statusType === 'chargeback' ? 'disputed' : 'reversed';
  const nextCommissionStatus = parent.commission_payment_status === 'Paid' ? 'Paid' : 'Disputed';

  await sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(parent.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: {
      payment_verification_status: verificationStatus,
      commission_payment_status: nextCommissionStatus,
      developer_confirmation_note: `${parent.developer_confirmation_note ? parent.developer_confirmation_note + ' | ' : ''}Reversed: ${reason}`,
      updated_at: new Date().toISOString(),
    },
  }, fetchImpl);

  const insertedRev = await sbRequest(cfg, '/rest/v1/developer_commissions', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: {
      order_id: parent.order_id,
      order_code: parent.order_code,
      payment_reference: `${parent.payment_reference}-REV`,
      entry_type: 'reversal',
      reversal_of_commission_id: parent.id,
      customer_name: parent.customer_name,
      customer_email: parent.customer_email,
      customer_phone: parent.customer_phone,
      customer_details: parent.customer_details || {},
      product_details: parent.product_details || [],
      product_subtotal_ngn: -Math.abs(round2(parent.product_subtotal_ngn)),
      discount_ngn: 0,
      shipping_ngn: 0,
      tax_ngn: 0,
      verified_total_ngn: -Math.abs(round2(parent.verified_total_ngn)),
      commission_percentage: DEVELOPER_COMMISSION_RATE,
      developer_commission_amount: -Math.abs(round2(parent.developer_commission_amount)),
      shop_owner_remaining_amount: -Math.abs(round2(parent.shop_owner_remaining_amount)),
      developer_email: parent.developer_email || DEVELOPER_EMAIL,
      shop_owner_email: parent.shop_owner_email || SHOP_OWNER_EMAIL,
      payment_verification_status: verificationStatus,
      payment_verification_source: statusType,
      payment_verified_at: new Date().toISOString(),
      commission_payment_status: 'Disputed',
      developer_confirmation_note: reason,
    },
  }, fetchImpl);

  const revRow = Array.isArray(insertedRev) ? insertedRev[0] : insertedRev;
  const subj = `Commission Reversed (${statusType.toUpperCase()}) — Order ${parent.order_code}`;
  const html = `<p>A transaction reversal (${escapeHtml(reason)}) has been recorded for Order <strong>${escapeHtml(parent.order_code)}</strong> (Ref: ${escapeHtml(parent.payment_reference)}). Commission adjustment: <strong>-${escapeHtml(formatNaira(parent.developer_commission_amount))}</strong>.</p>`;
  const text = `Commission reversed (${reason}) for Order ${parent.order_code} (${parent.payment_reference}). Adjustment: -${formatNaira(parent.developer_commission_amount)}.`;

  await Promise.all([
    dispatchAndLogCommissionNotification(cfg, {
      commissionId: parent.id,
      orderCode: parent.order_code,
      notificationType: 'commission_reversed',
      eventKey: `commission_reversed_owner:${parent.id}:${statusType}`,
      to: parent.shop_owner_email || SHOP_OWNER_EMAIL,
      toName: 'Shop Owner',
      subject: subj,
      html,
      text,
    }, fetchImpl),
    dispatchAndLogCommissionNotification(cfg, {
      commissionId: parent.id,
      orderCode: parent.order_code,
      notificationType: 'commission_reversed',
      eventKey: `commission_reversed_dev:${parent.id}:${statusType}`,
      to: parent.developer_email || DEVELOPER_EMAIL,
      toName: 'Website Developer',
      subject: subj,
      html,
      text,
    }, fetchImpl),
  ]);

  return { ok: true, action: 'commission_reversed', reversal: revRow };
}

/**
 * Scheduled / on-demand commission reminder processor with overdue detection and daily deduplication.
 */
async function runOutstandingCommissionReminders(cfg, { force = false, nowDate = new Date() } = {}, fetchImpl = fetch) {
  const settings = await loadCommissionSettings(cfg, fetchImpl);
  if (!settings.reminders_enabled && !force) {
    return { ok: true, action: 'reminders_disabled', remindersSent: 0 };
  }

  const allRows = await sbRequest(
    cfg,
    '/rest/v1/developer_commissions?order=created_at.desc&limit=500',
    {},
    fetchImpl
  ).catch(() => []);
  const rows = Array.isArray(allRows) ? allRows : [];
  const nowIso = nowDate.toISOString();
  const dateStamp = nowIso.slice(0, 10);

  let markedOverdueCount = 0;
  const openUnpaid = [];

  for (const row of rows) {
    if (row.entry_type !== 'commission') continue;
    if (row.payment_verification_status !== 'verified') continue;
    if (!['Pending', 'Overdue'].includes(row.commission_payment_status)) continue;

    const dueMs = new Date(row.due_date || row.created_at).getTime();
    if (row.commission_payment_status === 'Pending' && !Number.isNaN(dueMs) && nowDate.getTime() >= dueMs) {
      await sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(row.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: { commission_payment_status: 'Overdue', updated_at: nowIso },
      }, fetchImpl).catch(() => {});
      row.commission_payment_status = 'Overdue';
      markedOverdueCount++;
    }
    openUnpaid.push(row);
  }

  if (!openUnpaid.length) {
    return { ok: true, action: 'no_outstanding_commissions', markedOverdueCount, remindersSent: 0 };
  }

  const reversalNet = rows
    .filter((r) => r.entry_type === 'reversal' || r.entry_type === 'adjustment')
    .reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0);
  const openRaw = openUnpaid.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0);
  const outstandingAmount = Math.max(0, round2(openRaw + reversalNet));

  if (outstandingAmount <= 0) {
    return { ok: true, action: 'zero_net_outstanding', markedOverdueCount, remindersSent: 0 };
  }

  // Respect configurable reminder frequency unless force=true
  const freqMs = Math.max(1, Number(settings.reminder_frequency_hours) || 24) * 3600000;
  const eligible = force
    ? openUnpaid
    : openUnpaid.filter((r) => {
        if (!r.last_reminder_sent_at) return true;
        return nowDate.getTime() - new Date(r.last_reminder_sent_at).getTime() >= freqMs;
      });

  if (!eligible.length) {
    return { ok: true, action: 'frequency_cooldown_active', markedOverdueCount, remindersSent: 0 };
  }

  const eventKey = force
    ? `shop_owner_reminder_manual:${dateStamp}:${nowDate.getTime()}`
    : `shop_owner_reminder_daily:${dateStamp}`;

  const orderLines = eligible.slice(0, 15).map((r) =>
    `<li><strong>${escapeHtml(r.order_code)}</strong> (${escapeHtml(r.commission_payment_status)}) — ${escapeHtml(formatNaira(r.developer_commission_amount))}</li>`
  ).join('');
  const textLines = eligible.slice(0, 15).map((r) =>
    `- ${r.order_code} (${r.commission_payment_status}): ${formatNaira(r.developer_commission_amount)}`
  ).join('\n');

  const subject = `Reminder: Outstanding 10% Developer Commission Payable (${formatNaira(outstandingAmount)})`;
  const text = [
    'Hello Shop Owner,',
    '',
    'Developer Commission Reminder: You are required to pay 10% of each successful product transaction to the website developer.',
    '',
    `Outstanding Developer Commission: ${formatNaira(outstandingAmount)}`,
    `Open / Overdue Transactions (${eligible.length}):`,
    textLines,
    '',
    `Developer Email: ${settings.developer_email}`,
    'Please complete settlement and record your payment reference in the DEVELOPER COMMISSION & PAYMENTS dashboard.',
  ].join('\n');

  const html = `
    <div style="font-family:'Public Sans',Arial,sans-serif;max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
      <div style="background:#10243A;color:#ffffff;padding:20px 24px;border-bottom:3px solid #F28C28;">
        <h2 style="margin:0;font-size:18px;">Developer Commission Settlement Reminder</h2>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        <p>Hello Shop Owner,</p>
        <p><strong>Developer Commission Reminder:</strong> You are required to pay 10% of each successful product transaction to the website developer (<strong>${escapeHtml(settings.developer_email)}</strong>).</p>
        <p><strong>Total Outstanding Developer Commission:</strong> ${escapeHtml(formatNaira(outstandingAmount))}<br>
        <strong>Pending / Overdue Orders:</strong> ${eligible.length}</p>
        <ul>${orderLines}</ul>
        <p>Please complete payment and submit your settlement reference inside the <strong>DEVELOPER COMMISSION &amp; PAYMENTS</strong> section of your admin dashboard.</p>
      </div>
    </div>
  `;

  const dispatchRes = await dispatchAndLogCommissionNotification(cfg, {
    commissionId: eligible[0]?.id || null,
    orderCode: eligible.map((r) => r.order_code).slice(0, 5).join(', '),
    notificationType: 'shop_owner_reminder',
    eventKey,
    to: settings.shop_owner_email || SHOP_OWNER_EMAIL,
    toName: 'Shop Owner',
    subject,
    html,
    text,
    templateKey: 'shop_owner_commission_reminder',
    variables: {
      outstanding_amount: formatNaira(outstandingAmount),
      pending_count: String(eligible.length),
    },
  }, fetchImpl);

  if (!dispatchRes.skipped && dispatchRes.status !== 'failed') {
    for (const r of eligible) {
      await sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(r.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: {
          last_reminder_sent_at: nowIso,
          reminder_count: (Number(r.reminder_count) || 0) + 1,
          updated_at: nowIso,
        },
      }, fetchImpl).catch(() => {});
    }
  }

  return {
    ok: true,
    action: dispatchRes.skipped ? 'already_reminded_today' : 'reminder_dispatched',
    markedOverdueCount,
    remindersSent: dispatchRes.skipped ? 0 : 1,
    outstandingAmount,
    eligibleCount: eligible.length,
    dispatch: dispatchRes,
  };
}

function summarizeLedger(rows = [], settlements = []) {
  const commissions = rows.filter((r) => r.entry_type === 'commission');
  const adjustments = rows.filter((r) => r.entry_type !== 'commission');

  const verifiedSales = commissions.filter((r) => r.payment_verification_status === 'verified');
  const totalSuccessfulSales = round2(verifiedSales.reduce((s, r) => s + (Number(r.product_subtotal_ngn) || 0), 0));
  const adjustmentCommission = round2(adjustments.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));
  const grossCommissionEarned = round2(commissions.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));
  const totalCommissionEarned = Math.max(0, round2(grossCommissionEarned + adjustmentCommission));

  const paidRows = commissions.filter((r) => r.commission_payment_status === 'Paid');
  const totalCommissionPaid = round2(paidRows.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));

  const unpaidRows = commissions.filter((r) => ['Pending', 'Overdue'].includes(r.commission_payment_status) && r.payment_verification_status === 'verified');
  const outstandingCommission = Math.max(0, round2(totalCommissionEarned - totalCommissionPaid));

  // Monthly breakdown
  const monthlyMap = new Map();
  for (const r of rows) {
    const dt = new Date(r.payment_verified_at || r.created_at || Date.now());
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    if (!monthlyMap.has(key)) {
      monthlyMap.set(key, {
        month: key,
        transactions: 0,
        productSubtotalNGN: 0,
        commissionEarnedNGN: 0,
        commissionPaidNGN: 0,
        outstandingNGN: 0,
      });
    }
    const bucket = monthlyMap.get(key);
    if (r.entry_type === 'commission' && r.payment_verification_status === 'verified') {
      bucket.transactions += 1;
      bucket.productSubtotalNGN = round2(bucket.productSubtotalNGN + (Number(r.product_subtotal_ngn) || 0));
    }
    bucket.commissionEarnedNGN = round2(bucket.commissionEarnedNGN + (Number(r.developer_commission_amount) || 0));
    if (r.entry_type === 'commission' && r.commission_payment_status === 'Paid') {
      bucket.commissionPaidNGN = round2(bucket.commissionPaidNGN + (Number(r.developer_commission_amount) || 0));
    }
    bucket.outstandingNGN = Math.max(0, round2(bucket.commissionEarnedNGN - bucket.commissionPaidNGN));
  }

  return {
    commissionRate: DEVELOPER_COMMISSION_RATE,
    totalSuccessfulSales,
    totalDeveloperCommissionOwed: totalCommissionEarned,
    totalCommissionEarned,
    totalCommissionPaid,
    totalCommissionReceived: totalCommissionPaid,
    outstandingDeveloperCommission: outstandingCommission,
    successfulTransactionsCount: verifiedSales.length,
    pendingCount: unpaidRows.filter((r) => r.commission_payment_status === 'Pending').length,
    overdueCount: unpaidRows.filter((r) => r.commission_payment_status === 'Overdue').length,
    paidCount: paidRows.length,
    disputedCount: commissions.filter((r) => r.commission_payment_status === 'Disputed').length,
    pendingSettlementProofsCount: (settlements || []).filter((s) => s.status === 'pending_verification').length,
    monthlyReports: Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month)),
  };
}

module.exports = {
  DEVELOPER_COMMISSION_RATE,
  DEVELOPER_EMAIL,
  SHOP_OWNER_EMAIL,
  ALLOWED_STATUSES,
  buildCorsHeaders,
  getEnvConfig,
  round2,
  formatNaira,
  escapeHtml,
  renderTemplateVars,
  sbRequest,
  resolveAdminRole,
  requireAuthorizedAdmin,
  calculateCommissionBreakdown,
  buildShopOwnerOrderEmailContent,
  buildDeveloperOrderEmailContent,
  dispatchAndLogCommissionNotification,
  loadCommissionSettings,
  processOrderCommissionLifecycle,
  processCommissionReversal,
  runOutstandingCommissionReminders,
  summarizeLedger,
};
