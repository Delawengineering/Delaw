/**
 * DE LAW Electrical & Rewinding Engineering Services — Catalog & Cross-Page Sync Engine
 * ──────────────────────────────────────────────────────────────────────────────
 * Supports editing, creating, updating, duplicating, and deleting services/equipment,
 * names, pricing, images, descriptions, engineering specifications, and scope details
 * across chosen storefront pages via localStorage + BroadcastChannel.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'kedi_product_manager_v1';
    const CHANNEL_NAME = 'kedi_product_manager_sync';

    const TARGET_PAGES = [
        { id: 'all', label: 'All Service Pages (Global)' },
        { id: 'index.html', label: 'Main Home (index.html)' },
        { id: 'shop.html', label: 'Services & Equipment Catalog (shop.html)' },
        { id: 'shop-single.html', label: 'Service Detail View (shop-single.html)' },
        { id: 'about.html', label: 'About DE LAW (about.html)' },
        { id: 'contact.html', label: 'Contact & Dispatch (contact.html)' },
        { id: 'advertisements.html', label: 'Engineering Showcase Ads (advertisements.html)' },
        { id: 'cart.html', label: 'Service Quote Cart (cart.html)' },
        { id: 'checkout.html', label: 'Booking & Checkout (checkout.html)' },
        { id: 'order-tracking.html', label: 'Job Tracking (order-tracking.html)' },
        { id: 'admin-orders.html', label: 'Admin Jobs & Orders (admin-orders.html)' }
    ];

    const DEDICATED_SLUG_TO_ID = {
        'motor-rewinding': 'dl-rw-01',
        'single-phase-rewinding': 'dl-rw-02',
        'building-wiring': 'dl-el-01',
        'distribution-board': 'dl-el-02',
        'electrical-troubleshooting': 'dl-el-03',
        'industrial-panels': 'dl-in-01',
        'solar-inverter': 'dl-sl-01',
        'water-pumps': 'dl-pm-01',
        'generator-servicing': 'dl-gn-01',
        'washing-machine': 'dl-wm-01'
    };

    const STATUS_OPTIONS = [
        { id: 'active', label: 'Active (Available)' },
        { id: 'featured', label: 'Featured Highlight' },
        { id: 'upcoming', label: 'Scheduled / Custom Quote' },
        { id: 'out-of-stock', label: 'Temporarily Unavailable' }
    ];

    const IMAGE_PRESETS = [
        { label: 'Industrial Control Panel & Pumps', url: 'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg' },
        { label: '3-Phase Vertical Pump Motor', url: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg' },
        { label: 'Twin Centrifugal Pump Motors', url: 'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg' },
        { label: 'Portable Surface Water Pump', url: 'public/assets/aistudio/pumping_machhine__3__e3230a5c.jpg' },
        { label: 'Engineer Diagnostics & Sumry Inverter', url: 'public/assets/aistudio/inverter__11__e72c40cc.jpg' },
        { label: 'Commercial 3-Inverter & Lithium Rack', url: 'public/assets/aistudio/inverter__1__9a0427b6.jpg' },
        { label: 'Deye Inverter & Changeover DB', url: 'public/assets/aistudio/inverter__12__2b892944.jpg' },
        { label: 'Felicity Solar Inverter & Wall Battery', url: 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg' },
        { label: 'Ecolion & Hzsolar Lithium Setup', url: 'public/assets/aistudio/inverter__5__a660e573.jpg' },
        { label: 'Rooftop Solar & Itel Inverter Box', url: 'public/assets/aistudio/solar-panel__2__5c6426bd.jpg' },
        { label: 'Monocrystalline Solar Panel Inventory', url: 'public/assets/aistudio/solar-panel__1__b3df6c50.jpg' },
        { label: 'PowerZen Hybrid MPPT Inverters', url: 'public/assets/aistudio/inverter__4__1f0b6220.jpg' },
        { label: 'Itel Inverter & Surge Guard', url: 'public/assets/aistudio/inverter__19__fb494a39.jpg' },
        { label: 'Washing Machine Fault Diagnostics', url: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp' },
        { label: 'Commercial Laundromat Bank', url: 'public/assets/aistudio/oli-woodman-nUL_PP69IPA-unsplash_4031c358.jpg' },
        { label: 'Microwave & Baking Oven Bench', url: 'public/assets/aistudio/zoshua-colah-KGDAMKJZ0G8-unsplash_824d8667.jpg' },
        { label: 'DE LAW Official Engineering Flyer', url: 'public/assets/aistudio/delaw_1e1f39e6.jpg' },
        { label: 'DELAW Solar Sango Ota Flyer', url: 'public/assets/aistudio/de-law_2daf9216.jpg' }
    ];

    // Snapshot baseline catalog once before any overrides apply
    const BASELINE_ACTIVE = (typeof window.KEDI_PRODUCTS !== 'undefined' && Array.isArray(window.KEDI_PRODUCTS))
        ? window.KEDI_PRODUCTS.map(p => cloneObj(p))
        : [];
    const BASELINE_UPCOMING = (typeof window.KEDI_UPCOMING_PRODUCTS !== 'undefined' && Array.isArray(window.KEDI_UPCOMING_PRODUCTS))
        ? window.KEDI_UPCOMING_PRODUCTS.map(p => cloneObj(p))
        : [];
    const BASELINE_DETAILS_GET = (window.KediProductDetailsDB && typeof window.KediProductDetailsDB.get === 'function')
        ? window.KediProductDetailsDB.get
        : null;

    function cloneObj(o) {
        return o ? JSON.parse(JSON.stringify(o)) : null;
    }

    function escapeHtml(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getCurrentPageId() {
        const p = (window.location.pathname || '').split('/').pop().split('?')[0].toLowerCase();
        if (!p || p === '') return 'index.html';
        if (/^product-[a-z0-9-]+\.html$/i.test(p)) return 'shop-single.html';
        return p;
    }

    function pageMatches(targetPages, pageId) {
        if (!Array.isArray(targetPages) || !targetPages.length) return false;
        if (targetPages.includes('all')) return true;
        return targetPages.includes(pageId);
    }

    function createDefaultState() {
        return {
            version: 1,
            updatedAt: Date.now(),
            overrides: {},
            added: [],
            deleted: {}
        };
    }

    function normalizeSpecs(specs) {
        if (!Array.isArray(specs)) return [];
        return specs
            .map(s => ({ label: String(s?.label || '').trim(), value: String(s?.value || '').trim() }))
            .filter(s => s.label && s.value);
    }

    function normalizeStringList(arr) {
        if (typeof arr === 'string') {
            return arr.split(/\r?\n|,/).map(s => s.trim()).filter(Boolean);
        }
        if (!Array.isArray(arr)) return [];
        return arr.map(s => String(s || '').trim()).filter(Boolean);
    }

    function normalizeDetails(d) {
        if (!d || typeof d !== 'object') return null;
        return {
            pack: String(d.pack || '').trim(),
            dosage: String(d.dosage || '').trim(),
            precautions: String(d.precautions || '').trim(),
            ingredients: normalizeStringList(d.ingredients),
            benefits: normalizeStringList(d.benefits),
            specs: normalizeSpecs(d.specs)
        };
    }

    function normalizeProductRecord(raw, isAdded) {
        const price = Math.max(0, Number(raw?.price) || 0);
        const member = raw?.member !== undefined && raw?.member !== '' ? Math.max(0, Number(raw.member) || 0) : Math.round(price * 0.83);
        const compareAtPrice = raw?.compareAtPrice !== undefined && raw?.compareAtPrice !== '' ? Math.max(0, Number(raw.compareAtPrice) || 0) : Math.round(price * 1.2);
        const status = ['active', 'featured', 'upcoming', 'out-of-stock'].includes(raw?.status)
            ? raw.status
            : (raw?.upcoming ? 'upcoming' : (raw?.featured ? 'featured' : 'active'));
        const pages = Array.isArray(raw?.targetPages) && raw.targetPages.length ? [...new Set(raw.targetPages)] : ['all'];

        return {
            id: String(raw?.id || ('pm-' + Date.now().toString(36))).trim(),
            name: String(raw?.name || 'Untitled DE LAW Engineering Service').trim(),
            category: String(raw?.category || 'Motor Rewinding & Coil Repairs').trim(),
            price,
            member,
            compareAtPrice,
            img: String(raw?.img || 'public/assets/aistudio/inverter__4__1f0b6220.jpg').trim() || 'public/assets/aistudio/inverter__4__1f0b6220.jpg',
            desc: String(raw?.desc || '').trim(),
            richDescription: String(raw?.richDescription || '').trim(),
            rating: Math.max(1, Math.min(5, Number(raw?.rating) || 4.8)),
            badge: String(raw?.badge || '').trim(),
            stockQty: raw?.stockQty !== undefined && raw?.stockQty !== '' ? Math.max(0, Number(raw.stockQty) || 0) : null,
            status,
            featured: status === 'featured' || Boolean(raw?.featured),
            upcoming: status === 'upcoming' || Boolean(raw?.upcoming),
            outOfStock: status === 'out-of-stock' || Boolean(raw?.outOfStock),
            releaseDate: String(raw?.releaseDate || '').trim(),
            details: normalizeDetails(raw?.details),
            targetPages: pages,
            isCustom: Boolean(isAdded || raw?.isCustom),
            updatedAt: Number(raw?.updatedAt) || Date.now()
        };
    }

    function normalizeState(raw) {
        const def = createDefaultState();
        if (!raw || typeof raw !== 'object') return def;
        const overrides = {};
        if (raw.overrides && typeof raw.overrides === 'object') {
            Object.keys(raw.overrides).forEach(id => {
                const rec = normalizeProductRecord(Object.assign({}, raw.overrides[id], { id }), false);
                overrides[id] = rec;
            });
        }
        const added = Array.isArray(raw.added)
            ? raw.added.map(item => normalizeProductRecord(item, true))
            : [];
        const deleted = {};
        if (raw.deleted && typeof raw.deleted === 'object') {
            Object.keys(raw.deleted).forEach(id => {
                const entry = raw.deleted[id];
                if (entry === true) {
                    deleted[id] = { targetPages: ['all'] };
                } else if (entry && typeof entry === 'object') {
                    const tp = Array.isArray(entry.targetPages) && entry.targetPages.length ? [...new Set(entry.targetPages)] : ['all'];
                    deleted[id] = { targetPages: tp, deletedAt: Number(entry.deletedAt) || Date.now() };
                }
            });
        }
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || Date.now(),
            overrides,
            added,
            deleted
        };
    }

    let _state = null;
    let _channel = null;
    try {
        if ('BroadcastChannel' in window) _channel = new BroadcastChannel(CHANNEL_NAME);
    } catch (_) { _channel = null; }

    function getState() {
        if (_state) return _state;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            _state = raw ? normalizeState(JSON.parse(raw)) : createDefaultState();
        } catch (_) {
            _state = createDefaultState();
        }
        return _state;
    }

    function saveState(nextState) {
        const norm = normalizeState(nextState);
        norm.updatedAt = Date.now();
        _state = norm;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(norm));
        } catch (_) {}
        if (_channel) {
            try { _channel.postMessage({ type: 'PRODUCT_MANAGER_UPDATED', state: norm }); } catch (_) {}
        }
        applyToCurrentPage();
        window.dispatchEvent(new CustomEvent('kediProductManagerUpdated', { detail: norm }));
        window.dispatchEvent(new CustomEvent('kediCatalogUpdated', { detail: { source: 'product-manager', state: norm } }));
        return norm;
    }

    function mergeProduct(baseProd, override) {
        const base = cloneObj(baseProd) || {};
        const merged = Object.assign({}, base, override);
        if (!override.desc && base.desc) merged.desc = base.desc;
        if (!override.img && base.img) merged.img = base.img;
        return merged;
    }

    function isDeletedForPage(id, pageId, state) {
        const rule = state.deleted && state.deleted[id];
        if (!rule) return false;
        return pageMatches(rule.targetPages, pageId);
    }

    function resolveCatalogForPage(pageId) {
        const state = getState();
        const pid = pageId || getCurrentPageId();

        let localCustomUpcoming = [];
        try {
            const rawUp = JSON.parse(localStorage.getItem('kedi_upcoming_products_v1') || '[]');
            if (Array.isArray(rawUp)) localCustomUpcoming = rawUp.map(x => cloneObj(x));
        } catch (_) {}

        const activeOut = [];
        const upcomingOut = [];
        const seenIds = new Set();

        const pushResolved = (item, defaultUpcoming) => {
            if (!item || !item.id || seenIds.has(item.id)) return;
            if (isDeletedForPage(item.id, pid, state)) {
                seenIds.add(item.id);
                return;
            }
            seenIds.add(item.id);
            const ov = state.overrides[item.id];
            let finalItem = cloneObj(item);
            if (ov && pageMatches(ov.targetPages, pid)) {
                finalItem = mergeProduct(finalItem, ov);
            }
            const isUp = finalItem.status === 'upcoming' || (finalItem.upcoming && finalItem.status !== 'active' && finalItem.status !== 'featured') || (defaultUpcoming && !ov);
            if (isUp) {
                finalItem.upcoming = true;
                upcomingOut.push(finalItem);
            } else {
                finalItem.upcoming = false;
                activeOut.push(finalItem);
            }
        };

        // 1. Custom added products first (for visibility) or appended seamlessly
        state.added.forEach(item => {
            if (!pageMatches(item.targetPages, pid)) return;
            pushResolved(item, item.status === 'upcoming');
        });

        // 2. Baseline active products
        BASELINE_ACTIVE.forEach(item => pushResolved(item, false));

        // 3. Custom upcoming registry from flashsale/upcoming studio + baseline upcoming
        localCustomUpcoming.forEach(item => pushResolved(item, true));
        BASELINE_UPCOMING.forEach(item => pushResolved(item, true));

        return { active: activeOut, upcoming: upcomingOut, all: [...activeOut, ...upcomingOut] };
    }

    function resolveDetailsForProduct(product, pageId) {
        if (!product) return null;
        const pid = pageId || getCurrentPageId();
        const state = getState();
        const id = String(product.id || '');
        const ov = state.overrides[id];
        const added = state.added.find(x => x.id === id);
        const activeRule = (ov && pageMatches(ov.targetPages, pid)) ? ov : ((added && pageMatches(added.targetPages, pid)) ? added : null);

        let baseDetails = null;
        if (BASELINE_DETAILS_GET && typeof BASELINE_DETAILS_GET === 'function') {
            baseDetails = cloneObj(BASELINE_DETAILS_GET(product));
        } else if (window.KediProductDetailsDB && typeof window.KediProductDetailsDB.__origGet === 'function') {
            baseDetails = cloneObj(window.KediProductDetailsDB.__origGet(product));
        } else {
            baseDetails = {
                pack: 'DE LAW Standard Engineering Service Package',
                dosage: 'Includes diagnostic inspection, workshop or on-site execution, and load verification.',
                ingredients: ['Class-F Copper Windings / OEM Protection Components', 'Megger Insulation & Voltage Testing'],
                benefits: [product.desc || 'Reliable engineering workmanship and electrical safety assurance.'],
                precautions: 'Ensure main breaker isolation before servicing high-voltage equipment.'
            };
        }

        if (activeRule && activeRule.details) {
            const d = activeRule.details;
            if (d.pack) baseDetails.pack = d.pack;
            if (d.dosage) baseDetails.dosage = d.dosage;
            if (d.precautions) baseDetails.precautions = d.precautions;
            if (Array.isArray(d.ingredients) && d.ingredients.length) baseDetails.ingredients = [...d.ingredients];
            if (Array.isArray(d.benefits) && d.benefits.length) baseDetails.benefits = [...d.benefits];
            if (Array.isArray(d.specs) && d.specs.length) baseDetails.specs = [...d.specs];
        }
        if (activeRule && activeRule.richDescription) {
            baseDetails.richDescription = activeRule.richDescription;
        }
        return baseDetails;
    }

    function hookProductDetailsDB(pageId) {
        if (!window.KediProductDetailsDB || window.KediProductDetailsDB.__kpmHooked) return;
        const origGet = window.KediProductDetailsDB.get;
        window.KediProductDetailsDB.__origGet = origGet;
        window.KediProductDetailsDB.__kpmHooked = true;
        window.KediProductDetailsDB.get = function (product) {
            if (!product) return null;
            const currentId = getCurrentPageId();
            const state = getState();
            const id = String(product.id || '');
            const ov = state.overrides[id];
            const added = state.added.find(x => x.id === id);
            const activeRule = (ov && pageMatches(ov.targetPages, currentId)) ? ov : ((added && pageMatches(added.targetPages, currentId)) ? added : null);
            const baseDetails = cloneObj(origGet ? origGet(product) : {}) || {
                pack: 'DE LAW Standard Engineering Service Package',
                dosage: 'Follow certified technician maintenance schedule.',
                ingredients: ['OEM-Grade Electrical & Rewinding Materials'],
                benefits: [product.desc || 'Verified engineering workmanship.'],
                precautions: 'Operate within rated voltage and current specifications.'
            };
            if (activeRule && activeRule.details) {
                const d = activeRule.details;
                if (d.pack) baseDetails.pack = d.pack;
                if (d.dosage) baseDetails.dosage = d.dosage;
                if (d.precautions) baseDetails.precautions = d.precautions;
                if (Array.isArray(d.ingredients) && d.ingredients.length) baseDetails.ingredients = [...d.ingredients];
                if (Array.isArray(d.benefits) && d.benefits.length) baseDetails.benefits = [...d.benefits];
                if (Array.isArray(d.specs) && d.specs.length) baseDetails.specs = [...d.specs];
            }
            if (activeRule && activeRule.richDescription) {
                baseDetails.richDescription = activeRule.richDescription;
            }
            return baseDetails;
        };
    }

    function syncInMemoryCatalogs(pageId) {
        const resolved = resolveCatalogForPage(pageId);

        // Mutate KEDI_PRODUCTS array in place so global const bindings stay intact
        if (typeof window.KEDI_PRODUCTS !== 'undefined' && Array.isArray(window.KEDI_PRODUCTS)) {
            window.KEDI_PRODUCTS.splice(0, window.KEDI_PRODUCTS.length, ...resolved.active);
        }
        if (typeof window.KEDI_UPCOMING_PRODUCTS !== 'undefined' && Array.isArray(window.KEDI_UPCOMING_PRODUCTS)) {
            window.KEDI_UPCOMING_PRODUCTS.splice(0, window.KEDI_UPCOMING_PRODUCTS.length, ...resolved.upcoming);
        }
        window.KEDI_ALL_PRODUCTS = resolved.all;

        window.getKediUpcomingProducts = function () {
            return resolveCatalogForPage(getCurrentPageId()).upcoming;
        };
        window.getKediFullCatalog = function () {
            return resolveCatalogForPage(getCurrentPageId()).all;
        };
        if (window.KediCatalogRegistry) {
            window.KediCatalogRegistry.getAllProducts = window.getKediFullCatalog;
            window.KediCatalogRegistry.getUpcomingProducts = window.getKediUpcomingProducts;
            window.KediCatalogRegistry.findById = function (id) {
                return resolveCatalogForPage(getCurrentPageId()).all.find(p => p.id === id) || null;
            };
        }

        hookProductDetailsDB(pageId);
        return resolved;
    }

    function fmtMoney(ngn) {
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(ngn);
        }
        return '\u20A6' + Math.round(Number(ngn) || 0).toLocaleString();
    }

    function extractProductIdFromCard(card) {
        let pid = card.getAttribute('data-product-id') || '';
        if (pid) return pid;
        const ssLink = card.querySelector('a[href*="shop-single.html?id="]');
        if (ssLink) {
            const m = ssLink.getAttribute('href').match(/[?&]id=([^&]+)/);
            if (m) return decodeURIComponent(m[1]);
        }
        const sfLink = card.querySelector('a[href*="sales-funnel.html?product="]');
        if (sfLink) {
            const m = sfLink.getAttribute('href').match(/[?&]product=([^&]+)/);
            if (m) return decodeURIComponent(m[1]);
        }
        const btn = card.querySelector('[onclick*="addToCart("]');
        if (btn) {
            const m = (btn.getAttribute('onclick') || '').match(/addToCart\(\s*['"]([^'"]+)['"]/);
            if (m) return m[1];
        }
        return '';
    }

    function patchStaticDomCards(pageId, resolved) {
        const pid = pageId || getCurrentPageId();
        const state = getState();
        const byId = new Map(resolved.all.map(p => [p.id, p]));

        // Handle dedicated product-*.html hero pages
        const fileName = (window.location.pathname || '').split('/').pop().toLowerCase();
        const slugMatch = fileName.match(/^product-([a-z0-9-]+)\.html$/i);
        if (slugMatch) {
            const mappedId = DEDICATED_SLUG_TO_ID[slugMatch[1].toLowerCase()];
            if (mappedId) {
                const hero = document.querySelector('.product-hero');
                if (hero) {
                    if (isDeletedForPage(mappedId, 'shop-single.html', state)) {
                        hero.style.display = 'none';
                    } else {
                        hero.style.display = '';
                        const p = byId.get(mappedId);
                        if (p && (state.overrides[mappedId] && pageMatches(state.overrides[mappedId].targetPages, 'shop-single.html'))) {
                            const h1 = hero.querySelector('h1');
                            const descP = hero.querySelector('p');
                            const priceEl = hero.querySelector('.price-action-box [data-base-price]');
                            const imgEl = hero.querySelector('.product-image-wrapper img');
                            const btnEl = hero.querySelector('.add-to-cart-btn');
                            const badgeEl = hero.querySelector('.badge');
                            if (h1) h1.textContent = p.name;
                            if (descP && p.desc) descP.textContent = p.desc;
                            if (badgeEl && (p.badge || p.category)) badgeEl.textContent = p.badge || p.category;
                            if (priceEl) {
                                priceEl.setAttribute('data-base-price', String(p.price));
                                priceEl.textContent = fmtMoney(p.price);
                            }
                            if (imgEl && p.img) imgEl.src = p.img;
                            if (btnEl) {
                                btnEl.onclick = function () {
                                    if (typeof window.addToCart === 'function') {
                                        window.addToCart(p.id, p.name, p.price, p.img, 1);
                                    }
                                };
                            }
                        }
                    }
                }
            }
        }

        // Patch cards on static/hybrid storefront pages (home-4, home-5, index, etc.)
        const cards = document.querySelectorAll(
            '.product__item, .tab-product__item, .tx-widget__product-item, .side-product__item, .feature-product__single, .feature-product__single2, .product__slider-item, .clinical-card, .product-card[data-product-id]'
        );

        cards.forEach(card => {
            if (card.closest('#kpm-workspace')) return;
            const prodId = extractProductIdFromCard(card);
            if (!prodId) return;

            if (isDeletedForPage(prodId, pid, state)) {
                card.style.display = 'none';
                card.setAttribute('data-kpm-hidden', '1');
                return;
            }
            if (card.getAttribute('data-kpm-hidden') === '1') {
                card.style.display = '';
                card.removeAttribute('data-kpm-hidden');
            }

            const p = byId.get(prodId);
            const ov = state.overrides[prodId];
            if (!p || !ov || !pageMatches(ov.targetPages, pid)) return;

            card.setAttribute('data-product-name', p.name);
            card.setAttribute('data-product-desc', p.desc || '');
            card.setAttribute('data-product-img', p.img || '');

            const titleEl = card.querySelector('.product__title a, .product__title, .clinical-card-title, h2 a, h3 a, h4 a, h5 a, .tx-widget__title a, .side-product__title a');
            if (titleEl) titleEl.textContent = p.name;

            const descEl = card.querySelector('.product-desc, .kpm-card-desc, .clinical-card-desc, p.line-clamp-2');
            if (descEl && p.desc) descEl.textContent = p.desc;

            const catEl = card.querySelector('.product__cat, .kpm-card-cat');
            if (catEl && p.category) catEl.textContent = p.category;

            const imgEl = card.querySelector('.product__img img, .clinical-card-img, .thumb img, .product-holder img, img');
            if (imgEl && p.img && !imgEl.closest('.rating-star')) {
                imgEl.src = p.img;
                imgEl.alt = p.name;
            }

            const newPriceEl = card.querySelector('.product__price .new, .price[data-base-price], .clinical-card-price, [data-base-price]:not(.old)');
            if (newPriceEl && (Number(p.price) || 0) > 0) {
                newPriceEl.setAttribute('data-base-price', String(p.price));
                newPriceEl.textContent = fmtMoney(p.price);
            }
            const oldPriceEl = card.querySelector('.product__price .old, .old[data-base-price]');
            if (oldPriceEl && (Number(p.price) || 0) > 0) {
                const cmp = p.compareAtPrice || Math.round(p.price * 1.2);
                oldPriceEl.setAttribute('data-base-price', String(cmp));
                oldPriceEl.textContent = fmtMoney(cmp);
            }

            const addBtn = card.querySelector('.clinical-card-btn, [onclick*="addToCart("]');
            if (addBtn) {
                addBtn.onclick = function (ev) {
                    ev.preventDefault();
                    ev.stopPropagation();
                    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                        window.DelawQuoteEngine.openQuoteModal(p);
                    } else if (typeof window.addToCart === 'function') {
                        window.addToCart(p.id, p.name, 0, p.img, 1);
                    }
                };
            }
        });

        // Patch shop-single.html extended specs / rich description when active on shop-single.html
        if (pid === 'shop-single.html') {
            const params = new URLSearchParams(window.location.search || '');
            const sid = params.get('id');
            if (sid && byId.has(sid)) {
                const prod = byId.get(sid);
                const extraHost = document.getElementById('kpm-extra-specs');
                const descFull = document.getElementById('product-desc-full');
                if (descFull && prod.richDescription) {
                    let richBox = document.getElementById('kpm-rich-details-box');
                    if (!richBox) {
                        richBox = document.createElement('div');
                        richBox.id = 'kpm-rich-details-box';
                        richBox.style.cssText = 'margin-top:16px;padding:16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;color:#334155;font-size:0.9rem;line-height:1.65;';
                        descFull.appendChild(richBox);
                    }
                    richBox.innerHTML = '<h5 style="font-weight:800;color:#10243A;margin-bottom:6px;">Extended Engineering Overview</h5>' +
                        '<div>' + escapeHtml(prod.richDescription).replace(/\n/g, '<br>') + '</div>';
                }
                const specs = prod.details && Array.isArray(prod.details.specs) ? prod.details.specs : [];
                const specTable = document.querySelector('#specs table tbody');
                if (specTable && specs.length) {
                    specTable.querySelectorAll('tr.kpm-custom-spec-row').forEach(r => r.remove());
                    specs.forEach(sp => {
                        const tr = document.createElement('tr');
                        tr.className = 'kpm-custom-spec-row';
                        tr.innerHTML = '<th style="padding:8px 12px;color:#10243A;">' + escapeHtml(sp.label) + '</th><td style="padding:8px 12px;color:#475569;">' + escapeHtml(sp.value) + '</td>';
                        specTable.appendChild(tr);
                    });
                } else if (extraHost && specs.length) {
                    extraHost.innerHTML = specs.map(sp => '<div><strong>' + escapeHtml(sp.label) + ':</strong> ' + escapeHtml(sp.value) + '</div>').join('');
                }
            }
        }

        // On static home pages, display any newly created services targeted here
        renderCustomShowcaseStrip(pid, state, resolved);

        if (window.CurrencyManager && typeof window.CurrencyManager.applyToPage === 'function') {
            window.CurrencyManager.applyToPage();
        }
    }

    function renderCustomShowcaseStrip(pageId, state, resolved) {
        const eligiblePages = ['index.html', 'home-4.html', 'home-5.html'];
        document.querySelectorAll('.kpm-custom-products-strip').forEach(el => el.remove());
        if (!eligiblePages.includes(pageId)) return;

        const customForPage = state.added.filter(item =>
            pageMatches(item.targetPages, pageId) && !isDeletedForPage(item.id, pageId, state)
        );
        if (!customForPage.length) return;

        const anchor = document.querySelector('footer');
        if (!anchor || !anchor.parentNode) return;

        const strip = document.createElement('section');
        strip.className = 'kpm-custom-products-strip';
        strip.style.cssText = 'max-width:1280px;margin:28px auto;padding:24px 18px;background:#F4F6F8;border:1px solid #e2e8f0;border-radius:20px;font-family:"Public Sans",Inter,system-ui,sans-serif;';
        strip.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:18px;">
                <div>
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff7ed;color:#c2410c;font-size:10px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;">New &amp; Custom Engineering Services</span>
                    <h3 style="margin:6px 0 0;font-size:1.35rem;font-weight:900;color:#10243A;">Featured Service &amp; Equipment Additions</h3>
                </div>
                <a href="shop.html" style="font-size:12px;font-weight:800;color:#F28C28;text-decoration:none;">View Full Catalog &rarr;</a>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px;">
                ${customForPage.map(p => `
                    <div data-product-id="${escapeHtml(p.id)}" style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:8px;box-shadow:0 6px 20px rgba(16,36,58,0.06);">
                        <a href="shop-single.html?id=${encodeURIComponent(p.id)}" style="display:block;height:150px;background:#F4F6F8;border-radius:12px;padding:10px;text-align:center;">
                            <img src="${escapeHtml(p.img)}" alt="${escapeHtml(p.name)}" loading="lazy" style="max-height:100%;max-width:100%;object-fit:contain;" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                        </a>
                        <span style="font-size:10px;font-weight:800;color:#F28C28;text-transform:uppercase;letter-spacing:.08em;">${escapeHtml(p.badge || p.category)}</span>
                        <a href="shop-single.html?id=${encodeURIComponent(p.id)}" style="font-size:14px;font-weight:900;color:#10243A;text-decoration:none;line-height:1.25;">${escapeHtml(p.name)}</a>
                        <p style="font-size:12px;color:#64748b;margin:0;line-height:1.45;flex:1;">${escapeHtml(p.desc || 'Verified DE LAW Electrical & Rewinding engineering service.')}</p>
                        <div style="display:flex;align-items:center;justify-content:space-between;padding-top:8px;border-top:1px solid #f1f5f9;">
                            <strong style="font-size:12px;font-weight:900;color:#10243A;">Live Quote via WhatsApp</strong>
                            <button type="button" class="kpm-add-btn" data-kpm-id="${escapeHtml(p.id)}" style="background:#10243A;color:#fff;border:none;border-radius:10px;padding:7px 12px;font-size:11px;font-weight:800;cursor:pointer;">Request Quote</button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        anchor.parentNode.insertBefore(strip, anchor);

        strip.querySelectorAll('.kpm-add-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const pid = btn.getAttribute('data-kpm-id');
                const p = customForPage.find(x => x.id === pid);
                if (p && window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                    window.DelawQuoteEngine.openQuoteModal(p);
                } else if (p && typeof window.addToCart === 'function') {
                    window.addToCart(p.id, p.name, 0, p.img, 1);
                }
            });
        });
    }

    function applyToCurrentPage(explicitPageId) {
        const pid = explicitPageId || getCurrentPageId();
        const resolved = syncInMemoryCatalogs(pid);
        if (document.body) {
            patchStaticDomCards(pid, resolved);
        }
        return resolved;
    }

    // CRUD Helpers for products-manager.html
    function upsertProduct(record) {
        const st = cloneObj(getState());
        const id = String(record?.id || ('pm-' + Date.now().toString(36))).trim();
        const existsBaseline = BASELINE_ACTIVE.some(p => p.id === id) || BASELINE_UPCOMING.some(p => p.id === id);

        if (existsBaseline) {
            const norm = normalizeProductRecord(Object.assign({}, record, { id }), false);
            st.overrides[id] = norm;
            // If re-saving an edited item, clear global delete if present on overlapping target pages
            if (st.deleted[id]) delete st.deleted[id];
        } else {
            const norm = normalizeProductRecord(Object.assign({}, record, { id }), true);
            const idx = st.added.findIndex(x => x.id === id);
            if (idx >= 0) st.added[idx] = norm;
            else st.added.unshift(norm);
            if (st.deleted[id]) delete st.deleted[id];
        }
        return saveState(st);
    }

    function deleteProduct(id, targetPages) {
        const st = cloneObj(getState());
        const pages = Array.isArray(targetPages) && targetPages.length ? [...new Set(targetPages)] : ['all'];
        const isBaseline = BASELINE_ACTIVE.some(p => p.id === id) || BASELINE_UPCOMING.some(p => p.id === id);

        if (!isBaseline && pages.includes('all')) {
            st.added = st.added.filter(x => x.id !== id);
            delete st.overrides[id];
            delete st.deleted[id];
        } else {
            st.deleted[id] = { targetPages: pages, deletedAt: Date.now() };
        }
        return saveState(st);
    }

    function restoreProduct(id) {
        const st = cloneObj(getState());
        delete st.overrides[id];
        delete st.deleted[id];
        return saveState(st);
    }

    function duplicateProduct(id) {
        const allBase = [...BASELINE_ACTIVE, ...BASELINE_UPCOMING];
        const st = getState();
        const src = st.added.find(x => x.id === id) || st.overrides[id] || allBase.find(x => x.id === id);
        if (!src) return null;
        const copyId = id + '-copy-' + Math.random().toString(36).slice(2, 5);
        const clone = cloneObj(src);
        clone.id = copyId;
        clone.name = (clone.name || 'Product') + ' (Custom Copy)';
        clone.isCustom = true;
        clone.targetPages = Array.isArray(clone.targetPages) && clone.targetPages.length ? clone.targetPages : ['all'];
        if (!clone.details && BASELINE_DETAILS_GET) {
            clone.details = cloneObj(BASELINE_DETAILS_GET(src));
        }
        upsertProduct(clone);
        return copyId;
    }

    function resetAll() {
        return saveState(createDefaultState());
    }

    function getMasterCatalogForManager() {
        const st = getState();
        const map = new Map();
        BASELINE_ACTIVE.forEach(p => {
            const det = BASELINE_DETAILS_GET ? cloneObj(BASELINE_DETAILS_GET(p)) : {};
            map.set(p.id, Object.assign({}, cloneObj(p), {
                sourceType: 'baseline',
                status: p.featured ? 'featured' : 'active',
                compareAtPrice: Math.round((Number(p.price) || 0) * 1.2),
                targetPages: ['all'],
                details: det
            }));
        });
        BASELINE_UPCOMING.forEach(p => {
            const det = BASELINE_DETAILS_GET ? cloneObj(BASELINE_DETAILS_GET(p)) : {};
            map.set(p.id, Object.assign({}, cloneObj(p), {
                sourceType: 'baseline-upcoming',
                status: 'upcoming',
                upcoming: true,
                compareAtPrice: Math.round((Number(p.price) || 0) * 1.2),
                targetPages: ['all'],
                details: det
            }));
        });
        Object.keys(st.overrides).forEach(id => {
            const ov = st.overrides[id];
            const prev = map.get(id) || {};
            const merged = mergeProduct(prev, ov);
            merged.details = Object.assign({}, cloneObj(prev.details || {}), cloneObj(ov.details || {}));
            merged.isEdited = true;
            merged.sourceType = prev.sourceType || 'baseline';
            map.set(id, merged);
        });
        st.added.forEach(item => {
            const copy = cloneObj(item);
            copy.sourceType = 'custom';
            copy.isCustom = true;
            map.set(copy.id, copy);
        });
        Object.keys(st.deleted).forEach(id => {
            if (map.has(id)) {
                const item = map.get(id);
                item.deletedRule = st.deleted[id];
            }
        });
        return Array.from(map.values());
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'PRODUCT_MANAGER_UPDATED') {
                _state = normalizeState(ev.data.state);
                applyToCurrentPage();
                window.dispatchEvent(new CustomEvent('kediProductManagerUpdated', { detail: _state }));
                window.dispatchEvent(new CustomEvent('kediCatalogUpdated', { detail: { source: 'product-manager', state: _state } }));
            }
        };
    }

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
            _state = null;
            applyToCurrentPage();
            window.dispatchEvent(new CustomEvent('kediProductManagerUpdated', { detail: getState() }));
            window.dispatchEvent(new CustomEvent('kediCatalogUpdated', { detail: { source: 'product-manager' } }));
        }
    });

    // Apply in-memory catalog mutations immediately so downstream DOMContentLoaded scripts read patched products
    syncInMemoryCatalogs(getCurrentPageId());

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => applyToCurrentPage());
    } else {
        applyToCurrentPage();
    }

    window.KediProductManager = {
        TARGET_PAGES,
        STATUS_OPTIONS,
        IMAGE_PRESETS,
        getState,
        saveState,
        upsertProduct,
        deleteProduct,
        restoreProduct,
        duplicateProduct,
        resetAll,
        getMasterCatalog: getMasterCatalogForManager,
        resolveCatalogForPage,
        resolveDetailsForProduct,
        applyToCurrentPage,
        getCurrentPageId,
        getBaselineCount: () => BASELINE_ACTIVE.length + BASELINE_UPCOMING.length
    };
})(window, document);
