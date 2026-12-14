/**
 * Jude IntelliSoft Limited — SEO/GEO Monthly Subscription Reminder Popup
 * Displays on the website owner's dashboard when payment is approaching (7d, 3d, due),
 * overdue, in grace period, or suspended, without repeating after dismissal in the same period.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_jude_seo_state_v1';
    const DISMISS_KEY = 'hfh_seo_reminder_dismissed_';

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function getReminderStage(sub) {
        if (!sub || sub.status === 'cancelled' || sub.status === 'awaiting_admin_confirmation') return null;
        if (sub.status === 'suspended') return { stage: 'suspended', daysRemaining: 0 };

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(sub.payment_due_date);
        due.setHours(0, 0, 0, 0);
        const diff = Math.round((due - today) / 86400000);

        if (diff <= 7 && diff > 3) return { stage: '7_days_before', daysRemaining: diff };
        if (diff <= 3 && diff > 0) return { stage: '3_days_before', daysRemaining: diff };
        if (diff === 0) return { stage: 'due_date', daysRemaining: 0 };
        if (diff < 0 && Math.abs(diff) <= (sub.grace_period_days || 5)) return { stage: 'overdue', daysRemaining: diff };
        if (diff < 0) return { stage: 'grace_end', daysRemaining: diff };
        return null;
    }

    function showPopup(sub, info) {
        if (document.getElementById('jude-seo-reminder-modal')) return;
        const dismissKey = `${DISMISS_KEY}${sub.subscription_id}_${info.stage}`;
        if (localStorage.getItem(dismissKey)) return;

        const wrap = document.createElement('div');
        wrap.id = 'jude-seo-reminder-modal';
        wrap.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(11,13,18,0.68);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';

        wrap.innerHTML = `
            <div style="background:#ffffff;color:#10243A;border-radius:24px;max-width:480px;width:100%;padding:28px;box-shadow:0 24px 60px rgba(16,36,58,0.28);border:1px solid #e2e8f0;font-family:'Public Sans',Inter,system-ui,sans-serif;">
                <div style="font-size:10px;font-weight:900;letter-spacing:0.2em;text-transform:uppercase;color:#F28C28;margin-bottom:6px;">Jude IntelliSoft Limited &bull; 09015092132</div>
                <h2 style="font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:21px;font-weight:800;margin:0 0 10px 0;color:#10243A;">SEO/GEO MONTHLY SUBSCRIPTION REMINDER</h2>
                <p style="font-size:12px;line-height:1.65;color:#475569;margin:0 0 16px 0;">
                    Your monthly SEO/GEO maintenance subscription with Jude IntelliSoft Limited is approaching its payment due date. Renew your subscription to maintain continuity of your provider-managed SEO and GEO services across search engines and AI-powered platforms.
                </p>
                <div style="background:#F4F6F8;border:1px solid #e2e8f0;border-radius:14px;padding:12px 14px;font-size:12px;margin-bottom:18px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    <div><span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;">Website</span><div style="font-weight:800;">${esc(sub.business_name || 'DE LAW Electrical & Rewinding')}</div></div>
                    <div><span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;">Amount</span><div style="font-weight:800;">₦${Number(sub.monthly_price_ngn || 75000).toLocaleString()}</div></div>
                    <div><span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;">Due Date</span><div style="font-weight:800;">${esc(sub.payment_due_date)}</div></div>
                    <div><span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;">Days Remaining / Status</span><div style="font-weight:800;color:#d97706;">${info.daysRemaining}d &bull; ${esc(sub.status)}</div></div>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;">
                    <button type="button" id="jude-rem-later" style="padding:10px 14px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#10243A;font-size:11px;font-weight:800;cursor:pointer;">REMIND ME LATER</button>
                    <a href="seo-geo-subscriptions.html" style="padding:10px 14px;border-radius:999px;border:1px solid #10243A;color:#10243A;text-decoration:none;font-size:11px;font-weight:800;">VIEW SUBSCRIPTION</a>
                    <a href="seo-geo-subscriptions.html" style="padding:10px 18px;border-radius:999px;background:#F28C28;color:#fff;text-decoration:none;font-size:11px;font-weight:900;">PAY NOW</a>
                </div>
            </div>
        `;

        document.body.appendChild(wrap);
        wrap.querySelector('#jude-rem-later').addEventListener('click', () => {
            localStorage.setItem(dismissKey, String(Date.now()));
            wrap.remove();
        });
    }

    document.addEventListener('DOMContentLoaded', async () => {
        let sub = null;
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            try {
                const sb = await window.HFHSupabase.getClient();
                if (sb) {
                    const { data } = await sb.from('seo_subscriptions').select('*, seo_clients(business_name)').limit(1);
                    if (Array.isArray(data) && data[0]) {
                        sub = Object.assign({}, data[0], { subscription_id: data[0].id, business_name: data[0].seo_clients?.business_name });
                    }
                }
            } catch (_) {}
        }
        if (!sub) {
            try {
                const st = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
                sub = st?.websites?.[0] || null;
            } catch (_) {}
        }
        const info = getReminderStage(sub);
        if (info) showPopup(sub, info);
    });
})(window, document);
