/**
 * DE LAW Electrical & Rewinding Engineering Services — Storefront Popup Runtime Engine
 * Loads active popups from Supabase, evaluates page targeting, schedule & frequency,
 * animates display, and saves consented leads to `newsletter_subscribers` + triggers Welcome Email.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_popups_v1';
    const SEEN_PREFIX = 'hfh_popup_seen_';

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function currentPath() {
        const p = window.location.pathname.replace(/^\/+/, '');
        return p || 'index.html';
    }

    function matchesPattern(path, patterns) {
        if (!Array.isArray(patterns) || !patterns.length) return false;
        const lower = path.toLowerCase();
        return patterns.some(pat => {
            const clean = String(pat || '').trim().toLowerCase();
            if (!clean) return false;
            if (clean === '*') return true;
            return lower === clean || lower.includes(clean);
        });
    }

    function isWithinSchedule(popup) {
        const now = Date.now();
        if (popup.schedule_start && now < new Date(popup.schedule_start).getTime()) return false;
        if (popup.schedule_end && now > new Date(popup.schedule_end).getTime()) return false;
        return true;
    }

    function isDeviceAllowed(device) {
        if (!device || device === 'all') return true;
        const isMobile = window.innerWidth < 768;
        return device === 'mobile' ? isMobile : !isMobile;
    }

    function isFrequencyCapped(popup) {
        const days = Number(popup.targeting_config?.frequencyDays ?? 7);
        if (!days || days <= 0) return false;
        const last = Number(localStorage.getItem(SEEN_PREFIX + popup.slug) || 0);
        if (!last) return false;
        return (Date.now() - last) < days * 86400000;
    }

    function markSeen(popup) {
        localStorage.setItem(SEEN_PREFIX + popup.slug, String(Date.now()));
    }

    function injectStyles() {
        if (document.getElementById('hfh-popup-styles')) return;
        const style = document.createElement('style');
        style.id = 'hfh-popup-styles';
        style.textContent = `
            @keyframes hfhPopFade { from { opacity: 0; } to { opacity: 1; } }
            @keyframes hfhPopFadeUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
            @keyframes hfhPopZoom { from { opacity: 0; transform: scale(0.92); } to { opacity: 1; transform: scale(1); } }
            @keyframes hfhPopSlideRight { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
            @keyframes hfhPopSlideBottom { from { opacity: 0; transform: translateY(48px); } to { opacity: 1; transform: translateY(0); } }
            .hfh-pop-anim-fade { animation: hfhPopFade 0.35s ease forwards; }
            .hfh-pop-anim-fade-up { animation: hfhPopFadeUp 0.4s cubic-bezier(.16,1,.3,1) forwards; }
            .hfh-pop-anim-zoom-in { animation: hfhPopZoom 0.35s cubic-bezier(.16,1,.3,1) forwards; }
            .hfh-pop-anim-slide-right { animation: hfhPopSlideRight 0.4s cubic-bezier(.16,1,.3,1) forwards; }
            .hfh-pop-anim-slide-bottom { animation: hfhPopSlideBottom 0.4s cubic-bezier(.16,1,.3,1) forwards; }
        `;
        document.head.appendChild(style);
    }

    async function subscribeLead(popup, email, fullName) {
        const cfg = window.HFH_SUPABASE_CONFIG || {};
        const payload = {
            email,
            full_name: fullName || null,
            consent_given: true,
            consent_text: popup.consent_label || 'Agreed via popup',
            source: `popup:${popup.slug}`,
            popup_id: popup.id || null,
            welcome_template_key: popup.welcome_template_key || 'welcome',
            tags: ['popup-lead', popup.popup_type]
        };

        // 1. Try Supabase Edge Function `newsletter-subscribe` (saves lead + triggers Welcome Email)
        if (cfg.url && cfg.anonKey) {
            try {
                const res = await fetch(`${cfg.url.replace(/\/$/, '')}/functions/v1/newsletter-subscribe`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', apikey: cfg.anonKey },
                    body: JSON.stringify(payload)
                });
                if (res.ok) return await res.json();
            } catch (_) {}
        }

        // 2. Try Netlify Function `newsletter-subscribe`
        try {
            const res = await fetch('/.netlify/functions/newsletter-subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) return await res.json();
        } catch (_) {}

        // 3. Fallback: direct Supabase RLS insert (public insert with consent_given = true)
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            const sb = await window.HFHSupabase.getClient();
            if (sb) {
                await sb.from('newsletter_subscribers').insert({
                    email,
                    full_name: fullName || null,
                    consent_given: true,
                    consent_text: payload.consent_text,
                    source: payload.source,
                    popup_id: popup.id || null,
                    tags: payload.tags
                });
                return { ok: true, welcomeEmailStatus: 'queued-offline' };
            }
        }
        return { ok: true, localOnly: true };
    }

    function renderPopup(popup) {
        if (document.getElementById('hfh-active-popup-wrap')) return;
        injectStyles();
        markSeen(popup);

        // Telemetry: increment impression
        if (window.HFHSupabase && window.HFHSupabase.isConfigured() && popup.id) {
            window.HFHSupabase.getClient().then(sb => sb && sb.rpc('increment_popup_impression', { p_id: popup.id })).catch(() => {});
        }

        const vc = popup.visual_config || {};
        const pos = vc.position || 'center';
        const isModal = pos === 'center';

        const wrap = document.createElement('div');
        wrap.id = 'hfh-active-popup-wrap';
        wrap.style.cssText = isModal
            ? 'position:fixed;inset:0;z-index:9999;background:rgba(11,13,18,0.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;'
            : `position:fixed;bottom:20px;${pos === 'bottom-left' ? 'left:20px;' : 'right:20px;'}z-index:9999;max-width:380px;width:calc(100% - 40px);`;

        const animClass = popup.animation && popup.animation !== 'none' ? `hfh-pop-anim-${popup.animation}` : '';
        const card = document.createElement('div');
        card.className = animClass;
        card.style.cssText = `background:${vc.bgColor || '#ffffff'};color:${vc.textColor || '#111827'};border-radius:24px;padding:28px;max-width:420px;width:100%;box-shadow:0 24px 60px rgba(0,0,0,0.3);position:relative;font-family:Inter,system-ui,sans-serif;`;

        card.innerHTML = `
            <button type="button" id="hfh-pop-close" aria-label="Close popup" style="position:absolute;top:14px;right:14px;width:30px;height:30px;border-radius:999px;border:none;background:rgba(0,0,0,0.08);cursor:pointer;font-size:16px;font-weight:900;color:inherit;">&times;</button>
            ${popup.image_url ? `<img src="${esc(popup.image_url)}" alt="" style="width:48px;height:48px;border-radius:999px;object-fit:contain;background:#fff;margin-bottom:12px;border:2px solid ${esc(vc.accentColor || '#F28C28')};">` : ''}
            ${popup.subtitle ? `<div style="font-size:10px;font-weight:900;letter-spacing:0.22em;text-transform:uppercase;color:${esc(vc.accentColor || '#F28C28')};margin-bottom:4px;">${esc(popup.subtitle)}</div>` : ''}
            <h3 style="font-family:'Outfit',Georgia,sans-serif;font-size:24px;font-weight:900;line-height:1.2;margin:0 0 8px 0;">${esc(popup.title)}</h3>
            <p style="font-size:13px;line-height:1.6;opacity:0.85;margin:0 0 16px 0;">${esc(popup.body_html || '')}</p>
            <form id="hfh-pop-form" style="display:flex;flex-direction:column;gap:10px;">
                ${popup.collect_name ? `<input id="hfh-pop-name" type="text" placeholder="Your Full Name" style="padding:10px 14px;border-radius:12px;border:1px solid #d6d3d1;font-size:13px;color:#111827;background:#fff;">` : ''}
                ${popup.collect_email ? `<input id="hfh-pop-email" type="email" required placeholder="Enter your email address" style="padding:10px 14px;border-radius:12px;border:1px solid #d6d3d1;font-size:13px;color:#111827;background:#fff;">` : ''}
                ${popup.collect_email ? `<label style="display:flex;align-items:flex-start;gap:8px;font-size:11px;opacity:0.85;cursor:pointer;"><input id="hfh-pop-consent" type="checkbox" required style="margin-top:2px;"><span>${esc(popup.consent_label || 'I agree to receive updates.')}</span></label>` : ''}
                <button type="submit" id="hfh-pop-submit" style="padding:12px 18px;border-radius:999px;border:none;background:${esc(vc.accentColor || '#F28C28')};color:#10243A;font-size:12px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;">${esc(popup.cta_text || 'Subscribe')}</button>
                <div id="hfh-pop-msg" style="font-size:12px;font-weight:700;display:none;"></div>
            </form>
        `;

        wrap.appendChild(card);
        document.body.appendChild(wrap);

        const close = () => wrap.remove();
        card.querySelector('#hfh-pop-close').addEventListener('click', close);
        if (isModal) wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });

        card.querySelector('#hfh-pop-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!popup.collect_email) {
                if (popup.cta_url) window.location.href = popup.cta_url;
                close();
                return;
            }
            const email = (card.querySelector('#hfh-pop-email')?.value || '').trim();
            const fullName = (card.querySelector('#hfh-pop-name')?.value || '').trim();
            const consent = card.querySelector('#hfh-pop-consent')?.checked;
            const msgEl = card.querySelector('#hfh-pop-msg');
            const btn = card.querySelector('#hfh-pop-submit');
            if (!consent) return;

            btn.disabled = true;
            btn.textContent = 'Submitting...';
            try {
                await subscribeLead(popup, email, fullName);
                if (window.HFHSupabase && window.HFHSupabase.isConfigured() && popup.id) {
                    window.HFHSupabase.getClient().then(sb => sb && sb.rpc('increment_popup_conversion', { p_id: popup.id })).catch(() => {});
                }
                msgEl.style.display = 'block';
                msgEl.style.color = '#059669';
                msgEl.textContent = popup.success_message || 'Thank you for subscribing!';
                setTimeout(close, 2200);
            } catch (err) {
                msgEl.style.display = 'block';
                msgEl.style.color = '#dc2626';
                msgEl.textContent = err.message || 'Could not subscribe.';
                btn.disabled = false;
                btn.textContent = popup.cta_text || 'Subscribe';
            }
        });
    }

    function scheduleTrigger(popup) {
        const tc = popup.targeting_config || {};
        const mode = tc.trigger || 'delay';
        if (mode === 'delay') {
            const ms = Math.max(0, Number(tc.delaySeconds ?? 5)) * 1000;
            setTimeout(() => renderPopup(popup), ms);
        } else if (mode === 'scroll') {
            const targetPct = Math.min(100, Math.max(5, Number(tc.scrollPercent ?? 40)));
            const onScroll = () => {
                const docH = document.documentElement.scrollHeight - window.innerHeight;
                if (docH <= 0) return;
                const pct = (window.scrollY / docH) * 100;
                if (pct >= targetPct) {
                    window.removeEventListener('scroll', onScroll);
                    renderPopup(popup);
                }
            };
            window.addEventListener('scroll', onScroll, { passive: true });
        } else if (mode === 'exit_intent') {
            const onLeave = (e) => {
                if (e.clientY <= 10) {
                    document.removeEventListener('mouseout', onLeave);
                    renderPopup(popup);
                }
            };
            document.addEventListener('mouseout', onLeave);
        }
    }

    async function init() {
        const path = currentPath();
        if (path.startsWith('admin')) return;

        let list = [];
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            try {
                const sb = await window.HFHSupabase.getClient();
                if (sb) {
                    const { data } = await sb.from('popups').select('*').eq('is_active', true).order('priority', { ascending: true });
                    if (Array.isArray(data)) list = data;
                }
            } catch (_) {}
        }
        if (!list.length) {
            try {
                const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
                if (Array.isArray(local)) list = local.filter(p => p.is_active);
            } catch (_) {}
        }

        const eligible = list.find(p => {
            const tc = p.targeting_config || {};
            if (!isWithinSchedule(p)) return false;
            if (!isDeviceAllowed(tc.device)) return false;
            if (isFrequencyCapped(p)) return false;
            if (matchesPattern(path, tc.excludePages || [])) return false;
            return matchesPattern(path, tc.includePages || ['*']);
        });

        if (eligible) scheduleTrigger(eligible);
    }

    document.addEventListener('DOMContentLoaded', init);
})(window, document);
