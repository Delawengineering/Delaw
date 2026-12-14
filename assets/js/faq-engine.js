/**
 * DE LAW Electrical & Rewinding Engineering Services — Instant FAQ Engine (assets/js/faq-engine.js)
 * Manages interactive FAQs, display templates, category filtering,
 * and instant deployment to specific chosen webpages & sections.
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'horllarx_faq_config_v1';
    const CHANNEL_NAME = 'horllarx_faq_sync';
    const STYLE_ID = 'kedi-faq-engine-styles';

    const TARGET_PAGES = [
        { id: 'index.html', label: 'Main Engineering Home (index.html)' },
        { id: 'home-2.html', label: 'Engineering Showcase (home-2.html)' },
        { id: 'home-3.html', label: 'Service Matrix (home-3.html)' },
        { id: 'shop.html', label: 'Service Catalog (shop.html)' },
        { id: 'shop-single.html', label: 'Service Detail (shop-single.html)' },
        { id: 'flashsale.html', label: 'Inspection & Service Deals' },
        { id: 'about.html', label: 'About DE LAW (about.html)' },
        { id: 'contact.html', label: 'Contact Workshop (contact.html)' },
        { id: 'cart.html', label: 'Service Cart (cart.html)' },
        { id: 'checkout.html', label: 'Book Service / Checkout (checkout.html)' }
    ];

    const TARGET_SECTIONS = [
        { id: 'top-of-page', label: 'Top Help Banner (After Header)' },
        { id: 'mid-page', label: 'Mid-Page Content Section' },
        { id: 'above-footer', label: 'Pre-Footer FAQ Band (Before Map)' },
        { id: 'floating-help', label: 'Floating FAQ Corner Drawer' }
    ];

    const FAQ_TEMPLATES = [
        { id: 'clean-accordion', name: 'Modern Accordion List', desc: 'Interactive collapsible Q&A rows with search bar' },
        { id: 'split-cards', name: 'Spotlight Q&A Cards', desc: '2-column high-contrast engineering cards' },
        { id: 'dark-executive', name: 'Industrial Navy Dark', desc: 'High-trust deep navy & amber accordion' },
        { id: 'compact-strip', name: 'Compact Pre-Footer Grid', desc: 'Streamlined 3-column Q&A summary block' }
    ];

    const FAQ_CATEGORIES = [
        'Motor Rewinding & Coils',
        'Electrical Wiring & Panels',
        'Solar & Inverter Systems',
        'Pumps, Generators & Appliances',
        'Service Bookings & Dispatch'
    ];

    let _channel = null;
    try {
        if (typeof BroadcastChannel !== 'undefined') {
            _channel = new BroadcastChannel(CHANNEL_NAME);
        }
    } catch (e) {
        _channel = null;
    }

    let _drawerOpen = false;
    let _floatingFilter = 'all';

    function buildDefaultConfig() {
        return {
            version: 1,
            updatedAt: Date.now(),
            sectionSettings: {
                headline: 'Engineering Frequently Asked Questions',
                subheadline: 'Answers on electric motor rewinding, industrial wiring, solar/inverter installation, and workshop dispatch.',
                showSearch: true,
                themeColor: 'amber',
                ctaPhone: '08167404788',
                consultantLabel: 'DE LAW Engineering Desk'
            },
            faqs: [
                {
                    id: 'faq-1',
                    enabled: true,
                    category: 'Motor Rewinding & Coils',
                    template: 'clean-accordion',
                    question: 'Do you rewind both single-phase and three-phase industrial electric motors?',
                    answer: 'Yes. At DE LAW Electrical & Rewinding Engineering Services (Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A), we rewind single-phase and heavy-duty three-phase induction motors, stator coils, and water pump armatures using enamelled copper magnet wire, varnish baking, and Megger insulation testing.',
                    pages: ['home-2.html', 'shop.html', 'shop-single.html', 'about.html'],
                    sections: ['above-footer']
                },
                {
                    id: 'faq-2',
                    enabled: true,
                    category: 'Solar & Inverter Systems',
                    template: 'clean-accordion',
                    question: 'Does DELAW Solar Engineering supply and install complete hybrid inverter and solar arrays?',
                    answer: 'Yes! We perform energy load audits and install PowerZen and MPPT hybrid solar inverters, lithium/tubular battery banks, solar panels, and AC/DC surge protection across Ekiti State, Lagos State, Ogun State, and remote sites.',
                    pages: ['shop.html', 'cart.html', 'checkout.html', 'home-2.html'],
                    sections: ['above-footer']
                },
                {
                    id: 'faq-3',
                    enabled: true,
                    category: 'Pumps, Generators & Appliances',
                    template: 'clean-accordion',
                    question: 'What household and commercial appliances do you service at your workshop?',
                    answer: 'We repair washing machines, surface & borehole pumping machines, air compressors, gas & petrol generators, voltage stabilizers, microwave & baking ovens, electric/gas cookers, air fryers, induction cookers, toasters, fans, and electric irons. Call/WhatsApp 08167404788.',
                    pages: ['shop-single.html', 'home-2.html', 'contact.html'],
                    sections: ['above-footer']
                },
                {
                    id: 'faq-4',
                    enabled: true,
                    category: 'Service Bookings & Dispatch',
                    template: 'compact-strip',
                    question: 'Which states do your engineers cover for on-site troubleshooting and repairs?',
                    answer: 'Our workshop is located at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State, with rapid mobile engineering teams operating across Ogun State, Lagos State, Ekiti State, and global consultation via delawjoseph0@gmail.com.',
                    pages: ['cart.html', 'checkout.html', 'shipping-policy.html'],
                    sections: ['above-footer']
                }
            ]
        };
    }

    function normalizeConfig(raw) {
        const def = buildDefaultConfig();
        if (!raw || typeof raw !== 'object') return def;
        const ss = Object.assign({}, def.sectionSettings, raw.sectionSettings || {});
        const faqs = Array.isArray(raw.faqs)
            ? raw.faqs.map((item, idx) => ({
                id: String(item.id || ('faq-' + (idx + 1))),
                enabled: item.enabled !== false,
                category: String(item.category || 'Products & Health'),
                template: String(item.template || 'clean-accordion'),
                question: String(item.question || 'Untitled Question'),
                answer: String(item.answer || ''),
                pages: Array.isArray(item.pages) ? item.pages : ['contact.html'],
                sections: Array.isArray(item.sections) && item.sections.length ? item.sections : ['above-footer']
            }))
            : def.faqs;
        return {
            version: 1,
            updatedAt: Number(raw.updatedAt) || Date.now(),
            sectionSettings: ss,
            faqs: faqs
        };
    }

    function getConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                const def = buildDefaultConfig();
                localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
                return def;
            }
            return normalizeConfig(JSON.parse(raw));
        } catch (e) {
            return buildDefaultConfig();
        }
    }

    function saveConfig(cfg) {
        const normalized = normalizeConfig(cfg);
        normalized.updatedAt = Date.now();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        } catch (e) {
            // Ignore quota issues
        }
        if (_channel) {
            try {
                _channel.postMessage({ type: 'FAQ_UPDATED', config: normalized });
            } catch (e) {}
        }
        window.dispatchEvent(new CustomEvent('kediFaqUpdated', { detail: normalized }));
        applyToCurrentPage();
        return normalized;
    }

    function resetConfig() {
        return saveConfig(buildDefaultConfig());
    }

    function getCurrentPageId() {
        const p = (window.location.pathname || '').split('/').pop().split('?')[0].toLowerCase();
        if (!p || p === '') return 'index.html';
        if (/^product-[a-z0-9-]+\.html$/i.test(p)) return 'shop-single.html';
        return p;
    }

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = `
            .kfaq-band {
                max-width: 1200px;
                margin: 2rem auto;
                padding: 2rem 1.5rem;
                border-radius: 1.5rem;
                font-family: 'Inter', system-ui, sans-serif;
                box-sizing: border-box;
            }
            .kfaq-band * { box-sizing: border-box; }
            .kfaq-theme-light {
                background: #ffffff;
                border: 1px solid #e2e8f0;
                color: #0f172a;
                box-shadow: 0 18px 40px -20px rgba(15, 23, 42, 0.14);
            }
            .kfaq-theme-dark {
                background: linear-gradient(135deg, #0b1828 0%, #10243A 100%);
                border: 1px solid rgba(242, 140, 40, 0.35);
                color: #f8fafc;
            }
            .kfaq-header {
                display: flex;
                flex-wrap: wrap;
                align-items: flex-end;
                justify-content: space-between;
                gap: 1rem;
                margin-bottom: 1.5rem;
            }
            .kfaq-eyebrow {
                font-size: 10px;
                font-weight: 900;
                text-transform: uppercase;
                letter-spacing: 0.2em;
                color: #F28C28;
                margin-bottom: 0.35rem;
            }
            .kfaq-theme-dark .kfaq-eyebrow { color: #F28C28; }
            .kfaq-title {
                margin: 0;
                font-size: 1.65rem;
                font-weight: 900;
                line-height: 1.2;
            }
            .kfaq-sub {
                margin: 0.35rem 0 0;
                font-size: 0.875rem;
                opacity: 0.8;
            }
            .kfaq-search {
                padding: 0.6rem 1rem;
                border-radius: 0.85rem;
                border: 1px solid #cbd5e1;
                font-size: 0.85rem;
                min-width: 240px;
                background: #f8fafc;
                color: #0f172a;
            }
            .kfaq-accordion-list {
                display: flex;
                flex-direction: column;
                gap: 0.75rem;
            }
            .kfaq-details {
                border-radius: 1rem;
                border: 1px solid #e2e8f0;
                background: #f8fafc;
                padding: 1rem 1.25rem;
            }
            .kfaq-theme-dark .kfaq-details {
                background: rgba(255, 255, 255, 0.06);
                border-color: rgba(255, 255, 255, 0.14);
            }
            .kfaq-summary {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 1rem;
                cursor: pointer;
                font-weight: 800;
                font-size: 0.95rem;
                list-style: none;
            }
            .kfaq-summary::-webkit-details-marker { display: none; }
            .kfaq-cat-pill {
                font-size: 10px;
                font-weight: 800;
                text-transform: uppercase;
                padding: 0.2rem 0.55rem;
                border-radius: 999px;
                background: #d1fae5;
                color: #065f46;
                flex-shrink: 0;
            }
            .kfaq-theme-dark .kfaq-cat-pill {
                background: rgba(16, 185, 129, 0.2);
                color: #6ee7b7;
            }
            .kfaq-answer {
                margin-top: 0.75rem;
                font-size: 0.88rem;
                line-height: 1.65;
                opacity: 0.9;
            }
            .kfaq-grid-2 {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                gap: 1rem;
            }
            .kfaq-card {
                border-radius: 1.15rem;
                padding: 1.25rem;
                border: 1px solid #e2e8f0;
                background: #f8fafc;
            }
            .kfaq-theme-dark .kfaq-card {
                background: rgba(255, 255, 255, 0.06);
                border-color: rgba(255, 255, 255, 0.12);
            }
            .kfaq-footer-bar {
                margin-top: 1.25rem;
                padding-top: 1rem;
                border-top: 1px solid rgba(148, 163, 184, 0.25);
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                gap: 0.75rem;
                font-size: 0.78rem;
            }
            .kfaq-btn-wa {
                display: inline-flex;
                align-items: center;
                gap: 0.45rem;
                padding: 0.55rem 1rem;
                border-radius: 0.75rem;
                background: #059669;
                color: #ffffff;
                font-weight: 800;
                text-decoration: none;
            }
            .kfaq-floating-wrap {
                position: fixed;
                bottom: 5.5rem;
                right: 1.25rem;
                z-index: 90;
                font-family: 'Inter', system-ui, sans-serif;
            }
            .kfaq-floating-btn {
                display: inline-flex;
                align-items: center;
                gap: 0.5rem;
                background: #0f172a;
                color: #ffffff;
                border: 1px solid rgba(16, 185, 129, 0.5);
                padding: 0.65rem 1rem;
                border-radius: 999px;
                font-size: 0.75rem;
                font-weight: 900;
                cursor: pointer;
                box-shadow: 0 12px 30px rgba(2, 6, 23, 0.35);
            }
            .kfaq-floating-drawer {
                margin-bottom: 0.75rem;
                width: min(360px, 90vw);
                max-height: 420px;
                overflow-y: auto;
                background: #ffffff;
                color: #0f172a;
                border-radius: 1.25rem;
                border: 1px solid #cbd5e1;
                box-shadow: 0 24px 50px rgba(2, 6, 23, 0.28);
                padding: 1rem;
            }
        `;
        document.head.appendChild(style);
    }

    function buildSectionHtml(items, cfg, sectionId) {
        if (!items || !items.length) return '';
        const ss = cfg.sectionSettings || {};
        const primaryTpl = items[0].template || 'clean-accordion';
        const isDark = primaryTpl === 'dark-executive';
        const uid = 'kfaq-' + sectionId + '-' + Math.random().toString(36).slice(2, 7);

        let bodyHtml = '';
        if (primaryTpl === 'split-cards' || primaryTpl === 'compact-strip') {
            bodyHtml = `<div class="kfaq-grid-2" data-kfaq-list="${uid}">` +
                items.map(f => `
                    <div class="kfaq-card" data-kfaq-search="${esc((f.question + ' ' + f.answer + ' ' + f.category).toLowerCase())}">
                        <span class="kfaq-cat-pill">${esc(f.category)}</span>
                        <h4 style="margin:0.6rem 0 0.4rem;font-size:0.95rem;font-weight:900;">${esc(f.question)}</h4>
                        <p style="margin:0;font-size:0.84rem;line-height:1.6;opacity:0.86;">${esc(f.answer)}</p>
                    </div>
                `).join('') + `</div>`;
        } else {
            bodyHtml = `<div class="kfaq-accordion-list" data-kfaq-list="${uid}">` +
                items.map((f, idx) => `
                    <details class="kfaq-details" ${idx === 0 ? 'open' : ''} data-kfaq-search="${esc((f.question + ' ' + f.answer + ' ' + f.category).toLowerCase())}">
                        <summary class="kfaq-summary">
                            <span>${esc(f.question)}</span>
                            <span class="kfaq-cat-pill">${esc(f.category)}</span>
                        </summary>
                        <div class="kfaq-answer">${esc(f.answer)}</div>
                    </details>
                `).join('') + `</div>`;
        }

        const waNum = String(ss.ctaPhone || '08167404788').replace(/^0/, '234').replace(/[^0-9]/g, '');
        return `
            <section class="kfaq-band ${isDark ? 'kfaq-theme-dark' : 'kfaq-theme-light'}" data-kfaq-injected="${esc(sectionId)}">
                <div class="kfaq-header">
                    <div>
                        <div class="kfaq-eyebrow">DE LAW Engineering Knowledge Base &bull; ${esc(ss.consultantLabel || 'DE LAW Engineering Desk')}</div>
                        <h2 class="kfaq-title">${esc(ss.headline || 'Frequently Asked Questions')}</h2>
                        <p class="kfaq-sub">${esc(ss.subheadline || '')}</p>
                    </div>
                    ${ss.showSearch !== false ? `<input type="search" class="kfaq-search" placeholder="Filter FAQs..." oninput="window.KediFaq && window.KediFaq._filterBand('${uid}', this.value)">` : ''}
                </div>
                ${bodyHtml}
                <div class="kfaq-footer-bar">
                    <span>Need technical inspection or rewind quote? Workshop: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State.</span>
                    <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:center;">
                        <a href="contact.html" style="font-weight:800;text-decoration:underline;color:inherit;">Contact Workshop</a>
                        <a href="https://wa.me/${esc(waNum)}?text=${encodeURIComponent('Hello ' + (ss.consultantLabel || 'DE LAW Engineering Desk') + ', I need engineering assistance.')}" target="_blank" rel="noopener" class="kfaq-btn-wa">Ask on WhatsApp (${esc(ss.ctaPhone || '08167404788')})</a>
                    </div>
                </div>
            </section>
        `;
    }

    function findSectionTarget(sectionId) {
        if (sectionId === 'top-of-page') {
            const header = document.querySelector('header');
            return header ? { anchor: header, mode: 'after' } : { anchor: document.body, mode: 'prepend' };
        }
        if (sectionId === 'mid-page') {
            const slot = document.querySelector('[data-kedi-faq-slot="mid-page"], main > section:nth-of-type(2), main');
            return slot ? { anchor: slot, mode: 'after' } : null;
        }
        if (sectionId === 'above-footer') {
            const slot = document.querySelector('[data-kedi-faq-slot="above-footer"]');
            if (slot) return { anchor: slot, mode: 'prepend' };
            const mapSec = document.getElementById('kedi-location-map-section') || document.querySelector('.google-map-area') || document.querySelector('footer');
            return mapSec ? { anchor: mapSec, mode: 'before' } : { anchor: document.body, mode: 'append' };
        }
        return null;
    }

    function insertSectionHtml(placement, html) {
        if (!placement || !placement.anchor || !html) return;
        const wrap = document.createElement('div');
        wrap.innerHTML = html.trim();
        const node = wrap.firstElementChild;
        if (!node) return;
        const a = placement.anchor;
        if (placement.mode === 'before' && a.parentNode) {
            a.parentNode.insertBefore(node, a);
        } else if (placement.mode === 'after' && a.parentNode) {
            a.parentNode.insertBefore(node, a.nextSibling);
        } else if (placement.mode === 'prepend') {
            a.insertBefore(node, a.firstChild);
        } else {
            a.appendChild(node);
        }
    }

    function renderFloatingWidget(items, cfg) {
        if (!items.length) return;
        const wrap = document.createElement('div');
        wrap.className = 'kfaq-floating-wrap';
        wrap.setAttribute('data-kfaq-injected', 'floating-help');

        const ss = cfg.sectionSettings || {};
        wrap.innerHTML = `
            <div class="kfaq-floating-drawer" style="display:${_drawerOpen ? 'block' : 'none'};">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0.65rem;">
                    <strong style="font-size:0.85rem;">Quick FAQ Help (${items.length})</strong>
                    <button type="button" onclick="window.KediFaq.toggleFloating(false)" style="border:none;background:none;font-weight:900;cursor:pointer;font-size:1rem;">&times;</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:0.5rem;">
                    ${items.map(f => `
                        <details style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:0.75rem;padding:0.6rem 0.75rem;font-size:0.78rem;">
                            <summary style="font-weight:800;cursor:pointer;">${esc(f.question)}</summary>
                            <p style="margin:0.45rem 0 0;line-height:1.5;color:#334155;">${esc(f.answer)}</p>
                        </details>
                    `).join('')}
                </div>
                <div style="margin-top:0.75rem;display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;">
                    <a href="contact.html" style="color:#10243A;font-weight:800;">Contact Workshop &rarr;</a>
                    <span style="color:#64748b;">${esc(ss.ctaPhone || '08167404788')}</span>
                </div>
            </div>
            <button type="button" class="kfaq-floating-btn" onclick="window.KediFaq.toggleFloating()">
                <span>?</span><span>FAQ Help (${items.length})</span>
            </button>
        `;
        document.body.appendChild(wrap);
    }

    function applyToCurrentPage() {
        injectStyles();
        document.querySelectorAll('[data-kfaq-injected]').forEach(el => el.remove());

        const pageId = getCurrentPageId();
        const cfg = getConfig();
        const active = cfg.faqs.filter(f => f.enabled && Array.isArray(f.pages) && f.pages.includes(pageId));

        // On faq.html studio page itself, render floating help if targeted while letting studio host main UI cleanly
        const isStudio = pageId === 'faq.html';
        TARGET_SECTIONS.forEach(sec => {
            const matching = active.filter(f => Array.isArray(f.sections) && f.sections.includes(sec.id));
            if (!matching.length) return;
            if (sec.id === 'floating-help') {
                renderFloatingWidget(matching, cfg);
                return;
            }
            if (isStudio && sec.id === 'above-footer') return;
            const target = findSectionTarget(sec.id);
            if (target) {
                insertSectionHtml(target, buildSectionHtml(matching, cfg, sec.id));
            }
        });
    }

    function _filterBand(uid, query) {
        const list = document.querySelector(`[data-kfaq-list="${uid}"]`);
        if (!list) return;
        const q = String(query || '').trim().toLowerCase();
        list.querySelectorAll('[data-kfaq-search]').forEach(node => {
            const hay = node.getAttribute('data-kfaq-search') || '';
            node.style.display = (!q || hay.includes(q)) ? '' : 'none';
        });
    }

    function toggleFloating(forceState) {
        _drawerOpen = typeof forceState === 'boolean' ? forceState : !_drawerOpen;
        applyToCurrentPage();
    }

    if (_channel) {
        _channel.onmessage = function (ev) {
            if (ev.data && ev.data.type === 'FAQ_UPDATED') {
                window.dispatchEvent(new CustomEvent('kediFaqUpdated', { detail: ev.data.config }));
                applyToCurrentPage();
            }
        };
    }

    window.addEventListener('storage', function (e) {
        if (e.key === STORAGE_KEY) {
            applyToCurrentPage();
        }
    });

    window.KediFaq = {
        STORAGE_KEY,
        TARGET_PAGES,
        TARGET_SECTIONS,
        FAQ_TEMPLATES,
        FAQ_CATEGORIES,
        getConfig,
        saveConfig,
        resetConfig,
        buildSectionHtml,
        applyToCurrentPage,
        toggleFloating,
        _filterBand
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyToCurrentPage);
    } else {
        applyToCurrentPage();
    }
})();
