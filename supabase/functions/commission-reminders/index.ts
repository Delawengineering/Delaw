// DE LAW Electrical & Rewinding Engineering Services — Supabase Edge Function: commission-reminders
// Evaluates outstanding 10% developer commissions, marks overdue rows, and dispatches
// deduplicated settlement reminders to the Shop Owner via `send-email`.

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

function formatNaira(amount: number): string {
  const num = Number(amount) || 0;
  return `₦${num.toLocaleString('en-NG', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const internalSecret = Deno.env.get('INTERNAL_EMAIL_SECRET') || serviceKey;

  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Supabase credentials missing' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const sb = createClient(supabaseUrl, serviceKey);

  // Authenticate caller: internal secret or verified Developer JWT
  const providedSecret = req.headers.get('x-internal-secret');
  if (!providedSecret || providedSecret !== internalSecret) {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(JSON.stringify({ error: 'Missing authorization' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { data: userData, error: userErr } = await sb.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { data: prof } = await sb
      .from('profiles')
      .select('role, admin_role, email')
      .eq('id', userData.user.id)
      .single();
    const isDev = prof?.role === 'admin' && (
      prof.admin_role === 'developer' || String(prof.email || '').toLowerCase() === 'oladelejude@yahoo.com'
    );
    if (!isDev) {
      return new Response(JSON.stringify({ error: 'Developer role required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
  }

  try {
    const body = await req.json().catch(() => ({}));
    const force = Boolean(body.force);
    const now = new Date();
    const nowIso = now.toISOString();
    const dateStamp = nowIso.slice(0, 10);

    const { data: settingsRow } = await sb
      .from('commission_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    const settings = settingsRow || {
      developer_email: 'Oladelejude@yahoo.com',
      shop_owner_email: 'delawjoseph0@gmail.com',
      reminder_frequency_hours: 24,
      reminders_enabled: true,
    };

    if (!settings.reminders_enabled && !force) {
      return new Response(JSON.stringify({ ok: true, action: 'reminders_disabled', remindersSent: 0 }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: rows, error: listErr } = await sb
      .from('developer_commissions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (listErr) throw listErr;

    const list = rows || [];
    const openUnpaid: any[] = [];
    let markedOverdue = 0;

    for (const row of list) {
      if (row.entry_type !== 'commission' || row.payment_verification_status !== 'verified') continue;
      if (!['Pending', 'Overdue'].includes(row.commission_payment_status)) continue;
      const dueMs = new Date(row.due_date || row.created_at).getTime();
      if (row.commission_payment_status === 'Pending' && !Number.isNaN(dueMs) && now.getTime() >= dueMs) {
        await sb
          .from('developer_commissions')
          .update({ commission_payment_status: 'Overdue', updated_at: nowIso })
          .eq('id', row.id);
        row.commission_payment_status = 'Overdue';
        markedOverdue++;
      }
      openUnpaid.push(row);
    }

    const reversalNet = list
      .filter((r) => r.entry_type !== 'commission')
      .reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0);
    const openRaw = openUnpaid.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0);
    const outstandingAmount = Math.max(0, Math.round((openRaw + reversalNet) * 100) / 100);

    if (!openUnpaid.length || outstandingAmount <= 0) {
      return new Response(JSON.stringify({ ok: true, action: 'no_outstanding_commissions', markedOverdue, remindersSent: 0 }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const eventKey = force
      ? `shop_owner_reminder_manual:${dateStamp}:${now.getTime()}`
      : `shop_owner_reminder_daily:${dateStamp}`;

    const { data: existingLog } = await sb
      .from('commission_notification_logs')
      .select('id, email_status')
      .eq('event_key', eventKey)
      .maybeSingle();

    if (existingLog && ['accepted', 'sent', 'delivered'].includes(existingLog.email_status)) {
      return new Response(JSON.stringify({ ok: true, action: 'already_reminded_today', markedOverdue, remindersSent: 0 }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const orderItemsHtml = openUnpaid
      .slice(0, 15)
      .map((r) => `<li><strong>${escapeHtml(r.order_code)}</strong> (${escapeHtml(r.commission_payment_status)}) — ${escapeHtml(formatNaira(r.developer_commission_amount))}</li>`)
      .join('');

    const subject = `Reminder: Outstanding 10% Developer Commission Payable (${formatNaira(outstandingAmount)})`;
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <div style="background:#10243A;color:#ffffff;padding:18px 24px;border-bottom:3px solid #F28C28;">
          <h2 style="margin:0;font-size:18px;">Developer Commission Settlement Reminder</h2>
        </div>
        <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
          <p>Hello Shop Owner,</p>
          <p><strong>Developer Commission Reminder:</strong> You are required to pay 10% of each successful product transaction to the website developer (${escapeHtml(settings.developer_email)}).</p>
          <p><strong>Total Outstanding Developer Commission:</strong> ${escapeHtml(formatNaira(outstandingAmount))}<br>
          <strong>Pending / Overdue Orders:</strong> ${openUnpaid.length}</p>
          <ul>${orderItemsHtml}</ul>
          <p>Please settle the balance and record your payment reference in the <strong>DEVELOPER COMMISSION &amp; PAYMENTS</strong> section.</p>
        </div>
      </div>
    `;

    const sendRes = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
      body: JSON.stringify({
        to: settings.shop_owner_email || 'delawjoseph0@gmail.com',
        toName: 'Shop Owner',
        subject,
        html,
        templateKey: 'shop_owner_commission_reminder',
        variables: {
          outstanding_amount: formatNaira(outstandingAmount),
          pending_count: String(openUnpaid.length),
        },
      }),
    });
    const sendData = await sendRes.json().catch(() => ({}));

    await sb.from('commission_notification_logs').insert({
      commission_id: openUnpaid[0]?.id || null,
      order_code: openUnpaid.map((r) => r.order_code).slice(0, 5).join(', '),
      notification_type: 'shop_owner_reminder',
      event_key: eventKey,
      recipient_email: settings.shop_owner_email || 'delawjoseph0@gmail.com',
      subject,
      body_preview: `Outstanding commission ${formatNaira(outstandingAmount)} across ${openUnpaid.length} order(s).`,
      email_status: sendRes.ok ? 'accepted' : 'failed',
      provider_message_id: sendData?.messageId || null,
      error_message: sendRes.ok ? null : (sendData?.error || `HTTP ${sendRes.status}`),
      sent_at: nowIso,
    });

    if (sendRes.ok) {
      for (const r of openUnpaid) {
        await sb
          .from('developer_commissions')
          .update({
            last_reminder_sent_at: nowIso,
            reminder_count: (Number(r.reminder_count) || 0) + 1,
            updated_at: nowIso,
          })
          .eq('id', r.id);
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        action: 'reminder_dispatched',
        markedOverdue,
        remindersSent: sendRes.ok ? 1 : 0,
        outstandingAmount,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Reminder execution error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
