// DE LAW Electrical & Rewinding Engineering Services — Supabase Edge Function: send-email
// Secure server-side transactional & campaign email dispatcher (Resend, Brevo, Amazon SES)
// Never exposes API keys or SMTP credentials to the frontend.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-internal-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderVariables(template: string, vars: Record<string, unknown>, escapeValues = true): string {
  return String(template || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key) => {
    const raw = vars[key];
    if (raw === undefined || raw === null) return '';
    const isUrlKey = /link|url/i.test(key);
    if (!escapeValues || isUrlKey) {
      return String(raw);
    }
    return escapeHtml(raw);
  });
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(data));
}

async function sha256Hex(data: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  replyTo?: string;
  to: string[];
  subject: string;
  html: string;
}) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: params.to,
      reply_to: params.replyTo || undefined,
      subject: params.subject,
      html: params.html,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Resend HTTP ${res.status}`);
  }
  return {
    provider: 'resend',
    messageId: data.id || null,
    status: 'accepted',
    detail: 'Accepted by Resend API; awaiting delivery webhook.',
  };
}

async function sendViaBrevo(params: {
  apiKey: string;
  senderName: string;
  senderEmail: string;
  replyTo?: string;
  toEmail: string;
  toName?: string;
  subject: string;
  html: string;
}) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': params.apiKey,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: params.senderName, email: params.senderEmail },
      to: [{ email: params.toEmail, name: params.toName || params.toEmail }],
      replyTo: params.replyTo ? { email: params.replyTo } : undefined,
      subject: params.subject,
      htmlContent: params.html,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.code || `Brevo HTTP ${res.status}`);
  }
  return {
    provider: 'brevo',
    messageId: data.messageId || null,
    status: 'accepted',
    detail: 'Accepted by Brevo API; awaiting delivery webhook.',
  };
}

async function sendViaSesV2(params: {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  from: string;
  replyTo?: string;
  toEmail: string;
  subject: string;
  html: string;
}) {
  const host = `email.${params.region}.amazonaws.com`;
  const endpoint = `https://${host}/v2/email/outbound-emails`;
  const payload = JSON.stringify({
    FromEmailAddress: params.from,
    Destination: { ToAddresses: [params.toEmail] },
    ReplyToAddresses: params.replyTo ? [params.replyTo] : undefined,
    Content: {
      Simple: {
        Subject: { Data: params.subject, Charset: 'UTF-8' },
        Body: { Html: { Data: params.html, Charset: 'UTF-8' } },
      },
    },
  });

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const service = 'ses';
  const payloadHash = await sha256Hex(payload);
  const canonicalHeaders = `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-date';
  const canonicalRequest = `POST\n/v2/email/outbound-emails\n\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`;
  const credentialScope = `${dateStamp}/${params.region}/${service}/aws4_request`;
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${await sha256Hex(canonicalRequest)}`;

  const kDate = await hmacSha256(new TextEncoder().encode(`AWS4${params.secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, params.region);
  const kService = await hmacSha256(kRegion, service);
  const kSigning = await hmacSha256(kService, 'aws4_request');
  const signature = toHex(await hmacSha256(kSigning, stringToSign));

  const authHeader = `AWS4-HMAC-SHA256 Credential=${params.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Amz-Date': amzDate,
      Authorization: authHeader,
    },
    body: payload,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Amazon SES HTTP ${res.status}`);
  }
  return {
    provider: 'ses',
    messageId: data.MessageId || null,
    status: 'accepted',
    detail: 'Accepted by Amazon SES v2 API; awaiting SNS delivery notification.',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Supabase server credentials not configured.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const sbAdmin = createClient(supabaseUrl, serviceKey);

  try {
    // 1. Authenticate caller: either internal secret OR verified Supabase admin JWT
    const internalSecret = req.headers.get('x-internal-secret');
    const expectedInternal = Deno.env.get('INTERNAL_EMAIL_SECRET') || serviceKey;
    let callerUserId: string | null = null;
    let isAuthorized = Boolean(internalSecret && internalSecret === expectedInternal);

    if (!isAuthorized) {
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return new Response(JSON.stringify({ error: 'Missing Authorization header.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { data: userData, error: userErr } = await sbAdmin.auth.getUser(token);
      if (userErr || !userData?.user) {
        return new Response(JSON.stringify({ error: 'Invalid or expired session token.' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      callerUserId = userData.user.id;
      const { data: profile } = await sbAdmin
        .from('profiles')
        .select('role')
        .eq('id', callerUserId)
        .single();
      if (!profile || profile.role !== 'admin') {
        return new Response(JSON.stringify({ error: 'Admin role required.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      isAuthorized = true;
    }

    const body = await req.json();
    const {
      to,
      toName = '',
      templateKey,
      subject: overrideSubject,
      html: overrideHtml,
      variables = {},
      isTest = false,
      provider: overrideProvider,
    } = body;

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to))) {
      return new Response(JSON.stringify({ error: 'Valid recipient email (to) is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Load email_settings
    const { data: settingsRow } = await sbAdmin
      .from('email_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    const settings = settingsRow || {
      provider: 'resend',
      sender_name: 'DE LAW Electrical & Rewinding Engineering Services',
      sender_email: 'delawjoseph0@gmail.com',
      reply_to_email: 'delawjoseph0@gmail.com',
      notify_on_failure: true,
      failure_alert_email: '',
    };

    const provider = overrideProvider || settings.provider || 'resend';

    // 3. Load template if templateKey provided
    let rawSubject = overrideSubject || 'Message from DE LAW Electrical & Rewinding Engineering Services';
    let rawHtml = overrideHtml || '';
    if (templateKey && (!overrideHtml || !overrideSubject)) {
      const { data: tpl } = await sbAdmin
        .from('email_templates')
        .select('*')
        .eq('template_key', templateKey)
        .maybeSingle();
      if (tpl) {
        if (!overrideSubject) rawSubject = tpl.subject;
        if (!overrideHtml) rawHtml = tpl.html_content;
      }
    }

    if (!rawHtml) {
      return new Response(JSON.stringify({ error: 'Email HTML content or valid templateKey is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const mergedVars: Record<string, unknown> = {
      website_name: 'DE LAW Electrical & Rewinding Engineering Services',
      user_email: to,
      user_name: toName || String(to).split('@')[0],
      ...variables,
    };

    const finalSubject = (isTest ? '[TEST] ' : '') + renderVariables(rawSubject, mergedVars, false);
    const finalHtml = renderVariables(rawHtml, mergedVars, true);
    const fromFormatted = `${settings.sender_name} <${settings.sender_email}>`;

    // 4. Dispatch via configured provider
    let dispatchResult: { provider: string; messageId: string | null; status: string; detail: string };

    try {
      if (provider === 'resend') {
        const key = Deno.env.get('RESEND_API_KEY');
        if (!key) throw new Error('RESEND_API_KEY secret is not configured in Supabase Edge Function secrets.');
        dispatchResult = await sendViaResend({
          apiKey: key,
          from: fromFormatted,
          replyTo: settings.reply_to_email,
          to: [to],
          subject: finalSubject,
          html: finalHtml,
        });
      } else if (provider === 'brevo') {
        const key = Deno.env.get('BREVO_API_KEY');
        if (!key) throw new Error('BREVO_API_KEY secret is not configured in Supabase Edge Function secrets.');
        dispatchResult = await sendViaBrevo({
          apiKey: key,
          senderName: settings.sender_name,
          senderEmail: settings.sender_email,
          replyTo: settings.reply_to_email,
          toEmail: to,
          toName: toName,
          subject: finalSubject,
          html: finalHtml,
        });
      } else if (provider === 'ses') {
        const accessKeyId = Deno.env.get('AWS_ACCESS_KEY_ID');
        const secretAccessKey = Deno.env.get('AWS_SECRET_ACCESS_KEY');
        const region = Deno.env.get('AWS_REGION') || 'us-east-1';
        if (!accessKeyId || !secretAccessKey) {
          throw new Error('AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY secrets are not configured.');
        }
        dispatchResult = await sendViaSesV2({
          accessKeyId,
          secretAccessKey,
          region,
          from: fromFormatted,
          replyTo: settings.reply_to_email,
          toEmail: to,
          subject: finalSubject,
          html: finalHtml,
        });
      } else {
        throw new Error(
          'Supabase Custom SMTP is used natively by Supabase Auth. For custom transactional emails via this Edge Function, select Resend, Brevo, or Amazon SES.'
        );
      }

      // 5. Log accepted send (never claim 'delivered' until webhook confirms)
      const { data: logRow } = await sbAdmin
        .from('email_logs')
        .insert({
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
        })
        .select()
        .single();

      return new Response(
        JSON.stringify({
          ok: true,
          status: dispatchResult.status,
          detail: dispatchResult.detail,
          messageId: dispatchResult.messageId,
          log: logRow,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (sendErr) {
      const errMsg = sendErr instanceof Error ? sendErr.message : String(sendErr);

      const { data: failedLog } = await sbAdmin
        .from('email_logs')
        .insert({
          template_key: templateKey || 'custom',
          provider,
          recipient_email: to,
          recipient_name: toName || null,
          subject: finalSubject,
          status: 'failed',
          status_detail: 'Provider rejected or failed to accept email.',
          error_message: errMsg,
          metadata: { variables: mergedVars },
          is_test: Boolean(isTest),
          sent_by: callerUserId,
        })
        .select()
        .single();

      return new Response(
        JSON.stringify({
          ok: false,
          status: 'failed',
          error: errMsg,
          log: failedLog,
        }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
