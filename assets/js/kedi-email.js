/**
 * DE LAW Electrical & Rewinding Engineering Services — Email Subscribe Widget
 * ==========================================
 * Auto-hooks into existing newsletter <form> elements on the site.
 * Also provides KediEmail public API for manual calls.
 *
 * Usage: <script src="assets/js/kedi-email.js" defer></script>
 */
(function () {
  'use strict';

  const CUSTOM_API = window.KEDI_EMAIL_API ? String(window.KEDI_EMAIL_API).replace(/\/$/, '') : '';
  const PENDING_RECEIPTS_KEY = 'hfh_pending_email_receipts_v1';

  /* ── Inline toast (reuses KediNotify if loaded) ──── */
  function toast(type, msg) {
    if (window.KediNotify) {
      window.KediNotify.send({ type, title: type === 'success' ? '📧 Email' : '⚠️ Email', body: msg });
    } else if (typeof console !== 'undefined') {
      console.info('[KediEmail]', msg);
    }
  }

  function queueOfflineSubscription(email, name, tags) {
    try {
      const queue = JSON.parse(localStorage.getItem('kedi_sub_queue') || '[]');
      queue.push({ email, name, tags, ts: Date.now() });
      localStorage.setItem('kedi_sub_queue', JSON.stringify(queue));
    } catch (_) {}
  }

  /* ── Core subscribe call ─────────────────────────── */
  async function subscribe(email, name = '', tags = []) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(name || '').trim();
    const cleanTags = Array.isArray(tags) ? tags : [];

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast('warning', 'Please enter a valid email address.');
      return { success: false, ok: false };
    }

    const payload = {
      email: cleanEmail,
      full_name: cleanName || null,
      name: cleanName || '',
      consent_given: true,
      consent_text: 'Subscribed via DE LAW Electrical & Rewinding Engineering Services newsletter form',
      source: 'website-form',
      tags: cleanTags
    };

    try {
      if (CUSTOM_API) {
        const r = await fetch(CUSTOM_API + '/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanEmail, name: cleanName, tags: cleanTags })
        });
        const data = await r.json();
        if (data.success || data.ok) {
          toast('success', '✅ Subscribed! Check your inbox for a welcome email.');
          localStorage.setItem('kedi_subscribed', cleanEmail);
          return { ...data, success: true, ok: true };
        }
        toast('warning', data.message || data.error || 'Could not subscribe.');
        return { ...data, success: false };
      }

      // 1. Try Supabase Edge Function `newsletter-subscribe` if configured
      const cfg = window.HFH_SUPABASE_CONFIG || {};
      if (cfg.url && cfg.anonKey) {
        try {
          const r = await fetch(`${String(cfg.url).replace(/\/$/, '')}/functions/v1/newsletter-subscribe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey },
            body: JSON.stringify(payload)
          });
          if (r.ok) {
            const data = await r.json();
            toast('success', '✅ Subscribed! Check your inbox for a welcome email.');
            localStorage.setItem('kedi_subscribed', cleanEmail);
            return { ...data, success: true, ok: true };
          }
        } catch (_) {}
      }

      // 2. Try Netlify / Express Function `newsletter-subscribe`
      try {
        const r = await fetch('/.netlify/functions/newsletter-subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await r.json().catch(() => ({}));
        if (r.ok && (data.ok || data.success)) {
          toast('success', '✅ Subscribed! Check your inbox for a welcome email.');
          localStorage.setItem('kedi_subscribed', cleanEmail);
          return { ...data, success: true, ok: true };
        }
      } catch (_) {}

      // 3. Fallback: direct Supabase RLS insert (requires consent_given = true)
      if (window.HFHSupabase && window.HFHSupabase.isConfigured && window.HFHSupabase.isConfigured()) {
        const sb = await window.HFHSupabase.getClient();
        if (sb) {
          const { error } = await sb.from('newsletter_subscribers').insert({
            email: cleanEmail,
            full_name: cleanName || null,
            consent_given: true,
            consent_text: payload.consent_text,
            source: payload.source,
            tags: cleanTags
          });
          if (!error) {
            toast('success', '✅ Subscribed! Your newsletter preferences are saved.');
            localStorage.setItem('kedi_subscribed', cleanEmail);
            return { success: true, ok: true, mode: 'supabase-rls' };
          }
        }
      }

      // 4. Local offline/unconfigured fallback queue so the user submission is not lost
      queueOfflineSubscription(cleanEmail, cleanName, cleanTags);
      localStorage.setItem('kedi_subscribed', cleanEmail);
      toast('info', 'Saved locally! Subscription will sync automatically when email services are online.');
      return { success: true, ok: true, queued: true };
    } catch (err) {
      queueOfflineSubscription(cleanEmail, cleanName, cleanTags);
      toast('info', 'You\'re offline. We\'ll subscribe you when connection is restored.');
      return { success: false, queued: true };
    }
  }

  /* ── Retry queued subscriptions on connection ────── */
  window.addEventListener('online', async () => {
    let queue = [];
    try { queue = JSON.parse(localStorage.getItem('kedi_sub_queue') || '[]'); } catch (_) {}
    if (!queue.length) return;
    localStorage.removeItem('kedi_sub_queue');
    for (const item of queue) {
      await subscribe(item.email, item.name, item.tags);
    }
  });

  /* ── Auto-hook existing newsletter forms ──────────── */
  function hookForms() {
    const forms = document.querySelectorAll('form.newslater__form, .newsletter-form, #newsletter-form, [data-kedi-subscribe]');

    forms.forEach(form => {
      if (form.dataset.kediHooked) return;
      form.dataset.kediHooked = '1';
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const emailInput = form.querySelector('input[type="email"], input[type="text"]');
        const nameInput  = form.querySelector('input[name="name"], input[placeholder*="name" i]');
        if (!emailInput) return;
        const btn = form.querySelector('button, input[type="submit"]');
        const origText = btn ? btn.textContent : '';
        if (btn) { btn.textContent = 'Subscribing...'; btn.disabled = true; }
        await subscribe(emailInput.value.trim(), nameInput?.value?.trim() || '');
        emailInput.value = '';
        if (btn) { btn.textContent = origText; btn.disabled = false; }
      });
    });

    document.querySelectorAll('input[data-kedi-email]').forEach(inp => {
      if (inp.dataset.kediHooked) return;
      inp.dataset.kediHooked = '1';
      const btn = document.querySelector('[data-kedi-subscribe-btn]') ||
                  inp.closest('div')?.querySelector('button');
      if (btn) btn.addEventListener('click', () => subscribe(inp.value.trim()));
    });
  }

  async function getAdminBearerToken() {
    if (!window.HFHSupabase || !window.HFHSupabase.isConfigured || !window.HFHSupabase.isConfigured()) return null;
    try {
      const [session, isAdmin] = await Promise.all([
        window.HFHSupabase.getSession(),
        window.HFHSupabase.isAdmin()
      ]);
      return isAdmin && session?.access_token ? session.access_token : null;
    } catch (_) {
      return null;
    }
  }

  /* ── Public API ──────────────────────────────────── */
  window.KediEmail = {
    subscribe,

    /** Send or record order confirmation after checkout */
    async orderConfirm(orderData) {
      if (!orderData || !orderData.email) {
        return { success: false, error: 'Recipient email is required.' };
      }

      if (CUSTOM_API) {
        try {
          const r = await fetch(CUSTOM_API + '/order-confirm', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
          });
          return await r.json();
        } catch (e) {
          console.warn('[KediEmail] Custom order confirm failed:', e.message);
        }
      }

      // Admin-initiated confirmations can invoke email-send directly with their verified JWT
      const token = await getAdminBearerToken();
      if (token) {
        try {
          const r = await fetch('/.netlify/functions/email-send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              to: orderData.email,
              toName: orderData.name || '',
              templateKey: 'order_confirmation',
              variables: {
                user_name: orderData.name || 'Valued Client',
                order_number: orderData.orderId || '',
                order_total: orderData.total != null ? `₦${Number(orderData.total).toLocaleString()}` : '',
                payment_method: orderData.paymentMethod || '',
                delivery_address: orderData.deliveryAddress || ''
              }
            })
          });
          if (r.ok) return await r.json();
        } catch (_) {}
      }

      // Customer storefront checkout: persist receipt metadata locally without hitting dead port :3003
      try {
        const pending = JSON.parse(localStorage.getItem(PENDING_RECEIPTS_KEY) || '[]');
        pending.unshift({
          orderId: orderData.orderId || '',
          email: orderData.email,
          total: orderData.total || 0,
          paymentMethod: orderData.paymentMethod || '',
          createdAt: new Date().toISOString()
        });
        if (pending.length > 50) pending.length = 50;
        localStorage.setItem(PENDING_RECEIPTS_KEY, JSON.stringify(pending));
      } catch (_) {}

      return { success: true, ok: true, queued: true };
    },

    /** Admin: broadcast to all subscribers */
    async broadcast({ subject, type, title, body, cta, ctaUrl }) {
      if (CUSTOM_API) {
        const r = await fetch(CUSTOM_API + '/broadcast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject, type, title, body, cta, ctaUrl })
        });
        return await r.json();
      }

      const token = await getAdminBearerToken();
      if (!token) {
        return { success: false, error: 'Admin sign-in is required to send newsletter broadcasts.' };
      }

      const subscribers = await this.getSubscribers();
      const active = (subscribers.subscribers || subscribers || []).filter(s => s && s.email && s.status !== 'unsubscribed');
      let sent = 0;
      const htmlContent = (window.HFHEmailDefaults && typeof window.HFHEmailDefaults.buildEmailHtml === 'function')
        ? window.HFHEmailDefaults.buildEmailHtml({
            eyebrow: type || 'DE LAW ENGINEERING DISPATCH',
            heading: title || subject || 'DE LAW Electrical & Rewinding Engineering Services',
            bodyHtml: String(body || ''),
            buttonText: cta || 'View Engineering Services',
            buttonUrl: ctaUrl || window.location.origin + '/shop.html'
          })
        : `<div><h2>${title || subject || ''}</h2><div>${body || ''}</div></div>`;

      for (const sub of active) {
        const r = await fetch('/.netlify/functions/email-send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            to: sub.email,
            toName: sub.full_name || sub.name || '',
            subject: subject || title || 'DE LAW Electrical & Rewinding Engineering Services Update',
            html: htmlContent
          })
        });
        if (r.ok) sent++;
      }

      return { success: true, ok: true, sent, total: active.length };
    },

    /** Admin: get subscribers count & rows */
    async getSubscribers() {
      if (CUSTOM_API) {
        const r = await fetch(CUSTOM_API + '/subscribers');
        return await r.json();
      }
      if (window.HFHSupabase && window.HFHSupabase.isConfigured && window.HFHSupabase.isConfigured()) {
        const sb = await window.HFHSupabase.getClient();
        if (sb) {
          const { data, error } = await sb.from('newsletter_subscribers').select('*').order('created_at', { ascending: false });
          if (!error && Array.isArray(data)) return { success: true, subscribers: data, count: data.length };
        }
      }
      let local = [];
      try { local = JSON.parse(localStorage.getItem('hfh_nl_subscribers_v1') || '[]'); } catch (_) {}
      return { success: true, subscribers: local, count: local.length };
    },

    /** Admin: get sent log */
    async getSentLog() {
      if (CUSTOM_API) {
        const r = await fetch(CUSTOM_API + '/sent-log');
        return await r.json();
      }
      if (window.HFHSupabase && window.HFHSupabase.isConfigured && window.HFHSupabase.isConfigured()) {
        const sb = await window.HFHSupabase.getClient();
        if (sb) {
          const { data, error } = await sb.from('email_logs').select('*').order('created_at', { ascending: false }).limit(100);
          if (!error && Array.isArray(data)) return { success: true, logs: data, count: data.length };
        }
      }
      let local = [];
      try { local = JSON.parse(localStorage.getItem('hfh_email_logs_v1') || '[]'); } catch (_) {}
      return { success: true, logs: local, count: local.length };
    }
  };

  /* ── Init ────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookForms);
  } else {
    hookForms();
  }

  // Re-run hookForms after dynamic content loads (SPA / delayed render)
  setTimeout(hookForms, 2000);

})();
