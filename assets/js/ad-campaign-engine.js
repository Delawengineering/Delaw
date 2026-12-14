/**
 * DE LAW Electrical & Rewinding Engineering Services - 3D Advertisement Campaign Engine
 * Supports diverse 3D ad templates, real-time CSS 3D transitions/tilt/flip/cube effects,
 * independent countdown timers, Upcoming Services, and instant page/section targeting.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'horllarx_ad_campaigns_v1';
    const CHANNEL_NAME = 'horllarx_ad_campaigns_sync';
    const STYLE_ID = 'kedi-3d-ads-styles';
    const DEFAULT_DURATION_MS = 24 * 60 * 60 * 1000;

    const TARGET_PAGES = [
        { id: 'advertisements.html', label: '3D Ad Studio' },
        { id: 'index.html', label: 'Main Engineering Hub (index.html)' },
        { id: 'home-2.html', label: 'Service Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Projects Matrix (home-3.html)' },
        { id: 'home-4.html', label: 'Workshop Grid (home-4.html)' },
        { id: 'home-5.html', label: 'Solar & Power Stage (home-5.html)' },
        { id: 'shop.html', label: 'Services Catalog (shop.html)' },
        { id: 'flashsale.html', label: 'Urgent Dispatch Offers' },
        { id: 'campaigns.html', label: 'Campaigns Hub' },
        { id: 'shop-single.html', label: 'Service Detail' },
        { id: 'cart.html', label: 'Service Queue (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Dispatch (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' }
    ];

    const TARGET_SECTIONS = [
        { id: 'top-of-page', label: 'Top Sponsor Bar (After Header)' },
        { id: 'hero-deals', label: 'Hero 3D Billboard Slot' },
        { id: 'featured-protocols', label: 'Featured Engineering Grid' },
        { id: 'trending-hub', label: 'Solar, Pumps & Appliance Hub' },
        { id: 'catalog-grid', label: 'Catalog Top 3D Banner' },
        { id: 'product-spotlight', label: 'Single Service Spotlight' },
        { id: 'medical-devices', label: '3-Phase Industrial Motors & Switchgear' },
        { id: 'above-footer', label: 'Above-Footer 3D Showcase' },
        { id: 'floating-ad-dock', label: 'Floating 3D Corner Holo Dock' }
    ];

    const AD_TEMPLATES = [
        { id: 'ad-3d-flip-card', name: '3D Front-to-Back Flip Ad', desc: 'Flips 180deg in 3D space on hover/click to reveal countdown & service offer.' },
        { id: 'ad-3d-cube-rotator', name: '3D Rotating Cube Showcase', desc: 'Multi-face spinning 3D cube cycling photo, engineering benefits, timer & CTA.' },
        { id: 'ad-3d-tilt-billboard', name: '3D Cursor Tilt Billboard', desc: 'Interactive 3D parallax depth billboard reacting dynamically to cursor.' },
        { id: 'ad-3d-door-banner', name: '3D Swing-Door Leaderboard', desc: 'Wide 3D swing entrance leaderboard with 4-box countdown & dual CTAs.' },
        { id: 'ad-3d-carousel-strip', name: '3D Angled Dual Showcase', desc: 'Twin angled 3D perspective panels highlighting service & hardware availability.' },
        { id: 'ad-3d-floating-holo', name: 'Floating 3D Holo Corner Ad', desc: 'Dismissible bottom-right 3D levitating ad dock with live timer.' },
        { id: 'ad-3d-sidebar-tower', name: '3D Perspective Tower Ad', desc: 'Elevated vertical showcase card with depth badge & instant Add-to-Queue.' },
        { id: 'ad-3d-marquee-bar', name: '3D Fold-In Sponsor Bar', desc: 'Sleek top 3D fold-in ad ribbon with live ticking countdown pill.' }
    ];

    const TRANSITION_3D_EFFECTS = [
        { id: 'flip-y', name: '3D Y-Axis Flip' },
        { id: 'cube-spin', name: '3D Cube Spin' },
        { id: 'tilt-parallax', name: '3D Depth Tilt Parallax' },
        { id: 'door-swing', name: '3D Swing Door Reveal' },
        { id: 'zoom-depth', name: '3D Z-Axis Zoom Pop' },
        { id: 'holo-levitate', name: '3D Hologram Levitation' }
    ];

    const THEME_PALETTES = [
        { id: 'navy', name: 'DE LAW Industrial Navy' },
        { id: 'gold', name: 'Safety Amber & Bronze' },
        { id: 'emerald', name: 'Solar Clean Energy' },
        { id: 'crimson', name: 'Urgent Callout Crimson' },
        { id: 'chocolate', name: 'Copper Winding Bronze' }
    ];

    const AD_ASSETS = [
        'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
        'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
        'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
        'public/assets/aistudio/IMG-20261212-WA0059_f711180f.jpg',
        'public/assets/aistudio/IMG-20261212-WA0053_e3129490.jpg',
        'public/assets/aistudio/IMG-20261212-WA0045_3944d64d.jpg',
        'public/assets/aistudio/IMG-20261212-WA0050_b0f0c4b6.jpg',
        'public/assets/aistudio/IMG-20261212-WA0068_fee812e8.jpg',
        'public/assets/aistudio/IMG-20261212-WA0043_8abe3e04.jpg',
        'public/assets/aistudio/IMG-20261212-WA0058_bb211c8d.jpg',
        'public/assets/aistudio/IMG-20261212-WA0070_74d0477e.jpg',
        'public/assets/aistudio/IMG-20261212-WA0052_e5950434.jpg',
        'public/assets/aistudio/IMG-20261212-WA0036_2e413c06.jpg',
        'public/assets/aistudio/inverter__1__9a0427b6.jpg',
        'public/assets/aistudio/inverter__11__e72c40cc.jpg',
        'public/assets/aistudio/inverter__12__2b892944.jpg',
        'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
        'public/assets/aistudio/inverter__4__1f0b6220.jpg',
        'public/assets/aistudio/inverter__5__a660e573.jpg',
        'public/assets/aistudio/solar-panel__2__5c6426bd.jpg',
        'public/assets/aistudio/washing_machine_repair_be9c140c.webp',
        'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg',
        'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg',
        'public/assets/aistudio/IMG-20261212-WA0038_8255627a.jpg',
        'public/assets/aistudio/IMG-20261212-WA0037_1e3e48d5.jpg'
    ];

    const ALL_PAGE_IDS = TARGET_PAGES.map(p => p.id);

    function createDefaultConfig() {
        const now = Date.now();
        return {
            version: 1,
            updatedAt: now,
            ads: [
                {
                    id: 'ad-rewinding-3d',
                    name: '3-Phase Industrial Motor Rewinding — 3D Tilt Billboard',
                    enabled: true,
                    template: 'ad-3d-tilt-billboard',
                    transition3d: 'tilt-parallax',
                    perspectivePx: 900,
                    tiltIntensity: 'medium',
                    autoAnimate3d: true,
                    speedSec: 6,
                    theme: 'navy',
                    sponsorTag: 'CORE SPECIALTY • 3D SHOWCASE',
                    headline: '3-Phase Motor Rewinding & Control Panel Wiring',
                    subtext: 'Class-F copper rewinding, bearing replacement, and Megger insulation load testing with rapid Ogun, Lagos & Ekiti dispatch.',
                    ctaText: 'View Rewinding Spec',
                    ctaUrl: 'shop-single.html?id=dl-rw-01',
                    image: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
                    featuredProductId: 'dl-rw-01',
                    timerEnabled: true,
                    timerFormat: 'boxes',
                    durationMs: 48 * 3600 * 1000,
                    endAt: now + 48 * 3600 * 1000,
                    autoLoop: true,
                    pages: ['advertisements.html', 'campaigns.html'],
                    sections: ['hero-deals']
                },
                {
                    id: 'ad-solar-cube',
                    name: 'DELAW Hybrid Solar & LiFePO4 — 3D Cube Rotator',
                    enabled: true,
                    template: 'ad-3d-cube-rotator',
                    transition3d: 'cube-spin',
                    perspectivePx: 900,
                    tiltIntensity: 'dramatic',
                    autoAnimate3d: true,
                    speedSec: 5,
                    theme: 'gold',
                    sponsorTag: 'CLEAN ENERGY • 3D CUBE',
                    headline: 'Hybrid Inverter & LiFePO4 Battery Commissioning',
                    subtext: 'Full rooftop solar mounting, PowerZen/Felicity hybrid inverter installation, surge protection, and changeover switchboards.',
                    ctaText: 'Explore Solar Setup',
                    ctaUrl: 'shop-single.html?id=dl-sl-01',
                    image: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
                    featuredProductId: 'dl-sl-01',
                    timerEnabled: true,
                    timerFormat: 'compact',
                    durationMs: 36 * 3600 * 1000,
                    endAt: now + 36 * 3600 * 1000,
                    autoLoop: true,
                    pages: ['advertisements.html', 'campaigns.html'],
                    sections: ['featured-protocols']
                }
            ]
        };
    }

    function normalizeAd(ad, now) {
        const dur = Math.max(60000, Number(ad?.durationMs) || DEFAULT_DURATION_MS);
        return {
            id: String(ad?.id || ('ad-' + Math.random().toString(36).slice(2, 8))),
            name: String(ad?.name || 'DE LAW 3D Engineering Campaign'),
            enabled: ad?.enabled !== false,
            template: String(ad?.template || 'ad-3d-tilt-billboard'),
            transition3d: String(ad?.transition3d || 'tilt-parallax'),
            perspectivePx: Math.max(400, Math.min(2000, Number(ad?.perspectivePx) || 900)),
            tiltIntensity: String(ad?.tiltIntensity || 'medium'),
            autoAnimate3d: ad?.autoAnimate3d !== false,
            speedSec: Math.max(2, Math.min(20, Number(ad?.speedSec) || 6)),
            theme: String(ad?.theme || 'navy'),
            sponsorTag: String(ad?.sponsorTag || 'DE LAW • 3D ENGINEERING'),
            headline: String(ad?.headline || 'DE LAW Electrical & Rewinding Engineering Showcase'),
            subtext: String(ad?.subtext || ''),
            ctaText: String(ad?.ctaText || 'Inspect Service'),
            ctaUrl: String(ad?.ctaUrl || 'shop.html'),
            image: String(ad?.image || 'public/assets/aistudio/inverter__4__1f0b6220.jpg'),
            featuredProductId: String(ad?.featuredProductId || ''),
            timerEnabled: ad?.timerEnabled !== false,
            timerFormat: String(ad?.timerFormat || 'boxes'),
            durationMs: dur,
            endAt: Number(ad?.endAt) || (now + dur),
            autoLoop: ad?.autoLoop !== false,
            pages: Array.isArray(ad?.pages) ? ad.pages : ['advertisements.html', 'index.html', 'shop.html'],
            sections: Array.isArray(ad?.sections) ? ad.sections : ['hero-deals']
        };
    }

    function normalizeConfig(raw) {
        const def = createDefaultConfig();
        if (!raw || typeof raw !== 'object' || !Array.isArray(raw.ads)) return def;
        const now = Date.now();
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || now,
            ads: raw.ads.map(a => normalizeAd(a, now))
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
            try { _channel.postMessage({ type: 'ADS_UPDATED', config: normalized }); } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('kediAdsUpdated', { detail: normalized }));
        applyToCurrentPage();
        return normalized;
    }

    function getFullCatalog() {
        if (typeof window.getKediFullCatalog === 'function') return window.getKediFullCatalog();
        const curr = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const upc = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...curr, ...upc];
    }

    function getCurrentPageId() {
        const p = (window.location.pathname || '').split('/').pop().split('?')[0].toLowerCase();
        if (!p || p === '') return 'index.html';
        if (/^product-[a-z0-9-]+\.html$/i.test(p)) return 'shop-single.html';
        return p;
    }

    function escapeHtml(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getEffectiveEndAt(ad) {
        const now = Date.now();
        const dur = Math.max(60000, Number(ad.durationMs) || DEFAULT_DURATION_MS);
        let endAt = Number(ad.endAt) || (now + dur);
        if (endAt <= now) {
            if (ad.autoLoop !== false) {
                const cycles = Math.floor((now - endAt) / dur) + 1;
                endAt = endAt + cycles * dur;
            } else {
                return null;
            }
        }
        return endAt;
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
            compact: d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`
        };
    }

    function renderTimerHtml(ad, endAt) {
        if (!ad.timerEnabled) return '';
        const t = formatCountdown(endAt);
        if (ad.timerFormat === 'compact' || ad.timerFormat === 'pill') {
            return `<div class="kad3d-timer-pill" data-kad3d-countdown="${endAt}" data-kad3d-fmt="compact"><i class="far fa-clock"></i> ${t.compact}</div>`;
        }
        return `
            <div class="kad3d-timer-boxes" data-kad3d-countdown="${endAt}" data-kad3d-fmt="boxes">
                <div class="kad3d-tbox"><strong data-part="d">${t.d}</strong><span>Days</span></div>
                <div class="kad3d-tbox"><strong data-part="h">${t.h}</strong><span>Hrs</span></div>
                <div class="kad3d-tbox"><strong data-part="m">${t.m}</strong><span>Min</span></div>
                <div class="kad3d-tbox"><strong data-part="s">${t.s}</strong><span>Sec</span></div>
            </div>
        `;
    }

    function getFeaturedProductData(productId) {
        if (!productId) return null;
        const prod = getFullCatalog().find(p => p.id === productId);
        if (!prod) return null;
        let effectiveNgn = prod.price;
        if (window.KediPriceEffects && typeof window.KediPriceEffects.getEffectivePrice === 'function') {
            effectiveNgn = window.KediPriceEffects.getEffectivePrice(prod.id, prod.category, prod.price);
        } else if (window.KediFlashSale && typeof window.KediFlashSale.getEffectivePrice === 'function') {
            effectiveNgn = window.KediFlashSale.getEffectivePrice(prod.id, prod.price);
        }
        const formatted = (window.CurrencyManager && typeof window.CurrencyManager.format === 'function')
            ? window.CurrencyManager.format(effectiveNgn)
            : ('\u20A6' + effectiveNgn.toLocaleString());
        return { prod, effectiveNgn, formatted };
    }

    function buildAdHtml(ad) {
        const endAt = getEffectiveEndAt(ad);
        if (endAt === null) return '';

        const themeClass = `kad3d-theme-${escapeHtml(ad.theme || 'emerald')}`;
        const animClass = `kad3d-anim-${escapeHtml(ad.transition3d || 'tilt-parallax')}${ad.autoAnimate3d ? ' kad3d-auto-anim' : ''}`;
        const timerHtml = renderTimerHtml(ad, endAt);
        const prodInfo = getFeaturedProductData(ad.featuredProductId);
        const isExt = /^https?:\/\//i.test(ad.ctaUrl || '');
        const ctaAttrs = isExt ? 'target="_blank" rel="noopener"' : '';
        const upcBadge = prodInfo && prodInfo.prod.upcoming
            ? `<span class="kad3d-upc-pill"><i class="fas fa-rocket"></i> Upcoming ${escapeHtml(prodInfo.prod.releaseDate || 'Launch')}</span>`
            : '';
        const priceChip = prodInfo
            ? `<div class="kad3d-price-chip"><span>${escapeHtml(prodInfo.prod.name)}</span><strong>Live Quote via WhatsApp</strong>${upcBadge}</div>`
            : '';
        const cartBtn = prodInfo
            ? `<button type="button" class="kad3d-btn-sec" onclick="event.stopPropagation();if(window.requestServiceQuote){window.requestServiceQuote('${escapeHtml(prodInfo.prod.id)}');}else if(window.addToCart){window.addToCart('${escapeHtml(prodInfo.prod.id)}','${prodInfo.prod.name.replace(/'/g, "\\'")}',0,'${escapeHtml(prodInfo.prod.img)}',1);}"><i class="fab fa-whatsapp"></i> Request Quote</button>`
            : '';

        const varsStyle = `--kad3d-persp:${ad.perspectivePx}px;--kad3d-speed:${ad.speedSec}s;`;

        switch (ad.template) {
            case 'ad-3d-flip-card':
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-flipper" onclick="this.classList.toggle('is-flipped')">
                            <div class="kad3d-face kad3d-front kad3d-card ${themeClass}">
                                <div class="kad3d-depth-layer" style="display:grid;grid-template-columns:1.25fr 0.85fr;gap:18px;align-items:center;">
                                    <div>
                                        <span class="kad3d-badge">${escapeHtml(ad.sponsorTag)}</span>
                                        <h3 class="kad3d-title">${escapeHtml(ad.headline)}</h3>
                                        <p class="kad3d-sub">${escapeHtml(ad.subtext)}</p>
                                        <span class="kad3d-hint"><i class="fas fa-sync-alt"></i> Click or Hover to Flip 3D Card</span>
                                    </div>
                                    <div class="kad3d-img-float"><img src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'"></div>
                                </div>
                            </div>
                            <div class="kad3d-face kad3d-back kad3d-card ${themeClass}">
                                <div style="display:flex;flex-direction:column;justify-content:space-between;height:100%;gap:12px;">
                                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                                        <span class="kad3d-badge">3D OFFER UNLOCKED</span>
                                        ${timerHtml}
                                    </div>
                                    ${priceChip}
                                    <div class="kad3d-actions">
                                        <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} onclick="event.stopPropagation()" class="kad3d-btn-pri">${escapeHtml(ad.ctaText)} &rarr;</a>
                                        ${cartBtn}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;

            case 'ad-3d-cube-rotator':
                return `
                    <div class="kad3d-scene kad3d-cube-scene" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-cube ${ad.autoAnimate3d ? 'kad3d-cube-autorotate' : ''}">
                            <div class="kad3d-cube-face kad3d-cube-f1 kad3d-card ${themeClass}">
                                <span class="kad3d-badge">${escapeHtml(ad.sponsorTag)}</span>
                                <div style="display:flex;align-items:center;gap:16px;">
                                    <img class="kad3d-cube-thumb" src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                                    <div>
                                        <h3 class="kad3d-title">${escapeHtml(ad.headline)}</h3>
                                        <p class="kad3d-sub" style="margin-bottom:0;">${escapeHtml(ad.subtext)}</p>
                                    </div>
                                </div>
                            </div>
                            <div class="kad3d-cube-face kad3d-cube-f2 kad3d-card ${themeClass}">
                                <span class="kad3d-badge">LIVE OFFER &amp; COUNTDOWN</span>
                                ${priceChip}
                                ${timerHtml}
                                <div class="kad3d-actions" style="margin-top:12px;">
                                    <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)}</a>
                                    ${cartBtn}
                                </div>
                            </div>
                            <div class="kad3d-cube-face kad3d-cube-f3 kad3d-card ${themeClass}">
                                <span class="kad3d-badge">DE LAW ELECTRICAL &amp; REWINDING SERVICES</span>
                                <h3 class="kad3d-title">${prodInfo ? escapeHtml(prodInfo.prod.name) : escapeHtml(ad.headline)}</h3>
                                <p class="kad3d-sub">Direct engineering support: 08167404788 | Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State.</p>
                                <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)} &rarr;</a>
                            </div>
                            <div class="kad3d-cube-face kad3d-cube-f4 kad3d-card ${themeClass}">
                                <span class="kad3d-badge">ACT NOW BEFORE EXPIRY</span>
                                ${timerHtml}
                                <div class="kad3d-actions" style="margin-top:14px;">
                                    <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)}</a>
                                    ${cartBtn}
                                </div>
                            </div>
                        </div>
                        <div class="kad3d-cube-nav">
                            <button type="button" onclick="window.KediAds.rotateCube('${escapeHtml(ad.id)}', -90)" aria-label="Previous 3D Face"><i class="fas fa-chevron-left"></i> Rotate 3D</button>
                            <button type="button" onclick="window.KediAds.rotateCube('${escapeHtml(ad.id)}', 90)" aria-label="Next 3D Face">Rotate 3D <i class="fas fa-chevron-right"></i></button>
                        </div>
                    </div>
                `;

            case 'ad-3d-marquee-bar':
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-card kad3d-tpl-marquee ${themeClass}">
                            <span class="kad3d-badge" style="margin-bottom:0;">${escapeHtml(ad.sponsorTag)}</span>
                            <span class="kad3d-marquee-title">${escapeHtml(ad.headline)} ${priceChip}</span>
                            ${timerHtml}
                            <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)} &rarr;</a>
                        </div>
                    </div>
                `;

            case 'ad-3d-floating-holo':
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-card kad3d-tpl-holo ${themeClass}">
                            <button type="button" class="kad3d-close" aria-label="Close ad" onclick="window.KediAds.dismissDock('${escapeHtml(ad.id)}')">&times;</button>
                            <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;padding-right:18px;">
                                <img class="kad3d-holo-thumb" src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                                <div>
                                    <span class="kad3d-badge" style="margin-bottom:3px;">${escapeHtml(ad.sponsorTag)}</span>
                                    <h4 style="margin:0;font-size:13px;font-weight:900;color:#fff;line-height:1.2;">${escapeHtml(ad.headline)}</h4>
                                </div>
                            </div>
                            ${priceChip}
                            ${timerHtml}
                            <div class="kad3d-actions" style="margin-top:10px;">
                                <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri" style="flex:1;justify-content:center;">${escapeHtml(ad.ctaText)}</a>
                                ${cartBtn}
                            </div>
                        </div>
                    </div>
                `;

            case 'ad-3d-carousel-strip':
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-angled-grid">
                            <div class="kad3d-card kad3d-angled-left ${themeClass}">
                                <span class="kad3d-badge">${escapeHtml(ad.sponsorTag)}</span>
                                <h3 class="kad3d-title">${escapeHtml(ad.headline)}</h3>
                                <p class="kad3d-sub">${escapeHtml(ad.subtext)}</p>
                                ${priceChip}
                            </div>
                            <div class="kad3d-card kad3d-angled-right ${themeClass}">
                                <img class="kad3d-angled-img" src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                                ${timerHtml}
                                <div class="kad3d-actions" style="margin-top:12px;">
                                    <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)}</a>
                                    ${cartBtn}
                                </div>
                            </div>
                        </div>
                    </div>
                `;

            case 'ad-3d-sidebar-tower':
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-card kad3d-tpl-tower kad3d-tilt-target ${themeClass}" data-tilt-strength="${escapeHtml(ad.tiltIntensity)}">
                            <span class="kad3d-badge">${escapeHtml(ad.sponsorTag)}</span>
                            <div class="kad3d-img-float" style="margin:10px auto;"><img src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" style="max-height:170px;" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'"></div>
                            <h3 class="kad3d-title" style="font-size:18px;">${escapeHtml(ad.headline)}</h3>
                            <p class="kad3d-sub">${escapeHtml(ad.subtext)}</p>
                            ${priceChip}
                            ${timerHtml}
                            <div class="kad3d-actions" style="margin-top:12px;">
                                <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri" style="width:100%;justify-content:center;">${escapeHtml(ad.ctaText)}</a>
                                ${cartBtn}
                            </div>
                        </div>
                    </div>
                `;

            case 'ad-3d-door-banner':
            case 'ad-3d-tilt-billboard':
            default:
                return `
                    <div class="kad3d-scene ${animClass}" style="${varsStyle}" data-kad3d-id="${escapeHtml(ad.id)}">
                        <div class="kad3d-card kad3d-tpl-billboard kad3d-tilt-target ${themeClass}" data-tilt-strength="${escapeHtml(ad.tiltIntensity)}">
                            <div class="kad3d-depth-layer kad3d-billboard-content">
                                <span class="kad3d-badge">${escapeHtml(ad.sponsorTag)}</span>
                                <h3 class="kad3d-title">${escapeHtml(ad.headline)}</h3>
                                <p class="kad3d-sub">${escapeHtml(ad.subtext)}</p>
                                ${priceChip}
                                ${timerHtml}
                                <div class="kad3d-actions" style="margin-top:14px;">
                                    <a href="${escapeHtml(ad.ctaUrl)}" ${ctaAttrs} class="kad3d-btn-pri">${escapeHtml(ad.ctaText)} &rarr;</a>
                                    ${cartBtn}
                                </div>
                            </div>
                            <div class="kad3d-img-float kad3d-billboard-media">
                                <img src="${escapeHtml(ad.image)}" alt="${escapeHtml(ad.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                            </div>
                        </div>
                    </div>
                `;
        }
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .kad3d-slot-wrap {
                max-width: 1280px;
                margin: 18px auto;
                padding: 0 16px;
                display: flex;
                flex-direction: column;
                gap: 18px;
                font-family: 'Inter', system-ui, sans-serif;
            }
            .kad3d-scene {
                perspective: var(--kad3d-persp, 900px);
                transform-style: preserve-3d;
            }
            .kad3d-card {
                border-radius: 24px;
                padding: 22px 26px;
                color: #ffffff;
                box-shadow: 0 22px 48px rgba(15, 23, 42, 0.22);
                position: relative;
                transform-style: preserve-3d;
                transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease;
            }
            .kad3d-theme-emerald { background: linear-gradient(135deg, #022c22 0%, #065f46 55%, #0f172a 100%); border: 1px solid rgba(16,185,129,0.45); }
            .kad3d-theme-crimson { background: linear-gradient(135deg, #4c0519 0%, #be123c 55%, #0f172a 100%); border: 1px solid rgba(251,113,133,0.45); }
            .kad3d-theme-gold { background: linear-gradient(135deg, #1c1917 0%, #4d231c 50%, #92400e 100%); border: 1px solid rgba(251,191,36,0.5); }
            .kad3d-theme-navy { background: linear-gradient(135deg, #020617 0%, #0f172a 55%, #1d4ed8 100%); border: 1px solid rgba(96,165,250,0.45); }
            .kad3d-theme-chocolate { background: linear-gradient(135deg, #29120e 0%, #4d231c 60%, #78350f 100%); border: 1px solid rgba(212,160,23,0.45); }

            .kad3d-depth-layer { transform: translateZ(22px); transform-style: preserve-3d; }
            .kad3d-img-float { transform: translateZ(38px); transition: transform 0.45s ease; display:flex; align-items:center; justify-content:center; }
            .kad3d-img-float img { max-height: 210px; width: 100%; object-fit: contain; border-radius: 18px; background: rgba(255,255,255,0.95); padding: 10px; box-shadow: 0 20px 35px rgba(0,0,0,0.35); }
            .kad3d-card:hover .kad3d-img-float { transform: translateZ(56px) scale(1.03); }

            .kad3d-badge {
                display: inline-flex; align-items: center; gap: 6px;
                background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28);
                color: #fde047; font-size: 10px; font-weight: 900; letter-spacing: 0.12em;
                text-transform: uppercase; padding: 4px 10px; border-radius: 9999px; margin-bottom: 10px;
            }
            .kad3d-upc-pill {
                display: inline-flex; align-items: center; gap: 4px;
                background: #f59e0b; color: #1c1917; font-size: 9px; font-weight: 900;
                padding: 2px 7px; border-radius: 9999px; text-transform: uppercase;
            }
            .kad3d-title { font-size: 22px; font-weight: 900; line-height: 1.2; margin: 0 0 8px; color: #fff; }
            .kad3d-sub { font-size: 13px; color: rgba(255,255,255,0.82); line-height: 1.5; margin: 0 0 12px; }
            .kad3d-hint { font-size: 11px; color: #fde047; font-weight: 800; display: inline-flex; align-items: center; gap: 6px; }
            .kad3d-price-chip {
                display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px;
                background: rgba(0,0,0,0.32); border: 1px solid rgba(255,255,255,0.16);
                padding: 6px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 12px;
            }
            .kad3d-price-chip strong { color: #6ee7b7; font-size: 14px; font-weight: 900; }

            .kad3d-timer-boxes { display: inline-flex; gap: 8px; flex-wrap: wrap; }
            .kad3d-tbox {
                background: rgba(0,0,0,0.38); border: 1px solid rgba(255,255,255,0.2);
                border-radius: 12px; padding: 7px 11px; min-width: 50px; text-align: center;
                font-variant-numeric: tabular-nums;
            }
            .kad3d-tbox strong { display: block; font-size: 16px; font-weight: 900; color: #fde047; line-height: 1.1; }
            .kad3d-tbox span { font-size: 9px; text-transform: uppercase; color: rgba(255,255,255,0.72); font-weight: 700; }
            .kad3d-timer-pill {
                display: inline-flex; align-items: center; gap: 6px;
                background: rgba(0,0,0,0.38); border: 1px solid rgba(253,224,71,0.4);
                color: #fde047; padding: 6px 12px; border-radius: 9999px;
                font-size: 11px; font-weight: 900; font-variant-numeric: tabular-nums;
            }

            .kad3d-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
            .kad3d-btn-pri {
                display: inline-flex; align-items: center; gap: 6px;
                background: #ffffff; color: #0f172a !important;
                padding: 10px 18px; border-radius: 12px; font-size: 11px; font-weight: 900;
                text-transform: uppercase; letter-spacing: 0.08em; text-decoration: none; border: none; cursor: pointer;
            }
            .kad3d-btn-sec {
                display: inline-flex; align-items: center; gap: 6px;
                background: rgba(255,255,255,0.14); color: #ffffff !important;
                border: 1px solid rgba(255,255,255,0.28);
                padding: 10px 15px; border-radius: 12px; font-size: 11px; font-weight: 800;
                text-transform: uppercase; text-decoration: none; cursor: pointer;
            }

            .kad3d-tpl-billboard { display: grid; grid-template-columns: 1.35fr 0.85fr; gap: 24px; align-items: center; }
            .kad3d-tpl-marquee { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 12px 20px; border-radius: 14px; }
            .kad3d-marquee-title { font-size: 13px; font-weight: 900; display: inline-flex; align-items: center; gap: 8px; flex-wrap: wrap; }

            /* 3D Flip Card */
            .kad3d-flipper {
                position: relative;
                width: 100%;
                min-height: 240px;
                transform-style: preserve-3d;
                transition: transform 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                cursor: pointer;
            }
            .kad3d-scene:hover .kad3d-flipper, .kad3d-flipper.is-flipped { transform: rotateY(180deg); }
            .kad3d-face { width: 100%; min-height: 240px; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
            .kad3d-back { position: absolute; inset: 0; transform: rotateY(180deg); }

            /* 3D Cube Rotator */
            .kad3d-cube-scene { position: relative; min-height: 255px; padding-bottom: 42px; }
            .kad3d-cube {
                position: relative;
                width: 100%;
                height: 220px;
                transform-style: preserve-3d;
                transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .kad3d-cube-autorotate { animation: kad3dCubeCycle var(--kad3d-speed, 12s) infinite ease-in-out; }
            .kad3d-cube-scene:hover .kad3d-cube-autorotate { animation-play-state: paused; }
            .kad3d-cube-face {
                position: absolute; inset: 0; height: 220px;
                display: flex; flex-direction: column; justify-content: center;
                backface-visibility: hidden; -webkit-backface-visibility: hidden;
            }
            .kad3d-cube-f1 { transform: rotateY(0deg) translateZ(120px); }
            .kad3d-cube-f2 { transform: rotateY(90deg) translateZ(120px); }
            .kad3d-cube-f3 { transform: rotateY(180deg) translateZ(120px); }
            .kad3d-cube-f4 { transform: rotateY(270deg) translateZ(120px); }
            .kad3d-cube-thumb { width: 88px; height: 88px; object-fit: contain; background: #fff; border-radius: 14px; padding: 6px; flex-shrink: 0; }
            .kad3d-cube-nav { display: flex; justify-content: center; gap: 10px; margin-top: 12px; }
            .kad3d-cube-nav button {
                background: #0f172a; color: #fff; border: 1px solid rgba(255,255,255,0.2);
                padding: 5px 12px; border-radius: 9999px; font-size: 10px; font-weight: 800; cursor: pointer;
            }

            /* 3D Angled Dual Showcase */
            .kad3d-angled-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
            .kad3d-angled-left { transform: rotateY(8deg); }
            .kad3d-angled-right { transform: rotateY(-8deg); display:flex; flex-direction:column; align-items:center; text-align:center; justify-content:center; }
            .kad3d-angled-left:hover, .kad3d-angled-right:hover { transform: rotateY(0deg) translateZ(18px); }
            .kad3d-angled-img { max-height: 140px; object-fit: contain; background: #fff; border-radius: 14px; padding: 8px; margin-bottom: 12px; }

            /* Floating 3D Holo Dock */
            .kad3d-floating-host {
                position: fixed; bottom: 20px; right: 20px; z-index: 9510; max-width: 315px;
                display: flex; flex-direction: column; gap: 12px;
            }
            .kad3d-tpl-holo { padding: 16px; border-radius: 20px; }
            .kad3d-holo-thumb { width: 52px; height: 52px; border-radius: 12px; object-fit: contain; background: #fff; padding: 4px; flex-shrink: 0; }
            .kad3d-close { position: absolute; top: 8px; right: 12px; background: none; border: none; color: rgba(255,255,255,0.75); font-size: 18px; cursor: pointer; }

            /* 3D Transitions & Keyframes */
            .kad3d-anim-door-swing { animation: kad3dDoorIn 0.8s cubic-bezier(0.22, 1, 0.36, 1) both; }
            .kad3d-anim-zoom-depth { animation: kad3dZoomDepth 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
            .kad3d-anim-holo-levitate.kad3d-auto-anim .kad3d-card { animation: kad3dLevitate var(--kad3d-speed, 5s) ease-in-out infinite; }
            .kad3d-anim-tilt-parallax.kad3d-auto-anim .kad3d-card:not(:hover) { animation: kad3dBreathTilt var(--kad3d-speed, 6s) ease-in-out infinite; }

            @keyframes kad3dCubeCycle {
                0%, 20% { transform: rotateY(0deg); }
                25%, 45% { transform: rotateY(-90deg); }
                50%, 70% { transform: rotateY(-180deg); }
                75%, 95% { transform: rotateY(-270deg); }
                100% { transform: rotateY(-360deg); }
            }
            @keyframes kad3dDoorIn {
                from { opacity: 0; transform: rotateX(-24deg) translateY(16px); }
                to { opacity: 1; transform: rotateX(0deg) translateY(0); }
            }
            @keyframes kad3dZoomDepth {
                from { opacity: 0; transform: scale3d(0.9, 0.9, 0.9) translateZ(-60px); }
                to { opacity: 1; transform: scale3d(1, 1, 1) translateZ(0); }
            }
            @keyframes kad3dLevitate {
                0%, 100% { transform: translateY(0) rotateX(2deg) rotateY(-3deg); }
                50% { transform: translateY(-6px) rotateX(-2deg) rotateY(3deg); }
            }
            @keyframes kad3dBreathTilt {
                0%, 100% { transform: rotateY(-2.5deg) rotateX(1.5deg); }
                50% { transform: rotateY(2.5deg) rotateX(-1.5deg); }
            }

            @media (max-width: 768px) {
                .kad3d-tpl-billboard, .kad3d-angled-grid { grid-template-columns: 1fr; }
                .kad3d-angled-left, .kad3d-angled-right { transform: none; }
                .kad3d-floating-host { left: 12px; right: 12px; max-width: none; }
            }
        `;
        document.head.appendChild(style);
    }

    function bindInteractive3dTilt() {
        document.querySelectorAll('.kad3d-tilt-target').forEach(card => {
            if (card.dataset.tiltBound === '1') return;
            card.dataset.tiltBound = '1';
            const strength = card.getAttribute('data-tilt-strength') || 'medium';
            const mult = strength === 'dramatic' ? 16 : (strength === 'subtle' ? 6 : 11);

            card.addEventListener('mousemove', function (e) {
                const rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const x = (e.clientX - rect.left) / rect.width - 0.5;
                const y = (e.clientY - rect.top) / rect.height - 0.5;
                const rotY = x * mult;
                const rotX = -y * mult;
                card.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(10px)`;
            });
            card.addEventListener('mouseleave', function () {
                card.style.transform = '';
            });
        });
    }

    function tickTimers() {
        document.querySelectorAll('[data-kad3d-countdown]').forEach(el => {
            const endAt = Number(el.getAttribute('data-kad3d-countdown'));
            const fmt = el.getAttribute('data-kad3d-fmt');
            if (!endAt) return;
            const t = formatCountdown(endAt);
            if (fmt === 'boxes') {
                const d = el.querySelector('[data-part="d"]');
                const h = el.querySelector('[data-part="h"]');
                const m = el.querySelector('[data-part="m"]');
                const s = el.querySelector('[data-part="s"]');
                if (d) d.textContent = t.d;
                if (h) h.textContent = t.h;
                if (m) m.textContent = t.m;
                if (s) s.textContent = t.s;
            } else {
                const icon = el.querySelector('i');
                el.textContent = ' ' + t.compact;
                if (icon) el.insertBefore(icon, el.firstChild);
            }
        });
    }

    function ensureTicker() {
        if (_tickerId) return;
        _tickerId = window.setInterval(tickTimers, 1000);
    }

    function findSectionContainer(sectionId) {
        if (sectionId === 'top-of-page') {
            const header = document.querySelector('header');
            return { anchor: header ? header.nextElementSibling || document.querySelector('main') : document.body, mode: 'before' };
        }
        if (sectionId === 'above-footer') {
            const mapSec = document.getElementById('kedi-location-map-section') || document.querySelector('.google-map-area') || document.querySelector('footer');
            return mapSec ? { anchor: mapSec, mode: 'before' } : null;
        }
        if (sectionId === 'hero-deals') {
            const el = document.querySelector('.clinical-hero, .promo-banner-area, main > section, main');
            return el ? { anchor: el, mode: 'prepend' } : null;
        }
        if (sectionId === 'featured-protocols') {
            const el = document.querySelector('.clinical-promo-suite, #featured-protocols-section, main');
            return el ? { anchor: el, mode: 'prepend' } : null;
        }
        if (sectionId === 'trending-hub') {
            const el = document.querySelector('.treatment-protocols-area, .promo-offers, #trending-hub-section');
            return el ? { anchor: el, mode: 'prepend' } : null;
        }
        if (sectionId === 'catalog-grid') {
            const el = document.querySelector('#product-grid, #catalog-view, .woocommerce-content-inner, #fs-products-grid, #kpe-products-grid');
            return el ? { anchor: el, mode: 'before' } : null;
        }
        if (sectionId === 'product-spotlight') {
            const el = document.querySelector('#single-product-view, .realted-porduct');
            return el ? { anchor: el, mode: 'prepend' } : null;
        }
        if (sectionId === 'medical-devices') {
            const el = document.querySelector('#medical-devices-section, #product-grid, .clinical-promo-suite');
            return el ? { anchor: el, mode: 'before' } : null;
        }
        return null;
    }

    function injectIntoSlot(placement, sectionId, html) {
        if (!placement || !placement.anchor || !html) return;
        const wrap = document.createElement('div');
        wrap.className = 'kad3d-slot-wrap';
        wrap.setAttribute('data-kad3d-injected', sectionId);
        wrap.innerHTML = html;
        if (placement.mode === 'prepend') {
            placement.anchor.insertBefore(wrap, placement.anchor.firstChild);
        } else {
            placement.anchor.parentNode.insertBefore(wrap, placement.anchor);
        }
    }

    function applyToCurrentPage() {
        injectStyles();
        document.querySelectorAll('[data-kad3d-injected]').forEach(el => el.remove());

        const pageId = getCurrentPageId();
        const cfg = getConfig();
        const isStudio = pageId === 'advertisements.html';

        const activeAds = cfg.ads.filter(ad => {
            if (!ad.enabled) return false;
            const pages = Array.isArray(ad.pages) ? ad.pages : [];
            if (!pages.includes(pageId)) return false;
            if (isStudio && !ad.sections.includes('floating-ad-dock') && !ad.sections.includes('above-footer')) return false;
            return true;
        });

        const dockAds = activeAds.filter(ad => ad.sections.includes('floating-ad-dock') && !_dismissedDock.has(ad.id));
        if (dockAds.length) {
            const host = document.createElement('div');
            host.className = 'kad3d-floating-host';
            host.setAttribute('data-kad3d-injected', 'floating-ad-dock');
            host.innerHTML = dockAds.map(ad => buildAdHtml(Object.assign({}, ad, { template: 'ad-3d-floating-holo' }))).join('');
            document.body.appendChild(host);
        }

        TARGET_SECTIONS.forEach(sec => {
            if (sec.id === 'floating-ad-dock') return;
            const matching = activeAds.filter(ad => Array.isArray(ad.sections) && ad.sections.includes(sec.id));
            if (!matching.length) return;
            const placement = findSectionContainer(sec.id);
            if (!placement) return;
            const html = matching.map(ad => buildAdHtml(ad)).filter(Boolean).join('');
            injectIntoSlot(placement, sec.id, html);
        });

        bindInteractive3dTilt();
        tickTimers();
        ensureTicker();
        if (window.CurrencyManager && typeof window.CurrencyManager.applyToPage === 'function') {
            window.CurrencyManager.applyToPage();
        }
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'ADS_UPDATED') {
                _cfg = normalizeConfig(ev.data.config);
                window.dispatchEvent(new CustomEvent('kediAdsUpdated', { detail: _cfg }));
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            _cfg = null;
            getConfig();
            window.dispatchEvent(new CustomEvent('kediAdsUpdated', { detail: _cfg }));
            applyToCurrentPage();
        }
    });

    ['kediCatalogUpdated', 'kediFlashSaleUpdated', 'kediPriceEffectsUpdated', 'auraCurrencyChanged'].forEach(evName => {
        window.addEventListener(evName, applyToCurrentPage);
    });

    document.addEventListener('DOMContentLoaded', function () {
        applyToCurrentPage();
        setTimeout(applyToCurrentPage, 320);
    });

    window.KediAds = {
        STORAGE_KEY,
        TARGET_PAGES,
        TARGET_SECTIONS,
        AD_TEMPLATES,
        TRANSITION_3D_EFFECTS,
        THEME_PALETTES,
        AD_ASSETS,
        ALL_PAGE_IDS,
        getConfig,
        saveConfig,
        resetConfig: function () { return saveConfig(createDefaultConfig()); },
        getFullCatalog,
        getCurrentPageId,
        buildAdHtml,
        bindInteractive3dTilt,
        rotateCube: function (adId, deltaDeg) {
            const cube = document.querySelector(`[data-kad3d-id="${adId}"] .kad3d-cube`);
            if (!cube) return;
            cube.classList.remove('kad3d-cube-autorotate');
            const cur = Number(cube.dataset.deg || 0) + Number(deltaDeg || 90);
            cube.dataset.deg = String(cur);
            cube.style.transform = `rotateY(${cur}deg)`;
        },
        dismissDock: function (adId) {
            _dismissedDock.add(adId);
            applyToCurrentPage();
        },
        applyToCurrentPage
    };
})(window, document);
