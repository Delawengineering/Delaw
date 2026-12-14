// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: referral-wallet
// Customer-facing authenticated endpoint for personal referral identity,
// privacy-safe 3-level referral tree, 6 separated wallet balances,
// store-credit redemption, Nigerian bank lookup/verification, and cash withdrawal requests.

const crypto = require('crypto');
const core = require('../lib/referral-core');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: core.CORS_HEADERS, body: 'ok' };

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Server database configuration missing.' }) };
  }

  const clientIp = core.getClientIp(event) || 'unknown';
  if (!core.checkRateLimit(`wallet:${clientIp}`, 60, 60000)) {
    return { statusCode: 429, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Too many requests.' }) };
  }

  try {
    const user = await core.requireUser(event, cfg);
    const profile = await core.ensureReferralCodeForUser(
      cfg,
      user.id,
      user.email,
      user.user_metadata?.full_name || ''
    );
    const settings = await core.getReferralSettings(cfg);

    if (event.httpMethod === 'GET') {
      const q = event.queryStringParameters || {};
      if (q.action === 'banks') {
        const bankInfo = await core.listNigerianBanks(cfg);
        return {
          statusCode: 200,
          headers: core.CORS_HEADERS,
          body: JSON.stringify({ ok: true, ...bankInfo }),
        };
      }

      // 1. Expire any mature store credits FIFO before computing balances
      await core.expireMatureStoreCredits(cfg, user.id);

      const [rels, rewards, txs, payouts, bankInfo] = await Promise.all([
        core.sbRequest(cfg, `/rest/v1/referral_relationships?ancestor_user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`).catch(() => []),
        core.sbRequest(cfg, `/rest/v1/referral_rewards?beneficiary_user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc`).catch(() => []),
        core.sbRequest(cfg, `/rest/v1/reward_transactions?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=100`).catch(() => []),
        core.sbRequest(cfg, `/rest/v1/referral_payout_requests?user_id=eq.${encodeURIComponent(user.id)}&order=created_at.desc&limit=50`).catch(() => []),
        core.listNigerianBanks(cfg),
      ]);

      // 2. Auto-release matured pending rewards ONLY when admin disabled manual approval & holding elapsed
      if (settings.auto_approve_after_holding && settings.require_reward_approval === false) {
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();
        const expDays = Math.max(0, Number(settings.store_credit_expiry_days) || 0);
        for (const rw of Array.isArray(rewards) ? rewards : []) {
          if (rw.status === 'pending' && rw.available_at && new Date(rw.available_at).getTime() <= nowMs) {
            const relMatch = (Array.isArray(rels) ? rels : []).find((x) => x.descendant_user_id === rw.referred_user_id && x.tier_level === rw.tier_level);
            if (!relMatch?.is_flagged) {
              const isSc = rw.payout_method === 'store_credit' || rw.reward_type === 'store_credit';
              const expiresAt = isSc && expDays > 0 ? new Date(nowMs + expDays * 86400000).toISOString() : null;
              await core.sbRequest(cfg, `/rest/v1/referral_rewards?id=eq.${encodeURIComponent(rw.id)}`, {
                method: 'PATCH',
                headers: { Prefer: 'return=minimal' },
                body: { status: 'available', approved_at: nowIso, ...(expiresAt ? { expires_at: expiresAt } : {}), updated_at: nowIso },
              }).catch(() => {});
              await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
                method: 'POST',
                headers: { Prefer: 'return=minimal' },
                body: {
                  user_id: user.id,
                  referred_user_id: rw.referred_user_id || null,
                  reward_id: rw.id,
                  order_id: rw.order_id || null,
                  order_code: rw.order_code || null,
                  reward_type: isSc ? 'store_credit' : 'cash',
                  tx_reference: `REL-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
                  tx_type: 'release_available',
                  tx_status: 'completed',
                  tier_level: rw.tier_level,
                  amount_ngn: Number(rw.reward_amount_ngn) || 0,
                  balance_bucket: isSc ? 'store_credit' : 'cash',
                  qualified_at: rw.qualified_at || null,
                  approved_at: nowIso,
                  note: `Holding period completed — reward released (${rw.order_code || 'Order'})`,
                },
              }).catch(() => {});
              rw.status = 'available';
              rw.approved_at = nowIso;
              if (expiresAt) rw.expires_at = expiresAt;
            }
          }
        }
      }

      const descIds = Array.from(new Set((Array.isArray(rels) ? rels : []).map((r) => r.descendant_user_id)));
      let descMap = new Map();
      if (descIds.length) {
        const quoted = descIds.map((id) => `"${id}"`).join(',');
        const descProfs = await core.sbRequest(
          cfg,
          `/rest/v1/profiles?id=in.(${quoted})&select=id,full_name,email,is_verified_account,created_at`
        ).catch(() => []);
        descMap = new Map((Array.isArray(descProfs) ? descProfs : []).map((p) => [p.id, p]));
      }

      const qualifyingSet = new Set(
        (Array.isArray(rewards) ? rewards : [])
          .filter((r) => ['pending', 'approved', 'available', 'redeemed', 'expired'].includes(r.status))
          .map((r) => `${r.referred_user_id}:t${r.tier_level}`)
      );

      const tree = (Array.isArray(rels) ? rels : []).map((r) => {
        const dp = descMap.get(r.descendant_user_id) || {};
        const rwForMember = (Array.isArray(rewards) ? rewards : []).filter(
          (rw) => rw.referred_user_id === r.descendant_user_id && rw.tier_level === r.tier_level
        );
        const totalMemberReward = rwForMember
          .filter((rw) => rw.status !== 'reversed' && rw.status !== 'rejected')
          .reduce((s, rw) => s + (Number(rw.reward_amount_ngn) || 0), 0);
        const qualified = qualifyingSet.has(`${r.descendant_user_id}:t${r.tier_level}`);
        return {
          id: r.id,
          descendantLabel: core.maskName(dp.full_name),
          maskedEmail: core.maskEmail(dp.email),
          tierLevel: r.tier_level,
          joinedAt: r.created_at,
          isVerified: Boolean(dp.is_verified_account),
          isFlagged: Boolean(r.is_flagged),
          qualificationStatus: r.is_flagged ? 'Under Review' : (qualified ? 'Qualified (Delivered)' : 'Registered (Awaiting Order)'),
          rewardEarnedNGN: totalMemberReward,
        };
      });

      const stats = {
        tier1Count: tree.filter((t) => t.tierLevel === 1).length,
        tier2Count: tree.filter((t) => t.tierLevel === 2).length,
        tier3Count: tree.filter((t) => t.tierLevel === 3).length,
        totalReferrals: tree.length,
        qualifyingReferrals: tree.filter((t) => String(t.qualificationStatus).startsWith('Qualified')).length,
      };

      const freshWallet = await core.recomputeWallet(cfg, user.id);
      const prog = core.isProgramCurrentlyActive(settings);

      const safeRewards = (Array.isArray(rewards) ? rewards : []).map((rw) => {
        const dp = descMap.get(rw.referred_user_id) || {};
        return {
          id: rw.id,
          tier_level: rw.tier_level,
          referred_label: core.maskName(dp.full_name),
          order_code: rw.order_code,
          payout_method: rw.payout_method || (rw.reward_type === 'store_credit' ? 'store_credit' : 'cash'),
          calc_mode: rw.calc_mode || (rw.reward_type === 'percent' ? 'percent' : 'fixed'),
          reward_amount_ngn: Number(rw.reward_amount_ngn) || 0,
          status: rw.status,
          qualified_at: rw.qualified_at || rw.created_at,
          delivery_verified_at: rw.delivery_verified_at || null,
          approved_at: rw.approved_at || null,
          available_at: rw.available_at || null,
          expires_at: rw.expires_at || null,
          reversal_reference: rw.reversal_reference || null,
          reversal_reason: rw.reversal_reason || null,
          created_at: rw.created_at,
        };
      });

      return {
        statusCode: 200,
        headers: core.CORS_HEADERS,
        body: JSON.stringify({
          ok: true,
          profile: {
            referralId: profile.id,
            referralCode: profile.referral_code,
            referredByCode: profile.referred_by_code || null,
            fullName: profile.full_name,
            isReferralFlagged: Boolean(profile.is_referral_flagged || freshWallet.is_account_flagged),
            referralFlagReason: profile.referral_flag_reason || null,
            recoveryOwedNGN: Number(freshWallet.recovery_owed_ngn || profile.recovery_owed_ngn || 0),
          },
          program: {
            status: settings.program_status,
            isActive: prog.active,
            tier1Type: settings.tier1_reward_type,
            tier1Value: Number(settings.tier1_reward_value) || 0,
            tier1Method: settings.tier1_reward_method || 'store_credit',
            tier1CalcMode: settings.tier1_calc_mode || 'percent',
            tier1CashCalcMode: settings.tier1_cash_calc_mode || 'percent',
            tier1CashValue: Number(settings.tier1_cash_value) || 0,
            tier2Type: settings.tier2_reward_type,
            tier2Value: Number(settings.tier2_reward_value) || 0,
            tier2Method: settings.tier2_reward_method || 'store_credit',
            tier2CalcMode: settings.tier2_calc_mode || 'percent',
            tier2CashCalcMode: settings.tier2_cash_calc_mode || 'percent',
            tier2CashValue: Number(settings.tier2_cash_value) || 0,
            tier3Type: settings.tier3_reward_type,
            tier3Value: Number(settings.tier3_reward_value) || 0,
            tier3Method: settings.tier3_reward_method || 'store_credit',
            tier3CalcMode: settings.tier3_calc_mode || 'percent',
            tier3CashCalcMode: settings.tier3_cash_calc_mode || 'percent',
            tier3CashValue: Number(settings.tier3_cash_value) || 0,
            minOrderNGN: Number(settings.min_order_value_ngn) || 0,
            holdingDays: Number(settings.holding_period_days) || 0,
            allowStoreCreditRedemption: Boolean(settings.allow_store_credit_redemption),
            allowPayoutRequests: Boolean(settings.allow_payout_requests),
            minPayoutNGN: Number(settings.min_payout_ngn) || 0,
            maxPayoutNGN: Number(settings.max_payout_ngn) || 0,
            storeCreditExpiryDays: Number(settings.store_credit_expiry_days) || 0,
            minOrderForCreditNGN: Number(settings.min_order_for_credit_ngn) || 0,
            maxCreditRedemptionPct: Number(settings.max_credit_redemption_pct ?? 100),
            maxCreditPerOrderNGN: Number(settings.max_credit_per_order_ngn) || 0,
            requireWithdrawalApproval: settings.require_withdrawal_approval !== false,
            requireBankVerification: Boolean(settings.require_bank_verification),
            liveBankVerificationEnabled: bankInfo.liveVerificationEnabled,
          },
          banks: bankInfo.banks,
          stats,
          wallet: freshWallet,
          tree,
          rewards: safeRewards,
          transactions: Array.isArray(txs) ? txs : [],
          payoutRequests: Array.isArray(payouts) ? payouts : [],
        }),
      };
    }

    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const body = JSON.parse(event.body || '{}');
    const action = body.action;

    await core.expireMatureStoreCredits(cfg, user.id);
    const wallet = await core.recomputeWallet(cfg, user.id);

    if (action === 'verify_bank') {
      const res = await core.verifyNigerianBankAccount(cfg, {
        bankCode: body.bankCode || '',
        bankName: body.bankName || '',
        accountNumber: body.accountNumber || '',
      });
      return {
        statusCode: res.status === 'failed' ? 400 : 200,
        headers: core.CORS_HEADERS,
        body: JSON.stringify({ ok: res.status !== 'failed', verification: res }),
      };
    }

    if (action === 'redeem_store_credit') {
      if (!settings.allow_store_credit_redemption) {
        return { statusCode: 403, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Store credit conversion is currently disabled by admin.' }) };
      }
      if (profile.is_referral_flagged || wallet.is_account_flagged || Number(wallet.recovery_owed_ngn || 0) > 0) {
        return { statusCode: 403, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Wallet actions are paused due to an active recovery balance review.' }) };
      }
      const amount = core.round2(Number(body.amountNGN) || 0);
      if (!Number.isFinite(amount) || amount <= 0) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Enter a valid amount greater than zero.' }) };
      }
      const availCash = Number(wallet.available_cash_ngn ?? wallet.available_ngn ?? 0);
      if (amount > availCash) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Amount exceeds your available cash reward balance.' }) };
      }
      await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: user.id,
          reward_type: 'store_credit',
          tx_reference: `SC-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
          tx_type: 'redeem_store_credit',
          tx_status: 'completed',
          amount_ngn: amount,
          balance_bucket: 'store_credit',
          note: 'Converted available cash reward balance to HFH Store Credit',
          created_by: user.id,
        },
      });
      const updated = await core.recomputeWallet(cfg, user.id);
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, wallet: updated }) };
    }

    if (action === 'request_payout') {
      if (!settings.allow_payout_requests) {
        return { statusCode: 403, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Cash withdrawals are currently disabled by admin.' }) };
      }
      if (profile.is_referral_flagged || wallet.is_account_flagged || Number(wallet.recovery_owed_ngn || 0) > 0) {
        return { statusCode: 403, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Withdrawals are paused until the outstanding recovery balance is resolved.' }) };
      }

      const amount = core.round2(Number(body.amountNGN) || 0);
      const minPayout = Math.max(0, Number(settings.min_payout_ngn) || 0);
      const maxPayout = Math.max(0, Number(settings.max_payout_ngn) || 0);

      if (!Number.isFinite(amount) || amount <= 0 || amount < minPayout) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: `Minimum withdrawal request is ₦${minPayout.toLocaleString()}.` }) };
      }
      if (maxPayout > 0 && amount > maxPayout) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: `Maximum withdrawal per request is ₦${maxPayout.toLocaleString()}.` }) };
      }

      const availCash = Number(wallet.available_cash_ngn ?? wallet.available_ngn ?? 0);
      if (amount > availCash) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Requested withdrawal exceeds your available cash reward balance. Store credit cannot be withdrawn as cash.' }) };
      }

      const bankName = String(body.bankName || '').trim();
      const bankCode = String(body.bankCode || '').trim();
      const accountNumber = String(body.accountNumber || '').replace(/\s+/g, '');
      const accountName = String(body.accountName || '').trim();
      if (!bankName || !/^\d{10}$/.test(accountNumber) || !accountName) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Valid Nigerian bank name, 10-digit NUBAN account number, and account name are required.' }) };
      }

      const verification = await core.verifyNigerianBankAccount(cfg, { bankCode, bankName, accountNumber });
      if (verification.status === 'failed') {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: verification.error || 'Bank account verification failed.' }) };
      }
      if (settings.require_bank_verification && verification.status !== 'verified') {
        return {
          statusCode: 400,
          headers: core.CORS_HEADERS,
          body: JSON.stringify({
            error: verification.message || 'Verified Nigerian bank account required before withdrawal submission.',
          }),
        };
      }

      const reqCode = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const inserted = await core.sbRequest(cfg, '/rest/v1/referral_payout_requests', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: {
          user_id: user.id,
          request_code: reqCode,
          amount_ngn: amount,
          payout_method: 'bank_transfer',
          bank_name: bankName,
          bank_code: verification.bankCode || bankCode || null,
          account_number: accountNumber,
          account_name: verification.resolvedAccountName || accountName,
          bank_verification_status: verification.status,
          bank_verification_provider: verification.provider || null,
          bank_verification_reference: verification.reference || null,
          status: 'pending',
        },
      });
      const pr = Array.isArray(inserted) ? inserted[0] : inserted;

      await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: user.id,
          payout_request_id: pr?.id || null,
          reward_type: 'cash',
          tx_reference: `RES-${reqCode}`,
          tx_type: 'payout_reserve',
          tx_status: 'pending',
          amount_ngn: -amount,
          balance_bucket: 'cash',
          note: `Withdrawal request ${reqCode} (${bankName} • ${accountNumber})`,
          created_by: user.id,
        },
      });
      const updated = await core.recomputeWallet(cfg, user.id);
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, payoutRequest: pr, wallet: updated }) };
    }

    if (action === 'cancel_payout') {
      const payoutId = String(body.payoutId || '').trim();
      if (!payoutId) {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'payoutId is required.' }) };
      }
      const rows = await core.sbRequest(
        cfg,
        `/rest/v1/referral_payout_requests?id=eq.${encodeURIComponent(payoutId)}&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
      );
      const pr = Array.isArray(rows) ? rows[0] : null;
      if (!pr) return { statusCode: 404, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Withdrawal request not found.' }) };
      if (pr.status !== 'pending') {
        return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Only pending withdrawal requests can be cancelled.' }) };
      }
      const nowIso = new Date().toISOString();
      await core.sbRequest(cfg, `/rest/v1/referral_payout_requests?id=eq.${encodeURIComponent(payoutId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: { status: 'cancelled', admin_note: 'Cancelled by customer', updated_at: nowIso },
      });
      await core.sbRequest(cfg, '/rest/v1/reward_transactions', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: {
          user_id: user.id,
          payout_request_id: pr.id,
          reward_type: 'cash',
          tx_reference: `CAN-${pr.request_code}`,
          tx_type: 'payout_cancel',
          tx_status: 'completed',
          amount_ngn: Number(pr.amount_ngn),
          balance_bucket: 'cash',
          note: `Withdrawal ${pr.request_code} cancelled by customer`,
          created_by: user.id,
        },
      });
      const updated = await core.recomputeWallet(cfg, user.id);
      return { statusCode: 200, headers: core.CORS_HEADERS, body: JSON.stringify({ ok: true, wallet: updated }) };
    }

    return { statusCode: 400, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Unsupported wallet action.' }) };
  } catch (err) {
    return {
      statusCode: err.statusCode || 500,
      headers: core.CORS_HEADERS,
      body: JSON.stringify({ error: err.message || 'Wallet operation failed.' }),
    };
  }
};
