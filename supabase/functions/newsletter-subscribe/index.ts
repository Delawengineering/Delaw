// DE LAW Electrical & Rewinding Engineering Services — Supabase Edge Function: newsletter-subscribe
// Connects System 3 (Popups) & System 4 (Newsletter) to System 2 (Email Management).
// Saves consent + email to newsletter_subscribers and triggers the Welcome Email.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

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
  if (!supabaseUrl || !serviceKey) {
    return new Response(JSON.stringify({ error: 'Supabase credentials missing' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const sbAdmin = createClient(supabaseUrl, serviceKey);

  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.full_name || body.name || '').trim();
    const consentGiven = Boolean(body.consent_given);
    const consentText = String(body.consent_text || 'Agreed to receive DE LAW Electrical & Rewinding Engineering Services updates.');
    const source = String(body.source || 'website');
    const popupId = body.popup_id || null;
    const templateKey = String(body.welcome_template_key || 'welcome');
    const tags = Array.isArray(body.tags) ? body.tags : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Please provide a valid email address.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    if (!consentGiven) {
      return new Response(JSON.stringify({ error: 'Explicit subscription consent is required.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: subscriber, error: subErr } = await sbAdmin
      .from('newsletter_subscribers')
      .upsert(
        {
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
        },
        { onConflict: 'email' }
      )
      .select('id, email, full_name, unsubscribe_token, welcome_email_sent')
      .single();

    if (subErr) throw subErr;

    // Trigger Welcome Email via internal send-email Edge Function
    let welcomeStatus = 'skipped';
    if (!subscriber.welcome_email_sent) {
      const internalSecret = Deno.env.get('INTERNAL_EMAIL_SECRET') || serviceKey;
      const siteOrigin = Deno.env.get('SITE_URL') || 'https://delawengineering.netlify.app';
      const sendRes = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-secret': internalSecret,
        },
        body: JSON.stringify({
          to: email,
          toName: fullName || email.split('@')[0],
          templateKey,
          variables: {
            user_name: fullName || email.split('@')[0],
            user_email: email,
            website_name: 'DE LAW Electrical & Rewinding Engineering Services',
            unsubscribe_url: `${siteOrigin}/newsletter-unsubscribe.html?token=${subscriber.unsubscribe_token}`,
          },
        }),
      });
      if (sendRes.ok) {
        welcomeStatus = 'accepted';
        await sbAdmin
          .from('newsletter_subscribers')
          .update({ welcome_email_sent: true })
          .eq('id', subscriber.id);
      } else {
        welcomeStatus = 'failed';
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        subscriberId: subscriber.id,
        welcomeEmailStatus: welcomeStatus,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Subscription failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
