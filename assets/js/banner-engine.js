/**
 * DE LAW Electrical & Rewinding Engineering Services — Multi-Orientation & 3D Banner Engine
 * ──────────────────────────────────────────────────────────────────────────────────────
 * Supports Landscape, Portrait, Square, and 3D transition templates, custom timers,
 * verified workshop media, rich-text formatted details, and instant cross-page deployment.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'horllarx_banners_v1';
    const CHANNEL_NAME = 'horllarx_banners_sync';
    const STYLE_ID = 'kedi-banner-engine-styles';
    const MODAL_ID = 'kedi-banner-details-modal';
    const DEFAULT_DURATION_MS = 48 * 3600 * 1000;

    const TARGET_PAGES = [
        { id: 'banners.html', label: 'Banner Studio (banners.html)' },
        { id: 'index.html', label: 'Main Engineering Hub (index.html)' },
        { id: 'home-2.html', label: 'Service Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Projects Matrix (home-3.html)' },
        { id: 'home-4.html', label: 'Workshop Grid (home-4.html)' },
        { id: 'home-5.html', label: 'Solar & Power Stage (home-5.html)' },
        { id: 'shop.html', label: 'Services Catalog (shop.html)' },
        { id: 'sales-funnel.html', label: 'Service Funnels' },
        { id: 'flashsale.html', label: 'Urgent Dispatch Offers' },
        { id: 'price-effects.html', label: 'Price Effects Studio' },
        { id: 'campaigns.html', label: 'Campaigns Hub' },
        { id: 'advertisements.html', label: '3D Ad Studio' },
        { id: 'shop-single.html', label: 'Service Detail Pages' },
        { id: 'cart.html', label: 'Service Queue (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Dispatch (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' }
    ];

    const TARGET_SECTIONS = [
        { id: 'top-of-page', label: 'Top Banner Strip (After Header)' },
        { id: 'hero-deals', label: 'Hero Banner Stage' },
        { id: 'featured-protocols', label: 'Featured Engineering Services Zone' },
        { id: 'trending-hub', label: 'Mid-Page Showcase Zone' },
        { id: 'catalog-grid', label: 'Catalog Top Banner' },
        { id: 'product-spotlight', label: 'Service Spotlight Zone' },
        { id: 'above-footer', label: 'Above-Footer Banner Zone' },
        { id: 'floating-banner-dock', label: 'Floating Portrait Corner Banner' }
    ];

    const ORIENTATIONS = [
        { id: 'landscape', label: 'Landscape (Wide 16:9 / 21:9)', aspect: '16 / 9' },
        { id: 'portrait', label: 'Portrait (Vertical 3:4 / 9:16)', aspect: '3 / 4' },
        { id: 'square', label: 'Square (1:1 Showcase)', aspect: '1 / 1' }
    ];

    const TEMPLATES = [
        { id: 'landscape-hero', name: 'Landscape Executive Hero', orientation: 'landscape', desc: 'Wide split landscape banner with workshop image, custom timer & Details trigger.' },
        { id: 'landscape-ribbon', name: 'Landscape Panoramic Strip', orientation: 'landscape', desc: 'Sleek horizontal landscape banner ideal for top-of-page and catalog headers.' },
        { id: 'portrait-poster', name: 'Portrait Editorial Poster', orientation: 'portrait', desc: 'Tall vertical portrait poster card with formatted excerpt, timer & Full Details modal.' },
        { id: 'portrait-story', name: 'Portrait 9:16 Spotlight', orientation: 'portrait', desc: 'Vertical mobile-story style portrait card for sidebars and floating corners.' },
        { id: '3d-tilt-billboard', name: '3D Parallax Tilt Banner', orientation: 'landscape', desc: 'Interactive cursor-tracking 3D depth billboard with dynamic Z-axis layers.' },
        { id: '3d-flip-card', name: '3D Flip Front/Back Banner', orientation: 'portrait', desc: 'Flips 180deg in 3D space to reveal rich summary, countdown & Full Details button.' },
        { id: '3d-cube-showcase', name: '3D Rotating Cube Banner', orientation: 'square', desc: '3D multi-face spinning cube cycling artwork, offer highlights & live timer.' }
    ];

    const TRANSITIONS_3D = [
        { id: 'tilt-parallax', name: '3D Cursor Tilt Parallax' },
        { id: 'flip-y', name: '3D Y-Axis Flip' },
        { id: 'cube-spin', name: '3D Cube Spin' },
        { id: 'door-swing', name: '3D Swing-Door Reveal' },
        { id: 'coverflow-depth', name: '3D Coverflow Depth Pop' },
        { id: 'holo-levitate', name: '3D Hologram Levitation' }
    ];

    const THEMES = [
        { id: 'navy', name: 'DE LAW Industrial Navy' },
        { id: 'gold', name: 'DE LAW Safety Amber' },
        { id: 'emerald', name: 'Solar Clean Energy' },
        { id: 'crimson', name: 'Urgent Callout Crimson' },
        { id: 'chocolate', name: 'Copper Winding Bronze' }
    ];

    const IMAGE_PRESETS = [
        { label: 'Placeholder (No Image)', url: '' },
        { label: 'Engineer Wiring Control Panel & Pump Motors', url: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg' },
        { label: 'Twin Centrifugal Pump Motors & Gauges', url: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg' },
        { label: 'Vertical Industrial Motor & Conduit', url: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg' },
        { label: 'Triple Commercial Inverters & LiFePO4 Rack', url: 'public/assets/aistudio/inverter__1__9a0427b6.jpg' },
        { label: 'Lead Engineer Servicing Sumry Inverter', url: 'public/assets/aistudio/inverter__11__e72c40cc.jpg' },
        { label: 'Deye Inverter & Trunked DB Switchgear', url: 'public/assets/aistudio/inverter__12__2b892944.jpg' },
        { label: 'Felicity Solar Inverter & Wall Lithium', url: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg' },
        { label: 'PowerZen Hybrid MPPT Series (1500W–6500W)', url: 'public/assets/aistudio/inverter__4__1f0b6220.jpg' },
        { label: 'Rooftop Solar Panel Array & Surge Box', url: 'public/assets/aistudio/solar-panel__2__5c6426bd.jpg' },
        { label: 'Washing Machine Diagnostic Service', url: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp' },
        { label: 'Commercial Laundry Motor Bank', url: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg' },
        { label: 'Ovens, Microwaves & Heating Appliances', url: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg' },
        { label: 'DE LAW Official Services Flyer', url: 'public/assets/aistudio/delaw_1e1f39e6.jpg' }
    ];

    function createDefaultConfig() {
        const now = Date.now();
        return {
            version: 1,
            updatedAt: now,
            banners: [
                {
                    id: 'bnr-delaw-rewinding-3d',
                    name: 'Industrial Motor Rewinding & Panel Wiring 3D Showcase',
                    enabled: true,
                    orientation: 'landscape',
                    template: '3d-tilt-billboard',
                    transition3d: 'tilt-parallax',
                    perspectivePx: 1000,
                    tiltIntensity: 'medium',
                    autoAnimate3d: true,
                    speedSec: 6,
                    theme: 'navy',
                    badgeText: 'CORE SPECIALTY • MOTOR REWINDING & INDUSTRIAL WIRING',
                    headline: '3-Phase Industrial Motor Rewinding & Control Panels',
                    shortSummary: 'Class-F copper stator rewinding, Megger insulation testing, and industrial pump control panel wiring across Ogun, Lagos & Ekiti.',
                    richDetailsHtml: `
                        <h3>Engineered by DE LAW Electrical &amp; Rewinding</h3>
                        <p>Precision <strong>Class-F copper coil rewinding</strong>, varnish baking, bearing replacement, and motor control center switchgear servicing.</p>
                        <ul>
                            <li><strong>Direct Engineering Desk:</strong> Call or WhatsApp <strong>08167404788</strong> (Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State).</li>
                            <li><strong>Currencies Accepted:</strong> NGN (&#8358;), USD ($), and Pi (&pi;).</li>
                        </ul>
                    `,
                    image: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
                    placeholderLabel: 'Landscape Engineering Banner (16:9)',
                    featuredProductId: 'dl-rw-01',
                    ctaText: 'View Technical Specs',
                    ctaUrl: 'shop-single.html?id=dl-rw-01',
                    timerEnabled: true,
                    timerLabel: 'Priority Workshop Booking Window:',
                    timerStyle: 'boxes',
                    durationMs: 72 * 3600 * 1000,
                    endAt: now + 72 * 3600 * 1000,
                    expiredBehavior: 'loop',
                    pages: ['banners.html'],
                    sections: ['hero-deals']
                }
            ]
        };
    }

    function sanitizeRichHtml(rawHtml) {
        const raw = String(rawHtml || '').trim();
        if (!raw) return '<p>No extended details provided yet.</p>';
        try {
            const tpl = document.createElement('template');
            tpl.innerHTML = raw;
            const forbidden = tpl.content.querySelectorAll('script, style, iframe, object, embed, form, input, button, link, meta');
            forbidden.forEach(el => el.remove());
            tpl.content.querySelectorAll('*').forEach(el => {
                Array.from(el.attributes).forEach(attr => {
                    const name = attr.name.toLowerCase();
                    const val = attr.value || '';
                    if (name.startsWith('on') || (/^(href|src)$/i.test(name) && /^\s*javascript:/i.test(val))) {
                        el.removeAttribute(attr.name);
                    }
                });
            });
            return tpl.innerHTML || '<p>No extended details provided yet.</p>';
        } catch (_) {
            return '<p>' + escapeHtml(raw) + '</p>';
        }
    }

    function escapeHtml(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeBanner(b, now) {
        const dur = Math.max(60000, Number(b?.durationMs) || DEFAULT_DURATION_MS);
        const orientation = ['landscape', 'portrait', 'square'].includes(b?.orientation) ? b.orientation : 'landscape';
        return {
            id: String(b?.id || ('bnr-' + Math.random().toString(36).slice(2, 8))),
            name: String(b?.name || 'DE LAW Engineering Banner'),
            enabled: b?.enabled !== false,
            orientation,
            template: String(b?.template || (orientation === 'portrait' ? 'portrait-poster' : 'landscape-hero')),
            transition3d: String(b?.transition3d || 'tilt-parallax'),
            perspectivePx: Math.max(500, Math.min(2000, Number(b?.perspectivePx) || 1000)),
            tiltIntensity: ['subtle', 'medium', 'dramatic'].includes(b?.tiltIntensity) ? b.tiltIntensity : 'medium',
            autoAnimate3d: b?.autoAnimate3d !== false,
            speedSec: Math.max(2, Math.min(20, Number(b?.speedSec) || 6)),
            theme: String(b?.theme || 'navy'),
            badgeText: String(b?.badgeText || 'DE LAW ENGINEERING'),
            headline: String(b?.headline || 'DE LAW Electrical & Rewinding Engineering Services'),
            shortSummary: String(b?.shortSummary || 'Click this banner to inspect technical scope and dispatch options.'),
            richDetailsHtml: sanitizeRichHtml(b?.richDetailsHtml || '<p>Full technical specifications, insulation testing, and dispatch details.</p>'),
            image: String(b?.image || ''),
            placeholderLabel: String(b?.placeholderLabel || (orientation === 'portrait' ? 'Portrait Image Placeholder (3:4)' : orientation === 'square' ? 'Square Image Placeholder (1:1)' : 'Landscape Image Placeholder (16:9)')),
            featuredProductId: String(b?.featuredProductId || ''),
            ctaText: String(b?.ctaText || 'View Full Details'),
            ctaUrl: String(b?.ctaUrl || 'shop.html'),
            timerEnabled: b?.timerEnabled !== false,
            timerLabel: String(b?.timerLabel || 'Offer Ends In:'),
            timerStyle: ['boxes', 'pill', 'inline', 'progress'].includes(b?.timerStyle) ? b.timerStyle : 'boxes',
            durationMs: dur,
            endAt: Number(b?.endAt) || (now + dur),
            expiredBehavior: ['loop', 'hide', 'badge'].includes(b?.expiredBehavior) ? b.expiredBehavior : 'loop',
            pages: Array.isArray(b?.pages) ? b.pages : ['banners.html', 'index.html'],
            sections: Array.isArray(b?.sections) ? b.sections : ['hero-deals']
        };
    }

    function normalizeConfig(raw) {
        const def = createDefaultConfig();
        if (!raw || typeof raw !== 'object' || !Array.isArray(raw.banners)) return def;
        const now = Date.now();
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || now,
            banners: raw.banners.map(b => normalizeBanner(b, now))
        };
    }

    let _cfg = null;
    let _channel = null;
    let _tickerId = null;
    const _dismissedDock = new Set();

    try {
        if ('BroadcastChannel' in window) _channel = new BroadcastChannel(CHANNEL_NAME);
    } catch (_) { _channel = null; }

    function getConfig() {
        if (_cfg) return _cfg;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                _cfg = createDefaultConfig();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(_cfg));
            } else {
                _cfg = normalizeConfig(JSON.parse(raw));
            }
        } catch (_) {
            _cfg = createDefaultConfig();
        }
        return _cfg;
    }

    function saveConfig(nextCfg) {
        const normalized = normalizeConfig(nextCfg);
        normalized.updatedAt = Date.now();
        _cfg = normalized;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (_) {}
        if (_channel) {
            try { _channel.postMessage({ type: 'BANNERS_UPDATED', config: normalized }); } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('kediBannersUpdated', { detail: normalized }));
        applyToCurrentPage();
        return normalized;
    }

    function getCurrentPageId() {
        const p = (window.location.pathname || '').split('/').pop().split('?')[0].toLowerCase();
        if (!p || p === '') return 'index.html';
        if (/^product-[a-z0-9-]+\.html$/i.test(p)) return 'shop-single.html';
        return p;
    }

    function getCatalog() {
        if (typeof window.getKediFullCatalog === 'function') return window.getKediFullCatalog();
        const a = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const u = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...a, ...u];
    }

    function fmtMoney(ngn) {
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(ngn);
        }
        return '\u20A6' + Math.round(Number(ngn) || 0).toLocaleString();
    }

    function resolveEndState(banner) {
        const now = Date.now();
        const dur = Math.max(60000, Number(banner.durationMs) || DEFAULT_DURATION_MS);
        let endAt = Number(banner.endAt) || (now + dur);
        let expired = false;
        if (endAt <= now) {
            if (banner.expiredBehavior === 'loop') {
                const cycles = Math.floor((now - endAt) / dur) + 1;
                endAt = endAt + cycles * dur;
            } else {
                expired = true;
            }
        }
        return { endAt, expired, dur };
    }

    function formatCountdown(endAt) {
        const diff = Math.max(0, Number(endAt) - Date.now());
        const total = Math.floor(diff / 1000);
        const d = Math.floor(total / 86400);
        const h = Math.floor((total % 86400) / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        const pad = n => String(n).padStart(2, '0');
        return {
            d: pad(d),
            h: pad(h),
            m: pad(m),
            s: pad(s),
            compact: d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`,
            diff
        };
    }

    function renderTimerMarkup(b, timerState) {
        if (!b.timerEnabled) return '';
        if (timerState.expired) {
            return `<div class="kbn-timer-expired"><i class="fas fa-hourglass-end"></i> Window Closed</div>`;
        }
        const t = formatCountdown(timerState.endAt);
        if (b.timerStyle === 'pill') {
            return `<div class="kbn-timer-pill" data-kbn-cd="${timerState.endAt}" data-kbn-style="pill"><i class="far fa-clock"></i> <span>${escapeHtml(b.timerLabel)}</span> <strong>${t.compact}</strong></div>`;
        }
        if (b.timerStyle === 'inline') {
            return `<div class="kbn-timer-inline" data-kbn-cd="${timerState.endAt}" data-kbn-style="inline"><i class="far fa-clock"></i> ${escapeHtml(b.timerLabel)} <strong>${t.compact}</strong></div>`;
        }
        if (b.timerStyle === 'progress') {
            const pct = Math.max(8, Math.min(96, Math.round((t.diff / timerState.dur) * 100)));
            return `
                <div class="kbn-timer-progress" data-kbn-cd="${timerState.endAt}" data-kbn-dur="${timerState.dur}" data-kbn-style="progress">
                    <div class="kbn-tp-top"><span>${escapeHtml(b.timerLabel)}</span><strong>${t.compact}</strong></div>
                    <div class="kbn-tp-bar"><div class="kbn-tp-fill" style="width:${pct}%"></div></div>
                </div>
            `;
        }
        return `
            <div class="kbn-timer-wrap">
                <div class="kbn-timer-lbl">${escapeHtml(b.timerLabel)}</div>
                <div class="kbn-timer-boxes" data-kbn-cd="${timerState.endAt}" data-kbn-style="boxes">
                    <div class="kbn-tbox"><span data-kbn-u="d">${t.d}</span><small>D</small></div>
                    <div class="kbn-tbox"><span data-kbn-u="h">${t.h}</span><small>H</small></div>
                    <div class="kbn-tbox"><span data-kbn-u="m">${t.m}</span><small>M</small></div>
                    <div class="kbn-tbox"><span data-kbn-u="s">${t.s}</span><small>S</small></div>
                </div>
            </div>
        `;
    }

    function renderMediaOrPlaceholder(b, extraClass) {
        const orientClass = 'kbn-media-' + b.orientation;
        if (b.image && b.image.trim()) {
            return `
                <div class="kbn-media ${orientClass} ${extraClass || ''}">
                    <img src="${escapeHtml(b.image)}" alt="${escapeHtml(b.headline)}" loading="lazy"
                         onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
                    <div class="kbn-placeholder" style="display:none;">
                        <i class="far fa-image"></i>
                        <strong>Image Placeholder</strong>
                        <span>${escapeHtml(b.placeholderLabel)}</span>
                    </div>
                </div>
            `;
        }
        return `
            <div class="kbn-media ${orientClass} ${extraClass || ''}">
                <div class="kbn-placeholder">
                    <i class="far fa-image"></i>
                    <strong>Image Placeholder</strong>
                    <span>${escapeHtml(b.placeholderLabel)}</span>
                    <small>${escapeHtml(b.orientation.toUpperCase())}</small>
                </div>
            </div>
        `;
    }

    function getThemeVars(theme) {
        const map = {
            emerald: { bg: 'linear-gradient(135deg,#022c22 0%,#064e3b 55%,#0f172a 100%)', accent: '#10b981', ink: '#ecfdf5', pill: 'rgba(16,185,129,0.2)' },
            navy: { bg: 'linear-gradient(135deg,#0f172a 0%,#1e1b4b 55%,#0c4a6e 100%)', accent: '#38bdf8', ink: '#f0f9ff', pill: 'rgba(56,189,248,0.2)' },
            gold: { bg: 'linear-gradient(135deg,#1c1917 0%,#451a03 55%,#78350f 100%)', accent: '#fbbf24', ink: '#fffbeb', pill: 'rgba(251,191,36,0.2)' },
            crimson: { bg: 'linear-gradient(135deg,#2a080d 0%,#7f1d1d 55%,#450a0a 100%)', accent: '#fb7185', ink: '#fff1f2', pill: 'rgba(251,113,133,0.2)' },
            chocolate: { bg: 'linear-gradient(135deg,#1c0e0b 0%,#4d231c 55%,#27110d 100%)', accent: '#d4a017', ink: '#fdf8f6', pill: 'rgba(212,160,23,0.2)' }
        };
        return map[theme] || map.emerald;
    }

    function renderBannerHtml(b) {
        const timerState = resolveEndState(b);
        if (timerState.expired && b.expiredBehavior === 'hide') return '';
        const t = getThemeVars(b.theme);
        const motionClass = `kbn-3d-${b.transition3d} kbn-tilt-${b.tiltIntensity} ${b.autoAnimate3d ? 'kbn-auto' : ''}`;
        const styleAttr = `--kbn-bg:${t.bg};--kbn-accent:${t.accent};--kbn-ink:${t.ink};--kbn-pill:${t.pill};--kbn-persp:${b.perspectivePx}px;--kbn-speed:${b.speedSec}s;`;
        const prod = b.featuredProductId ? getCatalog().find(x => x.id === b.featuredProductId) : null;
        const pricePill = prod ? `<span class="kbn-price-pill">${escapeHtml(fmtMoney(prod.price))}</span>` : '';
        const timerHtml = renderTimerMarkup(b, timerState);

        if (b.template === '3d-flip-card') {
            return `
                <article class="kbn-banner kbn-orient-${b.orientation} kbn-tpl-flip ${motionClass}" data-kbn-id="${escapeHtml(b.id)}" style="${styleAttr}">
                    <div class="kbn-flip-inner">
                        <div class="kbn-flip-face kbn-flip-front">
                            ${renderMediaOrPlaceholder(b)}
                            <div class="kbn-body">
                                <span class="kbn-badge">${escapeHtml(b.badgeText)}</span>
                                <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                                <p class="kbn-summary">${escapeHtml(b.shortSummary)}</p>
                                <div class="kbn-foot">
                                    ${pricePill}
                                    <span class="kbn-hint"><i class="fas fa-sync-alt"></i> Hover / Tap to Flip &bull; Click for Full Details</span>
                                </div>
                            </div>
                        </div>
                        <div class="kbn-flip-face kbn-flip-back">
                            <span class="kbn-badge">${escapeHtml(b.orientation.toUpperCase())} &bull; 3D BACK</span>
                            <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                            <p class="kbn-summary">${escapeHtml(b.shortSummary)}</p>
                            ${timerHtml}
                            <div class="kbn-actions">
                                <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}"><i class="fas fa-expand-alt"></i> ${escapeHtml(b.ctaText)}</button>
                                <a href="${escapeHtml(b.ctaUrl)}" class="kbn-btn-ghost" onclick="event.stopPropagation()">Open Link &rarr;</a>
                            </div>
                        </div>
                    </div>
                </article>
            `;
        }

        if (b.template === '3d-cube-showcase') {
            return `
                <article class="kbn-banner kbn-orient-${b.orientation} kbn-tpl-cube ${motionClass}" data-kbn-id="${escapeHtml(b.id)}" style="${styleAttr}">
                    <div class="kbn-cube-scene">
                        <div class="kbn-cube">
                            <div class="kbn-cube-face kbn-face-front">
                                ${renderMediaOrPlaceholder(b)}
                                <div class="kbn-cube-overlay">
                                    <span class="kbn-badge">${escapeHtml(b.badgeText)}</span>
                                    <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                                </div>
                            </div>
                            <div class="kbn-cube-face kbn-face-right">
                                <span class="kbn-badge">DETAILS PREVIEW</span>
                                <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                                <p class="kbn-summary">${escapeHtml(b.shortSummary)}</p>
                                ${pricePill}
                            </div>
                            <div class="kbn-cube-face kbn-face-back">
                                <span class="kbn-badge">COUNTDOWN &amp; ACTION</span>
                                ${timerHtml}
                                <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}">${escapeHtml(b.ctaText)}</button>
                            </div>
                            <div class="kbn-cube-face kbn-face-left">
                                <span class="kbn-badge">CLICK FOR FULL DETAILS</span>
                                <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                                <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}">Open Full Details</button>
                            </div>
                        </div>
                    </div>
                    <div class="kbn-cube-bar">
                        <span>${escapeHtml(b.headline)}</span>
                        <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}"><i class="fas fa-book-open"></i> Full Details</button>
                    </div>
                </article>
            `;
        }

        if (b.template === 'landscape-ribbon') {
            return `
                <article class="kbn-banner kbn-orient-landscape kbn-tpl-ribbon ${motionClass}" data-kbn-id="${escapeHtml(b.id)}" data-kbn-tilt style="${styleAttr}">
                    <div class="kbn-ribbon-row">
                        <div class="kbn-ribbon-media">${renderMediaOrPlaceholder(b, 'kbn-media-thumb')}</div>
                        <div class="kbn-ribbon-copy">
                            <span class="kbn-badge">${escapeHtml(b.badgeText)}</span>
                            <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                            <p class="kbn-summary">${escapeHtml(b.shortSummary)}</p>
                        </div>
                        <div class="kbn-ribbon-right">
                            ${timerHtml}
                            <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}">${escapeHtml(b.ctaText)}</button>
                        </div>
                    </div>
                </article>
            `;
        }

        // Default landscape-hero / portrait-poster / portrait-story / 3d-tilt-billboard
        return `
            <article class="kbn-banner kbn-orient-${b.orientation} kbn-tpl-${escapeHtml(b.template)} ${motionClass}" data-kbn-id="${escapeHtml(b.id)}" data-kbn-tilt style="${styleAttr}">
                <div class="kbn-card-grid">
                    <div class="kbn-card-media">
                        ${renderMediaOrPlaceholder(b)}
                    </div>
                    <div class="kbn-card-content">
                        <div class="kbn-top-meta">
                            <span class="kbn-badge">${escapeHtml(b.badgeText)}</span>
                            <span class="kbn-orient-chip">${escapeHtml(b.orientation.toUpperCase())} &bull; ${escapeHtml(b.transition3d)}</span>
                        </div>
                        <h3 class="kbn-title">${escapeHtml(b.headline)}</h3>
                        <p class="kbn-summary">${escapeHtml(b.shortSummary)}</p>
                        ${timerHtml}
                        <div class="kbn-actions">
                            ${pricePill}
                            <button type="button" class="kbn-btn-primary" data-kbn-open="${escapeHtml(b.id)}">
                                <i class="fas fa-file-alt"></i> ${escapeHtml(b.ctaText)}
                            </button>
                            <a href="${escapeHtml(b.ctaUrl)}" class="kbn-btn-ghost" onclick="event.stopPropagation()">Go To Offer &rarr;</a>
                        </div>
                    </div>
                </div>
            </article>
        `;
    }

    function openBannerDetailsModal(bannerId) {
        const cfg = getConfig();
        const b = cfg.banners.find(x => x.id === bannerId);
        if (!b) return;
        const modal = ensureDetailsModal();
        const t = getThemeVars(b.theme);
        const timerState = resolveEndState(b);
        const prod = b.featuredProductId ? getCatalog().find(x => x.id === b.featuredProductId) : null;

        modal.querySelector('#kbn-modal-hero').style.background = t.bg;
        modal.querySelector('#kbn-modal-badge').textContent = `${b.badgeText} • ${b.orientation.toUpperCase()} • ${b.transition3d}`;
        modal.querySelector('#kbn-modal-title').textContent = b.headline;
        modal.querySelector('#kbn-modal-summary').textContent = b.shortSummary;
        modal.querySelector('#kbn-modal-media-host').innerHTML = renderMediaOrPlaceholder(b, 'kbn-modal-media');
        modal.querySelector('#kbn-modal-timer-host').innerHTML = renderTimerMarkup(b, timerState);
        modal.querySelector('#kbn-modal-rich-body').innerHTML = sanitizeRichHtml(b.richDetailsHtml);

        const actionsEl = modal.querySelector('#kbn-modal-actions');
        let actionsHtml = `<a href="${escapeHtml(b.ctaUrl)}" class="kbn-btn-primary" style="text-decoration:none;"><i class="fas fa-external-link-alt"></i> Open Target Page</a>`;
        if (prod) {
            actionsHtml += `
                <button type="button" id="kbn-modal-cart-btn" class="kbn-btn-primary" style="background:#10b981;color:#052e16;">
                    <i class="fab fa-whatsapp"></i> Request Quote: ${escapeHtml(prod.name)}
                </button>
                <a href="sales-funnel.html?product=${encodeURIComponent(prod.id)}" class="kbn-btn-ghost" style="background:#0f172a;color:#fff;text-decoration:none;">Open Sales Funnel &rarr;</a>
            `;
        }
        actionsHtml += `<a href="https://wa.me/2348167404788?text=${encodeURIComponent('Hello DE LAW Engineering Desk, I viewed the banner: ' + b.headline)}" target="_blank" rel="noopener" class="kbn-btn-ghost" style="background:#25D366;color:#052e16;text-decoration:none;"><i class="fab fa-whatsapp"></i> Book via WhatsApp</a>`;
        actionsEl.innerHTML = actionsHtml;

        const cartBtn = actionsEl.querySelector('#kbn-modal-cart-btn');
        if (cartBtn && prod) {
            cartBtn.addEventListener('click', () => {
                closeBannerDetailsModal();
                if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                    window.DelawQuoteEngine.openQuoteModal(prod);
                } else if (typeof window.addToCart === 'function') {
                    window.addToCart(prod.id, prod.name, 0, prod.img, 1);
                }
            });
        }

        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeBannerDetailsModal() {
        const modal = document.getElementById(MODAL_ID);
        if (modal) modal.classList.remove('open');
        document.body.style.overflow = '';
    }

    function ensureDetailsModal() {
        let modal = document.getElementById(MODAL_ID);
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = MODAL_ID;
        modal.className = 'kbn-modal-backdrop';
        modal.innerHTML = `
            <div class="kbn-modal-card" role="dialog" aria-modal="true" aria-labelledby="kbn-modal-title">
                <button type="button" class="kbn-modal-close" aria-label="Close banner details">&times;</button>
                <div id="kbn-modal-hero" class="kbn-modal-hero">
                    <div id="kbn-modal-media-host"></div>
                    <div class="kbn-modal-head-copy">
                        <span id="kbn-modal-badge" class="kbn-badge"></span>
                        <h2 id="kbn-modal-title"></h2>
                        <p id="kbn-modal-summary"></p>
                        <div id="kbn-modal-timer-host"></div>
                    </div>
                </div>
                <div class="kbn-modal-body">
                    <div class="kbn-modal-section-label">Formatted Banner Details &amp; Specifications</div>
                    <div id="kbn-modal-rich-body" class="kbn-rich-output"></div>
                    <div id="kbn-modal-actions" class="kbn-modal-actions"></div>
                </div>
            </div>
        `;
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.target.closest('.kbn-modal-close')) closeBannerDetailsModal();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('open')) closeBannerDetailsModal();
        });
        document.body.appendChild(modal);
        return modal;
    }

    function ensureStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const st = document.createElement('style');
        st.id = STYLE_ID;
        st.textContent = `
            .kbn-slot-host { display: grid; gap: 18px; margin: 18px auto; max-width: 1280px; padding: 0 14px; }
            .kbn-slot-host.kbn-has-portraits { grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); align-items: stretch; }
            .kbn-banner {
                background: var(--kbn-bg); color: var(--kbn-ink); border-radius: 22px; overflow: hidden;
                border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 20px 44px rgba(15,23,42,0.18);
                perspective: var(--kbn-persp, 1000px); cursor: pointer; position: relative;
                transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.35s ease;
                font-family: 'Inter', system-ui, sans-serif;
            }
            .kbn-orient-landscape { grid-column: 1 / -1; }
            .kbn-orient-portrait { max-width: 440px; width: 100%; justify-self: center; }
            .kbn-orient-square { max-width: 520px; width: 100%; justify-self: center; }
            .kbn-card-grid { display: grid; grid-template-columns: 1fr; gap: 18px; padding: 22px; align-items: center; }
            @media (min-width: 768px) {
                .kbn-orient-landscape .kbn-card-grid { grid-template-columns: minmax(260px, 42%) 1fr; padding: 26px 30px; }
            }
            .kbn-media { position: relative; border-radius: 16px; overflow: hidden; background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: center; }
            .kbn-media-landscape { aspect-ratio: 16 / 9; }
            .kbn-media-portrait { aspect-ratio: 3 / 4; max-height: 360px; margin: 0 auto; width: 100%; }
            .kbn-media-square { aspect-ratio: 1 / 1; max-height: 290px; width: 100%; }
            .kbn-media-thumb { width: 140px; height: 86px; aspect-ratio: 16 / 9; flex-shrink: 0; }
            .kbn-media img { width: 100%; height: 100%; object-fit: cover; display: block; }
            .kbn-placeholder { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 18px; gap: 6px; width: 100%; height: 100%; background: repeating-linear-gradient(45deg, rgba(255,255,255,0.04), rgba(255,255,255,0.04) 10px, rgba(255,255,255,0.08) 10px, rgba(255,255,255,0.08) 20px); color: rgba(255,255,255,0.85); }
            .kbn-placeholder i { font-size: 28px; color: var(--kbn-accent); }
            .kbn-placeholder strong { font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; }
            .kbn-placeholder span { font-size: 11px; opacity: 0.8; }
            .kbn-placeholder small { font-size: 10px; padding: 2px 8px; border-radius: 999px; background: var(--kbn-pill); color: var(--kbn-accent); font-weight: 800; }
            .kbn-top-meta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
            .kbn-badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: var(--kbn-pill); border: 1px solid rgba(255,255,255,0.18); color: var(--kbn-accent); font-size: 10px; font-weight: 900; letter-spacing: 0.14em; text-transform: uppercase; }
            .kbn-orient-chip { font-size: 10px; font-weight: 800; opacity: 0.75; text-transform: uppercase; letter-spacing: 0.08em; }
            .kbn-title { font-size: clamp(1.15rem, 2.2vw, 1.75rem); font-weight: 900; line-height: 1.15; margin: 0 0 8px; color: #fff; }
            .kbn-summary { font-size: 13px; line-height: 1.55; opacity: 0.9; margin: 0 0 14px; color: #e2e8f0; }
            .kbn-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; }
            .kbn-btn-primary { background: var(--kbn-accent); color: #052e16; border: none; border-radius: 12px; padding: 10px 16px; font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
            .kbn-btn-ghost { background: rgba(255,255,255,0.12); color: #fff; border: 1px solid rgba(255,255,255,0.2); border-radius: 12px; padding: 9px 14px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
            .kbn-price-pill { background: rgba(0,0,0,0.35); border: 1px solid rgba(255,255,255,0.16); padding: 7px 12px; border-radius: 10px; font-weight: 900; font-size: 13px; color: #6ee7b7; }
            .kbn-timer-wrap { margin-top: 8px; }
            .kbn-timer-lbl { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.8; margin-bottom: 6px; }
            .kbn-timer-boxes { display: flex; gap: 8px; flex-wrap: wrap; }
            .kbn-tbox { background: rgba(0,0,0,0.38); border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 6px 10px; min-width: 48px; text-align: center; }
            .kbn-tbox span { display: block; font-size: 16px; font-weight: 900; color: #fff; line-height: 1.1; }
            .kbn-tbox small { font-size: 9px; font-weight: 800; color: var(--kbn-accent); }
            .kbn-timer-pill { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; background: rgba(0,0,0,0.36); border: 1px solid rgba(255,255,255,0.18); font-size: 11px; font-weight: 800; }
            .kbn-timer-inline { font-size: 12px; font-weight: 800; color: var(--kbn-accent); }
            .kbn-timer-progress { background: rgba(0,0,0,0.32); padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.12); }
            .kbn-timer-expired { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: rgba(239,68,68,0.22); border: 1px solid rgba(248,113,113,0.45); color: #fecaca; font-size: 11px; font-weight: 800; }
            .kbn-tp-top { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; margin-bottom: 6px; }
            .kbn-tp-bar { height: 7px; border-radius: 999px; background: rgba(255,255,255,0.14); overflow: hidden; }
            .kbn-tp-fill { height: 100%; background: var(--kbn-accent); border-radius: 999px; transition: width 0.5s ease; }
            /* Ribbon */
            .kbn-ribbon-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; padding: 16px 22px; }
            .kbn-ribbon-copy { flex: 1; min-width: 220px; }
            .kbn-ribbon-copy .kbn-title { font-size: 1.15rem; margin: 4px 0; }
            .kbn-ribbon-copy .kbn-summary { margin: 0; font-size: 12px; }
            .kbn-ribbon-right { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
            /* 3D Flip */
            .kbn-tpl-flip { min-height: 410px; background: transparent; border: none; box-shadow: none; }
            .kbn-flip-inner { position: relative; width: 100%; min-height: 410px; transform-style: preserve-3d; transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1); }
            .kbn-tpl-flip:hover .kbn-flip-inner, .kbn-tpl-flip.is-flipped .kbn-flip-inner { transform: rotateY(180deg); }
            .kbn-flip-face { position: absolute; inset: 0; backface-visibility: hidden; border-radius: 22px; padding: 20px; background: var(--kbn-bg); border: 1px solid rgba(255,255,255,0.16); display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 20px 44px rgba(15,23,42,0.22); overflow: hidden; }
            .kbn-flip-face .kbn-media { max-height: 190px; }
            .kbn-flip-back { transform: rotateY(180deg); justify-content: center; gap: 12px; }
            .kbn-hint { font-size: 10px; font-weight: 800; opacity: 0.75; }
            /* 3D Cube */
            .kbn-tpl-cube { padding: 20px; }
            .kbn-cube-scene { perspective: 1000px; height: 240px; display: flex; align-items: center; justify-content: center; }
            .kbn-cube { width: 240px; height: 210px; position: relative; transform-style: preserve-3d; animation: kbnCubeSpin var(--kbn-speed, 6s) infinite linear; }
            .kbn-tpl-cube:hover .kbn-cube { animation-play-state: paused; }
            .kbn-cube-face { position: absolute; inset: 0; padding: 14px; border-radius: 16px; background: var(--kbn-bg); border: 1px solid rgba(255,255,255,0.22); backface-visibility: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 8px; overflow: hidden; }
            .kbn-face-front { transform: rotateY(0deg) translateZ(120px); }
            .kbn-face-right { transform: rotateY(90deg) translateZ(120px); }
            .kbn-face-back { transform: rotateY(180deg) translateZ(120px); }
            .kbn-face-left { transform: rotateY(-90deg) translateZ(120px); }
            .kbn-cube-overlay { position: absolute; inset: auto 0 0; padding: 10px; background: linear-gradient(transparent, rgba(0,0,0,0.8)); width: 100%; }
            .kbn-cube-overlay .kbn-title { font-size: 13px; margin: 4px 0 0; }
            .kbn-cube-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.12); font-size: 12px; font-weight: 800; }
            @keyframes kbnCubeSpin { from { transform: rotateY(0deg); } to { transform: rotateY(360deg); } }
            /* 3D Motion Effects */
            .kbn-3d-door-swing.kbn-auto { animation: kbnDoorSwing var(--kbn-speed, 6s) ease-in-out infinite alternate; }
            .kbn-3d-coverflow-depth.kbn-auto { animation: kbnCoverflow var(--kbn-speed, 6s) ease-in-out infinite alternate; }
            .kbn-3d-holo-levitate.kbn-auto { animation: kbnLevitate var(--kbn-speed, 5s) ease-in-out infinite; }
            @keyframes kbnDoorSwing { 0% { transform: perspective(900px) rotateY(-6deg); } 100% { transform: perspective(900px) rotateY(6deg); } }
            @keyframes kbnCoverflow { 0% { transform: perspective(900px) scale(0.985) rotateX(2deg); } 100% { transform: perspective(900px) scale(1.01) rotateX(-2deg); } }
            @keyframes kbnLevitate { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-7px); } }
            /* Floating Dock */
            .kbn-floating-dock { position: fixed; bottom: 20px; right: 20px; width: 290px; z-index: 9980; }
            .kbn-dock-close { position: absolute; top: 8px; right: 10px; z-index: 10; background: rgba(0,0,0,0.6); color: #fff; border: none; width: 26px; height: 26px; border-radius: 50%; cursor: pointer; font-weight: 900; }
            /* Full Details Modal */
            .kbn-modal-backdrop { position: fixed; inset: 0; background: rgba(2,6,23,0.78); backdrop-filter: blur(8px); z-index: 25000; display: none; align-items: center; justify-content: center; padding: 16px; }
            .kbn-modal-backdrop.open { display: flex; }
            .kbn-modal-card { background: #ffffff; color: #0f172a; border-radius: 24px; max-width: 860px; width: 100%; max-height: 90vh; overflow-y: auto; position: relative; box-shadow: 0 32px 72px rgba(0,0,0,0.45); font-family: 'Inter', system-ui, sans-serif; }
            .kbn-modal-close { position: absolute; top: 14px; right: 14px; z-index: 5; width: 36px; height: 36px; border-radius: 50%; border: none; background: rgba(255,255,255,0.2); color: #fff; font-size: 22px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
            .kbn-modal-hero { padding: 28px; color: #fff; display: grid; grid-template-columns: 1fr; gap: 20px; align-items: center; }
            @media (min-width: 680px) { .kbn-modal-hero { grid-template-columns: 240px 1fr; } }
            .kbn-modal-media { max-height: 220px; }
            .kbn-modal-head-copy h2 { font-size: 1.55rem; font-weight: 900; color: #fff; margin: 8px 0; }
            .kbn-modal-head-copy p { font-size: 0.9rem; color: #e2e8f0; margin: 0 0 12px; line-height: 1.55; }
            .kbn-modal-body { padding: 26px 28px; }
            .kbn-modal-section-label { font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.16em; color: #059669; margin-bottom: 12px; }
            .kbn-rich-output { font-size: 0.95rem; line-height: 1.7; color: #334155; }
            .kbn-rich-output h2, .kbn-rich-output h3 { color: #0f172a; font-weight: 900; margin: 14px 0 6px; }
            .kbn-rich-output ul, .kbn-rich-output ol { padding-left: 20px; margin: 8px 0 12px; }
            .kbn-rich-output li { margin-bottom: 5px; }
            .kbn-rich-output blockquote { margin: 12px 0; padding: 12px 16px; background: #ecfdf5; border-left: 4px solid #10b981; border-radius: 8px; color: #064e3b; font-weight: 600; }
            .kbn-modal-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; padding-top: 18px; border-top: 1px solid #e2e8f0; }
        `;
        document.head.appendChild(st);
    }

    function resolveSectionAnchor(secId) {
        const explicit = document.querySelector(`[data-kedi-banner-slot="${secId}"]`);
        if (explicit) return explicit;
        const campaignSlot = document.querySelector(`[data-kedi-campaign-slot="${secId}"]`);
        if (campaignSlot) return campaignSlot;
        const adSlot = document.querySelector(`[data-kedi-ad-slot="${secId}"]`);
        if (adSlot) return adSlot;

        const fallbackMap = {
            'top-of-page': 'header',
            'hero-deals': 'main > section:first-of-type, .clinical-hero, .featured, .banner',
            'featured-protocols': 'main > section:nth-of-type(2), .rd-tab-product',
            'trending-hub': 'main > section:nth-of-type(3)',
            'catalog-grid': '#product-grid, #catalog-grid, #sf-directory-grid',
            'product-spotlight': '#single-product-view, .product-hero',
            'above-footer': 'footer'
        };
        const sel = fallbackMap[secId];
        if (!sel) return null;
        const anchor = document.querySelector(sel);
        if (!anchor) return null;

        let host = document.querySelector(`.kbn-auto-host[data-kbn-sec="${secId}"]`);
        if (!host) {
            host = document.createElement('div');
            host.className = 'kbn-auto-host';
            host.setAttribute('data-kbn-sec', secId);
            if (secId === 'above-footer') {
                if (anchor.parentNode) {
                    anchor.parentNode.insertBefore(host, anchor);
                } else if (typeof anchor.insertAdjacentElement === 'function') {
                    anchor.insertAdjacentElement('beforebegin', host);
                } else {
                    return null;
                }
            } else {
                if (typeof anchor.insertAdjacentElement === 'function') {
                    anchor.insertAdjacentElement('afterend', host);
                } else if (anchor.parentNode) {
                    anchor.parentNode.insertBefore(host, anchor.nextSibling);
                } else {
                    return null;
                }
            }
        }
        return host;
    }

    function bindInteractiveEffects(root) {
        (root || document).querySelectorAll('.kbn-banner').forEach(card => {
            if (card.__kbnBound) return;
            card.__kbnBound = true;
            const id = card.getAttribute('data-kbn-id');

            card.addEventListener('click', (e) => {
                if (e.target.closest('a, .kbn-dock-close')) return;
                openBannerDetailsModal(id);
            });

            if (card.hasAttribute('data-kbn-tilt') && card.classList.contains('kbn-3d-tilt-parallax')) {
                const factor = card.classList.contains('kbn-tilt-dramatic') ? 14 : (card.classList.contains('kbn-tilt-subtle') ? 4 : 8);
                card.addEventListener('mousemove', (e) => {
                    const r = card.getBoundingClientRect();
                    const rx = (((e.clientY - r.top) / r.height) - 0.5) * -factor;
                    const ry = (((e.clientX - r.left) / r.width) - 0.5) * factor;
                    card.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
                });
                card.addEventListener('mouseleave', () => {
                    card.style.transform = '';
                });
            }
        });
    }

    function applyToCurrentPage() {
        ensureStyles();
        const cfg = getConfig();
        const pageId = getCurrentPageId();

        // Clear previously mounted banner hosts
        document.querySelectorAll('.kbn-slot-host').forEach(el => el.remove());
        document.querySelectorAll('.kbn-floating-dock').forEach(el => el.remove());

        // Studio dedicated preview container is handled by banners.html itself; here render live page deployments
        const matching = cfg.banners.filter(b => b.enabled && (b.pages.includes(pageId) || b.pages.includes('all')));
        if (!matching.length) return;

        TARGET_SECTIONS.forEach(sec => {
            const list = matching.filter(b => b.sections.includes(sec.id));
            if (!list.length) return;

            if (sec.id === 'floating-banner-dock') {
                const pick = list.find(b => !_dismissedDock.has(b.id));
                if (!pick) return;
                const dock = document.createElement('div');
                dock.className = 'kbn-floating-dock';
                dock.innerHTML = `<button type="button" class="kbn-dock-close" aria-label="Dismiss banner">&times;</button>${renderBannerHtml(pick)}`;
                dock.querySelector('.kbn-dock-close').addEventListener('click', (e) => {
                    e.stopPropagation();
                    _dismissedDock.add(pick.id);
                    dock.remove();
                });
                document.body.appendChild(dock);
                bindInteractiveEffects(dock);
                return;
            }

            const anchor = resolveSectionAnchor(sec.id);
            if (!anchor) return;
            const host = document.createElement('div');
            const hasPortraitOrSquare = list.some(b => b.orientation !== 'landscape');
            host.className = 'kbn-slot-host' + (hasPortraitOrSquare ? ' kbn-has-portraits' : '');
            host.innerHTML = list.map(renderBannerHtml).join('');
            if (anchor.hasAttribute('data-kedi-banner-slot') || anchor.classList.contains('kbn-auto-host')) {
                anchor.innerHTML = '';
                anchor.appendChild(host);
            } else if (typeof anchor.insertAdjacentElement === 'function') {
                anchor.insertAdjacentElement('afterend', host);
            } else if (anchor.parentNode) {
                anchor.parentNode.insertBefore(host, anchor.nextSibling);
            }
            bindInteractiveEffects(host);
        });

        startTicker();
    }

    function startTicker() {
        if (_tickerId) return;
        _tickerId = setInterval(() => {
            document.querySelectorAll('[data-kbn-cd]').forEach(el => {
                const endAt = Number(el.getAttribute('data-kbn-cd'));
                if (!endAt) return;
                const t = formatCountdown(endAt);
                const st = el.getAttribute('data-kbn-style');
                if (st === 'boxes') {
                    const setU = (u, v) => { const n = el.querySelector(`[data-kbn-u="${u}"]`); if (n) n.textContent = v; };
                    setU('d', t.d); setU('h', t.h); setU('m', t.m); setU('s', t.s);
                } else if (st === 'progress') {
                    const strong = el.querySelector('strong');
                    const fill = el.querySelector('.kbn-tp-fill');
                    const dur = Number(el.getAttribute('data-kbn-dur')) || DEFAULT_DURATION_MS;
                    if (strong) strong.textContent = t.compact;
                    if (fill) fill.style.width = Math.max(8, Math.min(96, Math.round((t.diff / dur) * 100))) + '%';
                } else {
                    const strong = el.querySelector('strong');
                    if (strong) strong.textContent = t.compact;
                }
            });
        }, 1000);
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'BANNERS_UPDATED') {
                _cfg = normalizeConfig(ev.data.config);
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
            _cfg = null;
            applyToCurrentPage();
        }
    });

    document.addEventListener('DOMContentLoaded', applyToCurrentPage);

    window.KediBanners = {
        TARGET_PAGES,
        TARGET_SECTIONS,
        ORIENTATIONS,
        TEMPLATES,
        TRANSITIONS_3D,
        THEMES,
        IMAGE_PRESETS,
        getConfig,
        saveConfig,
        resetDefaults() {
            const def = createDefaultConfig();
            return saveConfig(def);
        },
        renderBannerHtml,
        bindInteractiveEffects,
        openDetails: openBannerDetailsModal,
        closeDetails: closeBannerDetailsModal,
        sanitizeRichHtml,
        applyToCurrentPage
    };
})(window, document);
