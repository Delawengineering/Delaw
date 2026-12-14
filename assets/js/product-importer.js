/**
 * DE LAW Electrical & Rewinding Engineering Services — Admin Bulk Service & Catalog Importer Controller
 */
(function (window, document) {
    'use strict';

    let readyProducts = [];
    let authStatus = { ok: false, mode: 'checking' };

    const SAMPLE_MANIFEST = [
        {
            name: '3-Phase Industrial Electric Motor Rewinding (Class-F Copper)',
            category: 'Motor Rewinding & Coil Repairs',
            subcategory: 'Industrial Rewinding',
            price: 95000,
            originalPrice: 115000,
            img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
            description: 'Complete stator stripping, Class-F enamelled copper rewinding, varnish baking, bearing replacement, and Megger load verification.',
            sizes: ['1HP – 5HP', '7.5HP – 15HP', '20HP+'],
            colors: ['Class-F Copper Spec'],
            stock_qty: 10,
            is_featured: true,
            is_new_arrival: true,
            image_source_url: 'local://public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg',
            image_attribution: 'DE LAW Electrical & Rewinding Engineering Services'
        },
        {
            name: '5kVA Hybrid Solar Inverter & 5kWh LiFePO4 Installation',
            category: 'Solar & Inverter Systems',
            subcategory: 'Hybrid Solar Packages',
            price: 1950000,
            originalPrice: 2150000,
            img: 'public/assets/aistudio/inverter__5__a660e573.jpg',
            description: 'Turnkey wall-mounted hybrid solar inverter and lithium battery setup with DC/AC isolator and digital surge protection.',
            sizes: ['5kVA / 5kWh', '5kVA / 10kWh'],
            colors: ['LiFePO4 Lithium'],
            stock_qty: 6,
            is_featured: true,
            is_new_arrival: true,
            image_source_url: 'local://public/assets/aistudio/inverter__5__a660e573.jpg',
            image_attribution: 'DE LAW Electrical & Rewinding Engineering Services'
        }
    ];

    function toast(msg, isErr) {
        const el = document.getElementById('imp-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-[#10243A] text-white border-[#F28C28]/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3400);
    }

    function normalizeName(n) {
        return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    }

    function catCode(c) {
        return (String(c || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)) || 'GEN';
    }

    async function checkAuth() {
        const badge = document.getElementById('imp-auth-badge');
        if (!window.HFHSupabase || !badge) return;
        authStatus = await window.HFHSupabase.requireAdmin();
        badge.textContent = authStatus.ok
            ? (authStatus.mode === 'supabase-admin' ? 'Admin Verified' : 'Local Dev Mode')
            : 'Access Locked';
    }

    function runDedupeCheck() {
        const existing = typeof window.getKediFullCatalog === 'function' ? window.getKediFullCatalog() : [];
        document.getElementById('rep-existing').textContent = existing.length;

        let candidates = [];
        try {
            candidates = JSON.parse(document.getElementById('imp-json').value || '[]');
            if (!Array.isArray(candidates)) throw new Error('JSON must be an array.');
        } catch (err) {
            toast('Invalid JSON: ' + err.message, true);
            return;
        }

        const seenNames = new Set(existing.map(p => normalizeName(p.name)));
        const seenSkus = new Set(existing.map(p => String(p.sku || p.id || '').toUpperCase()).filter(Boolean));
        const seenImgs = new Set(existing.map(p => String(p.img || '').trim()).filter(Boolean));

        readyProducts = [];
        let dups = 0;
        let invalid = 0;
        const cats = {};
        let seq = existing.length + 1;

        for (const item of candidates) {
            const name = String(item.name || '').trim();
            const desc = String(item.description || '').trim();
            const category = String(item.category || '').trim();
            const img = String(item.img || item.image_url || '').trim();
            const price = Number(item.price || item.price_ngn || 0);

            if (!name || !desc || !category || !img || !Number.isFinite(price) || price <= 0) {
                invalid++;
                continue;
            }
            const norm = normalizeName(name);
            let sku = String(item.sku || '').trim().toUpperCase();
            if (!sku) {
                sku = `DLW-${catCode(category)}-${String(seq++).padStart(4, '0')}`;
                while (seenSkus.has(sku)) sku = `DLW-${catCode(category)}-${String(seq++).padStart(4, '0')}`;
            }

            if (seenNames.has(norm) || seenSkus.has(sku) || seenImgs.has(img)) {
                dups++;
                continue;
            }
            seenNames.add(norm);
            seenSkus.add(sku);
            seenImgs.add(img);

            readyProducts.push({
                id: item.id || sku.toLowerCase(),
                sku,
                name,
                category,
                subcategory: item.subcategory || category,
                type: item.subcategory || category,
                price,
                originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
                img,
                gallery: Array.isArray(item.gallery) ? item.gallery : [img],
                description: desc,
                sizes: Array.isArray(item.sizes) ? item.sizes : ['Single-Phase', 'Three-Phase', 'Custom Quote'],
                colors: Array.isArray(item.colors) ? item.colors : ['Standard Spec'],
                stock_qty: Number(item.stock_qty ?? 20),
                availability: 'In Stock',
                is_active: true,
                is_featured: Boolean(item.is_featured),
                is_new_arrival: Boolean(item.is_new_arrival ?? true),
                is_best_seller: Boolean(item.is_best_seller),
                image_source_url: item.image_source_url || '',
                image_attribution: item.image_attribution || ''
            });
            cats[category] = (cats[category] || 0) + 1;
        }

        document.getElementById('rep-ready').textContent = readyProducts.length;
        document.getElementById('rep-dups').textContent = dups;
        document.getElementById('rep-invalid').textContent = invalid;
        document.getElementById('rep-cats').innerHTML = Object.entries(cats).length
            ? Object.entries(cats).map(([k, v]) => `<div class="flex justify-between py-1 border-b border-stone-100"><span>${k}</span><strong>${v}</strong></div>`).join('')
            : '<div class="text-stone-400">No valid non-duplicate products found.</div>';

        document.getElementById('btn-commit-supabase').disabled = !readyProducts.length;
        document.getElementById('btn-export-js').disabled = !readyProducts.length;
        toast(`Check complete: ${readyProducts.length} ready, ${dups} duplicates skipped.`);
    }

    async function commitToSupabase() {
        if (!readyProducts.length) return;
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) {
            toast('Supabase is not configured. Use "Export as products-imported.js" or configure supabase-config.local.js.', true);
            return;
        }
        const sb = await window.HFHSupabase.getClient();
        const rows = readyProducts.map(r => ({
            id: r.id,
            sku: r.sku,
            name: r.name,
            category: r.category,
            subcategory: r.subcategory,
            type: r.type,
            price_ngn: r.price,
            original_price_ngn: r.originalPrice || null,
            stock_qty: r.stock_qty,
            availability: r.availability,
            img: r.img,
            gallery: r.gallery,
            description: r.description,
            sizes: r.sizes,
            colors: r.colors,
            is_active: true,
            is_featured: r.is_featured,
            is_new_arrival: r.is_new_arrival,
            is_best_seller: r.is_best_seller,
            image_source_url: r.image_source_url,
            image_attribution: r.image_attribution
        }));

        const { error } = await sb.from('products').upsert(rows, { onConflict: 'id' });
        if (error) {
            toast('Supabase error: ' + error.message, true);
            return;
        }
        toast(`Imported ${rows.length} products to Supabase!`);
    }

    function exportJs() {
        if (!readyProducts.length) return;
        const content = `window.DELAW_IMPORTED_SERVICES = ${JSON.stringify(readyProducts, null, 2)};\nwindow.HORLLARX_IMPORTED_PRODUCTS = window.DELAW_IMPORTED_SERVICES;\n`;
        const blob = new Blob([content], { type: 'application/javascript;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'products-imported.js';
        a.click();
        URL.revokeObjectURL(url);
    }

    /* ── Staged Engineering Equipment & Service Draft Review Studio ───── */
    const LOCAL_DRAFTS_KEY = 'hfh_admin_product_drafts_v1';
    let draftEntries = [];

    function esc(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function resolvePreviewImg(src) {
        const clean = String(src || '').trim();
        if (!clean) return '../public/assets/aistudio/logo_4fbc1c26.jpg';
        if (/^(https?:|\/|\.\.\/)/i.test(clean)) return clean;
        return '../' + clean;
    }

    function saveLocalDraftState() {
        try { localStorage.setItem(LOCAL_DRAFTS_KEY, JSON.stringify(draftEntries)); } catch (_) {}
        try {
            if ('BroadcastChannel' in window) {
                const ch = new BroadcastChannel('horllarx_catalog_sync');
                ch.postMessage({ type: 'CATALOG_UPDATED' });
                ch.close();
            }
        } catch (_) {}
    }

    async function loadDraftEntries() {
        const seedList = Array.isArray(window.DELAW_STAGED_DRAFTS)
            ? window.DELAW_STAGED_DRAFTS
            : (Array.isArray(window.HORLLARX_JOGGERS_DRAFTS) ? window.HORLLARX_JOGGERS_DRAFTS : []);
        let remoteRows = [];
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            try {
                const sb = await window.HFHSupabase.getClient();
                if (sb) {
                    const { data } = await sb.from('products').select('*').in('publication_status', ['draft', 'rejected', 'published']).order('created_at', { ascending: false });
                    if (Array.isArray(data)) {
                        remoteRows = data.filter(r => r.source_folder === 'DE LAW Staged Media' || r.source_folder === 'Joggers' || r.publication_status !== 'published');
                    }
                }
            } catch (_) {}
        }

        let storedLocal = [];
        try { storedLocal = JSON.parse(localStorage.getItem(LOCAL_DRAFTS_KEY) || '[]'); } catch (_) {}

        const byId = new Map();
        for (const item of seedList) byId.set(item.id, { ...item });
        for (const item of Array.isArray(storedLocal) ? storedLocal : []) {
            byId.set(item.id, { ...(byId.get(item.id) || {}), ...item });
        }
        for (const r of remoteRows) {
            byId.set(r.id, {
                ...(byId.get(r.id) || {}),
                id: r.id,
                sku: r.sku || '',
                name: r.name,
                category: r.category,
                subcategory: r.subcategory || '',
                price: r.price_ngn > 0 ? Number(r.price_ngn) : null,
                stock_qty: r.stock_qty ?? null,
                sizes: Array.isArray(r.sizes) ? r.sizes : [],
                colors: Array.isArray(r.colors) ? r.colors : [],
                tags: Array.isArray(r.tags) ? r.tags : [],
                img: r.img,
                gallery: Array.isArray(r.gallery) ? r.gallery : [r.img],
                description: r.description || '',
                alt_text: r.seo_title || r.name || '',
                source_folder: r.source_folder || '',
                source_file_id: r.source_file_id || '',
                image_hash: r.image_hash || '',
                import_notes: r.import_notes || '',
                needs_review: Boolean(r.needs_review),
                publication_status: r.publication_status || (r.is_active ? 'published' : 'draft'),
                is_active: Boolean(r.is_active)
            });
        }
        draftEntries = Array.from(byId.values());
        renderDraftGrid();
    }

    async function syncDraftsToSupabase() {
        const seedList = Array.isArray(window.DELAW_STAGED_DRAFTS)
            ? window.DELAW_STAGED_DRAFTS
            : (Array.isArray(window.HORLLARX_JOGGERS_DRAFTS) ? window.HORLLARX_JOGGERS_DRAFTS : []);
        if (!seedList.length) {
            toast('No staged DE LAW engineering draft manifest loaded.', true);
            return;
        }
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) {
            await loadDraftEntries();
            toast(`Loaded ${draftEntries.length} DE LAW staged entries into local studio.`);
            return;
        }
        const sb = await window.HFHSupabase.getClient();
        if (!sb) return;
        const { data: existing } = await sb.from('products').select('id,image_hash,source_file_id,img');
        const seenIds = new Set((existing || []).map(x => x.id));
        const seenHashes = new Set((existing || []).map(x => x.image_hash).filter(Boolean));
        const seenFileIds = new Set((existing || []).map(x => x.source_file_id).filter(Boolean));

        const toInsert = seedList.filter(d => !seenIds.has(d.id) && !(d.image_hash && seenHashes.has(d.image_hash)) && !(d.source_file_id && seenFileIds.has(d.source_file_id)));
        if (toInsert.length) {
            const rows = toInsert.map(d => ({
                id: d.id,
                sku: d.sku || d.id.toUpperCase(),
                name: d.name,
                category: d.category || 'Solar & Inverter Systems',
                subcategory: d.subcategory || 'Engineering Equipment',
                type: d.subcategory || 'Engineering Service',
                price_ngn: 0,
                stock_qty: 0,
                availability: 'Draft',
                img: d.img,
                gallery: Array.isArray(d.gallery) ? d.gallery : [d.img],
                description: d.description || '',
                sizes: Array.isArray(d.sizes) ? d.sizes : [],
                colors: Array.isArray(d.colors) ? d.colors : [],
                tags: Array.isArray(d.tags) ? d.tags : [],
                is_active: false,
                publication_status: 'draft',
                source_folder: d.source_folder || 'DE LAW Staged Media',
                source_file_id: d.source_file_id || '',
                image_hash: d.image_hash || '',
                image_source_url: d.image_source_url || '',
                import_notes: d.import_notes || '',
                needs_review: Boolean(d.needs_review),
                seo_title: d.alt_text || d.name
            }));
            const { error } = await sb.from('products').upsert(rows, { onConflict: 'id' });
            if (error) {
                toast('Could not sync drafts: ' + error.message, true);
                return;
            }
        }
        await loadDraftEntries();
        toast(`Synced DE LAW staged drafts (${toInsert.length} new inserted, duplicates skipped).`);
    }

    function validateBeforePublish(d) {
        if (!String(d.name || '').trim()) return 'Service or equipment name is required.';
        if (!String(d.category || '').trim()) return 'Category is required.';
        if (!String(d.img || '').trim()) return 'Primary image is required.';
        if (!String(d.description || '').trim()) return 'Description is required.';
        if (!Number.isFinite(Number(d.price)) || Number(d.price) <= 0) return 'Valid service fee or price (> ₦0) is required before publishing.';
        if (!Array.isArray(d.sizes) || !d.sizes.length) return 'At least one rating/capacity option (e.g. 5kVA, 1HP) is required before publishing.';
        if (d.stock_qty === null || d.stock_qty === '' || Number(d.stock_qty) < 0) return 'Stock/slot quantity (0 or greater) must be set.';
        return null;
    }

    async function persistDraftChange(d) {
        saveLocalDraftState();
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            try {
                const sb = await window.HFHSupabase.getClient();
                const user = await window.HFHSupabase.getUser().catch(() => null);
                if (sb) {
                    const row = {
                        id: d.id,
                        sku: d.sku || d.id.toUpperCase(),
                        name: d.name,
                        category: d.category,
                        subcategory: d.subcategory || 'Engineering Equipment',
                        type: d.subcategory || d.category,
                        price_ngn: Math.max(0, Number(d.price) || 0),
                        stock_qty: Math.max(0, parseInt(d.stock_qty, 10) || 0),
                        availability: d.publication_status === 'published' ? (Number(d.stock_qty) > 0 ? 'In Stock' : 'On Request') : 'Draft',
                        img: d.img,
                        gallery: Array.isArray(d.gallery) ? d.gallery : [d.img],
                        description: d.description || '',
                        sizes: Array.isArray(d.sizes) ? d.sizes : [],
                        colors: Array.isArray(d.colors) ? d.colors : [],
                        tags: Array.isArray(d.tags) ? d.tags : [],
                        is_active: d.publication_status === 'published',
                        publication_status: d.publication_status || 'draft',
                        source_folder: d.source_folder || 'DE LAW Staged Media',
                        source_file_id: d.source_file_id || '',
                        image_hash: d.image_hash || '',
                        image_source_url: d.image_source_url || '',
                        import_notes: d.import_notes || '',
                        needs_review: Boolean(d.needs_review),
                        seo_title: d.alt_text || d.name,
                        reviewed_by: user ? user.id : null,
                        reviewed_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    };
                    const { error } = await sb.from('products').upsert(row, { onConflict: 'id' });
                    if (error) throw error;
                }
            } catch (err) {
                toast('Saved locally, Supabase sync warning: ' + (err.message || err), true);
                return;
            }
        }
    }

    function renderDraftGrid() {
        const grid = document.getElementById('draft-grid');
        const badge = document.getElementById('draft-count-badge');
        if (!grid) return;

        const q = (document.getElementById('draft-search')?.value || '').trim().toLowerCase();
        const st = document.getElementById('draft-status-filter')?.value || 'all';

        const filtered = draftEntries.filter(d => {
            if (st === 'draft' && d.publication_status !== 'draft') return false;
            if (st === 'needs_review' && !d.needs_review) return false;
            if (st === 'published' && d.publication_status !== 'published') return false;
            if (st === 'rejected' && d.publication_status !== 'rejected') return false;
            if (q && !`${d.name || ''} ${d.id || ''} ${d.source_file_id || ''} ${d.import_notes || ''}`.toLowerCase().includes(q)) return false;
            return true;
        });

        if (badge) badge.textContent = `${filtered.length} of ${draftEntries.length} entries`;

        const catalog = (typeof window.getKediFullCatalog === 'function' ? window.getKediFullCatalog() : []);
        const targetOptions = catalog.slice(0, 120).map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${esc(p.category)})</option>`).join('');

        grid.innerHTML = filtered.length
            ? filtered.map(d => {
                const stCls = d.publication_status === 'published'
                    ? 'bg-emerald-100 text-emerald-800'
                    : (d.publication_status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800');
                return `
                    <div class="p-4 rounded-2xl border ${d.needs_review ? 'border-amber-400 bg-amber-50/30' : 'border-stone-200 bg-stone-50'} space-y-3 text-xs" data-draft-card="${esc(d.id)}">
                        <div class="flex gap-3">
                            <div class="w-24 shrink-0 space-y-1.5">
                                <img src="${esc(resolvePreviewImg(d.img))}" alt="${esc(d.alt_text || d.name)}" class="w-24 h-28 rounded-xl object-cover border border-stone-200 bg-white">
                                ${Array.isArray(d.gallery) && d.gallery.length > 1 ? `<div class="text-[10px] font-bold text-stone-500 text-center">${d.gallery.length} angles</div>` : ''}
                            </div>
                            <div class="flex-1 min-w-0 space-y-1.5">
                                <div class="flex flex-wrap items-center gap-1.5">
                                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${stCls}">${esc(d.publication_status || 'draft')}</span>
                                    ${d.needs_review ? '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase">Needs Review</span>' : ''}
                                    <span class="font-mono text-[10px] text-stone-400">${esc(d.id)}</span>
                                </div>
                                <input data-df="name" value="${esc(d.name)}" class="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white font-bold">
                                <div class="grid grid-cols-2 gap-1.5">
                                    <input data-df="category" value="${esc(d.category || 'Solar & Inverter Systems')}" placeholder="Engineering Category" class="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white font-semibold">
                                    <input data-df="tags" value="${esc((d.tags || []).join(', '))}" placeholder="Tags (Solar, Rewinding...)" class="px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white">
                                </div>
                                <div class="grid grid-cols-3 gap-1.5">
                                    <input data-df="price" type="number" min="0" value="${d.price > 0 ? d.price : ''}" placeholder="Price (₦)*" class="px-2 py-1.5 rounded-lg border border-stone-200 bg-white font-bold">
                                    <input data-df="stock_qty" type="number" min="0" value="${d.stock_qty ?? ''}" placeholder="Stock*" class="px-2 py-1.5 rounded-lg border border-stone-200 bg-white font-bold">
                                    <input data-df="sku" value="${esc(d.sku || d.id.toUpperCase())}" placeholder="SKU" class="px-2 py-1.5 rounded-lg border border-stone-200 bg-white font-mono">
                                </div>
                                <div class="grid grid-cols-2 gap-1.5">
                                    <input data-df="sizes" value="${esc((d.sizes || []).join(', '))}" placeholder="Ratings: 5kVA, 1HP, Standard" class="px-2 py-1.5 rounded-lg border border-stone-200 bg-white">
                                    <input data-df="colors" value="${esc((d.colors || []).map(c => (c && c.name) || c).filter(Boolean).join(', '))}" placeholder="Spec / Brand" class="px-2 py-1.5 rounded-lg border border-stone-200 bg-white">
                                </div>
                            </div>
                        </div>

                        <textarea data-df="description" rows="2" placeholder="Factual engineering service or equipment description*" class="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white">${esc(d.description || '')}</textarea>
                        ${d.import_notes ? `<div class="text-[11px] text-stone-600 bg-white border border-stone-200 rounded-lg px-2.5 py-1.5"><strong>Audit Note:</strong> ${esc(d.import_notes)}</div>` : ''}

                        <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-stone-200">
                            <select data-assign-target class="flex-1 min-w-[160px] px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-[11px]">
                                <option value="">Assign photo to existing service gallery...</option>
                                ${targetOptions}
                            </select>
                            <button type="button" data-dact="assign" class="px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 font-bold text-[11px]">Attach</button>
                        </div>

                        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div class="text-[10px] font-mono text-stone-400 truncate max-w-[180px]">Hash: ${esc((d.image_hash || '').slice(0, 12) || 'n/a')}</div>
                            <div class="flex flex-wrap gap-1.5">
                                <button type="button" data-dact="save" class="px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 font-bold">Save Draft</button>
                                <button type="button" data-dact="publish" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black">Approve &amp; Publish</button>
                                <button type="button" data-dact="reject" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold">Reject</button>
                                <button type="button" data-dact="delete" class="px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-rose-200 text-stone-700 font-bold" title="Remove entry">&times;</button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')
            : '<div class="col-span-full p-6 text-center text-xs text-stone-400">No staged engineering entries match this filter.</div>';

        grid.querySelectorAll('[data-draft-card]').forEach(card => {
            const id = card.getAttribute('data-draft-card');
            const idx = draftEntries.findIndex(x => x.id === id);
            if (idx < 0) return;

            const syncCardFields = () => {
                const d = draftEntries[idx];
                d.name = card.querySelector('[data-df="name"]').value.trim();
                d.category = card.querySelector('[data-df="category"]').value.trim() || 'Solar & Inverter Systems';
                d.tags = card.querySelector('[data-df="tags"]').value.split(',').map(s => s.trim()).filter(Boolean);
                const rawPrice = Number(card.querySelector('[data-df="price"]').value);
                d.price = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : null;
                const rawStock = card.querySelector('[data-df="stock_qty"]').value;
                d.stock_qty = rawStock === '' ? null : Math.max(0, parseInt(rawStock, 10) || 0);
                d.sku = card.querySelector('[data-df="sku"]').value.trim().toUpperCase();
                d.sizes = card.querySelector('[data-df="sizes"]').value.split(',').map(s => s.trim()).filter(Boolean);
                d.colors = card.querySelector('[data-df="colors"]').value.split(',').map(s => s.trim()).filter(Boolean);
                d.description = card.querySelector('[data-df="description"]').value.trim();
            };

            card.querySelectorAll('[data-dact]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const act = btn.getAttribute('data-dact');
                    const d = draftEntries[idx];
                    syncCardFields();

                    if (act === 'save') {
                        d.publication_status = d.publication_status === 'published' ? 'published' : 'draft';
                        await persistDraftChange(d);
                        toast(`Saved draft "${d.name}".`);
                        renderDraftGrid();
                    } else if (act === 'publish') {
                        const errMsg = validateBeforePublish(d);
                        if (errMsg) {
                            toast(errMsg, true);
                            return;
                        }
                        d.publication_status = 'published';
                        d.is_active = true;
                        d.needs_review = false;
                        await persistDraftChange(d);
                        toast(`Published "${d.name}" to storefront!`);
                        renderDraftGrid();
                    } else if (act === 'reject') {
                        d.publication_status = 'rejected';
                        d.is_active = false;
                        await persistDraftChange(d);
                        toast(`Marked "${d.name}" as rejected.`);
                        renderDraftGrid();
                    } else if (act === 'delete') {
                        if (btn.dataset.armed !== '1') {
                            btn.dataset.armed = '1';
                            btn.textContent = 'Confirm?';
                            btn.className = 'px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-black';
                            setTimeout(() => {
                                if (btn.isConnected && btn.dataset.armed === '1') {
                                    btn.dataset.armed = '';
                                    btn.innerHTML = '&times;';
                                    btn.className = 'px-2.5 py-1.5 rounded-lg bg-stone-200 hover:bg-rose-200 text-stone-700 font-bold';
                                }
                            }, 3500);
                            return;
                        }
                        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
                            try {
                                const sb = await window.HFHSupabase.getClient();
                                if (sb) await sb.from('products').delete().eq('id', d.id);
                            } catch (_) {}
                        }
                        draftEntries.splice(idx, 1);
                        saveLocalDraftState();
                        toast('Draft entry removed.');
                        renderDraftGrid();
                    } else if (act === 'assign') {
                        const targetId = card.querySelector('[data-assign-target]')?.value || '';
                        if (!targetId) {
                            toast('Select an existing service or product first.', true);
                            return;
                        }
                        const catalogNow = typeof window.getKediFullCatalog === 'function' ? window.getKediFullCatalog() : [];
                        const targetProd = catalogNow.find(p => p.id === targetId);
                        const extraImgs = Array.isArray(d.gallery) && d.gallery.length ? d.gallery : [d.img];
                        const mergedGallery = Array.from(new Set([...(targetProd?.gallery || (targetProd?.img ? [targetProd.img] : [])), ...extraImgs]));
                        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
                            try {
                                const sb = await window.HFHSupabase.getClient();
                                await sb.from('products').update({ gallery: mergedGallery, updated_at: new Date().toISOString() }).eq('id', targetId);
                            } catch (_) {}
                        }
                        d.publication_status = 'rejected';
                        d.import_notes = `${d.import_notes ? d.import_notes + ' | ' : ''}Assigned image(s) to service gallery ${targetId}`;
                        saveLocalDraftState();
                        toast(`Attached photo(s) to ${targetProd?.name || targetId}.`);
                        renderDraftGrid();
                    }
                });
            });
        });
    }

    function exportPublishedJoggersManifest() {
        const published = draftEntries.filter(d => d.publication_status === 'published' && Number(d.price) > 0);
        if (!published.length) {
            toast('No approved/published entries ready to export yet.', true);
            return;
        }
        const clean = published.map(d => ({
            id: d.id,
            sku: d.sku || d.id.toUpperCase(),
            name: d.name,
            category: d.category || 'Solar & Inverter Systems',
            subcategory: d.subcategory || 'Engineering Equipment',
            tags: Array.isArray(d.tags) ? d.tags : [],
            price: Number(d.price),
            img: d.img,
            gallery: Array.isArray(d.gallery) ? d.gallery : [d.img],
            description: d.description,
            sizes: d.sizes,
            colors: d.colors,
            stock_qty: Number(d.stock_qty ?? 0),
            availability: Number(d.stock_qty ?? 0) > 0 ? 'In Stock' : 'On Request',
            is_active: true,
            publication_status: 'published',
            is_new_arrival: true
        }));
        const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'delaw-published-services.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        await checkAuth();
        document.getElementById('rep-existing').textContent = (typeof window.getKediFullCatalog === 'function' ? window.getKediFullCatalog().length : 0);

        document.getElementById('btn-download-sample').addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(SAMPLE_MANIFEST, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'delaw-sample-manifest.json';
            a.click();
            URL.revokeObjectURL(url);
        });

        document.getElementById('imp-file').addEventListener('change', async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            document.getElementById('imp-json').value = await f.text();
            runDedupeCheck();
        });

        document.getElementById('btn-validate').addEventListener('click', runDedupeCheck);
        document.getElementById('btn-commit-supabase').addEventListener('click', commitToSupabase);
        document.getElementById('btn-export-js').addEventListener('click', exportJs);

        document.getElementById('btn-seed-joggers-drafts')?.addEventListener('click', syncDraftsToSupabase);
        document.getElementById('btn-export-published-joggers')?.addEventListener('click', exportPublishedJoggersManifest);
        document.getElementById('draft-search')?.addEventListener('input', renderDraftGrid);
        document.getElementById('draft-status-filter')?.addEventListener('change', renderDraftGrid);

        loadDraftEntries();
    });
})(window, document);
