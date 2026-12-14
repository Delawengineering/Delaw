// DE LAW Electrical & Rewinding Engineering Services — Shared Server-Side Three-Level Referral & Rewards Engine
// Runs exclusively in Netlify Functions / Node server using SUPABASE_SERVICE_ROLE_KEY.

const crypto = require('crypto');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-internal-secret, x-device-fingerprint',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Content-Type': 'application/json',
};

const NIGERIAN_BANKS = [
  { name: 'Access Bank', code: '044' },
  { name: 'Citibank Nigeria', code: '023' },
  { name: 'Ecobank Nigeria', code: '050' },
  { name: 'Fidelity Bank', code: '070' },
  { name: 'First Bank of Nigeria', code: '011' },
  { name: 'First City Monument Bank (FCMB)', code: '214' },
  { name: 'Globus Bank', code: '00103' },
  { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
  { name: 'Heritage Bank', code: '030' },
  { name: 'Jaiz Bank', code: '301' },
  { name: 'Keystone Bank', code: '082' },
  { name: 'Kuda Bank', code: '50211' },
  { name: 'Lotus Bank', code: '303' },
  { name: 'Moniepoint Microfinance Bank', code: '50515' },
  { name: 'OPay Digital Services', code: '999992' },
  { name: 'PalmPay', code: '999991' },
  { name: 'Parallex Bank', code: '104' },
  { name: 'Polaris Bank', code: '076' },
  { name: 'Providus Bank', code: '101' },
  { name: 'Stanbic IBTC Bank', code: '221' },
  { name: 'Standard Chartered Bank', code: '068' },
  { name: 'Sterling Bank', code: '232' },
  { name: 'SunTrust Bank', code: '100' },
  { name: 'Titan Trust Bank', code: '102' },
  { name: 'Union Bank of Nigeria', code: '032' },
  { name: 'United Bank for Africa (UBA)', code: '033' },
  { name: 'Unity Bank', code: '215' },
  { name: 'Wema Bank', code: '035' },
  { name: 'Zenith Bank', code: '057' },
];

// Lightweight in-memory sliding-window rate limiter per warm function instance
const _rateBuckets = new Map();
function checkRateLimit(key, maxRequests = 30, windowMs = 60000) {
  const now = Date.now();
  const entry = _rateBuckets.get(key) || [];
  const fresh = entry.filter((t) => now - t < windowMs);
  if (fresh.length >= maxRequests) {
    _rateBuckets.set(key, fresh);
    return false;
  }
  fresh.push(now);
  _rateBuckets.set(key, fresh);
  if (_rateBuckets.size > 5000) {
    for (const [k, times] of _rateBuckets.entries()) {
      if (!times.some((t) => now - t < windowMs)) _rateBuckets.delete(k);
    }
  }
  return true;
}

function getEnvConfig(overrides = {}) {
  return {
    SUPABASE_URL: (overrides.SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, ''),
    SERVICE_KEY: overrides.SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    PAYSTACK_SECRET: overrides.PAYSTACK_SECRET || process.env.PAYSTACK_SECRET_KEY || '',
    HASH_SALT: overrides.HASH_SALT || process.env.REFERRAL_HASH_SALT || 'hfh-referral-salt-v1',
    INTERNAL_SECRET: overrides.INTERNAL_SECRET || process.env.INTERNAL_EMAIL_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  };
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function sha256Short(input, salt = '') {
  if (!input) return null;
  return crypto.createHash('sha256').update(`${salt}:${String(input).trim().toLowerCase()}`).digest('hex').slice(0, 32);
}

function getClientIp(event) {
  const h = (event && event.headers) || {};
  const raw = h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || h['client-ip'] || '';
  return String(raw).split(',')[0].trim();
}

function maskEmail(email) {
  const s = String(email || '').trim();
  const parts = s.split('@');
  if (parts.length !== 2) return 'member***';
  const local = parts[0];
  const vis = local.slice(0, Math.min(2, local.length));
  return `${vis}${'*'.repeat(Math.max(2, local.length - vis.length))}@${parts[1]}`;
}

function maskName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'DE LAW Member';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase() + parts[0].slice(1);
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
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

async function requireUser(event, cfg, fetchImpl = fetch) {
  const h = (event && event.headers) || {};
  const authHeader = h.authorization || h.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) throw Object.assign(new Error('Authentication required.'), { statusCode: 401 });
  const res = await fetchImpl(`${cfg.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: cfg.SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw Object.assign(new Error('Invalid or expired session.'), { statusCode: 401 });
  const user = await res.json();
  if (!user || !user.id) throw Object.assign(new Error('Invalid session user.'), { statusCode: 401 });
  return user;
}

async function requireAdmin(event, cfg, fetchImpl = fetch) {
  const user = await requireUser(event, cfg, fetchImpl);
  const rows = await sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id,email,full_name,role`, {}, fetchImpl);
  const prof = Array.isArray(rows) ? rows[0] : null;
  if (!prof || prof.role !== 'admin') {
    throw Object.assign(new Error('Administrator privileges required.'), { statusCode: 403 });
  }
  return { user, profile: prof };
}

async function ensureReferralCodeForUser(cfg, userId, email = '', fullName = '', fetchImpl = fetch) {
  const rows = await sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=*`, {}, fetchImpl);
  let profile = Array.isArray(rows) ? rows[0] : null;
  if (!profile) {
    const code = 'HFH' + crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 7);
    const created = await sbRequest(
      cfg,
      '/rest/v1/profiles',
      {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: {
          id: userId,
          email: email || `${userId}@member.local`,
          full_name: fullName || (email ? email.split('@')[0] : 'DE LAW Member'),
          role: 'customer',
          referral_code: code,
        },
      },
      fetchImpl
    );
    profile = Array.isArray(created) ? created[0] : created;
  } else if (!profile.referral_code) {
    const code = 'HFH' + crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 7);
    const updated = await sbRequest(
      cfg,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: { referral_code: code, updated_at: new Date().toISOString() },
      },
      fetchImpl
    );
    profile = Array.isArray(updated) ? updated[0] : profile;
  }
  await sbRequest(
    cfg,
    '/rest/v1/reward_wallets?on_conflict=user_id',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: { user_id: userId },
    },
    fetchImpl
  ).catch(() => {});
  return profile;
}

function getDefaultSettings() {
  return {
    id: 'default',
    program_status: 'paused',
    start_at: null,
    end_at: null,
    tier1_reward_type: 'percent',
    tier1_reward_value: 0,
    tier1_reward_method: 'store_credit',
    tier1_calc_mode: 'percent',
    tier1_cash_calc_mode: 'percent',
    tier1_cash_value: 0,
    tier2_reward_type: 'percent',
    tier2_reward_value: 0,
    tier2_reward_method: 'store_credit',
    tier2_calc_mode: 'percent',
    tier2_cash_calc_mode: 'percent',
    tier2_cash_value: 0,
    tier3_reward_type: 'percent',
    tier3_reward_value: 0,
    tier3_reward_method: 'store_credit',
    tier3_calc_mode: 'percent',
    tier3_cash_calc_mode: 'percent',
    tier3_cash_value: 0,
    min_qualifying_purchase_ngn: 0,
    min_order_value_ngn: 0,
    eligible_categories: [],
    eligible_product_ids: [],
    first_order_only: false,
    qualification_conditions: {
      require_registration: true,
      require_verified_email: false,
      require_verified_account: false,
      require_first_purchase: false,
      require_paid_order: true,
      require_delivered_order: true,
      require_not_cancelled_or_refunded: true,
    },
    holding_period_days: 7,
    max_reward_per_user_ngn: 0,
    max_reward_per_campaign_ngn: 0,
    allow_store_credit_redemption: true,
    allow_payout_requests: true,
    min_payout_ngn: 5000,
    max_payout_ngn: 0,
    store_credit_expiry_days: 90,
    min_order_for_credit_ngn: 0,
    max_credit_redemption_pct: 100,
    max_credit_per_order_ngn: 0,
    require_withdrawal_approval: true,
    require_reward_approval: true,
    require_bank_verification: false,
    auto_approve_after_holding: false,
    auto_reverse_on_refund_cancel: true,
    max_signups_per_ip_day: 5,
  };
}

async function getReferralSettings(cfg, fetchImpl = fetch) {
  const rows = await sbRequest(cfg, `/rest/v1/referral_settings?id=eq.default&limit=1`, {}, fetchImpl).catch(() => []);
  const row = Array.isArray(rows) && rows[0] ? rows[0] : {};
  const defaults = getDefaultSettings();
  return {
    ...defaults,
    ...row,
    qualification_conditions: {
      ...defaults.qualification_conditions,
      ...(row.qualification_conditions || {}),
      // Strict business policy: rewards only ever qualify after confirmed payment + delivery
      require_paid_order: true,
      require_delivered_order: true,
      require_not_cancelled_or_refunded: true,
    },
  };
}

function isProgramCurrentlyActive(settings, now = new Date()) {
  if (!settings || settings.program_status !== 'active') return { active: false, reason: `Program status is ${settings?.program_status || 'paused'}` };
  if (settings.start_at && new Date(settings.start_at) > now) return { active: false, reason: 'Program has not started yet' };
  if (settings.end_at && new Date(settings.end_at) < now) return { active: false, reason: 'Program end date has passed' };
  return { active: true, reason: 'active' };
}

async function getActiveCampaign(cfg, campaignId = null, now = new Date(), fetchImpl = fetch) {
  let path = `/rest/v1/referral_campaigns?status=eq.active&order=created_at.desc&limit=5`;
  if (campaignId) path = `/rest/v1/referral_campaigns?id=eq.${encodeURIComponent(campaignId)}&limit=1`;
  const rows = await sbRequest(cfg, path, {}, fetchImpl).catch(() => []);
  if (!Array.isArray(rows)) return null;
  return rows.find((c) => {
    if (c.status !== 'active') return false;
    if (c.start_at && new Date(c.start_at) > now) return false;
    if (c.end_at && new Date(c.end_at) < now) return false;
    if (Number(c.max_campaign_budget_ngn) > 0 && Number(c.spent_budget_ngn) >= Number(c.max_campaign_budget_ngn)) return false;
    return true;
  }) || null;
}

async function logAudit(cfg, { actorUserId = null, actorEmail = null, action, targetType, targetId = null, details = {} }, fetchImpl = fetch) {
  return sbRequest(
    cfg,
    '/rest/v1/referral_audit_logs',
    {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: {
        actor_user_id: actorUserId,
        actor_email: actorEmail,
        action,
        target_type: targetType,
        target_id: targetId ? String(targetId) : null,
        details,
      },
    },
    fetchImpl
  ).catch(() => null);
}

/**
 * Expires mature store-credit rewards strictly FIFO against previously redeemed store credit.
 * Prevents penalizing remaining active store-credit balances when earlier rewards were already spent.
 */
async function expireMatureStoreCredits(cfg, userId, fetchImpl = fetch, now = new Date()) {
  const [rewards, txs] = await Promise.all([
    sbRequest(
      cfg,
      `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(userId)}&order=created_at.asc`,
      {},
      fetchImpl
    ).catch(() => []),
    sbRequest(
      cfg,
      `/rest/v1/reward_transactions?user_id=eq.${encodeURIComponent(userId)}&tx_type=in.(apply_order_credit,credit_expired)&select=tx_type,tx_reference,amount_ngn`,
      {},
      fetchImpl
    ).catch(() => []),
  ]);

  let remainingRedeemed = 0;
  const expiredAmtByRef = new Map();
  for (const t of Array.isArray(txs) ? txs : []) {
    if (t.tx_type === 'apply_order_credit') remainingRedeemed += Math.abs(Number(t.amount_ngn) || 0);
    else if (t.tx_type === 'credit_expired' && t.tx_reference) {
      expiredAmtByRef.set(t.tx_reference, (expiredAmtByRef.get(t.tx_reference) || 0) + Math.abs(Number(t.amount_ngn) || 0));
    }
  }

  let changed = 0;
  const nowMs = now.getTime();
  const nowIso = now.toISOString();

  for (const r of Array.isArray(rewards) ? rewards : []) {
    const isSc = r.payout_method === 'store_credit' || r.reward_type === 'store_credit';
    if (!isSc || !['available', 'redeemed', 'expired'].includes(r.status)) continue;

    const expRef = `EXP-${r.id}`;
    const amt = Number(r.reward_amount_ngn) || 0;
    const alreadyExpiredAmt = expiredAmtByRef.get(expRef) || 0;
    const unExpiredPart = Math.max(0, round2(amt - alreadyExpiredAmt));
    const absorbed = Math.min(unExpiredPart, remainingRedeemed);
    remainingRedeemed = Math.max(0, round2(remainingRedeemed - absorbed));
    const unspent = round2(unExpiredPart - absorbed);

    if (r.status === 'available' && r.expires_at && new Date(r.expires_at).getTime() <= nowMs && !expiredAmtByRef.has(expRef)) {
      await sbRequest(
        cfg,
        `/rest/v1/referral_rewards?id=eq.${encodeURIComponent(r.id)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: { status: unspent > 0 ? 'expired' : 'redeemed', updated_at: nowIso },
        },
        fetchImpl
      ).catch(() => {});

      if (unspent > 0) {
        await sbRequest(
          cfg,
          '/rest/v1/reward_transactions',
          {
            method: 'POST',
            headers: { Prefer: 'return=minimal' },
            body: {
              user_id: userId,
              reward_id: r.id,
              referred_user_id: r.referred_user_id || null,
              order_id: r.order_id || null,
              order_code: r.order_code || null,
              reward_type: 'store_credit',
              tx_reference: expRef,
              tx_type: 'credit_expired',
              tier_level: r.tier_level || null,
              amount_ngn: -unspent,
              balance_bucket: 'store_credit',
              tx_status: 'expired',
              note: `Store credit expired (${r.order_code || 'Referral'})`,
            },
          },
          fetchImpl
        ).catch(() => {});
        expiredAmtByRef.set(expRef, unspent);
      }
      changed++;
    }
  }
  return { expiredCount: changed };
}

async function recomputeWallet(cfg, userId, fetchImpl = fetch) {
  try {
    const res = await sbRequest(
      cfg,
      '/rest/v1/rpc/recalculate_reward_wallet',
      { method: 'POST', body: { p_user_id: userId } },
      fetchImpl
    );
    if (res && typeof res === 'object' && Object.prototype.hasOwnProperty.call(res, 'available_store_credit_ngn')) {
      return res;
    }
  } catch (_) {
    // Fallback JS computation if v2 RPC not yet installed in DB
  }

  const [rewards, txs, profRows] = await Promise.all([
    sbRequest(
      cfg,
      `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(userId)}&select=reward_amount_ngn,reward_type,payout_method,status`,
      {},
      fetchImpl
    ).catch(() => []),
    sbRequest(
      cfg,
      `/rest/v1/reward_transactions?user_id=eq.${encodeURIComponent(userId)}&select=tx_type,amount_ngn,balance_bucket`,
      {},
      fetchImpl
    ).catch(() => []),
    sbRequest(
      cfg,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=is_referral_flagged`,
      {},
      fetchImpl
    ).catch(() => []),
  ]);

  let pendingSc = 0;
  let pendingCash = 0;
  let approved = 0;
  let earnedSc = 0;
  let earnedCash = 0;
  let reversed = 0;

  for (const r of Array.isArray(rewards) ? rewards : []) {
    const amt = Number(r.reward_amount_ngn) || 0;
    const isSc = r.payout_method === 'store_credit' || r.reward_type === 'store_credit';
    if (r.status === 'pending') {
      if (isSc) pendingSc += amt;
      else pendingCash += amt;
    } else if (r.status === 'approved') {
      approved += amt;
    } else if (r.status === 'available' || r.status === 'redeemed' || (isSc && r.status === 'expired')) {
      if (isSc) earnedSc += amt;
      else earnedCash += amt;
    } else if (r.status === 'reversed') {
      reversed += amt;
    }
  }

  let adjCash = 0;
  let adjSc = 0;
  let convertedToSc = 0;
  let scUsed = 0;
  let scExpired = 0;
  let payoutReserved = 0;
  let recSettledCash = 0;
  let recSettledSc = 0;
  let recSettledUnbucketed = 0;

  for (const t of Array.isArray(txs) ? txs : []) {
    const amt = Number(t.amount_ngn) || 0;
    if (t.tx_type === 'admin_adjustment') {
      if (t.balance_bucket === 'store_credit') adjSc += amt;
      else adjCash += amt;
    } else if (t.tx_type === 'redeem_store_credit') {
      convertedToSc += Math.abs(amt);
    } else if (t.tx_type === 'apply_order_credit') {
      scUsed += Math.abs(amt);
    } else if (t.tx_type === 'credit_expired') {
      scExpired += Math.abs(amt);
    } else if (t.tx_type === 'payout_reserve') {
      payoutReserved += Math.abs(amt);
    } else if (t.tx_type === 'payout_refund' || t.tx_type === 'payout_cancel') {
      payoutReserved -= Math.abs(amt);
    } else if (t.tx_type === 'recovery_settled') {
      if (t.balance_bucket === 'cash') recSettledCash += Math.abs(amt);
      else if (t.balance_bucket === 'store_credit') recSettledSc += Math.abs(amt);
      else recSettledUnbucketed += Math.abs(amt);
    }
  }

  const rawCash = round2(earnedCash + adjCash + recSettledCash - convertedToSc - payoutReserved);
  const rawSc = round2(earnedSc + adjSc + recSettledSc + convertedToSc - scUsed - scExpired);

  const availableCash = Math.max(0, rawCash);
  const availableSc = Math.max(0, rawSc);
  const recoveryOwed = Math.max(0, round2(Math.max(0, -rawCash) + Math.max(0, -rawSc) - recSettledUnbucketed));

  const profFlag = Boolean(Array.isArray(profRows) && profRows[0] && profRows[0].is_referral_flagged);
  const isAccountFlagged = profFlag || recoveryOwed > 0;

  if (recoveryOwed > 0) {
    await sbRequest(
      cfg,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: {
          is_referral_flagged: true,
          recovery_owed_ngn: recoveryOwed,
          updated_at: new Date().toISOString(),
        },
      },
      fetchImpl
    ).catch(() => {});
  }

  const withdrawnCash = Math.max(0, round2(payoutReserved));
  const redeemedSc = Math.max(0, round2(scUsed));
  const expiredSc = Math.max(0, round2(scExpired));
  const pendingTotal = Math.max(0, round2(pendingSc + pendingCash));
  const totalEarned = Math.max(0, round2(pendingTotal + approved + earnedSc + earnedCash + Math.max(0, adjCash) + Math.max(0, adjSc)));

  const walletPatch = {
    user_id: userId,
    pending_store_credit_ngn: Math.max(0, round2(pendingSc)),
    available_store_credit_ngn: availableSc,
    redeemed_store_credit_ngn: redeemedSc,
    expired_store_credit_ngn: expiredSc,
    pending_cash_ngn: Math.max(0, round2(pendingCash)),
    available_cash_ngn: availableCash,
    withdrawn_cash_ngn: withdrawnCash,
    recovery_owed_ngn: recoveryOwed,
    is_account_flagged: isAccountFlagged,
    pending_ngn: pendingTotal,
    approved_ngn: Math.max(0, round2(approved)),
    available_ngn: availableCash,
    store_credit_ngn: availableSc,
    redeemed_ngn: round2(redeemedSc + withdrawnCash),
    reversed_ngn: Math.max(0, round2(reversed)),
    total_earned_ngn: totalEarned,
    updated_at: new Date().toISOString(),
  };

  await sbRequest(
    cfg,
    '/rest/v1/reward_wallets?on_conflict=user_id',
    { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: walletPatch },
    fetchImpl
  ).catch(() => {});

  return walletPatch;
}

/**
 * Pure server-side reward calculation for a tier, supporting independent Store Credit and Cash configurations.
 * Never trusts client amounts.
 */
function computeTierRewardPlans({ tierLevel, ruleSource, basisAmount }) {
  const methodKey = `tier${tierLevel}_reward_method`;
  const legacyTypeKey = `tier${tierLevel}_reward_type`;
  const legacyValKey = `tier${tierLevel}_reward_value`;
  const scModeKey = `tier${tierLevel}_calc_mode`;
  const cashModeKey = `tier${tierLevel}_cash_calc_mode`;
  const cashValKey = `tier${tierLevel}_cash_value`;

  const legacyType = ruleSource[legacyTypeKey] || 'percent';
  const method = ruleSource[methodKey] || (legacyType === 'fixed' ? 'cash' : 'store_credit');
  const plans = [];

  const calcAmt = (mode, val) => {
    const numVal = Math.max(0, Number(val) || 0);
    if (numVal <= 0) return 0;
    if (mode === 'percent') return round2((Number(basisAmount) || 0) * (numVal / 100));
    return round2(numVal);
  };

  if (method === 'store_credit' || method === 'both') {
    const mode = ruleSource[scModeKey] || (legacyType === 'percent' ? 'percent' : 'fixed');
    const val = Math.max(0, Number(ruleSource[legacyValKey]) || 0);
    const rewardAmount = calcAmt(mode, val);
    if (rewardAmount > 0) {
      plans.push({ payoutMethod: 'store_credit', calcMode: mode, configuredVal: val, rewardAmount });
    }
  }

  if (method === 'cash' || method === 'both') {
    const fallbackLegacyCash = method === 'cash' ? (Number(ruleSource[legacyValKey]) || 0) : 0;
    const rawCashVal = Number(ruleSource[cashValKey]);
    const val = rawCashVal > 0 ? rawCashVal : fallbackLegacyCash;
    const mode = ruleSource[cashModeKey] || ruleSource[scModeKey] || (legacyType === 'percent' ? 'percent' : 'fixed');
    const rewardAmount = calcAmt(mode, val);
    if (rewardAmount > 0) {
      plans.push({ payoutMethod: 'cash', calcMode: mode, configuredVal: val, rewardAmount });
    }
  }

  return plans;
}

function computeTierRewardAmount({ tierLevel, ruleSource, basisAmount }) {
  const plans = computeTierRewardPlans({ tierLevel, ruleSource, basisAmount });
  if (!plans.length) return { rewardType: 'percent', payoutMethod: 'store_credit', configuredVal: 0, rewardAmount: 0 };
  const first = plans[0];
  return {
    rewardType: first.payoutMethod,
    payoutMethod: first.payoutMethod,
    calcMode: first.calcMode,
    configuredVal: first.configuredVal,
    rewardAmount: round2(plans.reduce((s, p) => s + p.rewardAmount, 0)),
    plans,
  };
}

/**
 * Compute eligible merchandise subtotal for an order based on eligible categories/product IDs.
 */
function computeEligibleBasisAmount(order, items, settings, campaign = null) {
  const catList = (campaign && Array.isArray(campaign.eligible_categories) && campaign.eligible_categories.length)
    ? campaign.eligible_categories
    : (Array.isArray(settings.eligible_categories) ? settings.eligible_categories : []);
  const prodList = (campaign && Array.isArray(campaign.eligible_product_ids) && campaign.eligible_product_ids.length)
    ? campaign.eligible_product_ids
    : (Array.isArray(settings.eligible_product_ids) ? settings.eligible_product_ids : []);

  const hasCatFilter = catList.length > 0;
  const hasProdFilter = prodList.length > 0;
  if (!hasCatFilter && !hasProdFilter) {
    return Number(order.subtotal_ngn ?? order.total_ngn ?? 0);
  }
  const normCats = new Set(catList.map((c) => String(c).trim().toLowerCase()));
  const normProds = new Set(prodList.map((id) => String(id).trim().toLowerCase()));

  let basis = 0;
  for (const it of items) {
    const pid = String(it.product_id || it.id || '').trim().toLowerCase();
    const pcat = String(it.category || '').trim().toLowerCase();
    const matchProd = hasProdFilter && normProds.has(pid);
    const matchCat = hasCatFilter && pcat && normCats.has(pcat);
    if ((hasProdFilter && matchProd) || (hasCatFilter && matchCat)) {
      basis += Number(it.line_total_ngn ?? (Number(it.unit_price_ngn || it.price || 0) * Number(it.quantity || it.qty || 1)));
    }
  }
  return round2(basis);
}

/**
 * Validates and caps Store Credit redemption at checkout according to admin rules & non-expired wallet balance.
 */
async function validateAndComputeStoreCreditRedemption(cfg, {
  userId,
  requestedCreditNGN,
  subtotalNGN,
  logisticsNGN = 0,
  settings = null,
}, fetchImpl = fetch) {
  const requested = Math.max(0, round2(requestedCreditNGN));
  if (!userId || requested <= 0) {
    return { allowedCredit: 0, maxAllowed: 0, availableStoreCredit: 0, reason: null };
  }

  const activeSettings = settings || await getReferralSettings(cfg, fetchImpl);
  if (activeSettings.allow_store_credit_redemption === false) {
    return { allowedCredit: 0, maxAllowed: 0, availableStoreCredit: 0, reason: 'Store credit redemption is currently disabled.' };
  }

  await expireMatureStoreCredits(cfg, userId, fetchImpl);
  const [wallet, profRows] = await Promise.all([
    recomputeWallet(cfg, userId, fetchImpl),
    sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=is_referral_flagged,recovery_owed_ngn`, {}, fetchImpl).catch(() => []),
  ]);

  const prof = Array.isArray(profRows) ? profRows[0] : null;
  if (prof?.is_referral_flagged || wallet.is_account_flagged || Number(wallet.recovery_owed_ngn || 0) > 0) {
    return {
      allowedCredit: 0,
      maxAllowed: 0,
      availableStoreCredit: Number(wallet.available_store_credit_ngn || 0),
      reason: 'Store credit redemption is paused pending recovery review on a reversed reward.',
    };
  }

  const available = Math.max(0, Number(wallet.available_store_credit_ngn ?? wallet.store_credit_ngn ?? 0));
  if (available <= 0) {
    return { allowedCredit: 0, maxAllowed: 0, availableStoreCredit: 0, reason: 'No active store credit available.' };
  }

  const minOrder = Math.max(0, Number(activeSettings.min_order_for_credit_ngn) || 0);
  if (Number(subtotalNGN) < minOrder) {
    return {
      allowedCredit: 0,
      maxAllowed: 0,
      availableStoreCredit: available,
      reason: `Minimum order subtotal of ₦${minOrder.toLocaleString()} required to redeem store credit.`,
    };
  }

  const orderGross = Math.max(0, round2((Number(subtotalNGN) || 0) + (Number(logisticsNGN) || 0)));
  const maxPct = Number(activeSettings.max_credit_redemption_pct);
  const pctLimit = Number.isFinite(maxPct) && maxPct > 0 && maxPct < 100
    ? round2(orderGross * (maxPct / 100))
    : orderGross;
  const hardCap = Number(activeSettings.max_credit_per_order_ngn) > 0
    ? Number(activeSettings.max_credit_per_order_ngn)
    : orderGross;

  const maxAllowed = Math.max(0, Math.min(available, orderGross, pctLimit, hardCap));
  const allowedCredit = Math.max(0, Math.min(requested, maxAllowed));

  return { allowedCredit, maxAllowed, availableStoreCredit: available, reason: null };
}

/**
 * Resolves Nigerian bank list & optionally performs authorized Paystack NUBAN account verification.
 * NEVER fabricates or simulates verified status when PAYSTACK_SECRET_KEY is not configured.
 */
async function listNigerianBanks(cfg, fetchImpl = fetch) {
  if (cfg.PAYSTACK_SECRET) {
    try {
      const res = await fetchImpl('https://api.paystack.co/bank?country=nigeria&perPage=100', {
        headers: { Authorization: `Bearer ${cfg.PAYSTACK_SECRET}` },
      });
      const data = await res.json();
      if (data && data.status && Array.isArray(data.data) && data.data.length) {
        return {
          banks: data.data.map((b) => ({ name: b.name, code: String(b.code) })),
          liveVerificationEnabled: true,
        };
      }
    } catch (_) {}
  }
  return { banks: NIGERIAN_BANKS, liveVerificationEnabled: Boolean(cfg.PAYSTACK_SECRET) };
}

async function verifyNigerianBankAccount(cfg, { bankCode = '', bankName = '', accountNumber = '' }, fetchImpl = fetch) {
  const cleanAcct = String(accountNumber || '').replace(/\s+/g, '');
  if (!/^\d{10}$/.test(cleanAcct)) {
    return {
      status: 'failed',
      provider: null,
      resolvedAccountName: null,
      error: 'Nigerian bank account numbers (NUBAN) must be exactly 10 digits.',
    };
  }

  let resolvedBankCode = String(bankCode || '').trim();
  if (!resolvedBankCode && bankName) {
    const match = NIGERIAN_BANKS.find((b) => b.name.toLowerCase().includes(String(bankName).trim().toLowerCase()));
    if (match) resolvedBankCode = match.code;
  }

  if (!cfg.PAYSTACK_SECRET) {
    return {
      status: 'unverified',
      provider: null,
      resolvedAccountName: null,
      reference: null,
      message: 'Live Nigerian bank verification provider is not configured on the server; saved as Unverified for admin review.',
    };
  }

  if (!resolvedBankCode) {
    return {
      status: 'unverified',
      provider: null,
      resolvedAccountName: null,
      reference: null,
      message: 'Bank code required for live NUBAN verification; saved as Unverified.',
    };
  }

  try {
    const res = await fetchImpl(
      `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(cleanAcct)}&bank_code=${encodeURIComponent(resolvedBankCode)}`,
      { headers: { Authorization: `Bearer ${cfg.PAYSTACK_SECRET}` } }
    );
    const data = await res.json();
    if (res.ok && data && data.status && data.data && data.data.account_name) {
      return {
        status: 'verified',
        provider: 'paystack',
        resolvedAccountName: String(data.data.account_name).trim(),
        bankCode: resolvedBankCode,
        reference: `NUBAN-${resolvedBankCode}-${cleanAcct.slice(-4)}`,
      };
    }
    return {
      status: 'failed',
      provider: 'paystack',
      resolvedAccountName: null,
      bankCode: resolvedBankCode,
      error: (data && data.message) || 'Could not resolve Nigerian bank account details.',
    };
  } catch (err) {
    return {
      status: 'pending',
      provider: 'paystack',
      resolvedAccountName: null,
      bankCode: resolvedBankCode,
      error: err.message || 'Temporary bank verification timeout.',
    };
  }
}

async function attributeReferralForUser(cfg, {
  userId,
  userEmail,
  fullName,
  phone,
  referralCodeUsed,
  source = 'link',
  ipAddress = '',
  deviceFingerprint = '',
  campaignId = null,
}, fetchImpl = fetch) {
  const cleanCode = normalizeCode(referralCodeUsed);
  const newUserProfile = await ensureReferralCodeForUser(cfg, userId, userEmail, fullName, fetchImpl);

  if (!cleanCode) {
    return { attributed: false, reason: 'no_code_provided', referralCode: newUserProfile.referral_code };
  }

  if (newUserProfile.referred_by_user_id) {
    return {
      attributed: false,
      alreadyAttributed: true,
      reason: 'referral_ownership_locked',
      referralCode: newUserProfile.referral_code,
    };
  }

  const refRows = await sbRequest(
    cfg,
    `/rest/v1/profiles?referral_code=eq.${encodeURIComponent(cleanCode)}&select=id,email,phone,full_name,referral_code,referred_by_user_id`,
    {},
    fetchImpl
  );
  const tier1 = Array.isArray(refRows) ? refRows[0] : null;
  if (!tier1) {
    return { attributed: false, reason: 'invalid_referral_code', referralCode: newUserProfile.referral_code };
  }

  const normUserEmail = String(userEmail || newUserProfile.email || '').trim().toLowerCase();
  const normRefEmail = String(tier1.email || '').trim().toLowerCase();
  const cleanUserPhone = String(phone || newUserProfile.phone || '').replace(/\D+/g, '').slice(-10);
  const cleanRefPhone = String(tier1.phone || '').replace(/\D+/g, '').slice(-10);

  if (tier1.id === userId || (normUserEmail && normRefEmail && normUserEmail === normRefEmail)) {
    await logAudit(cfg, {
      actorUserId: userId,
      actorEmail: normUserEmail,
      action: 'SELF_REFERRAL_BLOCKED',
      targetType: 'profile',
      targetId: userId,
      details: { referralCodeUsed: cleanCode },
    }, fetchImpl);
    return { attributed: false, blocked: true, reason: 'self_referral_prohibited', referralCode: newUserProfile.referral_code };
  }

  const reverseRel = await sbRequest(
    cfg,
    `/rest/v1/referral_relationships?descendant_user_id=eq.${encodeURIComponent(tier1.id)}&ancestor_user_id=eq.${encodeURIComponent(userId)}&select=id`,
    {},
    fetchImpl
  ).catch(() => []);
  if (Array.isArray(reverseRel) && reverseRel.length > 0) {
    await logAudit(cfg, {
      actorUserId: userId,
      actorEmail: normUserEmail,
      action: 'CIRCULAR_REFERRAL_BLOCKED',
      targetType: 'profile',
      targetId: userId,
      details: { tier1Id: tier1.id, referralCodeUsed: cleanCode },
    }, fetchImpl);
    return { attributed: false, blocked: true, reason: 'circular_referral_prohibited', referralCode: newUserProfile.referral_code };
  }

  const settings = await getReferralSettings(cfg, fetchImpl);
  const ipHash = ipAddress ? sha256Short(ipAddress, cfg.HASH_SALT) : null;
  const deviceHash = deviceFingerprint ? sha256Short(deviceFingerprint, cfg.HASH_SALT) : null;
  const flagReasons = [];

  if (cleanUserPhone && cleanRefPhone && cleanUserPhone.length >= 7 && cleanUserPhone === cleanRefPhone) {
    flagReasons.push('matching_phone_with_referrer');
  }
  if (ipHash) {
    const dayAgo = new Date(Date.now() - 86400000).toISOString();
    const recentSameIp = await sbRequest(
      cfg,
      `/rest/v1/referral_relationships?ip_hash=eq.${encodeURIComponent(ipHash)}&tier_level=eq.1&created_at=gte.${encodeURIComponent(dayAgo)}&select=id`,
      {},
      fetchImpl
    ).catch(() => []);
    if (Array.isArray(recentSameIp) && recentSameIp.length >= (Number(settings.max_signups_per_ip_day) || 5)) {
      flagReasons.push('high_ip_velocity');
    }
  }
  if (deviceHash) {
    const sameDev = await sbRequest(
      cfg,
      `/rest/v1/referral_relationships?device_hash=eq.${encodeURIComponent(deviceHash)}&tier_level=eq.1&select=id`,
      {},
      fetchImpl
    ).catch(() => []);
    if (Array.isArray(sameDev) && sameDev.length >= 2) {
      flagReasons.push('repeated_device_fingerprint');
    }
  }

  const isFlagged = flagReasons.length > 0;
  const flagReason = flagReasons.join(', ') || null;
  const activeCampaign = await getActiveCampaign(cfg, campaignId, new Date(), fetchImpl);

  const chain = [{ userId: tier1.id, tier: 1 }];
  if (tier1.referred_by_user_id && tier1.referred_by_user_id !== userId) {
    chain.push({ userId: tier1.referred_by_user_id, tier: 2 });
    const t2Rows = await sbRequest(
      cfg,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(tier1.referred_by_user_id)}&select=id,referred_by_user_id`,
      {},
      fetchImpl
    ).catch(() => []);
    const tier2 = Array.isArray(t2Rows) ? t2Rows[0] : null;
    if (tier2 && tier2.referred_by_user_id && tier2.referred_by_user_id !== userId && tier2.referred_by_user_id !== tier1.id) {
      chain.push({ userId: tier2.referred_by_user_id, tier: 3 });
    }
  }

  const nowIso = new Date().toISOString();
  await sbRequest(
    cfg,
    `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&referred_by_user_id=is.null`,
    {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: {
        referred_by_user_id: tier1.id,
        referred_by_code: tier1.referral_code,
        referral_locked_at: nowIso,
        updated_at: nowIso,
      },
    },
    fetchImpl
  );

  const relRows = chain.map((link) => ({
    descendant_user_id: userId,
    ancestor_user_id: link.userId,
    tier_level: link.tier,
    referral_code_used: cleanCode,
    campaign_id: activeCampaign ? activeCampaign.id : null,
    attribution_source: source,
    ip_hash: ipHash,
    device_hash: deviceHash,
    is_flagged: isFlagged,
    flag_reason: flagReason,
  }));

  await sbRequest(
    cfg,
    '/rest/v1/referral_relationships?on_conflict=descendant_user_id,tier_level',
    {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: relRows,
    },
    fetchImpl
  );

  await logAudit(cfg, {
    actorUserId: userId,
    actorEmail: normUserEmail,
    action: isFlagged ? 'REFERRAL_ATTRIBUTED_FLAGGED' : 'REFERRAL_ATTRIBUTED',
    targetType: 'referral_relationship',
    targetId: userId,
    details: { code: cleanCode, tiers: chain.map((c) => ({ tier: c.tier, ancestor: c.userId })), flagReason },
  }, fetchImpl);

  return {
    attributed: true,
    flagged: isFlagged,
    flagReason,
    tiersLinked: chain.length,
    referralCode: newUserProfile.referral_code,
  };
}

/**
 * Policy Enforcement: Rewards NEVER become pending or available at signup/registration.
 * Attribution only awaits an eligible paid and delivered order.
 */
async function evaluateSignupQualification() {
  return { processed: 0, reason: 'requires_paid_and_delivered_order' };
}

async function createIdempotentReward(cfg, rewardInput, settings, fetchImpl = fetch) {
  const {
    beneficiaryUserId,
    referredUserId,
    orderId,
    orderCode,
    campaignId,
    tierLevel,
    payoutMethod = 'store_credit',
    calcMode = 'percent',
    basisAmount,
    configuredVal,
    rewardAmount,
    status,
    availableAt,
    qualifiedAt = new Date().toISOString(),
    deliveryVerifiedAt = new Date().toISOString(),
    expiresAt = null,
    qualificationSnapshot,
    idempotencyKey,
  } = rewardInput;

  if (!beneficiaryUserId || beneficiaryUserId === referredUserId || rewardAmount <= 0) return false;

  let cappedAmount = Number(rewardAmount);
  const userCap = Number(settings.max_reward_per_user_ngn) || 0;
  if (userCap > 0) {
    const existingRewards = await sbRequest(
      cfg,
      `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(beneficiaryUserId)}&status=in.(pending,approved,available,redeemed,expired)&select=reward_amount_ngn`,
      {},
      fetchImpl
    ).catch(() => []);
    const currentSum = (Array.isArray(existingRewards) ? existingRewards : []).reduce((s, r) => s + (Number(r.reward_amount_ngn) || 0), 0);
    const remaining = Math.max(0, userCap - currentSum);
    cappedAmount = Math.min(cappedAmount, remaining);
    if (cappedAmount <= 0) return false;
  }

  if (campaignId) {
    const campRows = await sbRequest(cfg, `/rest/v1/referral_campaigns?id=eq.${encodeURIComponent(campaignId)}&limit=1`, {}, fetchImpl).catch(() => []);
    const camp = Array.isArray(campRows) ? campRows[0] : null;
    if (camp && Number(camp.max_campaign_budget_ngn) > 0) {
      const remCamp = Math.max(0, Number(camp.max_campaign_budget_ngn) - Number(camp.spent_budget_ngn || 0));
      cappedAmount = Math.min(cappedAmount, remCamp);
      if (cappedAmount <= 0) return false;
    }
  }
  const globalCampCap = Number(settings.max_reward_per_campaign_ngn) || 0;
  if (campaignId && globalCampCap > 0) {
    const campRewards = await sbRequest(
      cfg,
      `/rest/v1/referral_rewards?campaign_id=eq.${encodeURIComponent(campaignId)}&status=in.(pending,approved,available,redeemed,expired)&select=reward_amount_ngn`,
      {},
      fetchImpl
    ).catch(() => []);
    const campSum = (Array.isArray(campRewards) ? campRewards : []).reduce((s, r) => s + (Number(r.reward_amount_ngn) || 0), 0);
    cappedAmount = Math.min(cappedAmount, Math.max(0, globalCampCap - campSum));
    if (cappedAmount <= 0) return false;
  }

  const existingSame = await sbRequest(
    cfg,
    `/rest/v1/referral_rewards?idempotency_key=eq.${encodeURIComponent(idempotencyKey)}&select=id`,
    {},
    fetchImpl
  ).catch(() => []);
  if (Array.isArray(existingSame) && existingSame.length > 0) return false;

  if (orderId) {
    const dupOrderReward = await sbRequest(
      cfg,
      `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(beneficiaryUserId)}&referred_user_id=eq.${encodeURIComponent(referredUserId)}&order_id=eq.${encodeURIComponent(orderId)}&tier_level=eq.${tierLevel}&payout_method=eq.${encodeURIComponent(payoutMethod)}&select=id`,
      {},
      fetchImpl
    ).catch(() => []);
    if (Array.isArray(dupOrderReward) && dupOrderReward.length > 0) return false;
  }

  const nowIso = new Date().toISOString();
  const inserted = await sbRequest(
    cfg,
    '/rest/v1/referral_rewards',
    {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        beneficiary_user_id: beneficiaryUserId,
        referred_user_id: referredUserId,
        order_id: orderId || null,
        order_code: orderCode || null,
        campaign_id: campaignId || null,
        tier_level: tierLevel,
        reward_type: payoutMethod,
        payout_method: payoutMethod,
        calc_mode: calcMode,
        basis_amount_ngn: basisAmount,
        configured_rate_or_amount: configuredVal,
        reward_amount_ngn: round2(cappedAmount),
        status,
        qualification_snapshot: qualificationSnapshot || {},
        qualified_at: qualifiedAt,
        delivery_verified_at: deliveryVerifiedAt,
        available_at: availableAt || null,
        expires_at: expiresAt || null,
        ...(status === 'available' || status === 'approved' ? { approved_at: nowIso } : {}),
        idempotency_key: idempotencyKey,
      },
    },
    fetchImpl
  );
  const created = Array.isArray(inserted) ? inserted[0] : inserted;
  if (!created || !created.id) return false;

  const txType = status === 'available' ? 'release_available' : (status === 'approved' ? 'earn_approved' : 'earn_pending');
  const txStatus = status === 'available' ? 'completed' : 'pending';
  await sbRequest(
    cfg,
    '/rest/v1/reward_transactions',
    {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: {
        user_id: beneficiaryUserId,
        referred_user_id: referredUserId,
        reward_id: created.id,
        order_id: orderId || null,
        order_code: orderCode || null,
        reward_type: payoutMethod,
        tx_reference: `TX-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
        tx_type: txType,
        tx_status: txStatus,
        tier_level: tierLevel,
        amount_ngn: round2(cappedAmount),
        balance_bucket: payoutMethod,
        qualified_at: qualifiedAt,
        ...(status === 'available' ? { approved_at: nowIso } : {}),
        note: `Tier ${tierLevel} ${payoutMethod === 'store_credit' ? 'Store Credit' : 'Cash'} reward (${orderCode || 'Order'})`,
      },
    },
    fetchImpl
  );

  if (campaignId) {
    const campRows = await sbRequest(cfg, `/rest/v1/referral_campaigns?id=eq.${encodeURIComponent(campaignId)}&select=spent_budget_ngn`, {}, fetchImpl).catch(() => []);
    const curSpent = Number(campRows?.[0]?.spent_budget_ngn || 0);
    await sbRequest(
      cfg,
      `/rest/v1/referral_campaigns?id=eq.${encodeURIComponent(campaignId)}`,
      { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { spent_budget_ngn: round2(curSpent + cappedAmount) } },
      fetchImpl
    ).catch(() => {});
  }

  await recomputeWallet(cfg, beneficiaryUserId, fetchImpl);
  return true;
}

async function reverseRewardsForOrder(cfg, { orderId = null, orderCode = '', reason = 'Order cancelled or refunded', actorUserId = null, actorEmail = null }, fetchImpl = fetch) {
  let query = '';
  if (orderId) query = `order_id=eq.${encodeURIComponent(orderId)}`;
  else if (orderCode) query = `order_code=eq.${encodeURIComponent(orderCode)}`;
  else return { reversed: 0, flaggedRecoveryUsers: [] };

  const rewards = await sbRequest(
    cfg,
    `/rest/v1/referral_rewards?${query}&status=in.(pending,approved,available,redeemed,expired)&select=*`,
    {},
    fetchImpl
  ).catch(() => []);

  let count = 0;
  const nowIso = new Date().toISOString();
  const affectedUsers = new Map();

  for (const r of Array.isArray(rewards) ? rewards : []) {
    const revRef = `REV-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    const bucket = (r.payout_method === 'store_credit' || r.reward_type === 'store_credit') ? 'store_credit' : 'cash';

    await sbRequest(
      cfg,
      `/rest/v1/referral_rewards?id=eq.${encodeURIComponent(r.id)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: {
          status: 'reversed',
          reversed_by: actorUserId,
          reversed_at: nowIso,
          reversal_reason: reason,
          reversal_reference: revRef,
          updated_at: nowIso,
        },
      },
      fetchImpl
    );

    await sbRequest(
      cfg,
      '/rest/v1/reward_transactions',
      {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: r.beneficiary_user_id,
          referred_user_id: r.referred_user_id || null,
          reward_id: r.id,
          order_id: r.order_id || null,
          order_code: r.order_code || orderCode || null,
          reward_type: bucket,
          tx_reference: revRef,
          reversal_reference: revRef,
          tx_type: 'reversal',
          tx_status: 'reversed',
          tier_level: r.tier_level,
          amount_ngn: -Math.abs(Number(r.reward_amount_ngn) || 0),
          balance_bucket: bucket,
          qualified_at: r.qualified_at || null,
          approved_at: r.approved_at || null,
          note: `${reason} [${revRef}]`,
          created_by: actorUserId,
        },
      },
      fetchImpl
    );
    affectedUsers.set(r.beneficiary_user_id, revRef);
    count++;
  }

  const flaggedRecoveryUsers = [];
  for (const [uid, revRef] of affectedUsers.entries()) {
    const wallet = await recomputeWallet(cfg, uid, fetchImpl);
    const owed = Number(wallet?.recovery_owed_ngn || 0);
    if (owed > 0) {
      flaggedRecoveryUsers.push({ userId: uid, recoveryOwedNGN: owed, reversalReference: revRef });
      await sbRequest(
        cfg,
        `/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: {
            is_referral_flagged: true,
            recovery_owed_ngn: owed,
            referral_flag_reason: `Reversed reward already redeemed or withdrawn (Order #${orderCode || orderId})`,
            updated_at: nowIso,
          },
        },
        fetchImpl
      ).catch(() => {});

      await sbRequest(
        cfg,
        '/rest/v1/reward_transactions',
        {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: {
            user_id: uid,
            order_id: orderId || null,
            order_code: orderCode || null,
            tx_reference: `REC-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
            reversal_reference: revRef,
            tx_type: 'recovery_owed',
            tx_status: 'recovery_required',
            amount_ngn: 0,
            balance_bucket: 'recovery',
            note: `Account flagged for recovery: ₦${owed.toLocaleString()} reversed reward already spent or withdrawn.`,
            created_by: actorUserId,
          },
        },
        fetchImpl
      ).catch(() => {});

      await logAudit(cfg, {
        actorUserId,
        actorEmail,
        action: 'REFERRAL_RECOVERY_FLAGGED',
        targetType: 'profile',
        targetId: uid,
        details: { orderId, orderCode, recoveryOwedNGN: owed, reversalReference: revRef },
      }, fetchImpl);
    }
  }

  if (count > 0) {
    await logAudit(cfg, {
      actorUserId,
      actorEmail,
      action: 'ORDER_REWARDS_REVERSED',
      targetType: 'order',
      targetId: orderCode || orderId,
      details: { reversedCount: count, reason, flaggedRecoveryUsers },
    }, fetchImpl);
  }
  return { reversed: count, flaggedRecoveryUsers };
}

/**
 * Evaluates an order's full referral lifecycle.
 * Strictly requires BOTH confirmed payment (`paid`) AND verified delivery (`Delivered`).
 */
async function processOrderReferralLifecycle(cfg, { orderId = null, orderCode = '', actorUserId = null, actorEmail = null }, fetchImpl = fetch) {
  let orderQuery = orderId ? `id=eq.${encodeURIComponent(orderId)}` : `order_code=eq.${encodeURIComponent(orderCode)}`;
  const ordRows = await sbRequest(cfg, `/rest/v1/orders?${orderQuery}&limit=1`, {}, fetchImpl);
  const order = Array.isArray(ordRows) ? ordRows[0] : null;
  if (!order) return { ok: false, reason: 'order_not_found' };

  const settings = await getReferralSettings(cfg, fetchImpl);
  const isCancelledOrRefunded = order.delivery_status === 'Cancelled' || order.payment_status === 'refunded' || order.payment_status === 'failed';

  if (isCancelledOrRefunded) {
    if (settings.auto_reverse_on_refund_cancel !== false) {
      const rev = await reverseRewardsForOrder(cfg, {
        orderId: order.id,
        orderCode: order.order_code,
        reason: order.payment_status === 'refunded' ? 'Order refunded' : 'Order cancelled / payment failed',
        actorUserId,
        actorEmail,
      }, fetchImpl);
      return { ok: true, action: 'reversed', ...rev };
    }
    return { ok: true, action: 'ineligible_cancelled_or_refunded' };
  }

  const prog = isProgramCurrentlyActive(settings);
  if (!prog.active) return { ok: true, action: 'skipped', reason: prog.reason };

  let buyerUserId = order.user_id;
  if (!buyerUserId && order.customer_email) {
    const pMatch = await sbRequest(
      cfg,
      `/rest/v1/profiles?email=eq.${encodeURIComponent(String(order.customer_email).trim().toLowerCase())}&select=id`,
      {},
      fetchImpl
    ).catch(() => []);
    if (Array.isArray(pMatch) && pMatch[0]) buyerUserId = pMatch[0].id;
  }
  if (!buyerUserId) return { ok: true, action: 'skipped', reason: 'no_registered_buyer' };

  const [buyerProfRows, rels, orderItems] = await Promise.all([
    sbRequest(cfg, `/rest/v1/profiles?id=eq.${encodeURIComponent(buyerUserId)}&select=*`, {}, fetchImpl),
    sbRequest(cfg, `/rest/v1/referral_relationships?descendant_user_id=eq.${encodeURIComponent(buyerUserId)}&order=tier_level.asc`, {}, fetchImpl),
    sbRequest(cfg, `/rest/v1/order_items?order_id=eq.${encodeURIComponent(order.id)}&select=*`, {}, fetchImpl).catch(() => []),
  ]);

  const buyerProfile = Array.isArray(buyerProfRows) ? buyerProfRows[0] : null;
  if (!Array.isArray(rels) || !rels.length) return { ok: true, action: 'skipped', reason: 'buyer_not_referred' };

  const cond = settings.qualification_conditions || {};
  if ((cond.require_verified_email || cond.require_verified_account) && !buyerProfile?.is_verified_account) {
    return { ok: true, action: 'waiting', reason: 'buyer_account_not_verified' };
  }

  // Strict qualification policy: NEVER issue on registration, order placement, or payment alone.
  if (order.payment_status !== 'paid') {
    return { ok: true, action: 'waiting', reason: 'order_not_paid_yet' };
  }
  if (order.delivery_status !== 'Delivered') {
    return { ok: true, action: 'waiting', reason: 'order_not_delivered_yet' };
  }

  if (settings.first_order_only || cond.require_first_purchase) {
    const priorOrders = await sbRequest(
      cfg,
      `/rest/v1/orders?user_id=eq.${encodeURIComponent(buyerUserId)}&id=neq.${encodeURIComponent(order.id)}&delivery_status=neq.Cancelled&payment_status=eq.paid&select=id`,
      {},
      fetchImpl
    ).catch(() => []);
    if (Array.isArray(priorOrders) && priorOrders.length > 0) {
      return { ok: true, action: 'skipped', reason: 'first_order_only_rule' };
    }
  }

  const itemsList = Array.isArray(orderItems) ? orderItems : [];
  if (itemsList.length) {
    const pids = itemsList.map((i) => `"${String(i.product_id)}"`).join(',');
    const prodRows = await sbRequest(cfg, `/rest/v1/products?id=in.(${pids})&select=id,category`, {}, fetchImpl).catch(() => []);
    const catMap = new Map((Array.isArray(prodRows) ? prodRows : []).map((p) => [p.id, p.category]));
    itemsList.forEach((it) => { if (!it.category) it.category = catMap.get(it.product_id) || ''; });
  }

  const campaign = await getActiveCampaign(cfg, rels[0]?.campaign_id || null, new Date(), fetchImpl);
  const eligibleItemsBasis = computeEligibleBasisAmount(order, itemsList, settings, campaign);
  const netBasisAmount = Math.max(0, round2(eligibleItemsBasis - (Number(order.applied_store_credit_ngn) || 0)));

  const minOrderVal = Math.max(
    Number(settings.min_order_value_ngn) || 0,
    Number(settings.min_qualifying_purchase_ngn) || 0,
    Number(campaign?.min_order_value_ngn) || 0
  );

  if (netBasisAmount <= 0 || eligibleItemsBasis < minOrderVal) {
    return { ok: true, action: 'skipped', reason: 'below_min_order_or_ineligible_items', basisAmount: netBasisAmount, minOrderVal };
  }

  const existingRewards = await sbRequest(
    cfg,
    `/rest/v1/referral_rewards?order_id=eq.${encodeURIComponent(order.id)}&select=*`,
    {},
    fetchImpl
  ).catch(() => []);
  if (Array.isArray(existingRewards) && existingRewards.length > 0) {
    return { ok: true, action: 'already_recorded', existingCount: existingRewards.length };
  }

  const ruleSource = campaign || settings;
  const holdingDays = Math.max(0, Number(settings.holding_period_days) || 0);
  const expiryDays = Math.max(0, Number(settings.store_credit_expiry_days) || 0);
  const now = new Date();
  const nowIso = now.toISOString();
  const availableAt = new Date(now.getTime() + holdingDays * 86400000).toISOString();
  const defaultScExpiresAt = expiryDays > 0 ? new Date(now.getTime() + expiryDays * 86400000).toISOString() : null;

  let issued = 0;
  for (const rel of rels) {
    const plans = computeTierRewardPlans({
      tierLevel: rel.tier_level,
      ruleSource,
      basisAmount: netBasisAmount,
    });
    if (!plans.length) continue;

    const requireAdminApproval = Boolean(rel.is_flagged)
      || holdingDays > 0
      || !settings.auto_approve_after_holding
      || (settings.require_reward_approval !== false);
    const status = requireAdminApproval ? 'pending' : 'available';

    for (const plan of plans) {
      const idemp = `order:${order.id}:t${rel.tier_level}:${rel.ancestor_user_id}:${plan.payoutMethod}`;
      const ok = await createIdempotentReward(cfg, {
        beneficiaryUserId: rel.ancestor_user_id,
        referredUserId: buyerUserId,
        orderId: order.id,
        orderCode: order.order_code,
        campaignId: campaign ? campaign.id : rel.campaign_id,
        tierLevel: rel.tier_level,
        payoutMethod: plan.payoutMethod,
        calcMode: plan.calcMode,
        basisAmount: netBasisAmount,
        configuredVal: plan.configuredVal,
        rewardAmount: plan.rewardAmount,
        status,
        availableAt,
        qualifiedAt: nowIso,
        deliveryVerifiedAt: nowIso,
        expiresAt: status === 'available' && plan.payoutMethod === 'store_credit' ? defaultScExpiresAt : null,
        qualificationSnapshot: {
          orderCode: order.order_code,
          paymentStatus: order.payment_status,
          deliveryStatus: order.delivery_status,
          deliveryVerifiedAt: nowIso,
          appliedStoreCreditNGN: Number(order.applied_store_credit_ngn) || 0,
          payoutMethod: plan.payoutMethod,
          calcMode: plan.calcMode,
          flaggedRelationship: rel.is_flagged,
          flagReason: rel.flag_reason,
        },
        idempotencyKey: idemp,
      }, settings, fetchImpl);
      if (ok) issued++;
    }
  }

  await sbRequest(
    cfg,
    `/rest/v1/orders?id=eq.${encodeURIComponent(order.id)}`,
    { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { referral_processed: true, updated_at: nowIso } },
    fetchImpl
  ).catch(() => {});

  return { ok: true, action: 'issued', issued };
}

module.exports = {
  CORS_HEADERS,
  NIGERIAN_BANKS,
  checkRateLimit,
  getEnvConfig,
  round2,
  sha256Short,
  getClientIp,
  maskEmail,
  maskName,
  normalizeCode,
  sbRequest,
  requireUser,
  requireAdmin,
  ensureReferralCodeForUser,
  getDefaultSettings,
  getReferralSettings,
  isProgramCurrentlyActive,
  getActiveCampaign,
  logAudit,
  expireMatureStoreCredits,
  recomputeWallet,
  computeTierRewardPlans,
  computeTierRewardAmount,
  computeEligibleBasisAmount,
  validateAndComputeStoreCreditRedemption,
  listNigerianBanks,
  verifyNigerianBankAccount,
  attributeReferralForUser,
  evaluateSignupQualification,
  createIdempotentReward,
  reverseRewardsForOrder,
  processOrderReferralLifecycle,
};
