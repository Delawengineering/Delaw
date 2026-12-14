/**
 * DE LAW Electrical & Rewinding Engineering Services — Cookie Consent & Preference Manager
 * Renders an accessible cookie consent banner, granular preference modal,
 * and floating preference trigger.
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'horllarx_cookie_consent_v1';
    const LEGACY_KEY = 'cookieConsent';
    const STYLE_ID = 'kedi-cookie-consent-styles';
    const BANNER_ID = 'kedi-cookie-consent-banner';
    const MODAL_ID = 'kedi-cookie-pref-modal';
    const PILL_ID = 'kedi-cookie-manage-pill';

    function getPreferences() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            return {
                essential: true,
                marketing: parsed.marketing !== false,
                analytics: parsed.analytics !== false,
                updatedAt: Number(parsed.updatedAt) || Date.now()
            };
        } catch (e) {
            return null;
        }
    }

    function savePreferences(prefs) {
        const clean = {
            essential: true,
            marketing: Boolean(prefs && prefs.marketing),
            analytics: Boolean(prefs && prefs.analytics),
            updatedAt: Date.now()
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
            localStorage.setItem(LEGACY_KEY, 'accepted');
        } catch (e) {
            // Storage fallback
        }
        window.dispatchEvent(new CustomEvent('kediCookieConsentUpdated', { detail: clean }));
        renderUI();
        return clean;
    }

    function acceptAll() {
        return savePreferences({ essential: true, marketing: true, analytics: true });
    }

    function acceptEssentialOnly() {
        return savePreferences({ essential: true, marketing: false, analytics: false });
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .cookies-area { display: none !important; }
            #${BANNER_ID} {
                position: fixed;
                bottom: 1.25rem;
                left: 50%;
                transform: translateX(-50%);
                width: min(960px, calc(100% - 2rem));
                z-index: 9500;
                background: #0b1828;
                color: #f8fafc;
                border: 1px solid rgba(242, 140, 40, 0.45);
                border-radius: 1.35rem;
                padding: 1.15rem 1.35rem;
                box-shadow: 0 25px 60px rgba(2, 6, 23, 0.45);
                font-family: 'Inter', system-ui, sans-serif;
            }
            #${BANNER_ID} a { color: #f6a64d; text-decoration: underline; }
            .kcc-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
            }
            .kcc-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
                align-items: center;
            }
            .kcc-btn {
                border: none;
                border-radius: 0.75rem;
                padding: 0.55rem 0.95rem;
                font-size: 0.75rem;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.06em;
                cursor: pointer;
                transition: opacity 0.2s ease, transform 0.2s ease;
            }
            .kcc-btn:hover { opacity: 0.92; }
            .kcc-btn-primary { background: #F28C28; color: #0b1828; }
            .kcc-btn-secondary { background: rgba(255, 255, 255, 0.12); color: #ffffff; border: 1px solid rgba(255, 255, 255, 0.18); }
            .kcc-btn-ghost { background: transparent; color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.35); }
            #${PILL_ID} {
                position: fixed;
                bottom: 1.15rem;
                left: 1.15rem;
                z-index: 85;
                background: #10243A;
                color: #e2e8f0;
                border: 1px solid rgba(242, 140, 40, 0.4);
                border-radius: 999px;
                padding: 0.45rem 0.85rem;
                font-size: 0.7rem;
                font-weight: 800;
                font-family: 'Inter', system-ui, sans-serif;
                cursor: pointer;
                box-shadow: 0 10px 25px rgba(2, 6, 23, 0.25);
                display: inline-flex;
                align-items: center;
                gap: 0.4rem;
            }
            #${PILL_ID}:hover { border-color: #F28C28; color: #f6a64d; }
            #${MODAL_ID} {
                position: fixed;
                inset: 0;
                z-index: 9600;
                background: rgba(2, 6, 23, 0.75);
                backdrop-filter: blur(4px);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 1rem;
                font-family: 'Inter', system-ui, sans-serif;
            }
            #${MODAL_ID}.open { display: flex; }
            .kcc-modal-card {
                background: #ffffff;
                color: #0f172a;
                border-radius: 1.5rem;
                max-width: 540px;
                width: 100%;
                padding: 1.5rem;
                box-shadow: 0 30px 70px rgba(2, 6, 23, 0.4);
                border: 1px solid #e2e8f0;
            }
            .kcc-opt {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 1rem;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 1rem;
                padding: 0.85rem 1rem;
                margin-top: 0.65rem;
            }
        `;
        document.head.appendChild(style);
    }

    function ensureModal() {
        let modal = document.getElementById(MODAL_ID);
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = MODAL_ID;
        modal.innerHTML = `
            <div class="kcc-modal-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                    <h3 style="margin:0;font-size:1.15rem;font-weight:900;">Cookie &amp; Privacy Preferences</h3>
                    <button type="button" onclick="window.KediCookieConsent.closePreferences()" style="border:none;background:none;font-size:1.25rem;font-weight:900;cursor:pointer;">&times;</button>
                </div>
                <p style="margin:0 0 0.75rem;font-size:0.8rem;color:#475569;line-height:1.5;">
                    Control which browser cookies and local storage technologies DE LAW Electrical &amp; Rewinding Engineering Services uses. Learn more in our <a href="cookie-policy.html" style="color:#10243A;font-weight:700;">Cookie Policy</a> &amp; <a href="privacy-policy.html" style="color:#10243A;font-weight:700;">Privacy Policy</a>.
                </p>
                <div class="kcc-opt">
                    <div>
                        <div style="font-size:0.85rem;font-weight:800;">Strictly Necessary Storage</div>
                        <div style="font-size:0.74rem;color:#64748b;">Service quote requests, currency selection (NGN/USD/Pi), and portal login sessions. Always active.</div>
                    </div>
                    <input type="checkbox" checked disabled style="width:18px;height:18px;">
                </div>
                <div class="kcc-opt">
                    <div>
                        <div style="font-size:0.85rem;font-weight:800;">Campaigns, Promotions &amp; Engineering Updates</div>
                        <div style="font-size:0.74rem;color:#64748b;">Synchronizes live service promos, seasonal solar rates, and targeted technical FAQs.</div>
                    </div>
                    <input id="kcc-chk-marketing" type="checkbox" checked style="width:18px;height:18px;accent-color:#10243A;cursor:pointer;">
                </div>
                <div class="kcc-opt">
                    <div>
                        <div style="font-size:0.85rem;font-weight:800;">Diagnostics &amp; Estimator Preferences</div>
                        <div style="font-size:0.74rem;color:#64748b;">Remembers solar/motor fault diagnostic notes and portal usability preferences.</div>
                    </div>
                    <input id="kcc-chk-analytics" type="checkbox" checked style="width:18px;height:18px;accent-color:#10243A;cursor:pointer;">
                </div>
                <div style="display:flex;gap:0.5rem;justify-content:flex-end;margin-top:1rem;flex-wrap:wrap;">
                    <button type="button" class="kcc-btn kcc-btn-ghost" onclick="window.KediCookieConsent.acceptEssentialOnly();window.KediCookieConsent.closePreferences();">Essential Only</button>
                    <button type="button" class="kcc-btn kcc-btn-secondary" style="background:#10243A;color:#fff;" onclick="window.KediCookieConsent.saveFromModal()">Save Preferences</button>
                    <button type="button" class="kcc-btn kcc-btn-primary" onclick="window.KediCookieConsent.acceptAll();window.KediCookieConsent.closePreferences();">Accept All</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        return modal;
    }

    function openPreferences() {
        const modal = ensureModal();
        const prefs = getPreferences() || { marketing: true, analytics: true };
        const mEl = document.getElementById('kcc-chk-marketing');
        const aEl = document.getElementById('kcc-chk-analytics');
        if (mEl) mEl.checked = prefs.marketing;
        if (aEl) aEl.checked = prefs.analytics;
        modal.classList.add('open');
    }

    function closePreferences() {
        const modal = document.getElementById(MODAL_ID);
        if (modal) modal.classList.remove('open');
    }

    function saveFromModal() {
        const mEl = document.getElementById('kcc-chk-marketing');
        const aEl = document.getElementById('kcc-chk-analytics');
        savePreferences({
            essential: true,
            marketing: mEl ? mEl.checked : true,
            analytics: aEl ? aEl.checked : true
        });
        closePreferences();
    }

    function renderUI() {
        injectStyles();
        const oldBanner = document.getElementById(BANNER_ID);
        if (oldBanner) oldBanner.remove();
        const oldPill = document.getElementById(PILL_ID);
        if (oldPill) oldPill.remove();

        const prefs = getPreferences();
        if (!prefs) {
            const banner = document.createElement('div');
            banner.id = BANNER_ID;
            banner.setAttribute('role', 'dialog');
            banner.setAttribute('aria-label', 'Cookie Consent');
            banner.innerHTML = `
                <div class="kcc-row">
                    <div style="flex:1;min-width:240px;">
                        <div style="font-size:0.85rem;font-weight:900;margin-bottom:0.2rem;">Privacy &amp; Cookie Choices — DE LAW Engineering</div>
                        <div style="font-size:0.75rem;color:#cbd5e1;line-height:1.45;">
                            We use essential cookies and browser storage to power your engineering quote cart, Naira/USD/Pi estimates, and technical diagnostics. See our <a href="privacy-policy.html">Privacy Policy</a>, <a href="cookie-policy.html">Cookie Policy</a> &amp; <a href="terms-and-licensing.html">Terms &amp; Licensing</a>.
                        </div>
                    </div>
                    <div class="kcc-actions">
                        <button type="button" class="kcc-btn kcc-btn-ghost" onclick="window.KediCookieConsent.openPreferences()">Customize</button>
                        <button type="button" class="kcc-btn kcc-btn-secondary" onclick="window.KediCookieConsent.acceptEssentialOnly()">Essential Only</button>
                        <button type="button" class="kcc-btn kcc-btn-primary" onclick="window.KediCookieConsent.acceptAll()">Accept All Cookies</button>
                    </div>
                </div>
            `;
            document.body.appendChild(banner);
        } else {
            const pill = document.createElement('button');
            pill.id = PILL_ID;
            pill.type = 'button';
            pill.innerHTML = '<span>Cookie Settings</span>';
            pill.title = 'Manage Cookie Preferences';
            pill.onclick = openPreferences;
            document.body.appendChild(pill);
        }
    }

    window.KediCookieConsent = {
        STORAGE_KEY,
        getPreferences,
        savePreferences,
        acceptAll,
        acceptEssentialOnly,
        openPreferences,
        closePreferences,
        saveFromModal,
        renderUI
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderUI);
    } else {
        renderUI();
    }
})();
