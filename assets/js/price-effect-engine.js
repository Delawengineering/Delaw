/**
 * DE LAW Electrical & Rewinding Engineering Services - Instant Price Effect Engine (Naira, Dollar & Pi)
 * Controls dynamic pricing, multi-currency FX rates, tri-currency overrides,
 * and visual price effects across services, offers, categories, pages, and sections.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'horllarx_price_effects_v1';
    const CHANNEL_NAME = 'horllarx_price_effects_sync';
    const STYLE_ID = 'kedi-price-effect-styles';

    const DEFAULT_USD_NGN = 1500;
    const DEFAULT_PI_GCV_USD = 314159;

    const TARGET_PAGES = [
        { id: 'price-effects.html', label: 'Price Effects Studio' },
        { id: 'flashsale.html', label: 'Urgent Dispatch Offers Hub' },
        { id: 'campaigns.html', label: 'Campaigns Hub' },
        { id: 'advertisements.html', label: '3D Ad Studio' },
        { id: 'banners.html', label: 'Banner Studio (banners.html)' },
        { id: 'index.html', label: 'Main Engineering Hub (index.html)' },
        { id: 'home-2.html', label: 'Service Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Projects Matrix (home-3.html)' },
        { id: 'home-4.html', label: 'Workshop Grid (home-4.html)' },
        { id: 'home-5.html', label: 'Solar & Power Stage (home-5.html)' },
        { id: 'sales-funnel.html', label: 'Engineering Service Funnels (sales-funnel.html)' },
        { id: 'shop.html', label: 'Services Catalog (shop.html)' },
        { id: 'shop-single.html', label: 'Service Detail (shop-single.html)' },
        { id: 'shop-left-sidebar.html', label: 'Sidebar Catalog (shop-left-sidebar.html)' },
        { id: 'cart.html', label: 'Service Queue (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Dispatch (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' },
        { id: 'admin-orders.html', label: 'Admin Service Orders (admin-orders.html)' },
        { id: 'account.html', label: 'Client Account (account.html)' },
        { id: 'partner-with-horlars-fashion-home.html', label: 'Partner With DE LAW' },
        { id: 'refer-and-earn.html', label: 'Refer & Earn Program' },
        { id: 'Ai-Ask.html', label: 'AI Engineering Assistant (Ai-Ask.html)' },
        { id: 'about.html', label: 'About DE LAW (about.html)' },
        { id: 'contact.html', label: 'Contact Workshop (contact.html)' }
    ];

    const STOREFRONT_SECTIONS = [
        {
            id: 'hero-deals',
            name: 'Hero & Top Service Bar',
            desc: 'Top-of-page promotional pricing and hero spotlight cards.',
            selectors: ['.clinical-hero', '.promo-banner-area']
        },
        {
            id: 'featured-protocols',
            name: 'Featured Engineering Services',
            desc: 'Featured engineering service grids on Home and Showcase views.',
            selectors: ['.clinical-promo-suite', '#featured-protocols-section']
        },
        {
            id: 'trending-hub',
            name: 'Solar, Pumps & Appliance Hub',
            desc: 'Solar inverter installations, water pumps, and appliance packages.',
            selectors: ['.treatment-protocols-area', '.promo-offers', '#trending-hub-section']
        },
        {
            id: 'catalog-grid',
            name: 'Catalog Service Grids',
            desc: 'Shop, Offer Hub, and Workshop product grids.',
            selectors: ['#product-grid', '#catalog-grid', '.woocommerce-content-inner', '#fs-products-grid']
        },
        {
            id: 'product-spotlight',
            name: 'Single Service Spotlight & Related',
            desc: 'Single service price block and related packages.',
            selectors: ['#single-product-view', '.realted-porduct']
        },
        {
            id: 'medical-devices',
            name: '3-Phase Motors & Solar Systems',
            desc: 'Industrial rewinding and commercial solar/inverter pricing.',
            selectors: ['#medical-devices-section']
        }
    ];

    const EFFECT_STYLES = [
        { id: 'emerald-live', name: 'Solar Clean Energy Live' },
        { id: 'amber-vip', name: 'Safety Amber Engineering Rate' },
        { id: 'crimson-drop', name: 'Urgent Service Price Drop' },
        { id: 'navy-fx', name: 'Multi-Currency FX Tag' },
        { id: 'clean-tag', name: 'Minimal Engineering Pill' }
    ];

    const ALL_PAGE_IDS = TARGET_PAGES.map(p => p.id);

    function createDefaultConfig() {
        return {
            version: 1,
            updatedAt: Date.now(),
            currencySettings: {
                usdNgnRate: DEFAULT_USD_NGN,
                piMode: 'gcv', // 'gcv' | 'custom_usd' | 'custom_ngn'
                piGcvUsd: DEFAULT_PI_GCV_USD,
                piCustomNgn: DEFAULT_PI_GCV_USD * DEFAULT_USD_NGN,
                piDecimals: 8,
                usdDecimals: 2,
                roundingRule: 'exact', // 'exact' | 'nearest_100' | 'nearest_500' | '990_ending'
                showTriCurrencyBadge: true,
                applyRatesToPages: [...ALL_PAGE_IDS]
            },
            global: {
                enabled: false,
                mode: 'percent', // 'percent' | 'tri_currency'
                percentAdj: 0,
                priceNgn: 0,
                priceUsd: 0,
                pricePi: 0,
                flashInteraction: 'apply_on_flash', // 'apply_before_flash' | 'apply_on_flash' | 'override_flash'
                style: 'emerald-live',
                label: 'GLOBAL PRICE EFFECT',
                pages: [...ALL_PAGE_IDS]
            },
            flashsaleTarget: {
                enabled: false,
                mode: 'percent',
                percentAdj: -10,
                priceNgn: 0,
                priceUsd: 0,
                pricePi: 0,
                style: 'crimson-drop',
                label: 'FLASH PRICE BOOST',
                pages: [...ALL_PAGE_IDS]
            },
            pageRules: {},
            sections: {},
            categories: {},
            products: {}
        };
    }

    function normalizeConfig(raw) {
        const def = createDefaultConfig();
        if (!raw || typeof raw !== 'object') return def;
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || Date.now(),
            currencySettings: Object.assign({}, def.currencySettings, raw.currencySettings || {}),
            global: Object.assign({}, def.global, raw.global || {}),
            flashsaleTarget: Object.assign({}, def.flashsaleTarget, raw.flashsaleTarget || {}),
            pageRules: Object.assign({}, raw.pageRules || {}),
            sections: Object.assign({}, raw.sections || {}),
            categories: Object.assign({}, raw.categories || {}),
            products: Object.assign({}, raw.products || {})
        };
    }

    let _cfg = null;
    let _channel = null;
    let _applying = false;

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
                _channel.postMessage({ type: 'PRICE_EFFECTS_UPDATED', config: normalized });
            } catch (_) {}
        }
        syncCurrencyManagerRates();
        window.dispatchEvent(new CustomEvent('kediPriceEffectsUpdated', { detail: normalized }));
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

    function getRates(cfg = getConfig(), pageId = getCurrentPageId()) {
        const cs = cfg.currencySettings || {};
        const ratePages = Array.isArray(cs.applyRatesToPages) ? cs.applyRatesToPages : ALL_PAGE_IDS;
        const activeOnPage = ratePages.includes(pageId);
        const usdNgn = activeOnPage ? Math.max(1, Number(cs.usdNgnRate) || DEFAULT_USD_NGN) : DEFAULT_USD_NGN;

        let piUsd = DEFAULT_PI_GCV_USD;
        let piNgn = piUsd * usdNgn;

        if (activeOnPage) {
            if (cs.piMode === 'custom_ngn' && Number(cs.piCustomNgn) > 0) {
                piNgn = Number(cs.piCustomNgn);
                piUsd = piNgn / usdNgn;
            } else {
                piUsd = Math.max(0.01, Number(cs.piGcvUsd) || DEFAULT_PI_GCV_USD);
                piNgn = piUsd * usdNgn;
            }
        }

        return {
            usdNgn,
            piUsd,
            piNgn,
            piDecimals: Math.max(2, Math.min(10, parseInt(cs.piDecimals, 10) || 8)),
            usdDecimals: Math.max(0, Math.min(4, parseInt(cs.usdDecimals, 10) || 2)),
            roundingRule: activeOnPage ? (cs.roundingRule || 'exact') : 'exact'
        };
    }

    function applyRounding(ngnVal, rule) {
        const n = Math.max(0, Number(ngnVal) || 0);
        if (rule === 'nearest_100') return Math.max(100, Math.round(n / 100) * 100);
        if (rule === 'nearest_500') return Math.max(500, Math.round(n / 500) * 500);
        if (rule === '990_ending') {
            if (n < 1000) return Math.round(n);
            return Math.max(990, Math.floor(n / 1000) * 1000 + 990);
        }
        return Math.round(n);
    }

    function computeTriCurrency(ngnAmount, customUsd, customPi, cfg = getConfig(), pageId = getCurrentPageId()) {
        const rates = getRates(cfg, pageId);
        const ngn = Math.max(0, Number(ngnAmount) || 0);
        const usd = (Number(customUsd) > 0) ? Number(customUsd) : (ngn / rates.usdNgn);
        const pi = (Number(customPi) > 0) ? Number(customPi) : (ngn / rates.piNgn);
        return { ngn, usd, pi, rates };
    }

    function formatCurrencyValue(currency, val, rates = getRates()) {
        const num = Number(val) || 0;
        if (currency === 'PI') return '\u03C0' + num.toFixed(rates.piDecimals);
        if (currency === 'USD') {
            return '$' + num.toLocaleString(undefined, {
                minimumFractionDigits: rates.usdDecimals,
                maximumFractionDigits: rates.usdDecimals
            });
        }
        return '\u20A6' + Math.round(num).toLocaleString();
    }

    function syncCurrencyManagerRates() {
        const cm = window.CurrencyManager;
        if (!cm) return;
        const rates = getRates();
        cm.rates.NGN = 1;
        cm.rates.USD = 1 / rates.usdNgn;
        cm.rates.PI = 1 / rates.piNgn;
        cm.disclosures.USD = `Settlement in US Dollars ($) | Live Rate: $1 = \u20A6${rates.usdNgn.toLocaleString()}.`;
        cm.disclosures.PI = `Settlement in Pi (\u03C0) | Rate: 1\u03C0 = $${rates.piUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })} ($1 = \u20A6${rates.usdNgn.toLocaleString()}) | 1\u03C0 = \u20A6${Math.round(rates.piNgn).toLocaleString()}`;

        if (!cm.__kpePatched) {
            cm.__kpePatched = true;
            const origApply = cm.applyToPage.bind(cm);
            cm.applyToPage = function () {
                origApply();
                // Re-apply explicit USD / PI overrides on elements bearing data-kpe-usd or data-kpe-pi
                const cur = cm.current || 'NGN';
                const r = getRates();
                document.querySelectorAll('[data-base-price]').forEach(el => {
                    if (cur === 'USD' && el.hasAttribute('data-kpe-usd')) {
                        const u = parseFloat(el.getAttribute('data-kpe-usd'));
                        if (!isNaN(u) && u > 0) el.textContent = formatCurrencyValue('USD', u, r);
                    } else if (cur === 'PI' && el.hasAttribute('data-kpe-pi')) {
                        const p = parseFloat(el.getAttribute('data-kpe-pi'));
                        if (!isNaN(p) && p > 0) el.textContent = formatCurrencyValue('PI', p, r);
                    } else if (cur === 'PI') {
                        const base = parseFloat(el.getAttribute('data-base-price')) || 0;
                        el.textContent = formatCurrencyValue('PI', base / r.piNgn, r);
                    }
                });
            };
        }
    }

    function ruleAppliesToPage(rule, pageId, cfg) {
        if (!rule || rule.enabled !== true) return false;
        const pages = Array.isArray(rule.pages) && rule.pages.length
            ? rule.pages
            : (cfg.global.pages || ALL_PAGE_IDS);
        return pages.includes(pageId);
    }

    function getFullCatalog() {
        if (typeof window.getKediFullCatalog === 'function') return window.getKediFullCatalog();
        const curr = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const upc = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...curr, ...upc];
    }

    function findProduct(id, name) {
        const list = getFullCatalog();
        if (id) {
            const byId = list.find(p => p.id === id);
            if (byId) return byId;
        }
        if (name) {
            const q = String(name).trim().toLowerCase();
            return list.find(p => p.name.toLowerCase() === q) ||
                   list.find(p => q.includes(p.name.toLowerCase())) ||
                   null;
        }
        return null;
    }

    function applyRuleToBase(rule, baseNgn, rates) {
        const orig = Number(baseNgn) || 0;
        let ngn = orig;
        let customUsd = 0;
        let customPi = 0;

        if (rule.mode === 'fixed_ngn' && Number(rule.priceNgn) > 0) {
            ngn = Number(rule.priceNgn);
        } else if (rule.mode === 'fixed_usd' && Number(rule.priceUsd) > 0) {
            customUsd = Number(rule.priceUsd);
            ngn = customUsd * rates.usdNgn;
        } else if (rule.mode === 'fixed_pi' && Number(rule.pricePi) > 0) {
            customPi = Number(rule.pricePi);
            ngn = customPi * rates.piNgn;
        } else if (rule.mode === 'tri_currency') {
            if (Number(rule.priceNgn) > 0) ngn = Number(rule.priceNgn);
            if (Number(rule.priceUsd) > 0) customUsd = Number(rule.priceUsd);
            if (Number(rule.pricePi) > 0) customPi = Number(rule.pricePi);
        } else {
            const pct = Number(rule.percentAdj) || 0;
            ngn = orig * (1 + pct / 100);
        }

        ngn = applyRounding(ngn, rates.roundingRule);
        const tri = computeTriCurrency(ngn, customUsd, customPi);
        return {
            ngn: tri.ngn,
            usd: tri.usd,
            pi: tri.pi,
            hasExplicitUsd: customUsd > 0,
            hasExplicitPi: customPi > 0
        };
    }

    /**
     * Resolve effective Price Effect for a product considering:
     * Product > Category > Section > Page > FlashSaleTarget > Global
     * + coordinates cleanly with KediFlashSale!
     */
    function resolveProductPricing(productId, categoryName, fallbackNgn, pageId = getCurrentPageId(), sectionId = null) {
        const cfg = getConfig();
        const rates = getRates(cfg, pageId);
        const prod = findProduct(productId, null);
        const catalogNgn = Number(fallbackNgn) || (prod ? Number(prod.price) : 0);
        const resolvedCat = categoryName || (prod ? prod.category : '');

        // Check active Flash Sale offer if FlashSale engine exists
        const fsOffer = (window.KediFlashSale && typeof window.KediFlashSale.getProductOffer === 'function')
            ? window.KediFlashSale.getProductOffer(productId, resolvedCat, catalogNgn, pageId, sectionId)
            : null;

        let chosenRule = null;
        let source = null;

        const prodRule = productId ? cfg.products[productId] : null;
        const catRule = resolvedCat ? cfg.categories[resolvedCat] : null;
        const secRule = sectionId ? cfg.sections[sectionId] : (resolvedCat === 'Solar & Inverter Systems' ? cfg.sections['medical-devices'] : null);
        const pageRule = cfg.pageRules[pageId];
        const fsTargetRule = fsOffer ? cfg.flashsaleTarget : null;

        if (prodRule && ruleAppliesToPage(prodRule, pageId, cfg)) {
            chosenRule = prodRule;
            source = 'product';
        } else if (catRule && ruleAppliesToPage(catRule, pageId, cfg)) {
            chosenRule = catRule;
            source = 'category';
        } else if (secRule && ruleAppliesToPage(secRule, pageId, cfg)) {
            chosenRule = secRule;
            source = 'section';
        } else if (pageRule && ruleAppliesToPage(pageRule, pageId, cfg)) {
            chosenRule = pageRule;
            source = 'page';
        } else if (fsTargetRule && ruleAppliesToPage(fsTargetRule, pageId, cfg)) {
            chosenRule = fsTargetRule;
            source = 'flashsale';
        } else if (cfg.global && ruleAppliesToPage(cfg.global, pageId, cfg)) {
            chosenRule = cfg.global;
            source = 'global';
        }

        const baseAfterFs = fsOffer ? fsOffer.salePrice : catalogNgn;
        if (!chosenRule) {
            const tri = computeTriCurrency(applyRounding(baseAfterFs, rates.roundingRule), 0, 0, cfg, pageId);
            return {
                active: false,
                source: fsOffer ? 'flashsale-only' : 'catalog',
                originalNgn: catalogNgn,
                effectiveNgn: tri.ngn,
                effectiveUsd: tri.usd,
                effectivePi: tri.pi,
                hasExplicitUsd: false,
                hasExplicitPi: false,
                fsOffer,
                rule: null,
                rates
            };
        }

        const interaction = chosenRule.flashInteraction || cfg.global.flashInteraction || 'apply_on_flash';
        let finalCalc;

        if (fsOffer) {
            if (interaction === 'override_flash') {
                finalCalc = applyRuleToBase(chosenRule, catalogNgn, rates);
            } else if (interaction === 'apply_before_flash') {
                const adjustedBase = applyRuleToBase(chosenRule, catalogNgn, rates);
                const afterFlashNgn = applyRounding(adjustedBase.ngn * (1 - fsOffer.discountPct / 100), rates.roundingRule);
                const tri = computeTriCurrency(afterFlashNgn, 0, 0, cfg, pageId);
                finalCalc = { ngn: tri.ngn, usd: tri.usd, pi: tri.pi, hasExplicitUsd: false, hasExplicitPi: false };
            } else {
                // apply_on_flash
                finalCalc = applyRuleToBase(chosenRule, fsOffer.salePrice, rates);
            }
        } else {
            finalCalc = applyRuleToBase(chosenRule, catalogNgn, rates);
        }

        const deltaPct = catalogNgn > 0 ? Math.round(((finalCalc.ngn - catalogNgn) / catalogNgn) * 100) : 0;

        return {
            active: true,
            source,
            rule: chosenRule,
            style: chosenRule.style || cfg.global.style || 'emerald-live',
            label: chosenRule.label || 'PRICE EFFECT',
            originalNgn: catalogNgn,
            effectiveNgn: finalCalc.ngn,
            effectiveUsd: finalCalc.usd,
            effectivePi: finalCalc.pi,
            hasExplicitUsd: finalCalc.hasExplicitUsd,
            hasExplicitPi: finalCalc.hasExplicitPi,
            deltaPct,
            fsOffer,
            rates
        };
    }

    function getEffectivePrice(productId, categoryName, fallbackNgn, pageId = getCurrentPageId(), sectionId = null) {
        return resolveProductPricing(productId, categoryName, fallbackNgn, pageId, sectionId).effectiveNgn;
    }

    function buildTriCurrencyLine(pricing) {
        const r = pricing.rates || getRates();
        return `
            <div class="kpe-tri-line" data-kpe-injected="1">
                <span>${formatCurrencyValue('NGN', pricing.effectiveNgn, r)}</span>
                <span class="kpe-sep">&bull;</span>
                <span>${formatCurrencyValue('USD', pricing.effectiveUsd, r)}</span>
                <span class="kpe-sep">&bull;</span>
                <span>${formatCurrencyValue('PI', pricing.effectivePi, r)}</span>
            </div>
        `;
    }

    function buildEffectBadge(pricing) {
        if (!pricing || !pricing.active) return '';
        const st = pricing.style || 'emerald-live';
        const sign = pricing.deltaPct > 0 ? '+' : '';
        const deltaStr = pricing.deltaPct !== 0 ? ` (${sign}${pricing.deltaPct}%)` : '';
        return `
            <div class="kpe-badge kpe-style-${escapeHtml(st)}" data-kpe-injected="1">
                <span class="kpe-badge-left"><i class="fas fa-sliders-h"></i> ${escapeHtml(pricing.label)}${escapeHtml(deltaStr)}</span>
                <span class="kpe-badge-cur">\u20A6 | $ | \u03C0</span>
            </div>
        `;
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .kpe-badge {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 5px 10px;
                border-radius: 10px;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.04em;
                margin-bottom: 8px;
                text-transform: uppercase;
            }
            .kpe-style-emerald-live { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
            .kpe-style-amber-vip { background: linear-gradient(135deg,#4d231c,#b45309); color: #fef3c7; }
            .kpe-style-crimson-drop { background: linear-gradient(135deg,#991b1b,#e11d48); color: #ffffff; }
            .kpe-style-navy-fx { background: #0f172a; color: #7dd3fc; border: 1px solid rgba(56,189,248,0.35); }
            .kpe-style-clean-tag { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
            .kpe-badge-cur { opacity: 0.8; font-size: 9px; white-space: nowrap; }

            .kpe-tri-line {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 5px;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 10px;
                font-weight: 800;
                color: #475569;
                background: #f8fafc;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
                padding: 4px 8px;
                margin-top: 6px;
                font-variant-numeric: tabular-nums;
            }
            .kpe-tri-line .kpe-sep { color: #cbd5e1; }

            .kpe-page-ribbon {
                background: linear-gradient(90deg, #0f172a 0%, #065f46 100%);
                color: #ecfdf5;
                font-family: 'Inter', system-ui, sans-serif;
                font-size: 11px;
                font-weight: 800;
                padding: 7px 16px;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 12px;
                flex-wrap: wrap;
                border-bottom: 1px solid rgba(16,185,129,0.3);
            }
            .kpe-page-ribbon a {
                background: #10b981;
                color: #022c22 !important;
                padding: 3px 10px;
                border-radius: 9999px;
                font-size: 10px;
                font-weight: 900;
                text-transform: uppercase;
                text-decoration: none;
            }
        `;
        document.head.appendChild(style);
    }

    function renderRateRibbon(pageId) {
        const existing = document.getElementById('kpe-global-ribbon');
        const cfg = getConfig();
        const cs = cfg.currencySettings || {};
        const ratePages = Array.isArray(cs.applyRatesToPages) ? cs.applyRatesToPages : ALL_PAGE_IDS;

        if (pageId === 'price-effects.html' || !ratePages.includes(pageId)) {
            if (existing) existing.remove();
            return;
        }

        const rates = getRates(cfg, pageId);
        const hasAnyEffect = cfg.global.enabled ||
            cfg.flashsaleTarget.enabled ||
            !!cfg.pageRules[pageId]?.enabled ||
            Object.values(cfg.categories).some(r => r && r.enabled) ||
            Object.values(cfg.sections).some(r => r && r.enabled) ||
            Object.values(cfg.products).some(r => r && r.enabled);

        const isCustomRate = rates.usdNgn !== DEFAULT_USD_NGN || rates.piUsd !== DEFAULT_PI_GCV_USD || cs.roundingRule !== 'exact';
        if (!hasAnyEffect && !isCustomRate) {
            if (existing) existing.remove();
            return;
        }

        const bar = existing || document.createElement('div');
        bar.id = 'kpe-global-ribbon';
        bar.className = 'kpe-page-ribbon';
        bar.innerHTML = `
            <span><i class="fas fa-coins text-amber-300"></i> Live FX: $1 = \u20A6${rates.usdNgn.toLocaleString()} &bull; 1\u03C0 = $${rates.piUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })} (\u20A6${Math.round(rates.piNgn).toLocaleString()})</span>
            <a href="price-effects.html">Price Effect Studio &rarr;</a>
        `;
        if (!existing) {
            const fsBar = document.getElementById('kfs-global-top-bar');
            if (fsBar && fsBar.parentNode) {
                fsBar.parentNode.insertBefore(bar, fsBar.nextSibling);
            } else {
                document.body.insertBefore(bar, document.body.firstChild);
            }
        }
    }

    function extractProductFromCard(card) {
        const explicitId = card.getAttribute('data-product-id') || card.getAttribute('data-nav-id') || card.getAttribute('data-rel-nav');
        if (explicitId) return findProduct(explicitId, null);

        const btn = card.querySelector('[onclick*="addToCart("]');
        if (btn) {
            const m = btn.getAttribute('onclick').match(/addToCart\(\s*['"]([^'"]+)['"]/);
            if (m && m[1]) {
                const found = findProduct(m[1], null);
                if (found) return found;
            }
        }
        const link = card.querySelector('a[href*="shop-single.html?id="]');
        if (link) {
            const m = link.getAttribute('href').match(/[?&]id=([^&'"]+)/);
            if (m && m[1]) {
                const found = findProduct(m[1], null);
                if (found) return found;
            }
        }
        const titleEl = card.querySelector('h2, h3, h4, .product__title, .title');
        return titleEl ? findProduct(null, titleEl.textContent) : null;
    }

    function enhanceProductCards(pageId) {
        const cfg = getConfig();
        const showTri = cfg.currencySettings?.showTriCurrencyBadge !== false;
        const cards = document.querySelectorAll(
            '.product-card, .clinical-product-card, .catalog-card, li.product, .tab-product__item, .rd-product__item'
        );

        cards.forEach(card => {
            if (card.closest('#kpe-admin-studio, #fs-admin-studio')) return;
            const prod = extractProductFromCard(card);
            if (!prod) return;

            card.querySelectorAll('[data-kpe-injected="1"]').forEach(el => el.remove());

            let sectionId = null;
            if (card.closest('.clinical-promo-suite')) sectionId = 'featured-protocols';
            else if (card.closest('.treatment-protocols-area, .promo-offers')) sectionId = 'trending-hub';
            else if (card.closest('#product-grid, #catalog-grid, .woocommerce-content-inner')) sectionId = 'catalog-grid';
            else if (card.closest('.realted-porduct')) sectionId = 'product-spotlight';

            const pricing = resolveProductPricing(prod.id, prod.category, prod.price, pageId, sectionId);
            const priceNode = card.querySelector('.price[data-base-price], .text-xl[data-base-price], .catalog-price-current[data-base-price], .new[data-base-price]');
            const retailNode = card.querySelector('.old-price[data-base-price], .line-through[data-base-price], .catalog-price-retail[data-base-price], .old[data-base-price]');

            if (priceNode && (Number(pricing.effectiveNgn) || 0) > 0) {
                priceNode.setAttribute('data-base-price', String(pricing.effectiveNgn));
                if (pricing.hasExplicitUsd) priceNode.setAttribute('data-kpe-usd', String(pricing.effectiveUsd));
                else priceNode.removeAttribute('data-kpe-usd');
                if (pricing.hasExplicitPi) priceNode.setAttribute('data-kpe-pi', String(pricing.effectivePi));
                else priceNode.removeAttribute('data-kpe-pi');

                const cur = window.CurrencyManager ? window.CurrencyManager.current : 'NGN';
                const val = cur === 'USD' ? pricing.effectiveUsd : (cur === 'PI' ? pricing.effectivePi : pricing.effectiveNgn);
                priceNode.textContent = formatCurrencyValue(cur, val, pricing.rates);

                if (showTri) {
                    const wrap = document.createElement('div');
                    wrap.innerHTML = buildTriCurrencyLine(pricing);
                    const priceRow = priceNode.closest('.flex, .price-row, .catalog-footer, .product__price') || priceNode.parentNode;
                    if (priceRow && priceRow.parentNode && wrap.firstElementChild) {
                        priceRow.parentNode.insertBefore(wrap.firstElementChild, priceRow.nextSibling);
                    }
                }
            }

            if (retailNode && (Number(prod.price) || 0) > 0) {
                const origCompare = pricing.active || pricing.fsOffer ? pricing.originalNgn : Math.round(prod.price * 1.25);
                retailNode.setAttribute('data-base-price', String(origCompare));
                retailNode.removeAttribute('data-kpe-usd');
                retailNode.removeAttribute('data-kpe-pi');
            }

            if (pricing.active && (Number(pricing.effectiveNgn) || 0) > 0) {
                const badgeWrap = document.createElement('div');
                badgeWrap.innerHTML = buildEffectBadge(pricing);
                if (badgeWrap.firstElementChild) {
                    card.insertBefore(badgeWrap.firstElementChild, card.firstChild);
                }
            }
        });
    }

    function enhanceSingleProductPage(pageId) {
        if (pageId !== 'shop-single.html') return;
        const params = new URLSearchParams(window.location.search);
        const productId = params.get('id');
        if (!productId || productId === 'p') return;
        const prod = findProduct(productId, null);
        if (!prod) return;

        document.querySelectorAll('#ss-kpe-badge, #ss-kpe-tri').forEach(el => el.remove());

        const pricing = resolveProductPricing(prod.id, prod.category, prod.price, pageId, 'product-spotlight');
        const priceEl = document.getElementById('product-price-current');
        const oldEl = document.getElementById('product-price-old');
        const specPrice = document.getElementById('spec-price');
        if (!priceEl || (Number(pricing.effectiveNgn) || 0) <= 0) return;

        priceEl.setAttribute('data-base-price', String(pricing.effectiveNgn));
        if (pricing.hasExplicitUsd) priceEl.setAttribute('data-kpe-usd', String(pricing.effectiveUsd));
        else priceEl.removeAttribute('data-kpe-usd');
        if (pricing.hasExplicitPi) priceEl.setAttribute('data-kpe-pi', String(pricing.effectivePi));
        else priceEl.removeAttribute('data-kpe-pi');

        const cur = window.CurrencyManager ? window.CurrencyManager.current : 'NGN';
        const val = cur === 'USD' ? pricing.effectiveUsd : (cur === 'PI' ? pricing.effectivePi : pricing.effectiveNgn);
        priceEl.textContent = formatCurrencyValue(cur, val, pricing.rates);

        if (oldEl) {
            const ref = pricing.active || pricing.fsOffer ? prod.price : Math.floor(prod.price * 1.25);
            oldEl.setAttribute('data-base-price', String(ref));
        }
        if (specPrice) {
            specPrice.setAttribute('data-base-price', String(pricing.effectiveNgn));
        }

        const priceBox = priceEl.closest('.price');
        if (priceBox && priceBox.parentNode) {
            if (pricing.active) {
                const bw = document.createElement('div');
                bw.id = 'ss-kpe-badge';
                bw.innerHTML = buildEffectBadge(pricing);
                priceBox.parentNode.insertBefore(bw, priceBox);
            }
            if (getConfig().currencySettings?.showTriCurrencyBadge !== false) {
                const tw = document.createElement('div');
                tw.id = 'ss-kpe-tri';
                tw.innerHTML = buildTriCurrencyLine(pricing);
                priceBox.parentNode.insertBefore(tw, priceBox.nextSibling);
            }
        }
    }

    function hookFlashSaleEffectivePrice() {
        if (!window.KediFlashSale || window.KediFlashSale.__kpeHooked) return;
        window.KediFlashSale.__kpeHooked = true;
        const origGetEffective = window.KediFlashSale.getEffectivePrice;
        window.KediFlashSale.getEffectivePrice = function (productId, fallbackPrice, pageId) {
            const fsPrice = origGetEffective(productId, fallbackPrice, pageId);
            const prod = findProduct(productId, null);
            return getEffectivePrice(productId, prod ? prod.category : '', Number(fallbackPrice) || fsPrice, pageId || getCurrentPageId());
        };
    }

    function hookAddToCart() {
        if (window.__kpeCartHooked) return;
        const origAdd = window.addToCart;
        if (typeof origAdd === 'function') {
            window.__kpeCartHooked = true;
            window.addToCart = function (id, name, price, img, qty = 1, meta = {}) {
                if (meta && (meta.quoteAccepted || meta.quoteCode)) {
                    return origAdd.call(window, id, name, price, img, qty, meta);
                }
                const prod = findProduct(id, name);
                const pricing = resolveProductPricing(id, prod ? prod.category : '', price, getCurrentPageId());
                return origAdd.call(window, id, name, pricing.effectiveNgn, img, qty, meta);
            };
        }
    }

    function applyToCurrentPage() {
        if (_applying) return;
        _applying = true;
        try {
            injectStyles();
            syncCurrencyManagerRates();
            hookFlashSaleEffectivePrice();
            hookAddToCart();

            const pageId = getCurrentPageId();
            renderRateRibbon(pageId);
            enhanceProductCards(pageId);
            enhanceSingleProductPage(pageId);

            if (window.CurrencyManager && typeof window.CurrencyManager.applyToPage === 'function') {
                window.CurrencyManager.applyToPage();
            }
        } finally {
            _applying = false;
        }
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'PRICE_EFFECTS_UPDATED') {
                _cfg = normalizeConfig(ev.data.config);
                window.dispatchEvent(new CustomEvent('kediPriceEffectsUpdated', { detail: _cfg }));
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            _cfg = null;
            getConfig();
            window.dispatchEvent(new CustomEvent('kediPriceEffectsUpdated', { detail: _cfg }));
            applyToCurrentPage();
        }
    });

    window.addEventListener('kediFlashSaleUpdated', function () {
        setTimeout(applyToCurrentPage, 30);
    });
    window.addEventListener('kediCatalogUpdated', applyToCurrentPage);

    document.addEventListener('DOMContentLoaded', function () {
        applyToCurrentPage();
        setTimeout(applyToCurrentPage, 320);
    });

    window.KediPriceEffects = {
        STORAGE_KEY,
        TARGET_PAGES,
        STOREFRONT_SECTIONS,
        EFFECT_STYLES,
        ALL_PAGE_IDS,
        DEFAULT_USD_NGN,
        DEFAULT_PI_GCV_USD,
        getConfig,
        saveConfig,
        resetConfig: function () { return saveConfig(createDefaultConfig()); },
        getCurrentPageId,
        getRates,
        computeTriCurrency,
        formatCurrencyValue,
        resolveProductPricing,
        getEffectivePrice,
        buildEffectBadge,
        buildTriCurrencyLine,
        applyToCurrentPage
    };
})(window, document);
