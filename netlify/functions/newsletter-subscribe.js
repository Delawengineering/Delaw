// DE LAW Electrical & Rewinding Engineering Services — Netlify Function: newsletter-subscribe
// Connects System 3 (Popups) & System 4 (Newsletter) to System 2 (Email Management).

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS_HEADERS, body: 'ok' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Supabase credentials missing' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || body.name || '').trim();
    const consentGiven = Boolean(body.consent_given);
    const consentText = String(body.consent_text || 'Agreed to receive DE LAW Electrical & Rewinding Engineering Services updates.');
    const source = String(body.source || 'website');
    const popupId = body.popup_id || null;
    const templateKey = String(body.welcome_template_key || 'welcome');
    const tags = Array.isArray(body.tags) ? body.tags : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Valid email is required.' }) };
    }
    if (!consentGiven) {
      return { statusCode: 400, headers: CORS_HEADERS, body: JSON.stringify({ error: 'Explicit consent is required.' }) };
    }

    const upsertRes = await fetch(`${SUPABASE_URL}/rest/v1/newsletter_subscribers?on_conflict=email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({
        email,
        full_name: fullName || null,
        status: 'subscribed',
        consent_given: true,
        consent_text: consentText,
        consent_timestamp: new Date().toISOString(),
        source,
        popup_id: popupId,
        tags,
        updated_at: new Date().toISOString(),
      }),
    });
    const rows = await upsertRes.json();
    const subscriber = Array.isArray(rows) ? rows[0] : rows;

    let welcomeStatus = 'skipped';
    if (subscriber && !subscriber.welcome_email_sent) {
      const origin = process.env.URL || 'https://delawengineering.netlify.app';
      const internalSecret = process.env.INTERNAL_EMAIL_SECRET || SERVICE_KEY;
      const sendRes = await fetch(`${origin}/.netlify/functions/email-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-internal-secret': internalSecret },
        body: JSON.stringify({
          to: email,
          toName: fullName || email.split('@')[0],
          templateKey,
          variables: {
            user_name: fullName || email.split('@')[0],
            user_email: email,
            website_name: 'DE LAW Electrical & Rewinding Engineering Services',
            unsubscribe_url: `${origin}/newsletter-unsubscribe.html?token=${subscriber.unsubscribe_token || ''}`,
          },
        }),
      });
      if (sendRes.ok) {
        welcomeStatus = 'accepted';
        await fetch(`${SUPABASE_URL}/rest/v1/newsletter_subscribers?id=eq.${subscriber.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
          body: JSON.stringify({ welcome_email_sent: true }),
        });
      } else {
        welcomeStatus = 'failed';
      }
    }

    return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify({ ok: true, subscriberId: subscriber?.id, welcomeEmailStatus: welcomeStatus }) };
  } catch (err) {
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
