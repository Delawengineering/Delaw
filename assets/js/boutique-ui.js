/**
 * DE LAW Electrical & Rewinding Engineering Services — Shared UI Engine
 * Global Live Search Modal, Saved Services Drawer, Mobile Menu, & Marquee Styles
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */
(function (window, document) {
    'use strict';

    const FALLBACK_IMG = 'public/assets/aistudio/inverter__4__1f0b6220.jpg';

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmt(ngn) {
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(ngn);
        }
        return '₦' + Math.round(Number(ngn) || 0).toLocaleString();
    }

    function injectStyles() {
        if (document.getElementById('hfh-boutique-styles')) return;
        const st = document.createElement('style');
        st.id = 'hfh-boutique-styles';
        st.textContent = `
            .hfh-marquee-wrap {
                overflow: hidden;
                position: relative;
                width: 100%;
                mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
                -webkit-mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
            }
            .hfh-marquee-track {
                display: flex;
                align-items: center;
                gap: 2.25rem;
                width: max-content;
                animation: hfh-marquee-scroll 34s linear infinite;
            }
            .hfh-marquee-wrap:hover .hfh-marquee-track {
                animation-play-state: paused;
            }
            @keyframes hfh-marquee-scroll {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
            }
            .hfh-brand-pill {
                display: inline-flex;
                align-items: center;
                gap: 10px;
                padding: 12px 24px;
                border-radius: 999px;
                border: 1px solid rgba(242, 140, 40, 0.35);
                background: rgba(255, 255, 255, 0.05);
                color: #f8fafc;
                white-space: nowrap;
                transition: transform 0.25s ease, border-color 0.25s ease, background 0.25s ease;
            }
            .hfh-brand-pill:hover {
                transform: translateY(-2px);
                border-color: #f28c28;
                background: rgba(242, 140, 40, 0.14);
            }
            .hfh-modal-backdrop {
                position: fixed;
                inset: 0;
                z-index: 10050;
                background: rgba(16, 36, 58, 0.78);
                backdrop-filter: blur(8px);
                display: none;
                align-items: flex-start;
                justify-content: center;
                padding: 5vh 16px;
                overflow-y: auto;
            }
            .hfh-modal-backdrop.open {
                display: flex;
            }
            .hfh-drawer-backdrop {
                position: fixed;
                inset: 0;
                z-index: 10060;
                background: rgba(16, 36, 58, 0.65);
                backdrop-filter: blur(6px);
                display: none;
                justify-content: flex-end;
            }
            .hfh-drawer-backdrop.open {
                display: flex;
            }
        `;
        document.head.appendChild(st);
    }

    function getProducts() {
        if (Array.isArray(window.DELAW_PRODUCTS) && window.DELAW_PRODUCTS.length) return window.DELAW_PRODUCTS;
        if (Array.isArray(window.HORLLARX_PRODUCTS) && window.HORLLARX_PRODUCTS.length) return window.HORLLARX_PRODUCTS;
        return Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
    }

    function getCategories() {
        const list = window.DELAW_CATEGORIES || window.HORLLARX_CATEGORIES || [];
        return Array.isArray(list) ? list.map(c => c.name || c) : [];
    }

    function mountSearchModal() {
        if (document.getElementById('hfh-search-modal')) return;
        const modal = document.createElement('div');
        modal.id = 'hfh-search-modal';
        modal.className = 'hfh-modal-backdrop';
        modal.innerHTML = `
            <div class="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden" onclick="event.stopPropagation()">
                <div class="p-5 md:p-6 bg-[#10243A] text-white flex items-center justify-between gap-4">
                    <div class="flex items-center gap-3 flex-1">
                        <i class="fas fa-search text-[#F28C28]"></i>
                        <input id="hfh-global-search-input" type="search" placeholder="Search Motor Rewinding, Hybrid Solar Inverter, Pumping Machine, Washing Machine, Wiring..." class="w-full bg-transparent text-white placeholder-slate-300 text-sm md:text-base font-semibold focus:outline-none">
                    </div>
                    <button type="button" id="hfh-search-close" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" aria-label="Close Search">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
                    <select id="hfh-gs-cat" class="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700">
                        <option value="All">All Engineering Services</option>
                    </select>
                    <span class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                        <i class="fab fa-whatsapp text-emerald-600 mr-1"></i> Live Quote via WhatsApp (08167404788)
                    </span>
                    <a id="hfh-gs-viewall" href="shop.html" class="ml-auto text-xs font-black uppercase tracking-wider text-[#F28C28] hover:underline">Open Full Service Catalog &rarr;</a>
                </div>
                <div id="hfh-gs-results" class="p-5 max-h-[60vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
            </div>
        `;
        document.body.appendChild(modal);

        const catSel = document.getElementById('hfh-gs-cat');
        getCategories().forEach(c => {
            const opt = document.createElement('option');
            opt.value = c;
            opt.textContent = c;
            catSel.appendChild(opt);
        });

        const input = document.getElementById('hfh-global-search-input');
        const resultsEl = document.getElementById('hfh-gs-results');
        const viewAllEl = document.getElementById('hfh-gs-viewall');

        function renderResults() {
            const prods = getProducts();
            const q = (input.value || '').trim().toLowerCase();
            const cat = catSel.value;

            const params = new URLSearchParams();
            if (q) params.set('q', q);
            if (cat && cat !== 'All') params.set('cat', cat);
            viewAllEl.href = 'shop.html' + (params.toString() ? '?' + params.toString() : '');

            const filtered = prods.filter(p => {
                const catOk = cat === 'All' || p.category === cat;
                const hay = [p.name, p.category, p.type, p.desc, p.fabric, (p.colors || []).map(c => c.name || c).join(' ')].join(' ').toLowerCase();
                const qOk = !q || hay.includes(q);
                return catOk && qOk;
            }).slice(0, 12);

            if (!filtered.length) {
                resultsEl.innerHTML = `<div class="col-span-full text-center py-10 text-slate-400 text-sm font-semibold">No matching engineering services found. Try another keyword or call 08167404788 for a custom inspection quote.</div>`;
                return;
            }

            resultsEl.innerHTML = filtered.map(p => `
                <div class="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 hover:border-[#F28C28] transition bg-white">
                    <a href="shop-single.html?id=${encodeURIComponent(p.id)}" class="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                        <img src="${esc(p.img || FALLBACK_IMG)}" alt="${esc(p.name)}" class="w-full h-full object-cover">
                    </a>
                    <div class="min-w-0 flex-1">
                        <div class="text-[10px] font-black uppercase tracking-wider text-[#F28C28]">${esc(p.category)}</div>
                        <a href="shop-single.html?id=${encodeURIComponent(p.id)}" class="block text-xs font-extrabold text-slate-900 truncate hover:text-[#F28C28]">${esc(p.name)}</a>
                        <div class="text-[11px] font-bold text-[#10243A] mt-0.5"><i class="fab fa-whatsapp text-emerald-600 mr-1"></i>Live Quote via WhatsApp</div>
                    </div>
                    <button type="button" data-quote-id="${esc(p.id)}" class="px-3 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] text-white text-[10px] font-black uppercase shrink-0">Request Quote</button>
                </div>
            `).join('');
        }

        resultsEl.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-quote-id]');
            if (!btn) return;
            const pid = btn.getAttribute('data-quote-id');
            const p = getProducts().find(x => x.id === pid);
            closeSearchModal();
            if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                window.DelawQuoteEngine.openQuoteModal(p || { id: pid });
            } else if (window.requestServiceQuote) {
                window.requestServiceQuote(p || pid);
            } else if (window.addToCart && p) {
                window.addToCart(p.id, p.name, 0, p.img || FALLBACK_IMG, 1);
            }
        });

        input.addEventListener('input', renderResults);
        catSel.addEventListener('change', renderResults);

        modal.addEventListener('click', closeSearchModal);
        document.getElementById('hfh-search-close').addEventListener('click', closeSearchModal);
        renderResults();
    }

    function openSearchModal(initialQuery) {
        mountSearchModal();
        const modal = document.getElementById('hfh-search-modal');
        const input = document.getElementById('hfh-global-search-input');
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
        if (typeof initialQuery === 'string') {
            input.value = initialQuery;
            input.dispatchEvent(new Event('input'));
        }
        setTimeout(() => input.focus(), 50);
    }

    function closeSearchModal() {
        const modal = document.getElementById('hfh-search-modal');
        if (modal) modal.classList.remove('open');
        document.body.style.overflow = '';
    }

    function mountWishlistDrawer() {
        if (document.getElementById('hfh-wishlist-drawer')) return;
        const drawer = document.createElement('div');
        drawer.id = 'hfh-wishlist-drawer';
        drawer.className = 'hfh-drawer-backdrop';
        drawer.innerHTML = `
            <div class="w-full max-w-md bg-white h-full shadow-2xl flex flex-col" onclick="event.stopPropagation()">
                <div class="p-6 bg-[#10243A] text-white flex items-center justify-between">
                    <div>
                        <span class="text-[10px] font-black uppercase tracking-[0.2em] text-[#F28C28]">Saved Specifications</span>
                        <h3 class="text-lg font-black mt-0.5">Saved Engineering Services</h3>
                    </div>
                    <button type="button" id="hfh-wish-close" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" aria-label="Close Saved Services">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="hfh-wish-items" class="flex-1 overflow-y-auto p-5 space-y-3"></div>
                <div class="p-5 border-t border-slate-200 bg-slate-50 flex gap-3">
                    <a href="shop.html" class="flex-1 text-center py-3 rounded-xl border border-slate-300 text-slate-800 text-xs font-black uppercase tracking-wider hover:bg-white">Browse Services</a>
                    <a href="cart.html" class="flex-1 text-center py-3 rounded-xl bg-[#10243A] text-white text-xs font-black uppercase tracking-wider hover:bg-[#F28C28]">Quote Request</a>
                </div>
            </div>
        `;
        document.body.appendChild(drawer);
        drawer.addEventListener('click', closeWishlistDrawer);
        document.getElementById('hfh-wish-close').addEventListener('click', closeWishlistDrawer);
    }

    function renderWishlistItems() {
        const host = document.getElementById('hfh-wish-items');
        if (!host) return;
        const list = (window.HorllarxCart && window.HorllarxCart.getWishlist()) || [];
        if (!list.length) {
            host.innerHTML = `
                <div class="text-center py-16 text-slate-400">
                    <i class="far fa-bookmark text-4xl mb-3 block text-slate-300"></i>
                    <p class="text-sm font-bold text-slate-600">No saved services yet.</p>
                    <p class="text-xs mt-1">Bookmark any repair, rewinding, or solar package to compare later.</p>
                </div>
            `;
            return;
        }
        host.innerHTML = list.map(item => `
            <div class="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-white">
                <a href="shop-single.html?id=${encodeURIComponent(item.id)}" class="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                    <img src="${esc(item.img || FALLBACK_IMG)}" alt="${esc(item.name)}" class="w-full h-full object-cover">
                </a>
                <div class="min-w-0 flex-1">
                    <div class="text-[10px] font-black uppercase text-[#F28C28]">${esc(item.category || 'Engineering')}</div>
                    <a href="shop-single.html?id=${encodeURIComponent(item.id)}" class="block text-xs font-extrabold text-slate-900 truncate">${esc(item.name)}</a>
                    <div class="text-[11px] font-bold text-[#10243A] mt-0.5"><i class="fab fa-whatsapp text-emerald-600 mr-1"></i>Live Quote via WhatsApp</div>
                </div>
                <div class="flex flex-col gap-1.5 shrink-0">
                    <button type="button" data-wish-quote="${esc(item.id)}" class="px-2.5 py-1.5 rounded-lg bg-[#10243A] hover:bg-[#F28C28] text-white text-[10px] font-black uppercase">Request Quote</button>
                    <button type="button" data-wish-remove="${esc(item.id)}" class="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-[10px] font-bold">Remove</button>
                </div>
            </div>
        `).join('');

        if (!host.dataset.dlqWishBound) {
            host.dataset.dlqWishBound = '1';
            host.addEventListener('click', (e) => {
                const qBtn = e.target.closest('[data-wish-quote]');
                if (qBtn) {
                    const pid = qBtn.getAttribute('data-wish-quote');
                    const prod = getProducts().find(x => x.id === pid) || ((window.HorllarxCart && window.HorllarxCart.getWishlist()) || []).find(x => x.id === pid);
                    closeWishlistDrawer();
                    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                        window.DelawQuoteEngine.openQuoteModal(prod || { id: pid });
                    } else if (window.requestServiceQuote) {
                        window.requestServiceQuote(prod || pid);
                    }
                    return;
                }
                const rBtn = e.target.closest('[data-wish-remove]');
                if (rBtn && window.HorllarxCart) {
                    const pid = rBtn.getAttribute('data-wish-remove');
                    const current = (window.HorllarxCart.getWishlist() || []).find(x => x.id === pid) || { id: pid, name: 'Service' };
                    window.HorllarxCart.toggleWishlist(current);
                }
            });
        }
    }

    function openWishlistDrawer() {
        mountWishlistDrawer();
        renderWishlistItems();
        document.getElementById('hfh-wishlist-drawer').classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeWishlistDrawer() {
        const d = document.getElementById('hfh-wishlist-drawer');
        if (d) d.classList.remove('open');
        document.body.style.overflow = '';
    }

    function init() {
        injectStyles();

        document.addEventListener('click', (e) => {
            if (e.target.closest('[data-open-search], .open-search-btn')) {
                e.preventDefault();
                openSearchModal('');
            }
            if (e.target.closest('[data-open-wishlist], .open-wishlist-btn, .wishlist-icon > a')) {
                e.preventDefault();
                openWishlistDrawer();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeSearchModal();
                closeWishlistDrawer();
            }
        });

        const menuBtn = document.getElementById('mobile-menu-btn');
        const drawer = document.getElementById('mobile-nav-drawer');
        if (menuBtn && drawer && !menuBtn.dataset.hfhBound) {
            menuBtn.dataset.hfhBound = '1';
            menuBtn.addEventListener('click', () => {
                const isHidden = drawer.classList.toggle('hidden');
                menuBtn.setAttribute('aria-expanded', String(!isHidden));
            });
        }

        window.addEventListener('horllarxWishlistUpdated', renderWishlistItems);
        window.addEventListener('auraCurrencyChanged', renderWishlistItems);
    }

    document.addEventListener('DOMContentLoaded', init);

    window.HorllarxUI = {
        openSearch: openSearchModal,
        closeSearch: closeSearchModal,
        openWishlist: openWishlistDrawer,
        closeWishlist: closeWishlistDrawer
    };
})(window, document);
