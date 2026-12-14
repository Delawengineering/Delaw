// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: referral-track
// Validates referral codes, binds immutable Tier 1-3 ancestry on registration/login,
// prevents self-referrals & cycles, and logs fraud signals.

const core = require('../lib/referral-core');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: core.CORS_HEADERS, body: 'ok' };

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Server database configuration missing.' }) };
  }

  const clientIp = core.getClientIp(event) || 'unknown';
  const ipKey = `track:${clientIp}`;
  if (!core.checkRateLimit(ipKey, 40, 60000)) {
    return { statusCode: 429, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Too many requests. Please wait a moment.' }) };
  }

  try {
    if (event.httpMethod === 'GET') {
      const code = core.normalizeCode(event.queryStringParameters && (event.queryStringParameters.code || event.queryStringParameters.ref));
      const settings = await core.getReferralSettings(cfg);
      const prog = core.isProgramCurrentlyActive(settings);

      if (!code) {
        return {
          statusCode: 200,
          headers: core.CORS_HEADERS,
          body: JSON.stringify({
            valid: false,
            programStatus: settings.program_status,
            programActive: prog.active,
          }),
        };
      }

      const rows = await core.sbRequest(
        cfg,
        `/rest/v1/profiles?referral_code=eq.${encodeURIComponent(code)}&select=id,full_name,referral_code`
      );
      const ref = Array.isArray(rows) ? rows[0] : null;
      return {
        statusCode: 200,
        headers: core.CORS_HEADERS,
        body: JSON.stringify({
          valid: Boolean(ref),
          code: ref ? ref.referral_code : code,
          referrerLabel: ref ? core.maskName(ref.full_name) : null,
          programStatus: settings.program_status,
          programActive: prog.active,
        }),
      };
    }

    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers: core.CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };
    }

    const user = await core.requireUser(event, cfg);
    const body = JSON.parse(event.body || '{}');
    const codeFromMeta = user.user_metadata && (user.user_metadata.referred_by_code || user.user_metadata.referral_code);
    const referralCodeUsed = core.normalizeCode(body.referralCode || codeFromMeta || '');
    const deviceFingerprint = String(body.deviceFingerprint || event.headers['x-device-fingerprint'] || '').slice(0, 128);
    const fullName = String(body.fullName || user.user_metadata?.full_name || '').trim();
    const phone = String(body.phone || user.user_metadata?.phone || '').trim();
    const source = ['link', 'manual', 'oauth', 'qr'].includes(body.source) ? body.source : 'link';

    // Sync email verification state if Supabase Auth confirmed user email
    if (user.email_confirmed_at) {
      await core.sbRequest(
        cfg,
        `/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}`,
        { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { is_verified_account: true } }
      ).catch(() => {});
    }

    const result = await core.attributeReferralForUser(cfg, {
      userId: user.id,
      userEmail: user.email,
      fullName,
      phone,
      referralCodeUsed,
      source,
      ipAddress: clientIp,
      deviceFingerprint,
      campaignId: body.campaignId || null,
    });

    // Attribution only; rewards require confirmed payment + delivery of an eligible order.

    return {
      statusCode: result.blocked ? 400 : 200,
      headers: core.CORS_HEADERS,
      body: JSON.stringify({ ok: !result.blocked, ...result }),
    };
  } catch (err) {
    return {
      statusCode: err.statusCode || 500,
      headers: core.CORS_HEADERS,
      body: JSON.stringify({ error: err.message || 'Referral attribution failed.' }),
    };
  }
};
