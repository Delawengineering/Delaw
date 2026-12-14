/**
 * DE LAW Electrical & Rewinding Engineering Services — Centralized Advertising Loader & Runtime Engine
 * File: /assets/js/advertising-engine.js
 *
 * Responsibilities:
 * - Reads baseline JSON configs from /data/advertising/*.json and merges published localStorage overrides.
 * - Detects current page, eligible sections, device viewport (desktop/tablet/mobile), and cookie consent.
 * - Injects exact provider HEAD, BODY-start, BODY-end, and section-targeted ad codes without modifying scripts.
 * - Prevents duplicate script loading and duplicate ad placement rendering.
 * - Separates web advertising networks from mobile-app SDKs (e.g., Google AdMob is never loaded as a web banner).
 * - Supports async/lazy loading, graceful fallback/collapse on failed scripts, and ad-blocker detection.
 */
(function (window, document) {
    'use strict';

    const PUBLISHED_KEY = 'hfh_advertising_published_v1';
    const DRAFT_KEY = 'hfh_advertising_draft_v1';
    const HISTORY_KEY = 'hfh_advertising_history_v1';
    const AUDIT_KEY = 'hfh_advertising_audit_v1';
    const CONSENT_KEY = 'delaw_cookie_consent_v1';
    const LEGACY_CONSENT_KEY = 'horllarx_cookie_consent_v1';
    const CHANNEL_NAME = 'hfh_advertising_sync';

    const loadedScriptSignatures = new Set();
    const renderedPlacementIds = new Set();
    let initialized = false;
    let activeConfig = null;

    function getBasePrefix() {
        const path = window.location.pathname || '';
        return path.includes('/admin/') ? '../' : '';
    }

    function getCurrentPageFilename() {
        let raw = decodeURIComponent(window.location.pathname || '');
        if (!raw || raw.endsWith('/')) return 'index.html';
        const parts = raw.split('/').filter(Boolean);
        if (!parts.length) return 'index.html';
        if (parts.length >= 2 && parts[parts.length - 2] === 'admin') {
            return 'admin/' + parts[parts.length - 1];
        }
        return parts[parts.length - 1];
    }

    function getDeviceType() {
        const w = window.innerWidth || document.documentElement.clientWidth || 1200;
        if (w < 768) return 'mobile';
        if (w < 1024) return 'tablet';
        return 'desktop';
    }

    function hasMarketingConsent(consentCfg) {
        if (!consentCfg || !consentCfg.requireCookieConsentForPersonalizedAds) return true;
        try {
            if (window.KediCookieConsent && typeof window.KediCookieConsent.getPreferences === 'function') {
                const prefs = window.KediCookieConsent.getPreferences();
                if (!prefs) return Boolean(consentCfg.allowNonPersonalizedFallback);
                return Boolean(prefs.marketing);
            }
            const raw = localStorage.getItem(CONSENT_KEY) || localStorage.getItem(LEGACY_CONSENT_KEY);
            if (!raw) return Boolean(consentCfg.allowNonPersonalizedFallback);
            const parsed = JSON.parse(raw);
            return Boolean(parsed && parsed.marketing);
        } catch (_) {
            return Boolean(consentCfg.allowNonPersonalizedFallback);
        }
    }

    async function fetchJsonSafe(relPath, fallback) {
        try {
            const res = await fetch(getBasePrefix() + relPath, { cache: 'no-store' });
            if (!res.ok) return fallback;
            return await res.json();
        } catch (_) {
            return fallback;
        }
    }

    async function loadBaselineConfig() {
        const [
            settings,
            networksWrap,
            unitsWrap,
            placementsWrap,
            pagesWrap,
            sectionsWrap,
            exclusions,
            consent
        ] = await Promise.all([
            fetchJsonSafe('data/advertising/advertising-settings.json', {
                globalEnabled: false,
                showOnAllEligiblePages: false,
                devices: { desktop: true, tablet: true, mobile: true },
                loadingStrategy: 'lazy',
                maxPlacementsPerPage: 4,
                frequencyCapMinutes: 0,
                autoRefreshPermitted: false,
                adBlockerDetection: false,
                customContainerClass: 'hfh-ad-slot',
                customContainerPrefix: 'hfh-ad-'
            }),
            fetchJsonSafe('data/advertising/advertising-networks.json', { networks: [] }),
            fetchJsonSafe('data/advertising/advertising-units.json', { units: [] }),
            fetchJsonSafe('data/advertising/advertising-placements.json', {
                placements: [],
                codeIntegration: { head: '', bodyStart: '', bodyEnd: '', sectionOverrides: {}, containerOverrides: {} }
            }),
            fetchJsonSafe('data/advertising/advertising-pages.json', { pages: [] }),
            fetchJsonSafe('data/advertising/advertising-sections.json', { sections: [] }),
            fetchJsonSafe('data/advertising/advertising-exclusions.json', {
                excludedPages: ['auth.html', 'cart.html', 'checkout.html', 'account.html', 'admin-orders.html', 'admin-products.html', 'admin-reviews.html', 'price-effects.html', '404.html', 'admin/advertising.html'],
                excludedSections: ['header', 'footer']
            }),
            fetchJsonSafe('data/advertising/advertising-consent.json', {
                requireCookieConsentForPersonalizedAds: true,
                allowNonPersonalizedFallback: true,
                betterAdsStandardsEnforced: true
            })
        ]);

        return {
            settings,
            networks: Array.isArray(networksWrap.networks) ? networksWrap.networks : [],
            units: Array.isArray(unitsWrap.units) ? unitsWrap.units : [],
            placements: Array.isArray(placementsWrap.placements) ? placementsWrap.placements : [],
            codeIntegration: placementsWrap.codeIntegration || { head: '', bodyStart: '', bodyEnd: '', sectionOverrides: {}, containerOverrides: {} },
            pages: Array.isArray(pagesWrap.pages) ? pagesWrap.pages : [],
            sections: Array.isArray(sectionsWrap.sections) ? sectionsWrap.sections : [],
            exclusions,
            consent
        };
    }

    function getPublishedOverride() {
        try {
            const raw = localStorage.getItem(PUBLISHED_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : null;
        } catch (_) {
            return null;
        }
    }

    function mergeConfigs(base, override) {
        if (!override) return base;
        return {
            settings: Object.assign({}, base.settings, override.settings || {}),
            networks: Array.isArray(override.networks) ? override.networks : base.networks,
            units: Array.isArray(override.units) ? override.units : base.units,
            placements: Array.isArray(override.placements) ? override.placements : base.placements,
            codeIntegration: Object.assign({}, base.codeIntegration, override.codeIntegration || {}),
            pages: Array.isArray(override.pages) ? override.pages : base.pages,
            sections: Array.isArray(override.sections) ? override.sections : base.sections,
            exclusions: Object.assign({}, base.exclusions, override.exclusions || {}),
            consent: Object.assign({}, base.consent, override.consent || {})
        };
    }

    /**
     * Preserves exact provider HTML/JS/iframe code without minifying or rewriting.
     * Deduplicates <script> tags by src or inline hash so providers never double-load.
     */
    function injectExactMarkup(targetEl, rawCode, position) {
        if (!targetEl || !rawCode || !String(rawCode).trim()) return;
        const tpl = document.createElement('template');
        tpl.innerHTML = String(rawCode);
        const nodes = Array.from(tpl.content.childNodes);

        nodes.forEach((node) => {
            if (node.nodeName === 'SCRIPT') {
                const sig = node.src ? 'src:' + node.src : 'inline:' + node.textContent.trim().slice(0, 180);
                if (loadedScriptSignatures.has(sig)) return;
                loadedScriptSignatures.add(sig);

                const s = document.createElement('script');
                Array.from(node.attributes).forEach(attr => s.setAttribute(attr.name, attr.value));
                s.async = true;
                if (!node.src) s.textContent = node.textContent;
                s.onerror = function () {
                    // Fail gracefully without breaking page layout
                    if (targetEl && targetEl.classList && targetEl.classList.contains('hfh-ad-slot')) {
                        targetEl.style.display = 'none';
                    }
                };
                targetEl.appendChild(s);
            } else {
                const clone = node.cloneNode(true);
                if (position === 'prepend' && targetEl.firstChild) {
                    targetEl.insertBefore(clone, targetEl.firstChild);
                } else {
                    targetEl.appendChild(clone);
                }
            }
        });
    }

    function resolveSectionAnchor(sectionId) {
        const explicit = document.querySelector('[data-hfh-ad-section="' + sectionId + '"]');
        if (explicit) return { target: explicit, mode: 'inside' };

        switch (sectionId) {
            case 'header':
                return { target: document.querySelector('header'), mode: 'inside' };
            case 'below-navigation':
                return { target: document.querySelector('header'), mode: 'after' };
            case 'hero':
                return { target: document.querySelector('main > section, section'), mode: 'inside' };
            case 'below-hero':
                return { target: document.querySelector('main > section, section'), mode: 'after' };
            case 'main-content':
                return { target: document.querySelector('main') || document.body, mode: 'prepend' };
            case 'between-sections': {
                const secs = document.querySelectorAll('main > section, body > section');
                return secs.length >= 2 ? { target: secs[1], mode: 'after' } : { target: document.querySelector('main'), mode: 'inside' };
            }
            case 'sidebar':
                return { target: document.querySelector('aside, [data-sidebar]'), mode: 'inside' };
            case 'before-footer':
                return { target: document.querySelector('footer'), mode: 'before' };
            case 'footer':
                return { target: document.querySelector('footer'), mode: 'inside' };
            case 'article-beginning':
                return { target: document.querySelector('article, main'), mode: 'prepend' };
            case 'between-paragraphs': {
                const ps = document.querySelectorAll('article p, main p');
                return ps.length >= 2 ? { target: ps[1], mode: 'after' } : null;
            }
            case 'article-ending':
                return { target: document.querySelector('article, main'), mode: 'inside' };
            case 'product-listing':
                return { target: document.querySelector('#shop-grid, #featured-products-grid, .products-grid'), mode: 'before' };
            case 'between-products':
                return { target: document.querySelector('#shop-grid, #featured-products-grid, .products-grid'), mode: 'after' };
            case 'product-details':
                return { target: document.querySelector('#product-detail-container, #single-product, main'), mode: 'inside' };
            default:
                return null;
        }
    }

    function createAdContainer(placement, unit, settings) {
        const containerId = placement.containerId || (unit && unit.containerId) || ((settings.customContainerPrefix || 'hfh-ad-') + placement.id.toLowerCase());
        if (document.getElementById(containerId)) return null;

        const wrap = document.createElement('div');
        wrap.id = containerId;
        wrap.className = [
            settings.customContainerClass || 'hfh-ad-slot',
            placement.customCss || '',
            unit && unit.customCss ? unit.customCss : ''
        ].filter(Boolean).join(' ').trim();
        wrap.setAttribute('data-hfh-placement', placement.id);
        wrap.setAttribute('data-hfh-network', placement.networkId || 'custom');
        wrap.style.cssText = 'margin: 1rem auto; display: flex; justify-content: center; align-items: center; max-width: 100%; overflow: hidden;';

        if (placement.sizing !== 'responsive' && placement.width && placement.height && Number(placement.width) > 0 && Number(placement.height) > 0) {
            wrap.style.minHeight = Number(placement.height) + 'px';
        }
        return wrap;
    }

    function mountPlacement(placement, cfg) {
        if (renderedPlacementIds.has(placement.id)) return false;

        const network = cfg.networks.find(n => n.id === placement.networkId);
        if (!network || !network.enabled) return false;

        // Strict separation: AdMob is Mobile App SDK only, never injected as a web banner
        if (network.sdkType === 'mobile-app-sdk') {
            console.warn('[DelawAdvertising] Skipped placement "' + placement.id + '": ' + network.name + ' is a mobile-app SDK and cannot be loaded as a web banner.');
            return false;
        }

        const unit = cfg.units.find(u => u.id === placement.unitId);
        if (unit && unit.sdkSupport === 'mobile-app-sdk') return false;

        const targetSectionId = (placement.sections && placement.sections[0]) || 'below-navigation';
        const excludedSecs = (cfg.exclusions && cfg.exclusions.excludedSections) || [];
        if (excludedSecs.includes(targetSectionId)) return false;

        const secCfg = cfg.sections.find(s => s.id === targetSectionId);
        if (secCfg && !secCfg.enabled) return false;

        const anchor = resolveSectionAnchor(targetSectionId);
        if (!anchor || !anchor.target) return false;

        const container = createAdContainer(placement, unit, cfg.settings);
        if (!container) return false;

        if (anchor.mode === 'before' && anchor.target.parentNode) {
            anchor.target.parentNode.insertBefore(container, anchor.target);
        } else if (anchor.mode === 'after' && anchor.target.parentNode) {
            anchor.target.parentNode.insertBefore(container, anchor.target.nextSibling);
        } else if (anchor.mode === 'prepend') {
            anchor.target.insertBefore(container, anchor.target.firstChild);
        } else {
            anchor.target.appendChild(container);
        }

        renderedPlacementIds.add(placement.id);

        const codeParts = [];
        if (unit) {
            if (unit.htmlCode) codeParts.push(unit.htmlCode);
            if (unit.iframeCode) codeParts.push(unit.iframeCode);
            if (unit.jsCode) codeParts.push(unit.jsCode);
        }
        const containerOverride = cfg.codeIntegration && cfg.codeIntegration.containerOverrides && cfg.codeIntegration.containerOverrides[container.id];
        if (containerOverride) codeParts.push(containerOverride);

        const rawCode = codeParts.join('\n').trim();
        if (!rawCode) {
            // Collapse gracefully if no live creative code is configured
            container.style.display = 'none';
            return true;
        }

        const renderNow = () => injectExactMarkup(container, rawCode);

        if (cfg.settings.loadingStrategy === 'lazy' && 'IntersectionObserver' in window) {
            const obs = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        obs.disconnect();
                        renderNow();
                    }
                });
            }, { rootMargin: '200px' });
            obs.observe(container);
        } else {
            renderNow();
        }
        return true;
    }

    function detectAdBlocker() {
        try {
            const bait = document.createElement('div');
            bait.className = 'adsbox ad-banner pub_300x250';
            bait.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;';
            document.body.appendChild(bait);
            const blocked = bait.offsetHeight === 0 || window.getComputedStyle(bait).display === 'none';
            bait.remove();
            return blocked;
        } catch (_) {
            return false;
        }
    }

    async function init() {
        if (initialized) return;
        initialized = true;

        const currentPage = getCurrentPageFilename();
        // Never inject ads inside the Advertising Management Dashboard itself
        if (currentPage === 'admin/advertising.html') return;

        const base = await loadBaselineConfig();
        const cfg = mergeConfigs(base, getPublishedOverride());
        activeConfig = cfg;

        if (!cfg.settings || !cfg.settings.globalEnabled) return;

        const excludedPages = (cfg.exclusions && cfg.exclusions.excludedPages) || [];
        if (excludedPages.includes(currentPage)) return;

        const pageEntry = cfg.pages.find(p => p.url === currentPage);
        if (pageEntry && !pageEntry.enabled && !cfg.settings.showOnAllEligiblePages) return;
        if (pageEntry && pageEntry.policyRestricted) return;

        const device = getDeviceType();
        if (cfg.settings.devices && !cfg.settings.devices[device]) return;

        if (!hasMarketingConsent(cfg.consent)) return;

        // 1. Inject HEAD codes from enabled web networks & global codeIntegration.head
        if (cfg.codeIntegration && cfg.codeIntegration.head) {
            injectExactMarkup(document.head, cfg.codeIntegration.head);
        }
        cfg.networks.filter(n => n.enabled && n.sdkType !== 'mobile-app-sdk' && n.headCode).forEach(n => {
            injectExactMarkup(document.head, n.headCode);
        });

        // 2. Inject BODY-start codes
        if (cfg.codeIntegration && cfg.codeIntegration.bodyStart) {
            injectExactMarkup(document.body, cfg.codeIntegration.bodyStart, 'prepend');
        }
        cfg.networks.filter(n => n.enabled && n.sdkType !== 'mobile-app-sdk' && n.bodyStartCode).forEach(n => {
            injectExactMarkup(document.body, n.bodyStartCode, 'prepend');
        });

        // 3. Filter & sort eligible placements for this page and device
        const maxAds = Math.max(1, Number(cfg.settings.maxPlacementsPerPage) || 4);
        const eligiblePlacements = (cfg.placements || [])
            .filter(p => p.enabled)
            .filter(p => !p.devices || p.devices[device] !== false)
            .filter(p => cfg.settings.showOnAllEligiblePages || (Array.isArray(p.pages) && p.pages.includes(currentPage)))
            .sort((a, b) => (Number(a.priority) || 99) - (Number(b.priority) || 99));

        let mounted = 0;
        for (const placement of eligiblePlacements) {
            if (mounted >= maxAds) break;
            if (mountPlacement(placement, cfg)) mounted++;
        }

        // 4. Inject BODY-end codes
        if (cfg.codeIntegration && cfg.codeIntegration.bodyEnd) {
            injectExactMarkup(document.body, cfg.codeIntegration.bodyEnd);
        }
        cfg.networks.filter(n => n.enabled && n.sdkType !== 'mobile-app-sdk' && n.bodyEndCode).forEach(n => {
            injectExactMarkup(document.body, n.bodyEndCode);
        });

        // 5. Optional Ad-Blocker detection event
        if (cfg.settings.adBlockerDetection) {
            setTimeout(() => {
                const isBlocked = detectAdBlocker();
                window.dispatchEvent(new CustomEvent('hfhAdBlockerStatus', { detail: { blocked: isBlocked } }));
            }, 600);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.addEventListener('kediCookieConsentUpdated', () => {
        initialized = false;
        init();
    });

    window.HorllarxAdvertising = {
        STORAGE_KEYS: {
            PUBLISHED: PUBLISHED_KEY,
            DRAFT: DRAFT_KEY,
            HISTORY: HISTORY_KEY,
            AUDIT: AUDIT_KEY
        },
        CHANNEL_NAME,
        loadBaselineConfig,
        getPublishedOverride,
        mergeConfigs,
        getCurrentPageFilename,
        getDeviceType,
        getActiveConfig: () => activeConfig,
        getRenderedPlacements: () => Array.from(renderedPlacementIds),
        reload: () => {
            initialized = false;
            return init();
        }
    };
})(window, document);
