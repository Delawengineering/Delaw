// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: commission-reminders-cron
// Scheduled daily (09:00 UTC) and callable via internal secret or Developer JWT to:
//   1. Mark past-due Pending commissions as Overdue
//   2. Send deduplicated daily/configurable settlement reminders to Shop Owner (delawjoseph0@gmail.com)

const core = require('../lib/commission-core');

exports.handler = async (event) => {
  const CORS = core.buildCorsHeaders(event);
  if (event && event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: 'ok' };

  const cfg = core.getEnvConfig();
  if (!cfg.SUPABASE_URL || !cfg.SERVICE_KEY) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: 'Supabase credentials missing.' }) };
  }

  // Allow scheduled Netlify cron events (no HTTP method or scheduled flag) OR authorized internal secret / Developer JWT
  const isHttp = Boolean(event && event.httpMethod);
  if (isHttp) {
    const h = event.headers || {};
    const internalSecret = h['x-internal-secret'] || h['X-Internal-Secret'];
    const isNetlifySchedule = h['x-nf-scheduled'] === 'true' || Boolean(event.isScheduled);
    if (!isNetlifySchedule && (!internalSecret || internalSecret !== cfg.INTERNAL_SECRET)) {
      try {
        const auth = await core.requireAuthorizedAdmin(event, cfg);
        if (auth.adminRole !== 'developer') {
          return { statusCode: 403, headers: CORS, body: JSON.stringify({ error: 'Developer role required.' }) };
        }
      } catch (authErr) {
        return { statusCode: authErr.statusCode || 401, headers: CORS, body: JSON.stringify({ error: authErr.message }) };
      }
    }
  }

  try {
    const body = event?.body ? JSON.parse(event.body) : {};
    const result = await core.runOutstandingCommissionReminders(cfg, { force: Boolean(body.force) });
    return { statusCode: 200, headers: CORS, body: JSON.stringify(result) };
  } catch (err) {
    return { statusCode: 500, headers: CORS, body: JSON.stringify({ error: err.message || 'Reminder job failed.' }) };
  }
};
