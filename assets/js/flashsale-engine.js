/**
 * DE LAW Electrical & Rewinding Engineering Services - Instant Service Offers & Timer Engine
 * Synchronizes service, category, and section promotions + countdown templates
 * across chosen webpages in real time (localStorage + BroadcastChannel + DOM sync).
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'horllarx_flashsale_config_v1';
    const CHANNEL_NAME = 'horllarx_flashsale_sync';
    const STYLE_ID = 'kedi-flashsale-styles';
    const DEFAULT_DURATION_MS = 24 * 60 * 60 * 1000;

    const TARGET_PAGES = [
        { id: 'flashsale.html', label: 'Urgent Dispatch Offers Hub' },
        { id: 'price-effects.html', label: 'Price Effects Studio' },
        { id: 'campaigns.html', label: 'Campaigns Hub' },
        { id: 'advertisements.html', label: '3D Ad Studio' },
        { id: 'index.html', label: 'Main Engineering Hub (index.html)' },
        { id: 'home-2.html', label: 'Service Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Industrial Projects Matrix (home-3.html)' },
        { id: 'home-4.html', label: 'Workshop Grid (home-4.html)' },
        { id: 'home-5.html', label: 'Solar & Power Stage (home-5.html)' },
        { id: 'sales-funnel.html', label: 'Service Funnels (sales-funnel.html)' },
        { id: 'shop.html', label: 'Services Catalog (shop.html)' },
        { id: 'shop-single.html', label: 'Service Detail (shop-single.html)' },
        { id: 'shop-left-sidebar.html', label: 'Sidebar Catalog (shop-left-sidebar.html)' },
        { id: 'cart.html', label: 'Service Queue (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Dispatch (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' },
        { id: 'Ai-Ask.html', label: 'AI Engineering Assistant' },
        { id: 'about.html', label: 'About DE LAW (about.html)' }
    ];

    const STOREFRONT_SECTIONS = [
        {
            id: 'hero-deals',
            name: 'Hero & Top Service Offer Bar',
            desc: 'Instant service offer countdown displayed across chosen webpages.',
            selectors: ['.clinical-hero', '.promo-banner-area']
        },
        {
            id: 'featured-protocols',
            name: 'Featured Engineering Services',
            desc: 'Primary featured engineering service grids on Home and Showcase views.',
            selectors: ['.clinical-promo-suite', '#featured-protocols-section']
        },
        {
            id: 'trending-hub',
            name: 'Solar, Pumps & Appliance Hub',
            desc: 'Curated solar, inverter, and pump maintenance packages.',
            selectors: ['.treatment-protocols-area', '.promo-offers', '#trending-hub-section']
        },
        {
            id: 'catalog-grid',
            name: 'Catalog & Archive Service Grids',
            desc: 'Main service grids on Catalog, Left Sidebar, and Offer Hubs.',
            selectors: ['#product-grid', '#catalog-grid', '.woocommerce-content-inner', '#fs-products-grid']
        },
        {
            id: 'product-spotlight',
            name: 'Single Service Spotlight & Related',
            desc: 'Service detail pricing, estimate queue confirmation, and related services.',
            selectors: ['#single-product-view', '.realted-porduct']
        },
        {
            id: 'medical-devices',
            name: '3-Phase Rewinding & Industrial Switchgear',
            desc: 'Industrial motor rewinding and factory control panel engineering.',
            selectors: ['#medical-devices-section']
        }
    ];

    const TIMER_TEMPLATES = [
        { id: 'crimson-flash', name: 'Crimson Urgent Pulse', previewClass: 'kfs-tpl-crimson' },
        { id: 'neon-pulse', name: 'Industrial Navy Telemetry', previewClass: 'kfs-tpl-neon' },
        { id: 'amber-gold', name: 'Safety Amber Engineering Strip', previewClass: 'kfs-tpl-amber' },
        { id: 'minimal-badge', name: 'Minimal Clean Pill', previewClass: 'kfs-tpl-minimal' }
    ];

    const ALL_PAGE_IDS = TARGET_PAGES.map(p => p.id);

    function createDefaultConfig() {
        const now = Date.now();
        return {
            version: 1,
            updatedAt: now,
            global: {
                enabled: false,
                applyAll: false,
                bannerEnabled: false,
                label: 'DE LAW PRIORITY SERVICE OFFER',
                discountPct: 10,
                template: 'amber-gold',
                durationMs: 24 * 60 * 60 * 1000,
                endAt: now + 24 * 60 * 60 * 1000,
                autoLoop: true,
                pages: ['flashsale.html']
            },
            sections: {},
            categories: {
                'Motor Rewinding & Coil Repairs': {
                    enabled: true,
                    label: 'WORKSHOP REWIND SPECIAL',
                    discountPct: 10,
                    template: 'amber-gold',
                    durationMs: 18 * 60 * 60 * 1000,
                    endAt: now + 18 * 60 * 60 * 1000,
                    autoLoop: true,
                    pages: ['flashsale.html', 'shop.html']
                },
                'Solar & Inverter Systems': {
                    enabled: true,
                    label: 'SOLAR AUDIT & INSTALL OFFER',
                    discountPct: 10,
                    template: 'neon-pulse',
                    durationMs: 24 * 60 * 60 * 1000,
                    endAt: now + 24 * 60 * 60 * 1000,
                    autoLoop: true,
                    pages: ['flashsale.html', 'shop.html']
                }
            },
            products: {
                'dl-rw-01': {
                    enabled: true,
                    label: 'PRIORITY REWIND',
                    discountPct: 10,
                    customPrice: 0,
                    template: 'amber-gold',
                    durationMs: 12 * 60 * 60 * 1000,
                    endAt: now + 12 * 60 * 60 * 1000,
                    autoLoop: true,
                    pages: ['flashsale.html']
                },
                'dl-sl-01': {
                    enabled: true,
                    label: 'SOLAR COMMISSIONING',
                    discountPct: 8,
                    customPrice: 0,
                    template: 'neon-pulse',
                    durationMs: 10 * 60 * 60 * 1000,
                    endAt: now + 10 * 60 * 60 * 1000,
                    autoLoop: true,
                    pages: ['flashsale.html']
                }
            }
        };
    }

    function normalizeConfig(raw) {
        const fallback = createDefaultConfig();
        if (!raw || typeof raw !== 'object') return fallback;
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || Date.now(),
            global: Object.assign({}, fallback.global, raw.global || {}),
            sections: Object.assign({}, raw.sections || {}),
            categories: Object.assign({}, raw.categories || {}),
            products: Object.assign({}, raw.products || {})
        };
    }

    let _configCache = null;
    let _channel = null;
    let _tickerId = null;

    try {
        if ('BroadcastChannel' in window) {
            _channel = new BroadcastChannel(CHANNEL_NAME);
        }
    } catch (_) {
        _channel = null;
    }

    function getConfig() {
        if (_configCache) return _configCache;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                _configCache = createDefaultConfig();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(_configCache));
            } else {
                _configCache = normalizeConfig(JSON.parse(raw));
            }
        } catch (_) {
            _configCache = createDefaultConfig();
        }
        return _configCache;
    }

    function saveConfig(nextConfig) {
        const normalized = normalizeConfig(nextConfig);
        normalized.updatedAt = Date.now();
        _configCache = normalized;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (_) {}
        if (_channel) {
            try {
                _channel.postMessage({ type: 'CONFIG_UPDATED', config: normalized });
            } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('kediFlashSaleUpdated', { detail: normalized }));
        applyToCurrentPage();
        return normalized;
    }

    function getCurrentPageId() {
        const path = (window.location.pathname || '').split('/').pop().split('?')[0].toLowerCase();
        if (!path || path === '') return 'index.html';
        if (/^product-[a-z0-9-]+\.html$/i.test(path)) return 'shop-single.html';
        return path;
    }

    function escapeHtml(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function formatMoney(baseNgn) {
        const amount = Number(baseNgn) || 0;
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(amount);
        }
        return '\u20A6' + amount.toLocaleString();
    }

    function ruleAppliesToPage(rule, pageId, cfg) {
        if (!rule || rule.enabled === false) return false;
        const pages = Array.isArray(rule.pages) && rule.pages.length
            ? rule.pages
            : (cfg.global.pages || ALL_PAGE_IDS);
        return pages.includes(pageId);
    }

    function getEffectiveEndAt(rule) {
        const now = Date.now();
        const duration = Math.max(60 * 1000, Number(rule.durationMs) || DEFAULT_DURATION_MS);
        let endAt = Number(rule.endAt) || (now + duration);
        if (endAt <= now) {
            if (rule.autoLoop !== false) {
                const cycles = Math.floor((now - endAt) / duration) + 1;
                endAt = endAt + cycles * duration;
            } else {
                return null;
            }
        }
        return endAt;
    }

    function getFullCatalog() {
        if (typeof window.getKediFullCatalog === 'function') return window.getKediFullCatalog();
        const curr = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const upc = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...curr, ...upc];
    }

    function findProductByIdOrName(id, name) {
        const list = getFullCatalog();
        if (id) {
            const byId = list.find(p => p.id === id);
            if (byId) return byId;
        }
        if (name) {
            const clean = String(name).trim().toLowerCase();
            return list.find(p => p.name.toLowerCase() === clean) ||
                   list.find(p => clean.includes(p.name.toLowerCase())) ||
                   null;
        }
        return null;
    }

    function resolveRulePricing(rule, sourceType, basePrice, cfg) {
        const orig = Number(basePrice) || 0;
        const endAt = getEffectiveEndAt(rule);
        if (!endAt) return null;

        let salePrice = orig;
        const customPrice = Number(rule.customPrice) || 0;
        if (customPrice > 0 && (orig === 0 || customPrice < orig)) {
            salePrice = Math.round(customPrice);
        } else {
            const pct = Math.max(1, Math.min(90, Number(rule.discountPct) || Number(cfg.global.discountPct) || 15));
            salePrice = Math.max(100, Math.round(orig * (1 - pct / 100)));
        }

        const pctFinal = orig > 0
            ? Math.max(1, Math.round((1 - salePrice / orig) * 100))
            : (Number(rule.discountPct) || 15);

        return {
            active: true,
            source: sourceType,
            rule,
            originalPrice: orig,
            salePrice,
            discountPct: pctFinal,
            savings: Math.max(0, orig - salePrice),
            endAt,
            template: rule.template || cfg.global.template || 'crimson-flash',
            label: rule.label || cfg.global.label || 'FLASH SALE'
        };
    }

    /**
     * Resolve active flash sale offer for a product on a target page.
     * Priority: Product override > Category rule > Section rule > Global applyAll.
     */
    function getProductOffer(productId, categoryName, basePrice, pageId = getCurrentPageId(), sectionId = null) {
        const cfg = getConfig();
        const prod = findProductByIdOrName(productId, null);
        const resolvedCat = categoryName || (prod ? prod.category : '');
        const resolvedPrice = Number(basePrice) || (prod ? Number(prod.price) : 0);

        const prodRule = productId ? cfg.products[productId] : null;
        if (prodRule && ruleAppliesToPage(prodRule, pageId, cfg)) {
            const offer = resolveRulePricing(prodRule, 'product', resolvedPrice, cfg);
            if (offer) return offer;
        }

        const catRule = resolvedCat ? cfg.categories[resolvedCat] : null;
        if (catRule && ruleAppliesToPage(catRule, pageId, cfg)) {
            const offer = resolveRulePricing(catRule, 'category', resolvedPrice, cfg);
            if (offer) return offer;
        }

        if (sectionId && cfg.sections[sectionId] && ruleAppliesToPage(cfg.sections[sectionId], pageId, cfg)) {
            const offer = resolveRulePricing(cfg.sections[sectionId], 'section', resolvedPrice, cfg);
            if (offer) return offer;
        }

        // Check industrial electrical auto-section match
        if (resolvedCat === 'Industrial Electrical Engineering' && cfg.sections['medical-devices'] && ruleAppliesToPage(cfg.sections['medical-devices'], pageId, cfg)) {
            const offer = resolveRulePricing(cfg.sections['medical-devices'], 'section', resolvedPrice, cfg);
            if (offer) return offer;
        }

        // Global apply-all override
        if (cfg.global.enabled && cfg.global.applyAll && ruleAppliesToPage(cfg.global, pageId, cfg)) {
            const offer = resolveRulePricing(cfg.global, 'global', resolvedPrice, cfg);
            if (offer) return offer;
        }

        return null;
    }

    function getCategoryOffer(categoryName, pageId = getCurrentPageId()) {
        const cfg = getConfig();
        const catRule = cfg.categories[categoryName];
        if (!catRule || !ruleAppliesToPage(catRule, pageId, cfg)) return null;
        const endAt = getEffectiveEndAt(catRule);
        if (!endAt) return null;
        return {
            active: true,
            source: 'category',
            rule: catRule,
            discountPct: Number(catRule.discountPct) || 15,
            endAt,
            template: catRule.template || 'neon-pulse',
            label: catRule.label || 'CATEGORY FLASH'
        };
    }

    function getSectionOffer(sectionId, pageId = getCurrentPageId()) {
        const cfg = getConfig();
        const secRule = cfg.sections[sectionId];
        if (!secRule || !ruleAppliesToPage(secRule, pageId, cfg)) return null;
        const endAt = getEffectiveEndAt(secRule);
        if (!endAt) return null;
        return {
            active: true,
            source: 'section',
            rule: secRule,
            discountPct: Number(secRule.discountPct) || 15,
            endAt,
            template: secRule.template || 'crimson-flash',
            label: secRule.label || 'SECTION FLASH'
        };
    }

    function getEffectivePrice(productId, fallbackPrice, pageId = getCurrentPageId()) {
        const prod = findProductByIdOrName(productId, null);
        const orig = Number(fallbackPrice) || (prod ? Number(prod.price) : 0);
        const offer = getProductOffer(productId, prod ? prod.category : '', orig, pageId);
        return offer ? offer.salePrice : orig;
    }

    function formatCountdownParts(endAt) {
        const diff = Math.max(0, Number(endAt) - Date.now());
        const totalSec = Math.floor(diff / 1000);
        const d = Math.floor(totalSec / 86400);
        const h = Math.floor((totalSec % 86400) / 3600);
        const m = Math.floor((totalSec % 3600) / 60);
        const s = totalSec % 60;
        const pad = n => String(n).padStart(2, '0');
        return {
            diff,
            d,
            h,
            m,
            s,
            compact: d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s` : `${pad(h)}:${pad(m)}:${pad(s)}`
        };
    }

    function buildTimerWidgetHtml(offer, size = 'card') {
        if (!offer) return '';
        const tpl = offer.template || 'crimson-flash';
        const parts = formatCountdownParts(offer.endAt);
        const clsSize = size === 'banner' ? 'kfs-size-banner' : 'kfs-size-card';
        return `
            <div class="kfs-timer-strip kfs-tpl-${escapeHtml(tpl)} ${clsSize}" data-fs-injected="1">
                <div class="kfs-strip-left">
                    <span class="kfs-bolt"><i class="fas fa-bolt"></i></span>
                    <span class="kfs-label">${escapeHtml(offer.label)}</span>
                    <span class="kfs-pct">-${offer.discountPct}%</span>
                </div>
                <div class="kfs-countdown" data-fs-countdown="${offer.endAt}">
                    ${escapeHtml(parts.compact)}
                </div>
            </div>
        `;
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .kfs-top-bar {
                background: linear-gradient(90deg, #991b1b 0%, #dc2626 50%, #4d231c 100%);
                color: #fff;
                padding: 8px 16px;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 12px;
                font-weight: 800;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 14px;
                flex-wrap: wrap;
                position: relative;
                z-index: 60;
                border-bottom: 1px solid rgba(255,255,255,0.15);
            }
            .kfs-top-bar-timer {
                background: rgba(15, 23, 42, 0.45);
                padding: 3px 10px;
                border-radius: 9999px;
                font-variant-numeric: tabular-nums;
                letter-spacing: 0.05em;
                color: #fde047;
                border: 1px solid rgba(253, 224, 71, 0.35);
            }
            .kfs-top-bar-cta {
                background: #fff;
                color: #991b1b !important;
                padding: 4px 12px;
                border-radius: 9999px;
                font-size: 10px;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                text-decoration: none;
                transition: transform 0.2s;
            }
            .kfs-top-bar-cta:hover { transform: scale(1.05); }

            .kfs-timer-strip {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                border-radius: 12px;
                padding: 7px 11px;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.04em;
                margin-bottom: 10px;
                line-height: 1.2;
                box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
            }
            .kfs-timer-strip.kfs-size-banner {
                padding: 12px 18px;
                font-size: 12px;
                border-radius: 16px;
                margin-bottom: 18px;
            }
            .kfs-strip-left {
                display: flex;
                align-items: center;
                gap: 6px;
                min-width: 0;
            }
            .kfs-label {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                text-transform: uppercase;
            }
            .kfs-pct {
                background: rgba(255,255,255,0.22);
                padding: 2px 6px;
                border-radius: 6px;
                font-weight: 900;
                flex-shrink: 0;
            }
            .kfs-countdown {
                font-variant-numeric: tabular-nums;
                font-weight: 900;
                background: rgba(0, 0, 0, 0.26);
                padding: 3px 8px;
                border-radius: 8px;
                white-space: nowrap;
                flex-shrink: 0;
            }

            /* Template 1: Crimson Flash */
            .kfs-tpl-crimson-flash {
                background: linear-gradient(135deg, #be123c 0%, #ef4444 100%);
                color: #fff;
            }
            /* Template 2: Neon Pulse */
            .kfs-tpl-neon-pulse {
                background: linear-gradient(135deg, #0f172a 0%, #064e3b 100%);
                color: #6ee7b7;
                border: 1px solid rgba(16, 185, 129, 0.45);
            }
            .kfs-tpl-neon-pulse .kfs-pct { background: #10b981; color: #022c22; }
            .kfs-tpl-neon-pulse .kfs-countdown { background: rgba(16,185,129,0.18); color: #fff; }

            /* Template 3: Amber Gold */
            .kfs-tpl-amber-gold {
                background: linear-gradient(135deg, #4d231c 0%, #b45309 100%);
                color: #fef3c7;
                border: 1px solid rgba(212, 160, 23, 0.5);
            }
            .kfs-tpl-amber-gold .kfs-pct { background: #d4a017; color: #1c1917; }

            /* Template 4: Minimal Badge */
            .kfs-tpl-minimal-badge {
                background: #ecfdf5;
                color: #065f46;
                border: 1px solid #a7f3d0;
                box-shadow: none;
            }
            .kfs-tpl-minimal-badge .kfs-pct { background: #059669; color: #fff; }
            .kfs-tpl-minimal-badge .kfs-countdown { background: #d1fae5; color: #064e3b; }

            .kfs-section-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
                padding: 12px 18px;
                border-radius: 16px;
                margin-bottom: 18px;
            }
            .kfs-cat-flash-tag {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                margin-left: 6px;
                background: #dc2626;
                color: #fff;
                padding: 1px 6px;
                border-radius: 9999px;
                font-size: 9px;
                font-weight: 900;
            }
        `;
        document.head.appendChild(style);
    }

    function updateAllCountdowns() {
        const els = document.querySelectorAll('[data-fs-countdown]');
        els.forEach(el => {
            const endAt = Number(el.getAttribute('data-fs-countdown'));
            if (!endAt) return;
            const parts = formatCountdownParts(endAt);
            el.textContent = parts.compact;
        });
    }

    function ensureTickerRunning() {
        if (_tickerId) return;
        _tickerId = window.setInterval(updateAllCountdowns, 1000);
    }

    function renderTopPromoBar(pageId) {
        const existing = document.getElementById('kfs-global-top-bar');
        const cfg = getConfig();

        if (pageId === 'flashsale.html' || !cfg.global.enabled || cfg.global.bannerEnabled === false) {
            if (existing) existing.remove();
            return;
        }
        if (!ruleAppliesToPage(cfg.global, pageId, cfg)) {
            if (existing) existing.remove();
            return;
        }
        const endAt = getEffectiveEndAt(cfg.global);
        if (!endAt) {
            if (existing) existing.remove();
            return;
        }

        // Count active deals on this page (current + upcoming future products)
        const prods = getFullCatalog();
        let activeCount = 0;
        prods.forEach(p => {
            if (getProductOffer(p.id, p.category, p.price, pageId)) activeCount++;
        });
        if (activeCount === 0 && !cfg.global.applyAll) {
            if (existing) existing.remove();
            return;
        }

        const bar = existing || document.createElement('div');
        bar.id = 'kfs-global-top-bar';
        bar.className = 'kfs-top-bar';
        bar.innerHTML = `
            <span><i class="fas fa-bolt text-yellow-300"></i> ${escapeHtml(cfg.global.label || 'DE LAW PRIORITY SERVICE OFFER')} &mdash; ${activeCount} Service${activeCount === 1 ? '' : 's'} Discounted Live</span>
            <span class="kfs-top-bar-timer" data-fs-countdown="${endAt}">${escapeHtml(formatCountdownParts(endAt).compact)}</span>
            <a href="flashsale.html" class="kfs-top-bar-cta">Open Offer Settings &rarr;</a>
        `;
        if (!existing) {
            document.body.insertBefore(bar, document.body.firstChild);
        }
    }

    function extractProductFromCard(card) {
        const explicitId = card.getAttribute('data-product-id') || card.getAttribute('data-nav-id') || card.getAttribute('data-rel-nav');
        if (explicitId) return findProductByIdOrName(explicitId, null);

        // Try reading addToCart('p1', ...) attribute
        const btn = card.querySelector('[onclick*="addToCart("]');
        if (btn) {
            const m = btn.getAttribute('onclick').match(/addToCart\(\s*['"]([^'"]+)['"]/);
            if (m && m[1]) {
                const found = findProductByIdOrName(m[1], null);
                if (found) return found;
            }
        }

        // Try href shop-single.html?id=...
        const link = card.querySelector('a[href*="shop-single.html?id="]');
        if (link) {
            const m = link.getAttribute('href').match(/[?&]id=([^&'"]+)/);
            if (m && m[1]) {
                const found = findProductByIdOrName(m[1], null);
                if (found) return found;
            }
        }

        // Fallback to title text match
        const titleEl = card.querySelector('h2, h3, h4, .product__title, .title');
        if (titleEl) {
            return findProductByIdOrName(null, titleEl.textContent);
        }
        return null;
    }

    function enhanceProductCards(pageId) {
        const cards = document.querySelectorAll(
            '.product-card, .clinical-product-card, .catalog-card, li.product, .tab-product__item, .rd-product__item'
        );
        cards.forEach(card => {
            if (card.closest('#fs-admin-studio')) return; // handled by Flash Sale Studio UI itself

            const prod = extractProductFromCard(card);
            if (!prod) return;

            // Save original prices cleanly on first pass
            if (!card.dataset.fsBasePrice) {
                card.dataset.fsBasePrice = String(prod.price);
            }
            const origPrice = Number(card.dataset.fsBasePrice) || prod.price;

            let sectionId = null;
            const secParent = card.closest('[data-fs-section]');
            if (secParent) sectionId = secParent.getAttribute('data-fs-section');
            else if (card.closest('.clinical-promo-suite')) sectionId = 'featured-protocols';
            else if (card.closest('.treatment-protocols-area, .promo-offers')) sectionId = 'trending-hub';
            else if (card.closest('#product-grid, #catalog-grid, .woocommerce-content-inner')) sectionId = 'catalog-grid';
            else if (card.closest('.realted-porduct')) sectionId = 'product-spotlight';

            const offer = getProductOffer(prod.id, prod.category, origPrice, pageId, sectionId);

            // Clean previously injected timer strip if rule changed/disabled
            const oldStrip = card.querySelector('[data-fs-injected="1"]');
            if (oldStrip) oldStrip.remove();

            // Update price nodes if marked with data-base-price
            const priceNode = card.querySelector('.price[data-base-price], .text-xl[data-base-price], .catalog-price-current[data-base-price], .new[data-base-price]');
            const retailNode = card.querySelector('.old-price[data-base-price], .line-through[data-base-price], .catalog-price-retail[data-base-price], .old[data-base-price]');

            if (offer && origPrice > 0) {
                const stripWrap = document.createElement('div');
                stripWrap.innerHTML = buildTimerWidgetHtml(offer, 'card');
                if (stripWrap.firstElementChild) {
                    card.insertBefore(stripWrap.firstElementChild, card.firstChild);
                }
                if (priceNode) {
                    priceNode.setAttribute('data-base-price', offer.salePrice);
                    priceNode.textContent = formatMoney(offer.salePrice);
                }
                if (retailNode) {
                    retailNode.setAttribute('data-base-price', origPrice);
                    retailNode.textContent = formatMoney(origPrice);
                }
            } else if (origPrice > 0) {
                if (priceNode) {
                    priceNode.setAttribute('data-base-price', origPrice);
                    priceNode.textContent = formatMoney(origPrice);
                }
                if (retailNode) {
                    const defaultOld = Math.round(origPrice * 1.25);
                    retailNode.setAttribute('data-base-price', defaultOld);
                    retailNode.textContent = formatMoney(defaultOld);
                }
            }
        });
    }

    function enhanceSingleProductPage(pageId) {
        if (pageId !== 'shop-single.html') return;
        const params = new URLSearchParams(window.location.search);
        const productId = params.get('id');
        if (!productId || productId === 'p') return;

        const prod = findProductByIdOrName(productId, null);
        if (!prod) return;

        const offer = getProductOffer(prod.id, prod.category, prod.price, pageId, 'product-spotlight');
        const oldBanner = document.getElementById('ss-flashsale-banner');
        if (oldBanner) oldBanner.remove();

        const priceEl = document.getElementById('product-price-current');
        const oldEl = document.getElementById('product-price-old');
        const specPrice = document.getElementById('spec-price');

        if (offer && priceEl && (Number(prod.price) || 0) > 0) {
            const banner = document.createElement('div');
            banner.id = 'ss-flashsale-banner';
            banner.innerHTML = buildTimerWidgetHtml(offer, 'banner');
            const priceBox = priceEl.closest('.price');
            if (priceBox && priceBox.parentNode) {
                priceBox.parentNode.insertBefore(banner, priceBox);
            }
            priceEl.setAttribute('data-base-price', offer.salePrice);
            priceEl.textContent = formatMoney(offer.salePrice);
            if (oldEl) {
                oldEl.setAttribute('data-base-price', prod.price);
                oldEl.textContent = formatMoney(prod.price);
            }
            if (specPrice) {
                specPrice.setAttribute('data-base-price', offer.salePrice);
                specPrice.textContent = formatMoney(offer.salePrice);
            }
        } else if (priceEl && (Number(prod.price) || 0) > 0) {
            priceEl.setAttribute('data-base-price', prod.price);
            priceEl.textContent = formatMoney(prod.price);
            if (oldEl) {
                const defaultOld = Math.floor(prod.price * 1.25);
                oldEl.setAttribute('data-base-price', defaultOld);
                oldEl.textContent = formatMoney(defaultOld);
            }
            if (specPrice) {
                specPrice.setAttribute('data-base-price', prod.price);
                specPrice.textContent = formatMoney(prod.price);
            }
        }
    }

    function enhanceSectionHeaders(pageId) {
        document.querySelectorAll('[data-fs-section-banner]').forEach(el => el.remove());

        STOREFRONT_SECTIONS.forEach(sec => {
            const offer = getSectionOffer(sec.id, pageId);
            if (!offer) return;
            sec.selectors.forEach(sel => {
                document.querySelectorAll(sel).forEach(target => {
                    if (target.closest('#fs-admin-studio')) return;
                    if (target.querySelector('[data-fs-section-banner="' + sec.id + '"]')) return;
                    const div = document.createElement('div');
                    div.setAttribute('data-fs-section-banner', sec.id);
                    div.innerHTML = buildTimerWidgetHtml(offer, 'banner');
                    target.insertBefore(div, target.firstChild);
                });
            });
        });
    }

    function enhanceCategoryButtons(pageId) {
        const catBtns = document.querySelectorAll('#category-pills [data-cat], #catalog-pills [data-category]');
        catBtns.forEach(btn => {
            const oldTag = btn.querySelector('.kfs-cat-flash-tag');
            if (oldTag) oldTag.remove();
            const cat = btn.getAttribute('data-cat') || btn.getAttribute('data-category');
            if (!cat || cat === 'All') return;
            const offer = getCategoryOffer(cat, pageId);
            if (offer) {
                const span = document.createElement('span');
                span.className = 'kfs-cat-flash-tag';
                span.innerHTML = `<i class="fas fa-bolt"></i> -${offer.discountPct}%`;
                btn.appendChild(span);
            }
        });
    }

    function wrapAddToCartHook() {
        if (window.__kediFsCartHooked) return;
        const origAdd = window.addToCart;
        if (typeof origAdd === 'function') {
            window.__kediFsCartHooked = true;
            window.addToCart = function (id, name, price, img, qty = 1, meta = {}) {
                if (meta && (meta.quoteAccepted || meta.quoteCode)) {
                    return origAdd.call(window, id, name, price, img, qty, meta);
                }
                const effectivePrice = getEffectivePrice(id, price, getCurrentPageId());
                return origAdd.call(window, id, name, effectivePrice, img, qty, meta);
            };
        }
    }

    function applyToCurrentPage() {
        injectStyles();
        const pageId = getCurrentPageId();
        renderTopPromoBar(pageId);
        enhanceSectionHeaders(pageId);
        enhanceCategoryButtons(pageId);
        enhanceProductCards(pageId);
        enhanceSingleProductPage(pageId);
        wrapAddToCartHook();
        updateAllCountdowns();
        ensureTickerRunning();
        if (window.CurrencyManager && typeof window.CurrencyManager.applyToPage === 'function') {
            window.CurrencyManager.applyToPage();
        }
    }

    // Listen for instant cross-tab sync
    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'CONFIG_UPDATED') {
                _configCache = normalizeConfig(ev.data.config);
                window.dispatchEvent(new CustomEvent('kediFlashSaleUpdated', { detail: _configCache }));
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            _configCache = null;
            getConfig();
            window.dispatchEvent(new CustomEvent('kediFlashSaleUpdated', { detail: _configCache }));
            applyToCurrentPage();
        }
    });

    window.addEventListener('auraCurrencyChanged', applyToCurrentPage);
    window.addEventListener('kediCatalogUpdated', applyToCurrentPage);

    document.addEventListener('DOMContentLoaded', function () {
        applyToCurrentPage();
        // Re-apply shortly after deferred catalog scripts finish initial DOM renders
        setTimeout(applyToCurrentPage, 250);
    });

    window.KediFlashSale = {
        STORAGE_KEY,
        TARGET_PAGES,
        STOREFRONT_SECTIONS,
        TIMER_TEMPLATES,
        ALL_PAGE_IDS,
        getConfig,
        saveConfig,
        resetConfig: function () { return saveConfig(createDefaultConfig()); },
        getCurrentPageId,
        getProductOffer,
        getCategoryOffer,
        getSectionOffer,
        getEffectivePrice,
        formatCountdownParts,
        buildTimerWidgetHtml,
        applyToCurrentPage
    };
})(window, document);
