// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: commission-admin
// Role-gated API for Shop Owner ("DEVELOPER COMMISSION & PAYMENTS") and Website Developer Dashboards.
// Strict Role Enforcement:
//   - Shop Owner (delawjoseph0@gmail.com): Read ledger, view history, submit commission payment reference/proof. CANNOT alter 10% rate or mark Paid.
//   - Website Developer (Oladelejude@yahoo.com): Full reports, confirm Paid, mark Overdue/Disputed, reject proofs, configure & trigger reminders.

const core = require('../lib/commission-core');

exports.handler = async (event) => {
  const CORS = core.buildCorsHeaders(event);
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: 'ok' };
  if (!['GET', 'POST'].includes(event.httpMethod)) {
    return { statusCode: 405, headers: CORS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: 'Server database configuration missing.' }) };
  }

  try {
    const { user, profile, adminRole } = await core.requireAuthorizedAdmin(event, cfg);

    if (event.httpMethod === 'GET') {
      const qs = event.queryStringParameters || {};
      const filterStatus = String(qs.status || 'all').trim();
      const filterOrder = String(qs.orderCode || '').trim().toLowerCase();
      const filterFrom = String(qs.from || '').trim();
      const filterTo = String(qs.to || '').trim();

      const [allRows, settlements, notifLogs, settings] = await Promise.all([
        core.sbRequest(cfg, '/rest/v1/developer_commissions?order=created_at.desc&limit=500'),
        core.sbRequest(cfg, '/rest/v1/commission_settlement_payments?order=created_at.desc&limit=200').catch(() => []),
        core.sbRequest(cfg, '/rest/v1/commission_notification_logs?order=sent_at.desc&limit=100').catch(() => []),
        core.loadCommissionSettings(cfg),
      ]);

      const rows = Array.isArray(allRows) ? allRows : [];
      const summary = core.summarizeLedger(rows, settlements);

      const filtered = rows.filter((r) => {
        if (filterStatus && filterStatus !== 'all' && r.commission_payment_status !== filterStatus) return false;
        if (filterOrder) {
          const hay = `${r.order_code || ''} ${r.payment_reference || ''} ${r.customer_name || ''}`.toLowerCase();
          if (!hay.includes(filterOrder)) return false;
        }
        const createdMs = new Date(r.payment_verified_at || r.created_at).getTime();
        if (filterFrom) {
          const fromMs = new Date(`${filterFrom}T00:00:00.000Z`).getTime();
          if (!Number.isNaN(fromMs) && createdMs < fromMs) return false;
        }
        if (filterTo) {
          const toMs = new Date(`${filterTo}T23:59:59.999Z`).getTime();
          if (!Number.isNaN(toMs) && createdMs > toMs) return false;
        }
        return true;
      });

      return {
        statusCode: 200,
        headers: CORS,
        body: JSON.stringify({
          ok: true,
          adminRole,
          adminEmail: profile.email,
          summary,
          commissions: filtered,
          totalRecords: rows.length,
          settlementHistory: Array.isArray(settlements) ? settlements : [],
          notificationLogs: Array.isArray(notifLogs) ? notifLogs : [],
          settings,
        }),
      };
    }

    // POST actions
    const body = JSON.parse(event.body || '{}');
    const action = String(body.action || '').trim();

    // Explicitly block any payload attempting to tamper with the 10% commission rate
    if (body.commissionRate !== undefined || body.commission_rate !== undefined || body.commissionPercentage !== undefined || body.commission_percentage !== undefined) {
      return {
        statusCode: 403,
        headers: CORS,
        body: JSON.stringify({ error: 'The 10% developer commission rate is fixed by agreement and cannot be modified.' }),
      };
    }

    // 1. Shop Owner (or Developer) submits payment reference / proof for outstanding commissions
    if (action === 'submit_settlement_payment') {
      const paymentReference = String(body.paymentReference || '').trim();
      const paymentMethod = String(body.paymentMethod || 'Bank Transfer').trim();
      const paymentNote = String(body.paymentNote || '').trim();
      const proofUrl = String(body.proofUrl || '').trim();
      const commissionIds = Array.isArray(body.commissionIds) ? body.commissionIds.map((x) => String(x).trim()).filter(Boolean) : [];

      if (!paymentReference) {
        return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Commission payment reference is required.' }) };
      }

      const openRows = await core.sbRequest(
        cfg,
        '/rest/v1/developer_commissions?entry_type=eq.commission&payment_verification_status=eq.verified&commission_payment_status=in.(Pending,Overdue)&order=created_at.asc'
      );
      const list = Array.isArray(openRows) ? openRows : [];
      const selected = commissionIds.length
        ? list.filter((r) => commissionIds.includes(r.id))
        : list;

      if (!selected.length) {
        return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'No pending or overdue commission records selected for payment.' }) };
      }

      const calculatedSum = core.round2(selected.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));
      const orderCodes = selected.map((r) => r.order_code);
      const nowIso = new Date().toISOString();

      const inserted = await core.sbRequest(cfg, '/rest/v1/commission_settlement_payments', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: {
          commission_ids: selected.map((r) => r.id),
          order_codes: orderCodes,
          amount_ngn: calculatedSum,
          payment_reference: paymentReference,
          payment_method: paymentMethod,
          payment_note: paymentNote || null,
          proof_url: proofUrl || null,
          submitted_by: user.id,
          submitted_by_email: profile.email,
          submitted_at: nowIso,
          status: 'pending_verification',
        },
      });
      const settlement = Array.isArray(inserted) ? inserted[0] : inserted;

      for (const item of selected) {
        await core.sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(item.id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: {
            owner_payment_submitted_ref: paymentReference,
            owner_payment_submitted_at: nowIso,
            owner_payment_note: paymentNote || null,
            updated_at: nowIso,
          },
        });
      }

      const settings = await core.loadCommissionSettings(cfg);
      await core.dispatchAndLogCommissionNotification(cfg, {
        commissionId: selected[0].id,
        orderCode: orderCodes.join(', '),
        notificationType: 'shop_owner_payable',
        eventKey: `settlement_submitted:${settlement.id}`,
        to: settings.developer_email || core.DEVELOPER_EMAIL,
        toName: 'Website Developer',
        subject: `Commission Settlement Submitted (${core.formatNaira(calculatedSum)}) — Ref: ${paymentReference}`,
        html: `<p>The Shop Owner (<strong>${core.escapeHtml(profile.email)}</strong>) has submitted a commission settlement payment of <strong>${core.escapeHtml(core.formatNaira(calculatedSum))}</strong> for confirmation.</p><p><strong>Reference:</strong> ${core.escapeHtml(paymentReference)}<br><strong>Method:</strong> ${core.escapeHtml(paymentMethod)}<br><strong>Orders:</strong> ${core.escapeHtml(orderCodes.join(', '))}</p><p>Please review and mark as Paid in the Developer Commission Dashboard.</p>`,
        text: `Shop Owner submitted commission settlement of ${core.formatNaira(calculatedSum)} (Ref: ${paymentReference}) for orders: ${orderCodes.join(', ')}.`,
      }).catch(() => {});

      return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, settlement }) };
    }

    // All remaining write operations are STRICTLY restricted to Website Developer (Admin 1)
    if (adminRole !== 'developer') {
      return {
        statusCode: 403,
        headers: CORS,
        body: JSON.stringify({ error: 'Only the Website Developer administrator can perform commission confirmations or status/setting changes.' }),
      };
    }

    // 2. Developer confirms commission as Paid (individual records or a submitted settlement proof)
    if (action === 'confirm_paid') {
      const settlementId = String(body.settlementId || '').trim();
      let commissionIds = Array.isArray(body.commissionIds) ? body.commissionIds.map((x) => String(x).trim()).filter(Boolean) : [];
      let paymentReference = String(body.commissionPaymentReference || body.paymentReference || '').trim();
      const developerNote = String(body.note || '').trim();
      const nowIso = new Date().toISOString();

      let settlementRow = null;
      if (settlementId) {
        const sRows = await core.sbRequest(cfg, `/rest/v1/commission_settlement_payments?id=eq.${encodeURIComponent(settlementId)}&limit=1`);
        settlementRow = Array.isArray(sRows) ? sRows[0] : null;
        if (!settlementRow) return { statusCode: 404, headers: CORS, body: JSON.stringify({ error: 'Settlement payment record not found.' }) };
        if (!commissionIds.length && Array.isArray(settlementRow.commission_ids)) {
          commissionIds = settlementRow.commission_ids;
        }
        if (!paymentReference) paymentReference = settlementRow.payment_reference;
      }

      if (!commissionIds.length) {
        return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'At least one commissionId or settlementId is required.' }) };
      }

      if (!paymentReference) {
        paymentReference = `DEV-CONF-${Date.now().toString().slice(-6)}`;
      }

      const updatedRows = [];
      for (const cid of commissionIds) {
        const res = await core.sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(cid)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: {
            commission_payment_status: 'Paid',
            commission_payment_reference: paymentReference,
            commission_settlement_date: nowIso,
            confirmed_by_developer_id: user.id,
            developer_confirmation_note: developerNote || 'Confirmed received by Developer',
            updated_at: nowIso,
          },
        });
        if (Array.isArray(res) && res[0]) updatedRows.push(res[0]);
      }

      if (settlementRow) {
        await core.sbRequest(cfg, `/rest/v1/commission_settlement_payments?id=eq.${encodeURIComponent(settlementRow.id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: {
            status: 'confirmed',
            confirmed_by: user.id,
            confirmed_by_email: profile.email,
            confirmed_at: nowIso,
            updated_at: nowIso,
          },
        });
      } else if (updatedRows.length) {
        const totalSettled = core.round2(updatedRows.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));
        await core.sbRequest(cfg, '/rest/v1/commission_settlement_payments', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            commission_ids: updatedRows.map((r) => r.id),
            order_codes: updatedRows.map((r) => r.order_code),
            amount_ngn: totalSettled,
            payment_reference: paymentReference,
            payment_method: String(body.paymentMethod || 'Developer Direct Confirmation'),
            payment_note: developerNote || 'Marked Paid by Website Developer',
            submitted_by: user.id,
            submitted_by_email: profile.email,
            submitted_at: nowIso,
            status: 'confirmed',
            confirmed_by: user.id,
            confirmed_by_email: profile.email,
            confirmed_at: nowIso,
          },
        });
      }

      const settings = await core.loadCommissionSettings(cfg);
      const settledSum = core.round2(updatedRows.reduce((s, r) => s + (Number(r.developer_commission_amount) || 0), 0));
      const orderNumbers = updatedRows.map((r) => r.order_code).join(', ');
      const eventKey = `commission_settled:${updatedRows.map((r) => r.id).join(',')}:${paymentReference}`;

      await core.dispatchAndLogCommissionNotification(cfg, {
        commissionId: updatedRows[0]?.id || null,
        orderCode: orderNumbers,
        notificationType: 'commission_settled',
        eventKey,
        to: settings.shop_owner_email || core.SHOP_OWNER_EMAIL,
        toName: 'Shop Owner',
        subject: `Developer Commission Marked Paid — ${core.formatNaira(settledSum)} (Ref: ${paymentReference})`,
        html: `<p>Hello Shop Owner,</p><p>The Website Developer has confirmed receipt of your 10% commission settlement.</p><ul><li><strong>Reference:</strong> ${core.escapeHtml(paymentReference)}</li><li><strong>Amount Settled:</strong> ${core.escapeHtml(core.formatNaira(settledSum))}</li><li><strong>Orders Covered:</strong> ${core.escapeHtml(orderNumbers)}</li><li><strong>Settlement Date:</strong> ${core.escapeHtml(new Date(nowIso).toLocaleString('en-NG'))}</li></ul>`,
        text: `Developer confirmed receipt of ${core.formatNaira(settledSum)} (Ref: ${paymentReference}) for orders: ${orderNumbers}.`,
        templateKey: 'shop_owner_commission_settled',
        variables: {
          commission_payment_reference: paymentReference,
          settled_amount: core.formatNaira(settledSum),
          order_numbers: orderNumbers,
          settlement_date: new Date(nowIso).toLocaleString('en-NG'),
        },
      }).catch(() => {});

      return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, updatedCount: updatedRows.length, paymentReference }) };
    }

    // 3. Developer rejects a settlement proof submission
    if (action === 'reject_settlement_payment') {
      const settlementId = String(body.settlementId || '').trim();
      const rejectionReason = String(body.rejectionReason || 'Payment could not be verified by developer').trim();
      if (!settlementId) return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'settlementId is required.' }) };
      await core.sbRequest(cfg, `/rest/v1/commission_settlement_payments?id=eq.${encodeURIComponent(settlementId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: {
          status: 'rejected',
          rejection_reason: rejectionReason,
          confirmed_by: user.id,
          confirmed_by_email: profile.email,
          updated_at: new Date().toISOString(),
        },
      });
      return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, status: 'rejected' }) };
    }

    // 4. Developer updates commission payment status (Pending, Paid, Overdue, Disputed)
    if (action === 'update_commission_status') {
      const commissionId = String(body.commissionId || '').trim();
      const status = String(body.status || '').trim();
      const note = String(body.note || '').trim();
      const ref = String(body.commissionPaymentReference || '').trim();
      if (!commissionId || !core.ALLOWED_STATUSES.includes(status)) {
        return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Valid commissionId and status (Pending|Paid|Overdue|Disputed) required.' }) };
      }
      const nowIso = new Date().toISOString();
      const patch = {
        commission_payment_status: status,
        updated_at: nowIso,
      };
      if (note) patch.developer_confirmation_note = note;
      if (status === 'Paid') {
        patch.commission_settlement_date = nowIso;
        patch.confirmed_by_developer_id = user.id;
        if (ref) patch.commission_payment_reference = ref;
      } else {
        patch.commission_settlement_date = null;
      }
      const updated = await core.sbRequest(cfg, `/rest/v1/developer_commissions?id=eq.${encodeURIComponent(commissionId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: patch,
      });
      return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, commission: Array.isArray(updated) ? updated[0] : updated }) };
    }

    // 5. Developer configures overdue window & reminder frequency (rate remains locked at 10%)
    if (action === 'update_commission_settings') {
      const overdueAfterDays = Math.min(90, Math.max(1, parseInt(body.overdueAfterDays, 10) || 3));
      const reminderFrequencyHours = Math.min(720, Math.max(1, parseInt(body.reminderFrequencyHours, 10) || 24));
      const remindersEnabled = body.remindersEnabled !== false;
      const updated = await core.sbRequest(cfg, '/rest/v1/commission_settings?id=eq.default', {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: {
          overdue_after_days: overdueAfterDays,
          reminder_frequency_hours: reminderFrequencyHours,
          reminders_enabled: remindersEnabled,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        },
      });
      return { statusCode: 200, headers: CORS, body: JSON.stringify({ ok: true, settings: Array.isArray(updated) ? updated[0] : updated }) };
    }

    // 6. Developer manually triggers reminder run
    if (action === 'trigger_reminders') {
      const res = await core.runOutstandingCommissionReminders(cfg, { force: Boolean(body.force) });
      return { statusCode: 200, headers: CORS, body: JSON.stringify(res) };
    }

    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Unsupported action.' }) };
  } catch (err) {
    return {
      statusCode: err.statusCode || 500,
      headers: CORS,
      body: JSON.stringify({ error: err.message || 'Commission API error.' }),
    };
  }
};
