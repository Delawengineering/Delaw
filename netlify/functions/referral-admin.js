// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: referral-admin
// Admin-only management for 3-level referral rules, Store Credit & Cash tier rewards,
// expiry & redemption limits, withdrawal status workflows, recovery flags, fraud flags, and analytics.

const crypto = require('crypto');
const core = require('../lib/referral-core');

const VALID_PAYOUT_TRANSITIONS = {
  pending: new Set(['under_review', 'approved', 'processing', 'paid', 'rejected', 'cancelled']),
  under_review: new Set(['approved', 'processing', 'paid', 'rejected', 'cancelled']),
  approved: new Set(['processing', 'paid', 'rejected', 'cancelled']),
  processing: new Set(['paid', 'rejected']),
  paid: new Set([]),
  rejected: new Set([]),
  cancelled: new Set([]),
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: core.CORS_HEADERS, body: 'ok' };

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Server database configuration missing.' }) };
  }

  try {
    const admin = await core.requireAdmin(event, cfg);

    if (event.httpMethod === 'GET') {
      const q = event.queryStringParameters || {};
      const dateFrom = q.from ? new Date(q.from).toISOString() : null;
      const dateTo = q.to ? new Date(q.to + (q.to.length === 10 ? 'T23:59:59.999Z' : '')).toISOString() : null;

      let relFilter = 'order=created_at.desc&limit=500';
      let rewFilter = 'order=created_at.desc&limit=500';
      if (dateFrom) {
        relFilter += `&created_at=gte.${encodeURIComponent(dateFrom)}`;
        rewFilter += `&created_at=gte.${encodeURIComponent(dateFrom)}`;
      }
      if (dateTo) {
        relFilter += `&created_at=lte.${encodeURIComponent(dateTo)}`;
        rewFilter += `&created_at=lte.${encodeURIComponent(dateTo)}`;
      }

      const [settings, campaigns, profiles, relationships, rewards, wallets, transactions, payouts, auditLogs] = await Promise.all([
        core.getReferralSettings(cfg),
        core.sbRequest(cfg, '/rest/v1/referral_campaigns?order=created_at.desc').catch(() => []),
        core.sbRequest(cfg, '/rest/v1/profiles?select=id,email,full_name,phone,referral_code,referred_by_user_id,referred_by_code,is_verified_account,is_referral_flagged,referral_flag_reason,recovery_owed_ngn,created_at&order=created_at.desc&limit=500').catch(() => []),
        core.sbRequest(cfg, `/rest/v1/referral_relationships?${relFilter}`).catch(() => []),
        core.sbRequest(cfg, `/rest/v1/referral_rewards?${rewFilter}`).catch(() => []),
        core.sbRequest(cfg, '/rest/v1/reward_wallets?select=*').catch(() => []),
        core.sbRequest(cfg, '/rest/v1/reward_transactions?order=created_at.desc&limit=300').catch(() => []),
        core.sbRequest(cfg, '/rest/v1/referral_payout_requests?order=created_at.desc&limit=200').catch(() => []),
        core.sbRequest(cfg, '/rest/v1/referral_audit_logs?order=created_at.desc&limit=200').catch(() => []),
      ]);

      const relArr = Array.isArray(relationships) ? relationships : [];
      const rewArr = Array.isArray(rewards) ? rewards : [];
      const profArr = Array.isArray(profiles) ? profiles : [];
      const walArr = Array.isArray(wallets) ? wallets : [];
      const payArr = Array.isArray(payouts) ? payouts : [];

      const totalRegisteredReferrals = new Set(relArr.map((r) => r.descendant_user_id)).size;
      const tier1Count = relArr.filter((r) => r.tier_level === 1).length;
      const tier2Count = relArr.filter((r) => r.tier_level === 2).length;
      const tier3Count = relArr.filter((r) => r.tier_level === 3).length;
      const qualifyingReferrals = new Set(
        rewArr.filter((r) => ['pending', 'approved', 'available', 'redeemed', 'expired'].includes(r.status)).map((r) => r.referred_user_id)
      ).size;

      const pendingLiability = rewArr.filter((r) => r.status === 'pending').reduce((s, r) => s + (Number(r.reward_amount_ngn) || 0), 0);
      const approvedValue = rewArr.filter((r) => ['approved', 'available', 'redeemed'].includes(r.status)).reduce((s, r) => s + (Number(r.reward_amount_ngn) || 0), 0);
      const redeemedValue = walArr.reduce((s, w) => s + (Number(w.redeemed_ngn) || 0), 0);

      const pendingCashNGN = walArr.reduce((s, w) => s + (Number(w.pending_cash_ngn) || 0), 0);
      const availableCashNGN = walArr.reduce((s, w) => s + (Number(w.available_cash_ngn ?? w.available_ngn ?? 0)), 0);
      const pendingStoreCreditNGN = walArr.reduce((s, w) => s + (Number(w.pending_store_credit_ngn) || 0), 0);
      const availableStoreCreditNGN = walArr.reduce((s, w) => s + (Number(w.available_store_credit_ngn ?? w.store_credit_ngn ?? 0)), 0);
      const redeemedStoreCreditNGN = walArr.reduce((s, w) => s + (Number(w.redeemed_store_credit_ngn) || 0), 0);
      const expiredStoreCreditNGN = walArr.reduce((s, w) => s + (Number(w.expired_store_credit_ngn) || 0), 0);
      const withdrawnCashPaidNGN = payArr.filter((p) => p.status === 'paid').reduce((s, p) => s + (Number(p.amount_ngn) || 0), 0);
      const recoveryOwedNGN = walArr.reduce((s, w) => s + (Number(w.recovery_owed_ngn) || 0), 0);
      const recoveryFlaggedCount = profArr.filter((p) => p.is_referral_flagged || Number(p.recovery_owed_ngn || 0) > 0).length;

      const perfMap = new Map();
      for (const r of relArr) {
        if (!perfMap.has(r.ancestor_user_id)) {
          perfMap.set(r.ancestor_user_id, { userId: r.ancestor_user_id, t1: 0, t2: 0, t3: 0, earned: 0 });
        }
        const entry = perfMap.get(r.ancestor_user_id);
        if (r.tier_level === 1) entry.t1++;
        else if (r.tier_level === 2) entry.t2++;
        else if (r.tier_level === 3) entry.t3++;
      }
      for (const rw of rewArr) {
        if (rw.status === 'reversed' || rw.status === 'rejected') continue;
        if (!perfMap.has(rw.beneficiary_user_id)) {
          perfMap.set(rw.beneficiary_user_id, { userId: rw.beneficiary_user_id, t1: 0, t2: 0, t3: 0, earned: 0 });
        }
        perfMap.get(rw.beneficiary_user_id).earned += Number(rw.reward_amount_ngn) || 0;
      }
      const profMap = new Map(profArr.map((p) => [p.id, p]));
      const topPerformers = Array.from(perfMap.values())
        .map((e) => {
          const p = profMap.get(e.userId) || {};
          return {
            ...e,
            fullName: p.full_name || 'Member',
            email: p.email || '',
            referralCode: p.referral_code || '',
            totalNetwork: e.t1 + e.t2 + e.t3,
          };
        })
        .sort((a, b) => b.earned - a.earned || b.totalNetwork - a.totalNetwork)
        .slice(0, 20);

      return {
        statusCode: 200,
        headers: core.CORS_HEADERS,
        body: JSON.stringify({
          ok: true,
          liveBankVerificationEnabled: Boolean(cfg.PAYSTACK_SECRET),
          analytics: {
            totalRegisteredReferrals,
            tier1Count,
            tier2Count,
            tier3Count,
            qualifyingReferrals,
            conversionRatePct: totalRegisteredReferrals ? Math.round((qualifyingReferrals / totalRegisteredReferrals) * 1000) / 10 : 0,
            pendingLiabilityNGN: pendingLiability,
            approvedValueNGN: approvedValue,
            redeemedValueNGN: redeemedValue,
            pendingCashNGN,
            availableCashNGN,
            pendingStoreCreditNGN,
            availableStoreCreditNGN,
            redeemedStoreCreditNGN,
            expiredStoreCreditNGN,
            withdrawnCashPaidNGN,
            recoveryOwedNGN,
            recoveryFlaggedCount,
            flaggedCount: relArr.filter((r) => r.is_flagged).length,
          },
          settings,
          campaigns: Array.isArray(campaigns) ? campaigns : [],
          members: profArr,
          relationships: relArr,
          rewards: rewArr,
          wallets: walArr,
          transactions: Array.isArray(transactions) ? transactions : [],
          payoutRequests: payArr,
          topPerformers,
          auditLogs: Array.isArray(auditLogs) ? auditLogs : [],
        }),
      };
    }

    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const body = JSON.parse(event.body || '{}');
    const action = body.action;
    const nowIso = new Date().toISOString();

    if (action === 'update_settings') {
      const s = body.settings || {};
      const allowedStatus = ['active', 'paused', 'terminated'].includes(s.program_status) ? s.program_status : 'paused';
      const allowedTypes = ['fixed', 'percent', 'store_credit'];
      const allowedMethods = ['store_credit', 'cash', 'both'];
      const allowedModes = ['percent', 'fixed'];

      const qCond = s.qualification_conditions && typeof s.qualification_conditions === 'object' ? s.qualification_conditions : {};
      const patch = {
        program_status: allowedStatus,
        start_at: s.start_at || null,
        end_at: s.end_at || null,
        tier1_reward_type: allowedTypes.includes(s.tier1_reward_type) ? s.tier1_reward_type : (s.tier1_calc_mode === 'fixed' ? 'fixed' : 'percent'),
        tier1_reward_value: Math.max(0, Number(s.tier1_reward_value) || 0),
        tier1_reward_method: allowedMethods.includes(s.tier1_reward_method) ? s.tier1_reward_method : 'store_credit',
        tier1_calc_mode: allowedModes.includes(s.tier1_calc_mode) ? s.tier1_calc_mode : 'percent',
        tier1_cash_calc_mode: allowedModes.includes(s.tier1_cash_calc_mode) ? s.tier1_cash_calc_mode : 'percent',
        tier1_cash_value: Math.max(0, Number(s.tier1_cash_value) || 0),
        tier2_reward_type: allowedTypes.includes(s.tier2_reward_type) ? s.tier2_reward_type : (s.tier2_calc_mode === 'fixed' ? 'fixed' : 'percent'),
        tier2_reward_value: Math.max(0, Number(s.tier2_reward_value) || 0),
        tier2_reward_method: allowedMethods.includes(s.tier2_reward_method) ? s.tier2_reward_method : 'store_credit',
        tier2_calc_mode: allowedModes.includes(s.tier2_calc_mode) ? s.tier2_calc_mode : 'percent',
        tier2_cash_calc_mode: allowedModes.includes(s.tier2_cash_calc_mode) ? s.tier2_cash_calc_mode : 'percent',
        tier2_cash_value: Math.max(0, Number(s.tier2_cash_value) || 0),
        tier3_reward_type: allowedTypes.includes(s.tier3_reward_type) ? s.tier3_reward_type : (s.tier3_calc_mode === 'fixed' ? 'fixed' : 'percent'),
        tier3_reward_value: Math.max(0, Number(s.tier3_reward_value) || 0),
        tier3_reward_method: allowedMethods.includes(s.tier3_reward_method) ? s.tier3_reward_method : 'store_credit',
        tier3_calc_mode: allowedModes.includes(s.tier3_calc_mode) ? s.tier3_calc_mode : 'percent',
        tier3_cash_calc_mode: allowedModes.includes(s.tier3_cash_calc_mode) ? s.tier3_cash_calc_mode : 'percent',
        tier3_cash_value: Math.max(0, Number(s.tier3_cash_value) || 0),
        min_qualifying_purchase_ngn: Math.max(0, Number(s.min_qualifying_purchase_ngn) || 0),
        min_order_value_ngn: Math.max(0, Number(s.min_order_value_ngn) || 0),
        eligible_categories: Array.isArray(s.eligible_categories) ? s.eligible_categories : [],
        eligible_product_ids: Array.isArray(s.eligible_product_ids) ? s.eligible_product_ids : [],
        first_order_only: Boolean(s.first_order_only),
        qualification_conditions: {
          ...qCond,
          require_paid_order: true,
          require_delivered_order: true,
          require_not_cancelled_or_refunded: true,
        },
        holding_period_days: Math.max(0, parseInt(s.holding_period_days, 10) || 0),
        max_reward_per_user_ngn: Math.max(0, Number(s.max_reward_per_user_ngn) || 0),
        max_reward_per_campaign_ngn: Math.max(0, Number(s.max_reward_per_campaign_ngn) || 0),
        allow_store_credit_redemption: s.allow_store_credit_redemption !== false,
        allow_payout_requests: s.allow_payout_requests !== false,
        min_payout_ngn: Math.max(0, Number(s.min_payout_ngn) || 0),
        max_payout_ngn: Math.max(0, Number(s.max_payout_ngn) || 0),
        store_credit_expiry_days: Math.max(0, parseInt(s.store_credit_expiry_days, 10) || 0),
        min_order_for_credit_ngn: Math.max(0, Number(s.min_order_for_credit_ngn) || 0),
        max_credit_redemption_pct: Math.min(100, Math.max(0, Number(s.max_credit_redemption_pct ?? 100))),
        max_credit_per_order_ngn: Math.max(0, Number(s.max_credit_per_order_ngn) || 0),
        require_withdrawal_approval: s.require_withdrawal_approval !== false,
        require_reward_approval: s.require_reward_approval !== false,
        require_bank_verification: Boolean(s.require_bank_verification),
        auto_approve_after_holding: Boolean(s.auto_approve_after_holding),
        auto_reverse_on_refund_cancel: s.auto_reverse_on_refund_cancel !== false,
        max_signups_per_ip_day: Math.max(1, parseInt(s.max_signups_per_ip_day, 10) || 5),
        updated_by: admin.user.id,
        updated_at: nowIso,
      };
      await core.sbRequest(cfg, '/rest/v1/referral_settings?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: { id: 'default', ...patch },
      });
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: 'SETTINGS_UPDATED',
        targetType: 'referral_settings',
        targetId: 'default',
        details: patch,
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, settings: patch }) };
    }

    if (action === 'save_campaign') {
      const c = body.campaign || {};
      if (!c.name || !c.slug) return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Campaign name and slug are required.' }) };
      const allowedMethods = ['store_credit', 'cash', 'both'];
      const allowedModes = ['percent', 'fixed'];
      const payload = {
        ...(c.id ? { id: c.id } : {}),
        slug: String(c.slug).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
        name: String(c.name).trim(),
        description: String(c.description || '').trim(),
        status: ['draft', 'active', 'paused', 'ended'].includes(c.status) ? c.status : 'draft',
        start_at: c.start_at || null,
        end_at: c.end_at || null,
        tier1_reward_type: ['fixed', 'percent', 'store_credit'].includes(c.tier1_reward_type) ? c.tier1_reward_type : 'percent',
        tier1_reward_value: Math.max(0, Number(c.tier1_reward_value) || 0),
        tier1_reward_method: allowedMethods.includes(c.tier1_reward_method) ? c.tier1_reward_method : 'store_credit',
        tier1_calc_mode: allowedModes.includes(c.tier1_calc_mode) ? c.tier1_calc_mode : 'percent',
        tier1_cash_value: Math.max(0, Number(c.tier1_cash_value) || 0),
        tier2_reward_type: ['fixed', 'percent', 'store_credit'].includes(c.tier2_reward_type) ? c.tier2_reward_type : 'percent',
        tier2_reward_value: Math.max(0, Number(c.tier2_reward_value) || 0),
        tier2_reward_method: allowedMethods.includes(c.tier2_reward_method) ? c.tier2_reward_method : 'store_credit',
        tier2_calc_mode: allowedModes.includes(c.tier2_calc_mode) ? c.tier2_calc_mode : 'percent',
        tier2_cash_value: Math.max(0, Number(c.tier2_cash_value) || 0),
        tier3_reward_type: ['fixed', 'percent', 'store_credit'].includes(c.tier3_reward_type) ? c.tier3_reward_type : 'percent',
        tier3_reward_value: Math.max(0, Number(c.tier3_reward_value) || 0),
        tier3_reward_method: allowedMethods.includes(c.tier3_reward_method) ? c.tier3_reward_method : 'store_credit',
        tier3_calc_mode: allowedModes.includes(c.tier3_calc_mode) ? c.tier3_calc_mode : 'percent',
        tier3_cash_value: Math.max(0, Number(c.tier3_cash_value) || 0),
        min_order_value_ngn: Math.max(0, Number(c.min_order_value_ngn) || 0),
        eligible_categories: Array.isArray(c.eligible_categories) ? c.eligible_categories : [],
        max_campaign_budget_ngn: Math.max(0, Number(c.max_campaign_budget_ngn) || 0),
        max_user_cap_ngn: Math.max(0, Number(c.max_user_cap_ngn) || 0),
        created_by: admin.user.id,
        updated_at: nowIso,
      };
      const saved = await core.sbRequest(cfg, '/rest/v1/referral_campaigns?on_conflict=slug', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: payload,
      });
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: 'CAMPAIGN_SAVED',
        targetType: 'referral_campaign',
        targetId: payload.slug,
        details: payload,
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, campaign: Array.isArray(saved) ? saved[0] : saved }) };
    }

    if (action === 'reward_decision') {
      const { rewardId, decision, reason = '' } = body;
      if (!rewardId || !['approve', 'release', 'reject', 'reverse'].includes(decision)) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Valid rewardId and decision required.' }) };
      }
      const rows = await core.sbRequest(cfg, `/rest/v1/referral_rewards?id=eq.${encodeURIComponent(rewardId)}&limit=1`);
      const rw = Array.isArray(rows) ? rows[0] : null;
      if (!rw) return { statusCode: 404, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Reward record not found.' }) };

      const settings = await core.getReferralSettings(cfg);
      const isSc = rw.payout_method === 'store_credit' || rw.reward_type === 'store_credit';
      const bucket = isSc ? 'store_credit' : 'cash';

      let nextStatus = rw.status;
      let txType = null;
      let txAmt = Number(rw.reward_amount_ngn) || 0;
      let revRef = null;
      const patch = { updated_at: nowIso };

      if (decision === 'approve' || decision === 'release') {
        if (!['pending', 'approved'].includes(rw.status)) {
          return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: `Cannot approve reward in '${rw.status}' status.` }) };
        }
        nextStatus = 'available';
        patch.status = nextStatus;
        patch.approved_by = admin.user.id;
        patch.approved_at = nowIso;
        if (isSc && Number(settings.store_credit_expiry_days) > 0 && !rw.expires_at) {
          patch.expires_at = new Date(Date.now() + Number(settings.store_credit_expiry_days) * 86400000).toISOString();
        }
        txType = 'release_available';
      } else if (decision === 'reject') {
        if (rw.status !== 'pending' && rw.status !== 'approved') {
          return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Only pending rewards can be rejected; use Reverse for released rewards.' }) };
        }
        nextStatus = 'rejected';
        patch.status = nextStatus;
        patch.reversal_reason = reason || 'Rejected by administrator';
      } else if (decision === 'reverse') {
        if (rw.status === 'reversed' || rw.status === 'rejected') {
          return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Reward is already reversed or rejected.' }) };
        }
        nextStatus = 'reversed';
        revRef = `REV-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
        patch.status = nextStatus;
        patch.reversed_by = admin.user.id;
        patch.reversed_at = nowIso;
        patch.reversal_reason = reason || 'Reversed by administrator';
        patch.reversal_reference = revRef;
        txType = 'reversal';
        txAmt = -Math.abs(txAmt);
      }

      await core.sbRequest(cfg, `/rest/v1/referral_rewards?id=eq.${encodeURIComponent(rewardId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: patch,
      });

      if (txType) {
        await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: rw.beneficiary_user_id,
            referred_user_id: rw.referred_user_id || null,
            reward_id: rw.id,
            order_id: rw.order_id || null,
            order_code: rw.order_code,
            reward_type: bucket,
            tx_reference: revRef || `ADM-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
            reversal_reference: revRef,
            tx_type: txType,
            tx_status: nextStatus === 'reversed' ? 'reversed' : 'completed',
            tier_level: rw.tier_level,
            amount_ngn: txAmt,
            balance_bucket: bucket,
            qualified_at: rw.qualified_at || null,
            approved_at: patch.approved_at || rw.approved_at || null,
            note: reason || `Admin ${decision} reward`,
            created_by: admin.user.id,
          },
        });
      }

      const wallet = await core.recomputeWallet(cfg, rw.beneficiary_user_id);

      if (decision === 'reverse' && Number(wallet.recovery_owed_ngn || 0) > 0) {
        await core.sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(rw.beneficiary_user_id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: {
            is_referral_flagged: true,
            recovery_owed_ngn: Number(wallet.recovery_owed_ngn),
            referral_flag_reason: reason || 'Reversed reward already spent or withdrawn',
            updated_at: nowIso,
          },
        }).catch(() => {});
        await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: rw.beneficiary_user_id,
            reward_id: rw.id,
            order_id: rw.order_id || null,
            order_code: rw.order_code || null,
            tx_reference: `REC-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
            reversal_reference: revRef,
            tx_type: 'recovery_owed',
            tx_status: 'recovery_required',
            amount_ngn: 0,
            balance_bucket: 'recovery',
            note: `Account flagged for recovery: ₦${Number(wallet.recovery_owed_ngn).toLocaleString()} already redeemed or withdrawn.`,
            created_by: admin.user.id,
          },
        }).catch(() => {});
      }

      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: `REWARD_${decision.toUpperCase()}`,
        targetType: 'referral_reward',
        targetId: rewardId,
        details: { previousStatus: rw.status, nextStatus, reason, reversalReference: revRef, recoveryOwedNGN: wallet.recovery_owed_ngn || 0 },
      });

      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, status: nextStatus, wallet }) };
    }

    if (action === 'adjust_wallet') {
      const { userId, amountNGN, reason, bucket = 'cash' } = body;
      const amt = core.round2(Number(amountNGN) || 0);
      const targetBucket = bucket === 'store_credit' ? 'store_credit' : 'cash';
      if (!userId || !Number.isFinite(amt) || amt === 0 || !String(reason || '').trim()) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'userId, non-zero amountNGN, and audit reason are required.' }) };
      }
      await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: userId,
          reward_type: targetBucket,
          tx_reference: `ADJ-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
          tx_type: 'admin_adjustment',
          tx_status: 'completed',
          amount_ngn: amt,
          balance_bucket: targetBucket,
          note: String(reason).trim(),
          created_by: admin.user.id,
        },
      });
      const wallet = await core.recomputeWallet(cfg, userId);
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: 'WALLET_ADJUSTED',
        targetType: 'reward_wallet',
        targetId: userId,
        details: { amountNGN: amt, bucket: targetBucket, reason },
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, wallet }) };
    }

    if (action === 'clear_recovery_flag') {
      const { userId, settleAmountNGN = 0, reason = '' } = body;
      if (!userId || !String(reason || '').trim()) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'userId and audit reason are required.' }) };
      }
      const curWallet = await core.recomputeWallet(cfg, userId);
      const owed = Number(curWallet.recovery_owed_ngn || 0);
      const settle = settleAmountNGN > 0 ? Math.min(owed, Number(settleAmountNGN)) : owed;

      if (settle > 0) {
        const [rewards, txs] = await Promise.all([
          core.sbRequest(cfg, `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(userId)}&select=reward_amount_ngn,reward_type,payout_method,status`).catch(() => []),
          core.sbRequest(cfg, `/rest/v1/reward_transactions?user_id=eq.${encodeURIComponent(userId)}&select=tx_type,amount_ngn,balance_bucket`).catch(() => []),
        ]);
        let eCash = 0, eSc = 0, aCash = 0, aSc = 0, conv = 0, scUsed = 0, scExp = 0, payRes = 0, rCash = 0, rSc = 0;
        for (const r of Array.isArray(rewards) ? rewards : []) {
          const a = Number(r.reward_amount_ngn) || 0;
          const isSc = r.payout_method === 'store_credit' || r.reward_type === 'store_credit';
          if (r.status === 'available' || r.status === 'redeemed' || (isSc && r.status === 'expired')) {
            if (isSc) eSc += a; else eCash += a;
          }
        }
        for (const t of Array.isArray(txs) ? txs : []) {
          const a = Number(t.amount_ngn) || 0;
          if (t.tx_type === 'admin_adjustment') { if (t.balance_bucket === 'store_credit') aSc += a; else aCash += a; }
          else if (t.tx_type === 'redeem_store_credit') conv += Math.abs(a);
          else if (t.tx_type === 'apply_order_credit') scUsed += Math.abs(a);
          else if (t.tx_type === 'credit_expired') scExp += Math.abs(a);
          else if (t.tx_type === 'payout_reserve') payRes += Math.abs(a);
          else if (t.tx_type === 'payout_refund' || t.tx_type === 'payout_cancel') payRes -= Math.abs(a);
          else if (t.tx_type === 'recovery_settled') { if (t.balance_bucket === 'cash') rCash += Math.abs(a); else if (t.balance_bucket === 'store_credit') rSc += Math.abs(a); }
        }
        const cashDeficit = Math.max(0, core.round2(-(eCash + aCash + rCash - conv - payRes)));
        const scDeficit = Math.max(0, core.round2(-(eSc + aSc + rSc + conv - scUsed - scExp)));

        let rem = settle;
        const cashSettle = Math.min(rem, cashDeficit);
        rem = core.round2(rem - cashSettle);
        const scSettle = Math.min(rem, scDeficit);
        rem = core.round2(rem - scSettle);

        const entries = [];
        if (cashSettle > 0) entries.push({ bucket: 'cash', amt: cashSettle });
        if (scSettle > 0) entries.push({ bucket: 'store_credit', amt: scSettle });
        if (rem > 0) entries.push({ bucket: 'recovery', amt: rem });

        for (const ent of entries) {
          await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: {
              user_id: userId,
              tx_reference: `CLR-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
              tx_type: 'recovery_settled',
              tx_status: 'completed',
              amount_ngn: ent.amt,
              balance_bucket: ent.bucket,
              note: `Recovery settled/waived by admin: ${String(reason).trim()}`,
              created_by: admin.user.id,
            },
          });
        }
      }

      const remainingOwed = Math.max(0, core.round2(owed - settle));
      await core.sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: {
          is_referral_flagged: remainingOwed > 0,
          referral_flag_reason: remainingOwed > 0 ? 'Partial recovery remaining' : null,
          recovery_owed_ngn: remainingOwed,
          updated_at: nowIso,
        },
      });

      const wallet = await core.recomputeWallet(cfg, userId);
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: 'RECOVERY_FLAG_CLEARED',
        targetType: 'profile',
        targetId: userId,
        details: { settledNGN: settle, reason },
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, wallet }) };
    }

    if (action === 'resolve_flag') {
      const { relationshipId, clearFlag, note = '' } = body;
      if (!relationshipId) return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'relationshipId required.' }) };
      await core.sbRequest(cfg, `/rest/v1/referral_relationships?id=eq.${encodeURIComponent(relationshipId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: { is_flagged: !clearFlag, flag_reason: clearFlag ? null : (note || 'Confirmed suspicious by admin') },
      });
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: clearFlag ? 'FLAG_CLEARED' : 'FLAG_CONFIRMED',
        targetType: 'referral_relationship',
        targetId: relationshipId,
        details: { note },
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true }) };
    }

    if (action === 'payout_decision') {
      const { payoutId, status, adminNote = '', rejectionReason = '' } = body;
      const validTargets = ['under_review', 'approved', 'processing', 'paid', 'rejected', 'cancelled'];
      if (!payoutId || !validTargets.includes(status)) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Valid payoutId and withdrawal status required.' }) };
      }

      const rows = await core.sbRequest(cfg, `/rest/v1/referral_payout_requests?id=eq.${encodeURIComponent(payoutId)}&limit=1`);
      const pr = Array.isArray(rows) ? rows[0] : null;
      if (!pr) return { statusCode: 404, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Withdrawal request not found.' }) };

      const allowedNext = VALID_PAYOUT_TRANSITIONS[pr.status] || new Set();
      if (!allowedNext.has(status)) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: `Cannot change withdrawal from '${pr.status}' to '${status}'.` }) };
      }

      const finalReason = String(rejectionReason || adminNote || '').trim();
      if (status === 'rejected' && !finalReason) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'A rejection reason is required when rejecting a withdrawal.' }) };
      }

      const patch = {
        status,
        admin_note: String(adminNote || finalReason || '').trim() || pr.admin_note,
        reviewed_by: admin.user.id,
        reviewed_at: nowIso,
        updated_at: nowIso,
      };
      if (status === 'rejected') patch.rejection_reason = finalReason;

      await core.sbRequest(cfg, `/rest/v1/referral_payout_requests?id=eq.${encodeURIComponent(payoutId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: patch,
      });

      if (status === 'paid') {
        await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: pr.user_id,
            payout_request_id: pr.id,
            reward_type: 'cash',
            tx_reference: `PAID-${pr.request_code}`,
            tx_type: 'payout_paid',
            tx_status: 'completed',
            amount_ngn: 0,
            balance_bucket: 'cash',
            approved_at: nowIso,
            note: `Cash withdrawal ${pr.request_code} paid (${adminNote || pr.bank_name})`,
            created_by: admin.user.id,
          },
        });
      } else if (status === 'rejected' || status === 'cancelled') {
        await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: pr.user_id,
            payout_request_id: pr.id,
            reward_type: 'cash',
            tx_reference: `${status === 'rejected' ? 'PRJ' : 'CAN'}-${pr.request_code}`,
            tx_type: status === 'rejected' ? 'payout_refund' : 'payout_cancel',
            tx_status: 'completed',
            amount_ngn: Number(pr.amount_ngn),
            balance_bucket: 'cash',
            note: `Withdrawal ${pr.request_code} ${status} & funds returned (${finalReason || 'Admin action'})`,
            created_by: admin.user.id,
          },
        });
      }

      const wallet = await core.recomputeWallet(cfg, pr.user_id);
      await core.logAudit(cfg, {
        actorUserId: admin.user.id,
        actorEmail: admin.profile.email,
        action: `PAYOUT_${status.toUpperCase()}`,
        targetType: 'referral_payout_request',
        targetId: payoutId,
        details: { previousStatus: pr.status, status, amountNGN: pr.amount_ngn, adminNote, rejectionReason: patch.rejection_reason || null },
      });
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, status, wallet }) };
    }

    return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Unknown admin action.' }) };
  } catch (err) {
    return {
      statusCode: err.statusCode || 500,
      headers: core.CORS_HEADERS,
      body: JSON.stringify({ error: err.message || 'Admin referral action failed.' }),
    };
  }
};
