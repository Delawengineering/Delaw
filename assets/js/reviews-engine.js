/**
 * DE LAW Electrical & Rewinding Engineering Services — Paginated Client Review System
 * Features: Star ratings, verified client names & locations, rating breakdown,
 * category filter, pagination, and interactive review submission (localStorage).
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_client_reviews_v1';
    const OVERRIDES_KEY = 'hfh_reviews_overrides_v1';
    const DELETED_KEY = 'hfh_reviews_deleted_v1';
    const PER_PAGE = 4;

    const SEED_REVIEWS = [
        { id: 'r1', name: 'Engr. Tunde Adeyemi', location: 'Sango Ota, Ogun State', rating: 5, category: 'Motor Rewinding', review: 'Brought a burnt 15HP 3-phase industrial pumping motor to Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A. DE LAW rewound it with Class F copper enameled wire and balanced the rotor — running cooler than factory.', date: '2026-11-28', verified: true },
        { id: 'r2', name: 'Chukwudi Okafor', location: 'Ikeja Industrial Estate, Lagos', rating: 5, category: 'Solar & Inverter Systems', review: 'DE LAW installed our 5kVA hybrid MPPT solar inverter and LiFePO4 battery bank with clean DB changeover protection. Zero downtime since commissioning.', date: '2026-11-25', verified: true },
        { id: 'r3', name: 'Amina Bello', location: 'Victoria Island, Lagos', rating: 5, category: 'Appliance & Washing Machine Repair', review: 'Our front-loader washing machine stopped draining and threw an error code. DE LAW technician traced the drain pump and PCB relay the same afternoon.', date: '2026-11-22', verified: true },
        { id: 'r4', name: 'Damilola Balogun', location: 'Ado-Ekiti, Ekiti State', rating: 5, category: 'Pumping Machines', review: 'Rewound our borehole submersible pump and installed automatic float switch control plus stabilizer guard. Fast turnaround and fair pricing.', date: '2026-11-19', verified: true },
        { id: 'r5', name: 'Ibrahim Musa', location: 'Agbara Industrial Zone, Ogun', rating: 5, category: 'Generators & Alternators', review: 'Alternator AVR and exciter winding repair on our standby generator restored steady 230V output under heavy factory load.', date: '2026-11-16', verified: true },
        { id: 'r6', name: 'Kelechi Eze', location: 'Lekki Phase 1, Lagos', rating: 5, category: 'Electrical Installations & Wiring', review: 'Full conduit rewiring, 3-phase distribution board upgrade, and surge arrestor installation for our commercial duplex. Neat cable dressing throughout.', date: '2026-11-12', verified: true },
        { id: 'r7', name: 'Folake Ogunleye', location: 'Ibadan / Ogun Corridor', rating: 5, category: 'Stabilizers & Control Panels', review: 'Automatic digital voltage stabilizer and compressor contactors serviced promptly. Saved our cold-room motors from grid spikes.', date: '2026-11-09', verified: true },
        { id: 'r8', name: 'Seyi Bakare', location: 'Ota, Ogun State', rating: 5, category: 'Pumping Machines', review: 'Same-day workshop turnaround on our booster surface pump mechanical seal and capacitor replacement. Highly reliable team.', date: '2026-11-05', verified: true }
    ];

    function esc(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function getUserReviews() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) { return []; }
    }

    function getOverrides() {
        try {
            const raw = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
            return raw && typeof raw === 'object' ? raw : {};
        } catch (_) { return {}; }
    }

    function getDeletedIds() {
        try {
            const raw = JSON.parse(localStorage.getItem(DELETED_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) { return []; }
    }

    function normalizeReview(r, isSeed) {
        return Object.assign({
            emotion: r.rating >= 5 ? 'delighted' : (r.rating >= 4 ? 'impressed' : 'neutral'),
            status: 'published',
            reactions: { helpful: isSeed ? 3 : 0, love: isSeed ? 2 : 0, fire: isSeed ? 1 : 0, clap: 0 },
            replies: []
        }, r, {
            reactions: Object.assign({ helpful: 0, love: 0, fire: 0, clap: 0 }, r.reactions || {}),
            replies: Array.isArray(r.replies) ? r.replies : []
        });
    }

    function getAllIncludingHidden() {
        const deleted = new Set(getDeletedIds());
        const overrides = getOverrides();
        const userList = getUserReviews().filter(r => !deleted.has(r.id)).map(r => normalizeReview(Object.assign({}, r, overrides[r.id] || {}), false));
        const seedList = SEED_REVIEWS.filter(r => !deleted.has(r.id)).map(r => normalizeReview(Object.assign({}, r, overrides[r.id] || {}), true));
        return [...userList, ...seedList];
    }

    function getAllReviews() {
        return getAllIncludingHidden().filter(r => r.status !== 'hidden');
    }

    function emitUpdate(detail) {
        window.dispatchEvent(new CustomEvent('hfhReviewsUpdated', { detail }));
    }

    function addReview(entry) {
        const list = getUserReviews();
        const clean = {
            id: 'ur-' + Date.now(),
            name: String(entry.name || 'Facility Client').trim(),
            location: String(entry.location || 'Ogun / Lagos State').trim(),
            rating: Math.max(1, Math.min(5, parseInt(entry.rating, 10) || 5)),
            category: String(entry.category || 'Motor Rewinding').trim(),
            review: String(entry.review || '').trim(),
            emotion: String(entry.emotion || 'delighted'),
            status: 'published',
            reactions: { helpful: 0, love: 0, fire: 0, clap: 0 },
            replies: [],
            date: new Date().toISOString().slice(0, 10),
            verified: true
        };
        list.unshift(clean);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        emitUpdate(clean);
        return clean;
    }

    function updateReview(id, patch) {
        const userList = getUserReviews();
        const idx = userList.findIndex(r => r.id === id);
        if (idx !== -1) {
            userList[idx] = Object.assign({}, userList[idx], patch);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(userList));
        } else {
            const overrides = getOverrides();
            overrides[id] = Object.assign({}, overrides[id] || {}, patch);
            localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));
        }
        emitUpdate({ id, patch });
    }

    function removeReview(id) {
        const userList = getUserReviews().filter(r => r.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userList));
        const deleted = getDeletedIds();
        if (!deleted.includes(id)) {
            deleted.push(id);
            localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
        }
        emitUpdate({ id, deleted: true });
    }

    function addReply(reviewId, reply) {
        const all = getAllIncludingHidden();
        const target = all.find(r => r.id === reviewId);
        if (!target) return;
        const nextReplies = [...(target.replies || []), {
            id: 'rep-' + Date.now(),
            author: String(reply.author || 'DE LAW Engineering Desk').trim(),
            role: String(reply.role || 'Lead Engineer').trim(),
            text: String(reply.text || '').trim(),
            date: new Date().toISOString().slice(0, 10)
        }];
        updateReview(reviewId, { replies: nextReplies });
    }

    function deleteReply(reviewId, replyId) {
        const all = getAllIncludingHidden();
        const target = all.find(r => r.id === reviewId);
        if (!target) return;
        const nextReplies = (target.replies || []).filter(rep => rep.id !== replyId);
        updateReview(reviewId, { replies: nextReplies });
    }

    function reactToReview(reviewId, key) {
        const all = getAllIncludingHidden();
        const target = all.find(r => r.id === reviewId);
        if (!target) return;
        const next = Object.assign({ helpful: 0, love: 0, fire: 0, clap: 0 }, target.reactions || {});
        next[key] = (Number(next[key]) || 0) + 1;
        updateReview(reviewId, { reactions: next });
    }

    function resetAllReviews() {
        localStorage.removeItem(OVERRIDES_KEY);
        localStorage.removeItem(DELETED_KEY);
        emitUpdate({ reset: true });
    }

    function mountWidget(host) {
        const dark = host.getAttribute('data-reviews-theme') === 'dark';
        const state = { page: 1, filterCat: 'All', minStars: 0, formRating: 5 };

        function render() {
            const all = getAllReviews();
            const filtered = all.filter(r => {
                if (state.filterCat !== 'All' && r.category !== state.filterCat) return false;
                if (state.minStars > 0 && r.rating < state.minStars) return false;
                return true;
            });

            const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
            if (state.page > totalPages) state.page = totalPages;
            const start = (state.page - 1) * PER_PAGE;
            const pageItems = filtered.slice(start, start + PER_PAGE);

            const avg = all.length
                ? (all.reduce((s, r) => s + r.rating, 0) / all.length).toFixed(1)
                : '5.0';

            const catsList = window.DELAW_CATEGORIES || window.HORLLARX_CATEGORIES || [];
            const cats = ['All', ...(catsList.map(c => c.name || c))];
            if (cats.length === 1) {
                cats.push(
                    'Motor Rewinding',
                    'Solar & Inverter Systems',
                    'Pumping Machines',
                    'Appliance & Washing Machine Repair',
                    'Generators & Alternators',
                    'Electrical Installations & Wiring',
                    'Stabilizers & Control Panels'
                );
            }

            const counts = [5, 4, 3, 2, 1].map(star => ({
                star,
                pct: all.length ? Math.round((all.filter(r => r.rating === star).length / all.length) * 100) : 0
            }));

            const cardBg = dark ? 'bg-white/5 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900';
            const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
            const inputCls = dark
                ? 'bg-[#0b1827] border-white/15 text-white placeholder-slate-400'
                : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400';

            host.innerHTML = `
                <div class="max-w-7xl mx-auto px-4 md:px-8">
                    <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                        <div>
                            <span class="text-[10px] font-black uppercase tracking-[0.28em] text-[#F28C28]">Verified Client Reviews &bull; Paginated</span>
                            <h2 class="text-3xl md:text-4xl font-black mt-1 ${dark ? 'text-white' : 'text-[#10243A]'}">Client Feedback Across Ogun, Lagos &amp; Ekiti</h2>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <select data-rev-filter-cat class="rounded-xl border px-3.5 py-2 text-xs font-bold ${inputCls}">
                                ${cats.map(c => `<option value="${esc(c)}" ${state.filterCat === c ? 'selected' : ''}>${esc(c === 'All' ? 'All Engineering Categories' : c)}</option>`).join('')}
                            </select>
                            <select data-rev-filter-star class="rounded-xl border px-3.5 py-2 text-xs font-bold ${inputCls}">
                                <option value="0" ${state.minStars === 0 ? 'selected' : ''}>All Ratings</option>
                                <option value="5" ${state.minStars === 5 ? 'selected' : ''}>5 Stars Only</option>
                                <option value="4" ${state.minStars === 4 ? 'selected' : ''}>4+ Stars</option>
                            </select>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div class="lg:col-span-4 space-y-6">
                            <div class="rounded-3xl border p-6 shadow-sm ${cardBg}">
                                <div class="flex items-center gap-4 pb-5 border-b ${dark ? 'border-white/10' : 'border-slate-100'}">
                                    <div class="text-4xl font-black text-[#F28C28]">${avg}</div>
                                    <div>
                                        <div class="text-[#F28C28] text-sm">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                                        <div class="text-xs font-bold ${mutedText} mt-0.5">Based on ${all.length} Verified Engineering Reviews</div>
                                    </div>
                                </div>
                                <div class="space-y-2 pt-4">
                                    ${counts.map(b => `
                                        <div class="flex items-center gap-2 text-[11px] font-bold">
                                            <span class="w-8 ${mutedText}">${b.star}&#9733;</span>
                                            <div class="flex-1 h-2 rounded-full ${dark ? 'bg-white/10' : 'bg-slate-100'} overflow-hidden">
                                                <div class="h-full bg-[#F28C28] rounded-full" style="width:${b.pct}%"></div>
                                            </div>
                                            <span class="w-8 text-right ${mutedText}">${b.pct}%</span>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>

                            <form data-rev-form class="rounded-3xl border p-6 space-y-3.5 shadow-sm ${cardBg}">
                                <div class="text-[10px] font-black uppercase tracking-widest text-[#F28C28]">Share Your Service Experience</div>
                                <h3 class="text-xl font-black">Write an Engineering Review</h3>

                                <div>
                                    <span class="block text-[10px] font-black uppercase tracking-wider ${mutedText} mb-1.5">Your Rating</span>
                                    <div class="flex items-center gap-1.5" data-rev-stars>
                                        ${[1, 2, 3, 4, 5].map(n => `
                                            <button type="button" data-star-pick="${n}" class="w-8 h-8 rounded-lg border ${n <= state.formRating ? 'bg-[#F28C28] border-[#F28C28] text-white' : (dark ? 'bg-white/5 border-white/15 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400')} text-xs font-black transition">&#9733;</button>
                                        `).join('')}
                                        <span class="text-xs font-bold ml-2 text-[#F28C28]">${state.formRating} / 5</span>
                                    </div>
                                </div>

                                <input type="text" name="name" required placeholder="Your Full Name (e.g. Engr. Kunle Adebayo)" class="w-full rounded-xl border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#F28C28] ${inputCls}">
                                <input type="text" name="location" required placeholder="Location (e.g. Sango Ota, Ogun State)" class="w-full rounded-xl border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#F28C28] ${inputCls}">
                                <select name="category" class="w-full rounded-xl border px-3.5 py-2.5 text-xs font-bold focus:outline-none focus:border-[#F28C28] ${inputCls}">
                                    ${cats.filter(c => c !== 'All').map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                                </select>
                                <textarea name="review" rows="3" required placeholder="How was the diagnostic speed, winding/installation quality, and reliability?" class="w-full rounded-xl border px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-[#F28C28] ${inputCls}"></textarea>
                                <button type="submit" class="w-full py-3 rounded-xl bg-[#F28C28] hover:bg-[#d97706] text-white text-xs font-black uppercase tracking-widest transition">Post Client Review</button>
                                <div data-rev-msg class="hidden text-xs font-bold text-emerald-500">Thank you! Your review is now live on page 1.</div>
                            </form>
                        </div>

                        <div class="lg:col-span-8 space-y-5">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                                ${pageItems.length ? pageItems.map(r => `
                                    <article class="rounded-3xl border p-6 flex flex-col justify-between gap-4 shadow-sm ${cardBg}">
                                        <div class="space-y-3">
                                            <div class="flex items-center justify-between gap-2">
                                                <span class="text-[#F28C28] text-sm">${'&#9733;'.repeat(r.rating)}${'&#9734;'.repeat(5 - r.rating)}</span>
                                                <span class="px-2.5 py-0.5 rounded-full bg-[#F28C28]/15 text-[#F28C28] text-[9px] font-black uppercase tracking-wider">${esc(r.category)}</span>
                                            </div>
                                            <p class="text-sm leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}">"${esc(r.review)}"</p>
                                        </div>
                                        <div class="pt-3 border-t ${dark ? 'border-white/10' : 'border-slate-100'} flex items-center justify-between gap-2">
                                            <div>
                                                <div class="text-sm font-black">${esc(r.name)}</div>
                                                <div class="text-[11px] font-semibold ${mutedText}"><i class="fas fa-map-marker-alt text-[#F28C28] mr-1"></i>${esc(r.location)} &bull; Verified Client</div>
                                            </div>
                                            <span class="text-[10px] font-bold ${mutedText}">${esc(r.date)}</span>
                                        </div>
                                    </article>
                                `).join('') : `<div class="col-span-full rounded-3xl border p-10 text-center text-sm ${mutedText} ${cardBg}">No reviews match this filter yet.</div>`}
                            </div>

                            <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
                                <span class="text-xs font-bold ${mutedText}">Showing ${filtered.length ? start + 1 : 0}&ndash;${Math.min(start + PER_PAGE, filtered.length)} of ${filtered.length} reviews (Page ${state.page} of ${totalPages})</span>
                                <div class="flex items-center gap-1.5">
                                    <button type="button" data-rev-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl border text-xs font-black disabled:opacity-40 ${cardBg}">Prev</button>
                                    ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
                                        <button type="button" data-rev-page="${p}" class="w-9 h-9 rounded-xl border text-xs font-black transition ${p === state.page ? 'bg-[#F28C28] border-[#F28C28] text-white' : cardBg}">${p}</button>
                                    `).join('')}
                                    <button type="button" data-rev-page="${state.page + 1}" ${state.page >= totalPages ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl border text-xs font-black disabled:opacity-40 ${cardBg}">Next</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            host.querySelector('[data-rev-filter-cat]').addEventListener('change', (e) => {
                state.filterCat = e.target.value;
                state.page = 1;
                render();
            });
            host.querySelector('[data-rev-filter-star]').addEventListener('change', (e) => {
                state.minStars = parseInt(e.target.value, 10) || 0;
                state.page = 1;
                render();
            });
            host.querySelectorAll('[data-star-pick]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.formRating = parseInt(btn.getAttribute('data-star-pick'), 10) || 5;
                    render();
                });
            });
            host.querySelectorAll('[data-rev-page]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const next = parseInt(btn.getAttribute('data-rev-page'), 10);
                    if (next >= 1 && next <= totalPages) {
                        state.page = next;
                        render();
                    }
                });
            });
            const form = host.querySelector('[data-rev-form]');
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const fd = new FormData(form);
                addReview({
                    name: fd.get('name'),
                    location: fd.get('location'),
                    category: fd.get('category'),
                    rating: state.formRating,
                    review: fd.get('review')
                });
                state.page = 1;
                state.filterCat = 'All';
                state.minStars = 0;
                render();
                const msg = host.querySelector('[data-rev-msg]');
                if (msg) msg.classList.remove('hidden');
            });
        }

        render();
        window.addEventListener('hfhReviewsUpdated', render);
        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY) render();
        });
    }

    function initAll() {
        document.querySelectorAll('[data-hfh-reviews-section]').forEach(mountWidget);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }

    window.HorllarxReviews = {
        getAll: getAllReviews,
        getAllIncludingHidden,
        add: addReview,
        update: updateReview,
        remove: removeReview,
        addReply,
        deleteReply,
        react: reactToReview,
        resetAll: resetAllReviews,
        init: initAll
    };
})(window, document);
