/**
 * DE LAW Electrical & Rewinding Engineering Services — Multi-Template Campaign Engine
 * Renders service campaigns, each with independent countdown timers,
 * templates, and instant targeting to specific chosen webpages and sections.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'horllarx_campaigns_v1';
    const CHANNEL_NAME = 'horllarx_campaigns_sync';
    const STYLE_ID = 'kedi-campaign-styles';
    const DEFAULT_DURATION_MS = 24 * 60 * 60 * 1000;

    const TARGET_PAGES = [
        { id: 'campaigns.html', label: 'Campaigns Hub' },
        { id: 'advertisements.html', label: '3D Ad Studio' },
        { id: 'index.html', label: 'Main Engineering Hub (index.html)' },
        { id: 'home-2.html', label: 'Service Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Industrial Projects Matrix (home-3.html)' },
        { id: 'home-4.html', label: 'Workshop Grid (home-4.html)' },
        { id: 'home-5.html', label: 'Solar & Power Stage (home-5.html)' },
        { id: 'sales-funnel.html', label: 'Service Funnels' },
        { id: 'shop.html', label: 'Services Catalog (shop.html)' },
        { id: 'flashsale.html', label: 'Urgent Dispatch Offers' },
        { id: 'price-effects.html', label: 'Price Effects Studio' },
        { id: 'shop-single.html', label: 'Service Detail (shop-single.html)' },
        { id: 'shop-left-sidebar.html', label: 'Sidebar Catalog' },
        { id: 'cart.html', label: 'Service Queue (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Dispatch (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' },
        { id: 'about.html', label: 'About DE LAW (about.html)' }
    ];

    const TARGET_SECTIONS = [
        { id: 'top-of-page', label: 'Top of Page (After Header)' },
        { id: 'hero-deals', label: 'Hero & Top Service Offers Slot' },
        { id: 'featured-protocols', label: 'Featured Engineering Services Section' },
        { id: 'trending-hub', label: 'Solar, Pumps & Appliance Showcase Hub' },
        { id: 'catalog-grid', label: 'Main Service & Hardware Grid' },
        { id: 'product-spotlight', label: 'Service Detail Spotlight' },
        { id: 'medical-devices', label: '3-Phase Industrial Motors & Switchgear' },
        { id: 'above-footer', label: 'Pre-Footer Conversion Band' },
        { id: 'floating-dock', label: 'Floating Corner Service Dock' }
    ];

    const CAMPAIGN_TEMPLATES = [
        { id: 'hero-spotlight', name: 'Hero Spotlight Banner', desc: 'Wide split executive banner with photo, timer grid & dual CTA.' },
        { id: 'split-poster', name: 'Engineering Split Poster', desc: 'Clean technical split poster with service checklist & live timer.' },
        { id: 'sticky-ticker', name: 'Top Sticky Urgency Bar', desc: 'Sleek horizontal announcement strip with live ticking countdown.' },
        { id: 'vip-device-showcase', name: 'Industrial Hardware Showcase', desc: 'Amber-accented dark executive card featuring flagship inverter or pump system.' },
        { id: 'bundle-deal-card', name: 'Service / Solar Package Card', desc: 'Focused SKU promo card with live multi-currency price & 1-click Add to Queue.' },
        { id: 'social-urgency-strip', name: 'Dispatch Slot Progress Meter', desc: 'Progress bar urgency card showing reserved site slots + timer.' },
        { id: 'floating-corner-card', name: 'Floating Mini Service Dock', desc: 'Dismissible floating bottom-left widget with workshop photo & timer.' },
        { id: 'inline-ribbon-alert', name: 'Engineering Dispatch Ribbon', desc: 'Compact inline banner ideal for Queue, Checkout, and Service Info zones.' }
    ];

    const THEME_PALETTES = [
        { id: 'navy', name: 'DE LAW Industrial Navy' },
        { id: 'gold', name: 'Safety Amber & Bronze' },
        { id: 'emerald', name: 'Solar Clean Energy' },
        { id: 'crimson', name: 'Urgent Callout Crimson' },
        { id: 'chocolate', name: 'Copper Winding Bronze' }
    ];

    const PROMO_IMAGES = [
        'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
        'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
        'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
        'public/assets/aistudio/inverter__1__9a0427b6.jpg',
        'public/assets/aistudio/inverter__11__e72c40cc.jpg',
        'public/assets/aistudio/inverter__12__2b892944.jpg',
        'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
        'public/assets/aistudio/washing_machine_repair_be9c140c.webp'
    ];

    const ALL_PAGE_IDS = TARGET_PAGES.map(p => p.id);

    function createDefaultConfig() {
        const now = Date.now();
        return {
            version: 1,
            updatedAt: now,
            campaigns: [
                {
                    id: 'cmp-delaw-rewinding-2026',
                    name: 'DE LAW Industrial Motor Rewinding & Panel Maintenance',
                    enabled: true,
                    template: 'split-poster',
                    theme: 'navy',
                    badgeText: 'CORE ENGINEERING EDIT',
                    headline: '3-Phase Industrial Motor Rewinding & Panel Diagnostics',
                    subtext: 'Class-F copper rewinding, bearing overhaul, and Megger insulation load testing with fast Ogun, Lagos & Ekiti pickup.',
                    ctaText: 'Book Rewinding',
                    ctaUrl: 'shop.html?cat=Motor+Rewinding+%26+Coil+Repairs',
                    secondaryBtnText: 'Engineering Desk (08167404788)',
                    secondaryBtnUrl: 'https://wa.me/2348167404788',
                    image: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
                    featuredProductId: 'dl-rw-01',
                    progressPct: 78,
                    timerEnabled: true,
                    timerFormat: 'boxes',
                    durationMs: 72 * 3600 * 1000,
                    endAt: now + 72 * 3600 * 1000,
                    autoLoop: true,
                    expiredBehavior: 'loop',
                    pages: ['campaigns.html', 'flashsale.html'],
                    sections: ['hero-deals']
                },
                {
                    id: 'cmp-solar-dispatch',
                    name: 'DELAW Solar & Inverter Audit Dispatch',
                    enabled: true,
                    template: 'inline-ribbon-alert',
                    theme: 'gold',
                    badgeText: 'SOLAR & INVERTER DESK',
                    headline: 'Schedule On-Site Solar, Inverter & Electrical Audit in Lagos, Ogun & Ekiti',
                    subtext: 'Workshop: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A | Call or WhatsApp 08167404788.',
                    ctaText: 'View Solar Packages',
                    ctaUrl: 'shop.html?cat=Solar+%26+Inverter+Systems',
                    secondaryBtnText: '',
                    secondaryBtnUrl: '',
                    image: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg',
                    featuredProductId: 'dl-sl-01',
                    progressPct: 90,
                    timerEnabled: true,
                    timerFormat: 'pill',
                    durationMs: 6 * 3600 * 1000,
                    endAt: now + 6 * 3600 * 1000,
                    autoLoop: true,
                    expiredBehavior: 'loop',
                    pages: ['campaigns.html', 'cart.html', 'checkout.html'],
                    sections: ['top-of-page']
                }
            ]
        };
    }

    function normalizeCampaign(c, fallbackNow) {
        const now = fallbackNow || Date.now();
        const dur = Math.max(60000, Number(c?.durationMs) || DEFAULT_DURATION_MS);
        return {
            id: String(c?.id || ('cmp-' + Math.random().toString(36).slice(2, 8))),
            name: String(c?.name || 'DE LAW Engineering Campaign'),
            enabled: c?.enabled !== false,
            template: String(c?.template || 'hero-spotlight'),
            theme: String(c?.theme || 'navy'),
            badgeText: String(c?.badgeText || 'ENGINEERING CAMPAIGN'),
            headline: String(c?.headline || 'DE LAW Electrical & Rewinding Campaign'),
            subtext: String(c?.subtext || ''),
            ctaText: String(c?.ctaText || 'Explore Service'),
            ctaUrl: String(c?.ctaUrl || 'shop.html'),
            secondaryBtnText: String(c?.secondaryBtnText || ''),
            secondaryBtnUrl: String(c?.secondaryBtnUrl || ''),
            image: String(c?.image || 'public/assets/aistudio/inverter__4__1f0b6220.jpg'),
            featuredProductId: String(c?.featuredProductId || ''),
            progressPct: Math.max(0, Math.min(100, Number(c?.progressPct ?? 75))),
            timerEnabled: c?.timerEnabled !== false,
            timerFormat: String(c?.timerFormat || 'boxes'),
            durationMs: dur,
            endAt: Number(c?.endAt) || (now + dur),
            autoLoop: c?.autoLoop !== false,
            expiredBehavior: String(c?.expiredBehavior || 'loop'),
            pages: Array.isArray(c?.pages) ? c.pages : ['campaigns.html', 'index.html', 'shop.html'],
            sections: Array.isArray(c?.sections) ? c.sections : ['top-of-page']
        };
    }

    function normalizeConfig(raw) {
        const def = createDefaultConfig();
        if (!raw || typeof raw !== 'object' || !Array.isArray(raw.campaigns)) return def;
        const now = Date.now();
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || now,
            campaigns: raw.campaigns.map(c => normalizeCampaign(c, now))
        };
    }

    let _cfg = null;
    let _channel = null;
    let _tickerId = null;
    const _dismissedIds = new Set();

    try {
        if ('BroadcastChannel' in window) {
            _channel = new BroadcastChannel(CHANNEL_NAME);
        }
    } catch (_) {
        _channel = null;
    }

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
            try {
                _channel.postMessage({ type: 'CAMPAIGNS_UPDATED', config: normalized });
            } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('kediCampaignsUpdated', { detail: normalized }));
        applyToCurrentPage();
        return normalized;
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

    function getEffectiveEndAt(campaign) {
        const now = Date.now();
        const dur = Math.max(60000, Number(campaign.durationMs) || DEFAULT_DURATION_MS);
        let endAt = Number(campaign.endAt) || (now + dur);
        if (endAt <= now) {
            if (campaign.expiredBehavior === 'loop' || (campaign.autoLoop && campaign.expiredBehavior !== 'hide')) {
                const cycles = Math.floor((now - endAt) / dur) + 1;
                endAt = endAt + cycles * dur;
            } else if (campaign.expiredBehavior === 'hide') {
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
            diff,
            d: pad(d),
            h: pad(h),
            m: pad(m),
            s: pad(s),
            compact: d > 0 ? `${d}d ${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(h)}:${pad(m)}:${pad(s)}`
        };
    }

    function renderTimerHtml(campaign, endAt) {
        if (!campaign.timerEnabled) return '';
        const t = formatCountdown(endAt);
        if (endAt <= Date.now() && campaign.expiredBehavior === 'show_ended') {
            return `<div class="kcmp-timer-pill">CAMPAIGN ENDED</div>`;
        }
        if (campaign.timerFormat === 'compact') {
            return `<div class="kcmp-timer-pill" data-kcmp-countdown="${endAt}" data-kcmp-fmt="compact"><i class="far fa-clock"></i> ${t.compact}</div>`;
        }
        if (campaign.timerFormat === 'pill') {
            return `<div class="kcmp-timer-pill" data-kcmp-countdown="${endAt}" data-kcmp-fmt="compact">Ends in ${t.compact}</div>`;
        }
        return `
            <div class="kcmp-timer-boxes" data-kcmp-countdown="${endAt}" data-kcmp-fmt="boxes">
                <div class="kcmp-tbox"><strong data-part="d">${t.d}</strong><span>Days</span></div>
                <div class="kcmp-tbox"><strong data-part="h">${t.h}</strong><span>Hrs</span></div>
                <div class="kcmp-tbox"><strong data-part="m">${t.m}</strong><span>Min</span></div>
                <div class="kcmp-tbox"><strong data-part="s">${t.s}</strong><span>Sec</span></div>
            </div>
        `;
    }

    function getFullCatalog() {
        if (typeof window.getKediFullCatalog === 'function') return window.getKediFullCatalog();
        const curr = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const upc = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...curr, ...upc];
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

    function buildCampaignHtml(campaign) {
        const endAt = getEffectiveEndAt(campaign);
        if (endAt === null) return '';

        const themeClass = `kcmp-theme-${escapeHtml(campaign.theme || 'emerald')}`;
        const timerHtml = renderTimerHtml(campaign, endAt);
        const prodInfo = getFeaturedProductData(campaign.featuredProductId);
        const isExternal = /^https?:\/\//i.test(campaign.ctaUrl || '');
        const ctaAttrs = isExternal ? 'target="_blank" rel="noopener"' : '';
        const secBtn = (campaign.secondaryBtnText && campaign.secondaryBtnUrl)
            ? `<a href="${escapeHtml(campaign.secondaryBtnUrl)}" ${/^https?:\/\//i.test(campaign.secondaryBtnUrl) ? 'target="_blank" rel="noopener"' : ''} class="kcmp-btn-sec">${escapeHtml(campaign.secondaryBtnText)}</a>`
            : '';

        const priceChip = prodInfo
            ? `<div class="kcmp-price-chip"><span>${escapeHtml(prodInfo.prod.name)}:</span> <strong>Live Quote via WhatsApp</strong></div>`
            : '';

        const addCartBtn = prodInfo
            ? `<button type="button" class="kcmp-btn-sec" onclick="if(window.requestServiceQuote){window.requestServiceQuote('${escapeHtml(prodInfo.prod.id)}');}else if(window.addToCart){window.addToCart('${escapeHtml(prodInfo.prod.id)}','${prodInfo.prod.name.replace(/'/g, "\\'")}',0,'${escapeHtml(prodInfo.prod.img)}',1);}"><i class="fab fa-whatsapp"></i> Request Quote</button>`
            : '';

        switch (campaign.template) {
            case 'sticky-ticker':
                return `
                    <div class="kcmp-card kcmp-tpl-ticker ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                        <span class="kcmp-ticker-text">${escapeHtml(campaign.headline)}</span>
                        ${timerHtml}
                        <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)} &rarr;</a>
                    </div>
                `;

            case 'split-poster':
                return `
                    <div class="kcmp-card kcmp-tpl-split ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-split-img">
                            <img src="${escapeHtml(campaign.image)}" alt="${escapeHtml(campaign.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                        </div>
                        <div class="kcmp-split-body">
                            <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                            <h3 class="kcmp-title">${escapeHtml(campaign.headline)}</h3>
                            <p class="kcmp-sub">${escapeHtml(campaign.subtext)}</p>
                            ${priceChip}
                            <div class="kcmp-split-foot">
                                ${timerHtml}
                                <div class="kcmp-actions">
                                    <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                                    ${secBtn}
                                </div>
                            </div>
                        </div>
                    </div>
                `;

            case 'vip-device-showcase':
                return `
                    <div class="kcmp-card kcmp-tpl-vip ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-vip-left">
                            <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                            <h3 class="kcmp-title">${escapeHtml(campaign.headline)}</h3>
                            <p class="kcmp-sub">${escapeHtml(campaign.subtext)}</p>
                            ${priceChip}
                            <div class="kcmp-actions" style="margin-top:14px;">
                                <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                                ${addCartBtn || secBtn}
                            </div>
                        </div>
                        <div class="kcmp-vip-right">
                            <img src="${escapeHtml(campaign.image)}" alt="${escapeHtml(campaign.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                            ${timerHtml}
                        </div>
                    </div>
                `;

            case 'bundle-deal-card':
                return `
                    <div class="kcmp-card kcmp-tpl-bundle ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-bundle-head">
                            <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                            ${timerHtml}
                        </div>
                        <div class="kcmp-bundle-mid">
                            <img src="${escapeHtml(campaign.image)}" alt="${escapeHtml(campaign.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                            <div>
                                <h3 class="kcmp-title">${escapeHtml(campaign.headline)}</h3>
                                <p class="kcmp-sub">${escapeHtml(campaign.subtext)}</p>
                                ${priceChip}
                            </div>
                        </div>
                        <div class="kcmp-actions" style="margin-top:12px;">
                            ${addCartBtn}
                            <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                        </div>
                    </div>
                `;

            case 'social-urgency-strip':
                return `
                    <div class="kcmp-card kcmp-tpl-urgency ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-urg-top">
                            <div>
                                <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                                <h3 class="kcmp-title">${escapeHtml(campaign.headline)}</h3>
                                <p class="kcmp-sub">${escapeHtml(campaign.subtext)}</p>
                            </div>
                            ${timerHtml}
                        </div>
                        <div class="kcmp-urg-bar-wrap">
                            <div class="kcmp-urg-meta">
                                <span>Dispatch Allocation Claimed</span>
                                <strong>${campaign.progressPct}% Reserved</strong>
                            </div>
                            <div class="kcmp-urg-track"><div class="kcmp-urg-fill" style="width:${campaign.progressPct}%"></div></div>
                        </div>
                        <div class="kcmp-actions" style="margin-top:12px;">
                            <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                            ${addCartBtn || secBtn}
                        </div>
                    </div>
                `;

            case 'floating-corner-card':
                return `
                    <div class="kcmp-card kcmp-tpl-dock ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <button type="button" class="kcmp-dock-close" aria-label="Dismiss campaign" onclick="window.KediCampaigns.dismissDock('${escapeHtml(campaign.id)}')">&times;</button>
                        <div class="kcmp-dock-top">
                            <img src="${escapeHtml(campaign.image)}" alt="${escapeHtml(campaign.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                            <div>
                                <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                                <h4 class="kcmp-dock-title">${escapeHtml(campaign.headline)}</h4>
                            </div>
                        </div>
                        ${timerHtml}
                        <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri" style="width:100%;justify-content:center;margin-top:8px;">${escapeHtml(campaign.ctaText)}</a>
                    </div>
                `;

            case 'inline-ribbon-alert':
                return `
                    <div class="kcmp-card kcmp-tpl-ribbon ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-ribbon-left">
                            <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                            <div>
                                <div class="kcmp-ribbon-title">${escapeHtml(campaign.headline)}</div>
                                <div class="kcmp-ribbon-sub">${escapeHtml(campaign.subtext)}</div>
                            </div>
                        </div>
                        <div class="kcmp-ribbon-right">
                            ${timerHtml}
                            <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                        </div>
                    </div>
                `;

            case 'hero-spotlight':
            default:
                return `
                    <div class="kcmp-card kcmp-tpl-hero ${themeClass}" data-kcmp-id="${escapeHtml(campaign.id)}">
                        <div class="kcmp-hero-content">
                            <span class="kcmp-badge">${escapeHtml(campaign.badgeText)}</span>
                            <h3 class="kcmp-title">${escapeHtml(campaign.headline)}</h3>
                            <p class="kcmp-sub">${escapeHtml(campaign.subtext)}</p>
                            ${priceChip}
                            ${timerHtml}
                            <div class="kcmp-actions" style="margin-top:16px;">
                                <a href="${escapeHtml(campaign.ctaUrl)}" ${ctaAttrs} class="kcmp-btn-pri">${escapeHtml(campaign.ctaText)}</a>
                                ${secBtn || addCartBtn}
                            </div>
                        </div>
                        <div class="kcmp-hero-media">
                            <img src="${escapeHtml(campaign.image)}" alt="${escapeHtml(campaign.headline)}" loading="lazy" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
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
            .kcmp-slot-wrap {
                max-width: 1280px;
                margin: 16px auto;
                padding: 0 16px;
                display: flex;
                flex-direction: column;
                gap: 16px;
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
            }
            .kcmp-card {
                border-radius: 22px;
                padding: 22px 24px;
                color: #ffffff;
                box-shadow: 0 18px 40px rgba(15, 23, 42, 0.14);
                position: relative;
                overflow: hidden;
                font-family: 'Inter', system-ui, sans-serif;
            }
            .kcmp-theme-emerald { background: linear-gradient(135deg, #064e3b 0%, #065f46 55%, #0f172a 100%); border: 1px solid rgba(16,185,129,0.35); }
            .kcmp-theme-crimson { background: linear-gradient(135deg, #881337 0%, #be123c 55%, #0f172a 100%); border: 1px solid rgba(251,113,133,0.4); }
            .kcmp-theme-gold { background: linear-gradient(135deg, #1c1917 0%, #4d231c 55%, #78350f 100%); border: 1px solid rgba(212,160,23,0.5); }
            .kcmp-theme-navy { background: linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #1e3a8a 100%); border: 1px solid rgba(96,165,250,0.35); }
            .kcmp-theme-chocolate { background: linear-gradient(135deg, #4d231c 0%, #29120e 100%); border: 1px solid rgba(212,160,23,0.4); }

            .kcmp-badge {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: rgba(255,255,255,0.16);
                border: 1px solid rgba(255,255,255,0.28);
                color: #fde047;
                font-size: 10px;
                font-weight: 900;
                letter-spacing: 0.12em;
                text-transform: uppercase;
                padding: 4px 10px;
                border-radius: 9999px;
                margin-bottom: 10px;
            }
            .kcmp-title { font-size: 22px; font-weight: 900; line-height: 1.2; margin: 0 0 8px; color: #fff; }
            .kcmp-sub { font-size: 13px; color: rgba(255,255,255,0.82); line-height: 1.55; margin: 0 0 12px; }
            .kcmp-price-chip {
                display: inline-flex; align-items: center; gap: 8px;
                background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.16);
                padding: 5px 12px; border-radius: 10px; font-size: 12px; margin-bottom: 12px;
            }
            .kcmp-price-chip strong { color: #6ee7b7; font-size: 14px; font-weight: 900; }

            .kcmp-timer-boxes {
                display: inline-flex; gap: 8px; flex-wrap: wrap;
            }
            .kcmp-tbox {
                background: rgba(0,0,0,0.35);
                border: 1px solid rgba(255,255,255,0.18);
                border-radius: 12px;
                padding: 7px 11px;
                min-width: 52px;
                text-align: center;
                font-variant-numeric: tabular-nums;
            }
            .kcmp-tbox strong { display: block; font-size: 16px; font-weight: 900; color: #fde047; line-height: 1.1; }
            .kcmp-tbox span { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: rgba(255,255,255,0.7); font-weight: 700; }
            .kcmp-timer-pill {
                display: inline-flex; align-items: center; gap: 6px;
                background: rgba(0,0,0,0.35); border: 1px solid rgba(253,224,71,0.35);
                color: #fde047; padding: 6px 12px; border-radius: 9999px;
                font-size: 11px; font-weight: 900; font-variant-numeric: tabular-nums;
            }

            .kcmp-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
            .kcmp-btn-pri {
                display: inline-flex; align-items: center; gap: 6px;
                background: #ffffff; color: #0f172a !important;
                padding: 10px 18px; border-radius: 12px;
                font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.08em;
                text-decoration: none; border: none; cursor: pointer;
                transition: transform 0.2s;
            }
            .kcmp-btn-pri:hover { transform: translateY(-1px); }
            .kcmp-btn-sec {
                display: inline-flex; align-items: center; gap: 6px;
                background: rgba(255,255,255,0.12); color: #ffffff !important;
                border: 1px solid rgba(255,255,255,0.24);
                padding: 10px 16px; border-radius: 12px;
                font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em;
                text-decoration: none; cursor: pointer;
            }

            /* Template Layouts */
            .kcmp-tpl-hero { display: grid; grid-template-columns: 1.35fr 0.9fr; gap: 24px; align-items: center; }
            .kcmp-hero-media img { width: 100%; max-height: 230px; object-fit: cover; border-radius: 16px; box-shadow: 0 12px 28px rgba(0,0,0,0.35); }
            .kcmp-tpl-split { display: grid; grid-template-columns: 240px 1fr; gap: 22px; align-items: center; }
            .kcmp-split-img img { width: 100%; height: 200px; object-fit: cover; border-radius: 16px; }
            .kcmp-split-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; margin-top: 8px; }
            .kcmp-tpl-ticker { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 12px 20px; border-radius: 14px; }
            .kcmp-tpl-ticker .kcmp-badge { margin-bottom: 0; }
            .kcmp-ticker-text { font-size: 13px; font-weight: 800; }
            .kcmp-tpl-vip { display: grid; grid-template-columns: 1.2fr 0.9fr; gap: 24px; align-items: center; }
            .kcmp-vip-right { display: flex; flex-direction: column; align-items: center; gap: 12px; }
            .kcmp-vip-right img { max-height: 190px; width: 100%; object-fit: contain; background: rgba(255,255,255,0.95); border-radius: 16px; padding: 10px; }
            .kcmp-tpl-bundle .kcmp-bundle-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 12px; }
            .kcmp-tpl-bundle .kcmp-badge { margin-bottom: 0; }
            .kcmp-bundle-mid { display: flex; gap: 16px; align-items: center; }
            .kcmp-bundle-mid img { width: 92px; height: 92px; object-fit: contain; background: #fff; border-radius: 14px; padding: 6px; flex-shrink: 0; }
            .kcmp-urg-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
            .kcmp-urg-bar-wrap { background: rgba(0,0,0,0.28); padding: 10px 14px; border-radius: 14px; margin-top: 8px; }
            .kcmp-urg-meta { display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; margin-bottom: 6px; }
            .kcmp-urg-track { height: 8px; background: rgba(255,255,255,0.16); border-radius: 9999px; overflow: hidden; }
            .kcmp-urg-fill { height: 100%; background: linear-gradient(90deg, #fde047, #10b981); border-radius: 9999px; }
            .kcmp-tpl-ribbon { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: 14px 20px; border-radius: 16px; }
            .kcmp-ribbon-left { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
            .kcmp-ribbon-left .kcmp-badge { margin-bottom: 0; }
            .kcmp-ribbon-title { font-size: 13px; font-weight: 900; }
            .kcmp-ribbon-sub { font-size: 11px; opacity: 0.85; }
            .kcmp-ribbon-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

            .kcmp-floating-dock-host {
                position: fixed;
                bottom: 20px;
                left: 20px;
                z-index: 9500;
                max-width: 310px;
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .kcmp-tpl-dock { padding: 16px; border-radius: 18px; }
            .kcmp-dock-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; padding-right: 18px; }
            .kcmp-dock-top img { width: 48px; height: 48px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
            .kcmp-dock-title { font-size: 13px; font-weight: 900; margin: 2px 0 0; color: #fff; line-height: 1.25; }
            .kcmp-dock-close {
                position: absolute; top: 8px; right: 10px; background: none; border: none;
                color: rgba(255,255,255,0.7); font-size: 18px; cursor: pointer; line-height: 1;
            }

            @media (max-width: 768px) {
                .kcmp-tpl-hero, .kcmp-tpl-split, .kcmp-tpl-vip { grid-template-columns: 1fr; }
                .kcmp-floating-dock-host { left: 12px; right: 12px; max-width: none; }
            }
        `;
        document.head.appendChild(style);
    }

    function tickAllCampaignTimers() {
        document.querySelectorAll('[data-kcmp-countdown]').forEach(el => {
            const endAt = Number(el.getAttribute('data-kcmp-countdown'));
            const fmt = el.getAttribute('data-kcmp-fmt');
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
                el.textContent = (fmt === 'compact' ? ' ' : 'Ends in ') + t.compact;
                if (icon) el.insertBefore(icon, el.firstChild);
            }
        });
    }

    function ensureTicker() {
        if (_tickerId) return;
        _tickerId = window.setInterval(tickAllCampaignTimers, 1000);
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

    function injectIntoSlot(placement, sectionId, cardsHtml) {
        if (!placement || !placement.anchor || !cardsHtml) return;
        const wrap = document.createElement('div');
        wrap.className = 'kcmp-slot-wrap';
        wrap.setAttribute('data-kcmp-injected', sectionId);
        wrap.innerHTML = cardsHtml;
        if (placement.mode === 'prepend') {
            placement.anchor.insertBefore(wrap, placement.anchor.firstChild);
        } else {
            placement.anchor.parentNode.insertBefore(wrap, placement.anchor);
        }
    }

    function applyToCurrentPage() {
        injectStyles();
        document.querySelectorAll('[data-kcmp-injected]').forEach(el => el.remove());

        const pageId = getCurrentPageId();
        const cfg = getConfig();
        const isCampaignHub = pageId === 'campaigns.html';

        // On campaigns.html studio, render only floating-dock or top ticker outside the main preview cards unless explicitly targeted
        const activeCampaigns = cfg.campaigns.filter(c => {
            if (!c.enabled) return false;
            const pages = Array.isArray(c.pages) ? c.pages : [];
            if (!pages.includes(pageId)) return false;
            if (isCampaignHub && !c.sections.includes('floating-dock') && !c.sections.includes('above-footer')) return false;
            return true;
        });

        // Floating corner dock campaigns
        const dockCampaigns = activeCampaigns.filter(c => c.sections.includes('floating-dock') && !_dismissedIds.has(c.id));
        if (dockCampaigns.length) {
            const dockHost = document.createElement('div');
            dockHost.className = 'kcmp-floating-dock-host';
            dockHost.setAttribute('data-kcmp-injected', 'floating-dock');
            dockHost.innerHTML = dockCampaigns.map(c => buildCampaignHtml(Object.assign({}, c, { template: 'floating-corner-card' }))).join('');
            document.body.appendChild(dockHost);
        }

        // Section slot placements
        TARGET_SECTIONS.forEach(sec => {
            if (sec.id === 'floating-dock') return;
            const matching = activeCampaigns.filter(c => Array.isArray(c.sections) && c.sections.includes(sec.id));
            if (!matching.length) return;
            const placement = findSectionContainer(sec.id);
            if (!placement) return;
            const html = matching.map(c => buildCampaignHtml(c)).filter(Boolean).join('');
            injectIntoSlot(placement, sec.id, html);
        });

        tickAllCampaignTimers();
        ensureTicker();
        if (window.CurrencyManager && typeof window.CurrencyManager.applyToPage === 'function') {
            window.CurrencyManager.applyToPage();
        }
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'CAMPAIGNS_UPDATED') {
                _cfg = normalizeConfig(ev.data.config);
                window.dispatchEvent(new CustomEvent('kediCampaignsUpdated', { detail: _cfg }));
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            _cfg = null;
            getConfig();
            window.dispatchEvent(new CustomEvent('kediCampaignsUpdated', { detail: _cfg }));
            applyToCurrentPage();
        }
    });

    window.addEventListener('kediFlashSaleUpdated', applyToCurrentPage);
    window.addEventListener('kediPriceEffectsUpdated', applyToCurrentPage);
    window.addEventListener('kediCatalogUpdated', applyToCurrentPage);
    window.addEventListener('auraCurrencyChanged', applyToCurrentPage);

    document.addEventListener('DOMContentLoaded', function () {
        applyToCurrentPage();
        setTimeout(applyToCurrentPage, 280);
    });

    window.KediCampaigns = {
        STORAGE_KEY,
        TARGET_PAGES,
        TARGET_SECTIONS,
        CAMPAIGN_TEMPLATES,
        THEME_PALETTES,
        PROMO_IMAGES,
        ALL_PAGE_IDS,
        getConfig,
        saveConfig,
        resetConfig: function () { return saveConfig(createDefaultConfig()); },
        getCurrentPageId,
        getEffectiveEndAt,
        buildCampaignHtml,
        dismissDock: function (id) {
            _dismissedIds.add(id);
            applyToCurrentPage();
        },
        applyToCurrentPage
    };
})(window, document);
