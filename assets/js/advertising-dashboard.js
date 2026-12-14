/**
 * DE LAW Electrical & Rewinding Engineering Services — Advertising Management Dashboard Controller
 * File: /assets/js/advertising-dashboard.js
 */
(function (window, document) {
    'use strict';

    const FORMAT_LIBRARY = [
        // Banner
        { category: 'banner', format: 'Leaderboard', width: 728, height: 90, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Large leaderboard', width: 970, height: 90, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Billboard', width: 970, height: 250, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Medium rectangle', width: 300, height: 250, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Large rectangle', width: 336, height: 280, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Half page', width: 300, height: 600, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Skyscraper', width: 120, height: 600, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Wide skyscraper', width: 160, height: 600, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Mobile banner', width: 320, height: 50, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Large mobile banner', width: 320, height: 100, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'banner', format: 'Responsive banner', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        // Interstitial
        { category: 'interstitial', format: 'Full-screen interstitial', width: '100%', height: '100%', sizing: 'responsive', sdkSupport: 'web-restricted' },
        { category: 'interstitial', format: 'Mobile interstitial', width: 320, height: 480, sizing: 'responsive', sdkSupport: 'web-restricted' },
        { category: 'interstitial', format: 'Desktop interstitial', width: 800, height: 600, sizing: 'responsive', sdkSupport: 'web-restricted' },
        { category: 'interstitial', format: 'Entry interstitial', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web-restricted' },
        { category: 'interstitial', format: 'Exit interstitial (where permitted)', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web-restricted' },
        // Native
        { category: 'native', format: 'In-feed ads', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'native', format: 'Recommended content ads', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'native', format: 'Article advertisements', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'native', format: 'Product recommendation ads', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'native', format: 'Related-content advertisements', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        // Video
        { category: 'video', format: 'In-stream video ads', width: 640, height: 360, sizing: 'responsive', sdkSupport: 'sdk-required' },
        { category: 'video', format: 'Out-stream video ads', width: 480, height: 270, sizing: 'responsive', sdkSupport: 'web' },
        { category: 'video', format: 'Video banner ads', width: 300, height: 250, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'video', format: 'Rewarded video ads', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'sdk-required' },
        // Other
        { category: 'other', format: 'Sticky bottom ads', width: 728, height: 90, sizing: 'responsive', sdkSupport: 'web' },
        { category: 'other', format: 'Sticky top ads', width: 728, height: 90, sizing: 'responsive', sdkSupport: 'web' },
        { category: 'other', format: 'Sidebar ads', width: 300, height: 250, sizing: 'fixed', sdkSupport: 'web' },
        { category: 'other', format: 'Floating advertisements', width: 300, height: 250, sizing: 'fixed', sdkSupport: 'web-restricted' },
        { category: 'other', format: 'Anchor advertisements', width: 'Auto', height: 90, sizing: 'responsive', sdkSupport: 'web' },
        { category: 'other', format: 'In-article advertisements', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'other', format: 'Search advertisements', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' },
        { category: 'other', format: 'Custom HTML advertisements', width: 'Auto', height: 'Auto', sizing: 'responsive', sdkSupport: 'web' }
    ];

    const COMPLIANCE_RULES = [
        { id: 'adsense', title: 'Google AdSense Publisher Policies', desc: 'No ads on 404, login, checkout, or empty placeholder pages; preserve ad script integrity.' },
        { id: 'admob', title: 'Google AdMob SDK Separation', desc: 'AdMob is strictly for native iOS/Android apps. Never load AdMob IDs as web banners.' },
        { id: 'betterads', title: 'Better Ads Standards', desc: 'Avoid unclosable popups, auto-playing audio video, or high ad density (>30% viewport height).' },
        { id: 'accidental', title: 'No Accidental Clicks / UI Imitation', desc: 'Keep clear spacing between ads and navigation menus, buttons, or checkout triggers.' },
        { id: 'gdpr_ndpa', title: 'GDPR & Nigerian Data Protection (NDPA)', desc: 'Obtain cookie consent before loading personalized advertising scripts.' },
        { id: 'coppa', title: 'Children\'s Privacy Safeguards', desc: 'Disable behavioral targeting when child-directed mode is active.' }
    ];

    let state = null;
    let baseline = null;
    let activeTab = 'overview';
    let unitCategoryFilter = 'all';
    let previewViewport = 'desktop';

    const KEYS = () => window.HorllarxAdvertising.STORAGE_KEYS;

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(msg, isErr) {
        const el = document.getElementById('ad-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-stone-950 text-white border-amber-500/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
    }

    function addAudit(action, detail) {
        try {
            const log = JSON.parse(localStorage.getItem(KEYS().AUDIT) || '[]');
            log.unshift({ ts: new Date().toISOString(), action, detail });
            localStorage.setItem(KEYS().AUDIT, JSON.stringify(log.slice(0, 60)));
        } catch (_) {}
    }

    function getAuditLog() {
        try { return JSON.parse(localStorage.getItem(KEYS().AUDIT) || '[]'); } catch (_) { return []; }
    }

    function saveDraft(silent) {
        state.settings.lastSavedAt = new Date().toISOString();
        localStorage.setItem(KEYS().DRAFT, JSON.stringify(state));
        if (!silent) {
            addAudit('SAVE_DRAFT', 'Saved advertising configuration to draft');
            toast('Draft saved locally.');
        }
        updateStatusPill();
    }

    function pushHistorySnapshot() {
        try {
            const hist = JSON.parse(localStorage.getItem(KEYS().HISTORY) || '[]');
            const currentPublished = localStorage.getItem(KEYS().PUBLISHED);
            if (currentPublished) {
                hist.unshift({ ts: new Date().toISOString(), config: JSON.parse(currentPublished) });
                localStorage.setItem(KEYS().HISTORY, JSON.stringify(hist.slice(0, 10)));
            }
        } catch (_) {}
    }

    function publishConfig() {
        pushHistorySnapshot();
        state.settings.lastPublishedAt = new Date().toISOString();
        const serialized = JSON.stringify(state);
        localStorage.setItem(KEYS().DRAFT, serialized);
        localStorage.setItem(KEYS().PUBLISHED, serialized);
        addAudit('PUBLISH', 'Published advertising configuration live');
        try {
            const ch = new BroadcastChannel(window.HorllarxAdvertising.CHANNEL_NAME);
            ch.postMessage({ type: 'published', ts: Date.now() });
            ch.close();
        } catch (_) {}
        updateStatusPill();
        renderAll();
        toast('Advertisements published live across configured pages.');
    }

    function updateStatusPill() {
        const pill = document.getElementById('config-status-pill');
        if (!pill || !state) return;
        const pubRaw = localStorage.getItem(KEYS().PUBLISHED);
        const draftRaw = localStorage.getItem(KEYS().DRAFT);
        if (!state.settings.globalEnabled) {
            pill.textContent = 'Ads Disabled';
            pill.className = 'px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-widest';
        } else if (pubRaw && draftRaw && pubRaw === draftRaw) {
            pill.textContent = 'Published & Live';
            pill.className = 'px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest';
        } else {
            pill.textContent = 'Draft (Unpublished)';
            pill.className = 'px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase tracking-widest';
        }
        const sideToggle = document.getElementById('sidebar-global-toggle');
        if (sideToggle) sideToggle.checked = Boolean(state.settings.globalEnabled);
    }

    function switchTab(tabId) {
        activeTab = tabId;
        document.querySelectorAll('.nav-pill').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tabId));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tabId));
        if (tabId === 'preview') renderPreview();
        if (tabId === 'compliance') renderCompliance();
        if (tabId === 'overview') renderOverview();
    }

    function renderOverview() {
        const totalPlacements = state.placements.length;
        const activeAds = state.placements.filter(p => p.enabled).length;
        const inactiveAds = totalPlacements - activeAds;
        const configuredNets = state.networks.filter(n => n.enabled).length;
        const enabledPages = state.pages.filter(p => p.enabled && !p.policyRestricted).length;
        const totalUnits = state.units.length;
        const statusLabel = state.settings.globalEnabled ? 'Active' : 'Paused';

        document.getElementById('overview-kpis').innerHTML = [
            ['Total Placements', totalPlacements, 'text-stone-950'],
            ['Active Ads', activeAds, 'text-emerald-700'],
            ['Inactive Ads', inactiveAds, 'text-stone-500'],
            ['Active Networks', configuredNets, 'text-blue-700'],
            ['Enabled Pages', enabledPages, 'text-amber-700'],
            ['Ad Units', totalUnits, 'text-purple-700'],
            ['System Status', statusLabel, state.settings.globalEnabled ? 'text-emerald-700' : 'text-rose-700']
        ].map(([lbl, val, cls]) => `
            <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <div class="text-[10px] font-black uppercase tracking-wider text-stone-400">${lbl}</div>
                <div class="text-2xl font-black mt-1 ${cls}">${val}</div>
            </div>
        `).join('');

        const summaryEl = document.getElementById('overview-placements-summary');
        summaryEl.innerHTML = state.placements.length ? state.placements.map(p => `
            <div class="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200">
                <div>
                    <span class="font-black text-stone-950">${esc(p.id)}</span> &bull; <span class="font-semibold">${esc(p.name)}</span>
                    <div class="text-[11px] text-stone-500">${esc(p.format)} (${esc(p.width)}&times;${esc(p.height)}) &bull; ${(p.pages || []).length} pages</div>
                </div>
                <span class="px-2.5 py-1 rounded-full text-[10px] font-black ${p.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}">${p.enabled ? 'ACTIVE' : 'INACTIVE'}</span>
            </div>
        `).join('') : '<div class="text-stone-500">No placements created yet.</div>';

        const logs = getAuditLog();
        document.getElementById('overview-audit-log').innerHTML = logs.length ? logs.slice(0, 8).map(l => `
            <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                <div class="flex justify-between text-[10px] font-bold text-stone-400"><span>${esc(l.action)}</span><span>${esc(l.ts.slice(0, 19).replace('T', ' '))}</span></div>
                <div class="text-stone-800 mt-0.5">${esc(l.detail)}</div>
            </div>
        `).join('') : '<div class="text-stone-500">No audit events recorded yet.</div>';
    }

    function renderNetworks() {
        const grid = document.getElementById('networks-grid');
        grid.innerHTML = state.networks.map((n, idx) => `
            <div class="bg-white rounded-2xl border ${n.enabled ? 'border-emerald-300' : 'border-stone-200'} p-5 shadow-sm space-y-4">
                <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-stone-950 text-amber-400 flex items-center justify-center text-base"><i class="${esc(n.icon || 'fas fa-ad')}"></i></div>
                        <div>
                            <div class="font-black text-sm text-stone-950 flex items-center gap-2">
                                <span>${esc(n.name)}</span>
                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${n.sdkType === 'mobile-app-sdk' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-50 text-emerald-800'}">${esc(n.badge || 'Web')}</span>
                            </div>
                            <div class="text-[11px] text-stone-500">Verification: <strong>${esc(n.verificationStatus)}</strong></div>
                        </div>
                    </div>
                    <label class="toggle-switch">
                        <input type="checkbox" data-net-toggle="${idx}" ${n.enabled ? 'checked' : ''}>
                        <span class="toggle-track"></span>
                    </label>
                </div>
                <p class="text-xs text-stone-600 bg-stone-50 p-3 rounded-xl border border-stone-200">${esc(n.instructions)}</p>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div>
                        <label class="block text-[10px] font-bold text-stone-500 mb-1">Publisher ID</label>
                        <input data-net-field="${idx}:publisherId" value="${esc(n.publisherId)}" placeholder="ca-pub-..." class="w-full px-2.5 py-1.5 rounded-lg border border-stone-200">
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-stone-500 mb-1">Client ID</label>
                        <input data-net-field="${idx}:clientId" value="${esc(n.clientId)}" placeholder="Client ID" class="w-full px-2.5 py-1.5 rounded-lg border border-stone-200">
                    </div>
                    <div>
                        <label class="block text-[10px] font-bold text-stone-500 mb-1">Ad Account ID</label>
                        <input data-net-field="${idx}:accountId" value="${esc(n.accountId)}" placeholder="Account ID" class="w-full px-2.5 py-1.5 rounded-lg border border-stone-200">
                    </div>
                </div>
                <div>
                    <label class="block text-[10px] font-bold text-stone-500 mb-1">Network Head / Custom Initialization Code</label>
                    <textarea data-net-field="${idx}:headCode" rows="2" class="code-editor w-full" placeholder="Exact provider init script...">${esc(n.headCode)}</textarea>
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('[data-net-toggle]').forEach(cb => {
            cb.addEventListener('change', () => {
                const i = Number(cb.getAttribute('data-net-toggle'));
                state.networks[i].enabled = cb.checked;
                addAudit('NETWORK_TOGGLE', state.networks[i].name + ' -> ' + (cb.checked ? 'Enabled' : 'Disabled'));
                saveDraft(true);
                renderNetworks();
            });
        });
        grid.querySelectorAll('[data-net-field]').forEach(inp => {
            inp.addEventListener('change', () => {
                const [i, field] = inp.getAttribute('data-net-field').split(':');
                state.networks[Number(i)][field] = inp.value;
                if (field === 'publisherId' && inp.value.trim()) state.networks[Number(i)].verificationStatus = 'configured';
                saveDraft(true);
            });
        });
    }

    function renderUnits() {
        const presetsBar = document.getElementById('format-presets-bar');
        const filteredPresets = FORMAT_LIBRARY.filter(f => unitCategoryFilter === 'all' || f.category === unitCategoryFilter);
        presetsBar.innerHTML = '<span class="text-[10px] font-black uppercase text-stone-400 self-center mr-1">Quick Add Format:</span>' +
            filteredPresets.map((f, idx) => `
                <button type="button" data-preset="${FORMAT_LIBRARY.indexOf(f)}" class="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-amber-100 text-[11px] font-bold text-stone-700 transition">
                    + ${esc(f.format)} (${esc(f.width)}&times;${esc(f.height)})
                </button>
            `).join('');

        presetsBar.querySelectorAll('[data-preset]').forEach(btn => {
            btn.addEventListener('click', () => {
                const preset = FORMAT_LIBRARY[Number(btn.getAttribute('data-preset'))];
                openUnitModal({
                    id: 'UNIT-' + Date.now().toString().slice(-5),
                    name: preset.format,
                    category: preset.category,
                    format: preset.format,
                    width: preset.width,
                    height: preset.height,
                    sizing: preset.sizing,
                    provider: 'custom',
                    slotId: '',
                    publisherId: '',
                    containerId: 'hfh-ad-' + preset.category + '-' + Date.now().toString().slice(-4),
                    customCss: '',
                    customAttributes: '',
                    sdkSupport: preset.sdkSupport,
                    enabled: true,
                    htmlCode: '',
                    jsCode: '',
                    iframeCode: ''
                }, true);
            });
        });

        const q = (document.getElementById('unit-search').value || '').trim().toLowerCase();
        const units = state.units.filter(u => {
            if (unitCategoryFilter !== 'all' && u.category !== unitCategoryFilter) return false;
            if (q && !(u.name + ' ' + u.format + ' ' + u.id + ' ' + u.provider).toLowerCase().includes(q)) return false;
            return true;
        });

        const list = document.getElementById('units-list');
        list.innerHTML = units.length ? units.map(u => `
            <div class="bg-white rounded-2xl border ${u.enabled ? 'border-emerald-300' : 'border-stone-200'} p-5 shadow-sm space-y-3">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="flex items-center gap-2">
                            <span class="font-black text-sm text-stone-950">${esc(u.name)}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${u.sdkSupport === 'sdk-required' ? 'bg-rose-100 text-rose-800' : (u.sdkSupport === 'web-restricted' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-800')}">
                                ${u.sdkSupport === 'sdk-required' ? 'Requires Specific SDK' : (u.sdkSupport === 'web-restricted' ? 'Policy Restricted' : 'Web Supported')}
                            </span>
                        </div>
                        <div class="text-[11px] text-stone-500 mt-0.5">${esc(u.id)} &bull; ${esc(u.format)} (${esc(u.width)}&times;${esc(u.height)}, ${esc(u.sizing)}) &bull; Provider: <strong>${esc(u.provider)}</strong></div>
                    </div>
                    <label class="toggle-switch">
                        <input type="checkbox" data-unit-toggle="${esc(u.id)}" ${u.enabled ? 'checked' : ''}>
                        <span class="toggle-track"></span>
                    </label>
                </div>
                <div class="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                    <button type="button" data-edit-unit="${esc(u.id)}" class="px-3 py-1.5 rounded-lg bg-stone-950 text-white text-xs font-bold hover:bg-amber-600">Edit Unit &amp; Code</button>
                    <button type="button" data-del-unit="${esc(u.id)}" class="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white">Delete</button>
                </div>
            </div>
        `).join('') : '<div class="col-span-full bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-500">No ad units match your filter.</div>';

        list.querySelectorAll('[data-unit-toggle]').forEach(cb => {
            cb.addEventListener('change', () => {
                const u = state.units.find(x => x.id === cb.getAttribute('data-unit-toggle'));
                if (u) { u.enabled = cb.checked; saveDraft(true); renderUnits(); }
            });
        });
        list.querySelectorAll('[data-edit-unit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const u = state.units.find(x => x.id === btn.getAttribute('data-edit-unit'));
                if (u) openUnitModal(u, false);
            });
        });
        list.querySelectorAll('[data-del-unit]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-del-unit');
                if (btn.dataset.armed !== '1') {
                    btn.dataset.armed = '1';
                    btn.textContent = 'Confirm Delete?';
                    btn.classList.add('bg-rose-600', 'text-white');
                    setTimeout(() => {
                        if (btn.isConnected && btn.dataset.armed === '1') {
                            btn.dataset.armed = '0';
                            btn.textContent = 'Delete';
                            btn.classList.remove('bg-rose-600', 'text-white');
                        }
                    }, 3500);
                    return;
                }
                state.units = state.units.filter(x => x.id !== id);
                addAudit('DELETE_UNIT', 'Deleted unit ' + id);
                saveDraft(true);
                renderUnits();
            });
        });
    }

    function openUnitModal(unit, isNew) {
        const modal = document.getElementById('ad-modal');
        document.getElementById('ad-modal-title').textContent = isNew ? 'Create Ad Unit' : 'Edit Ad Unit: ' + unit.id;
        const netOpts = state.networks.map(n => `<option value="${esc(n.id)}" ${unit.provider === n.id ? 'selected' : ''}>${esc(n.name)}</option>`).join('');
        document.getElementById('ad-modal-body').innerHTML = `
            <form id="unit-form" class="space-y-3 text-xs">
                <div class="grid grid-cols-2 gap-3">
                    <div><label class="font-bold block mb-1">Unit ID</label><input name="id" required value="${esc(unit.id)}" ${isNew ? '' : 'readonly'} class="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50"></div>
                    <div><label class="font-bold block mb-1">Unit Name</label><input name="name" required value="${esc(unit.name)}" class="w-full px-3 py-2 rounded-xl border border-stone-200"></div>
                </div>
                <div class="grid grid-cols-3 gap-3">
                    <div><label class="font-bold block mb-1">Category</label><select name="category" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"><option value="banner" ${unit.category==='banner'?'selected':''}>Banner</option><option value="interstitial" ${unit.category==='interstitial'?'selected':''}>Interstitial</option><option value="native" ${unit.category==='native'?'selected':''}>Native</option><option value="video" ${unit.category==='video'?'selected':''}>Video</option><option value="other" ${unit.category==='other'?'selected':''}>Other</option></select></div>
                    <div><label class="font-bold block mb-1">Provider</label><select name="provider" class="w-full px-2.5 py-2 rounded-xl border border-stone-200">${netOpts}</select></div>
                    <div><label class="font-bold block mb-1">Sizing</label><select name="sizing" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"><option value="responsive" ${unit.sizing==='responsive'?'selected':''}>Responsive</option><option value="fixed" ${unit.sizing==='fixed'?'selected':''}>Fixed</option></select></div>
                </div>
                <div class="grid grid-cols-4 gap-3">
                    <div><label class="font-bold block mb-1">Width</label><input name="width" value="${esc(unit.width)}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                    <div><label class="font-bold block mb-1">Height</label><input name="height" value="${esc(unit.height)}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                    <div><label class="font-bold block mb-1">Slot ID</label><input name="slotId" value="${esc(unit.slotId)}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                    <div><label class="font-bold block mb-1">Container ID</label><input name="containerId" value="${esc(unit.containerId)}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                </div>
                <div><label class="font-bold block mb-1">Exact HTML / Ad Tag Code (Preserved Verbatim)</label><textarea name="htmlCode" rows="3" class="code-editor w-full">${esc(unit.htmlCode)}</textarea></div>
                <div><label class="font-bold block mb-1">Exact JavaScript Code (Preserved Verbatim)</label><textarea name="jsCode" rows="3" class="code-editor w-full">${esc(unit.jsCode)}</textarea></div>
                <div><label class="font-bold block mb-1">Exact Iframe Code (Preserved Verbatim)</label><textarea name="iframeCode" rows="2" class="code-editor w-full">${esc(unit.iframeCode)}</textarea></div>
                <div class="flex justify-end gap-2 pt-2">
                    <button type="button" onclick="document.getElementById('ad-modal').classList.add('hidden')" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                    <button type="submit" class="px-5 py-2 rounded-xl bg-stone-950 text-white font-black hover:bg-amber-600">Save Unit</button>
                </div>
            </form>
        `;
        modal.classList.remove('hidden');
        document.getElementById('unit-form').addEventListener('submit', e => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const updated = Object.assign({}, unit, {
                id: String(fd.get('id')).trim(),
                name: String(fd.get('name')).trim(),
                category: fd.get('category'),
                provider: fd.get('provider'),
                sizing: fd.get('sizing'),
                width: fd.get('width'),
                height: fd.get('height'),
                slotId: fd.get('slotId'),
                containerId: fd.get('containerId'),
                htmlCode: fd.get('htmlCode'),
                jsCode: fd.get('jsCode'),
                iframeCode: fd.get('iframeCode')
            });
            if (isNew) {
                if (state.units.some(x => x.id === updated.id)) { toast('Duplicate Unit ID!', true); return; }
                state.units.unshift(updated);
                addAudit('CREATE_UNIT', 'Created unit ' + updated.id);
            } else {
                const idx = state.units.findIndex(x => x.id === updated.id);
                if (idx >= 0) state.units[idx] = updated;
                addAudit('EDIT_UNIT', 'Updated unit ' + updated.id);
            }
            saveDraft(true);
            modal.classList.add('hidden');
            renderUnits();
        });
    }

    function renderPlacements() {
        const list = document.getElementById('placements-list');
        list.innerHTML = state.placements.length ? state.placements.map(p => `
            <div class="bg-white rounded-2xl border ${p.enabled ? 'border-emerald-300' : 'border-stone-200'} p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
                <div class="space-y-1">
                    <div class="flex items-center gap-2">
                        <span class="px-2 py-0.5 rounded-lg bg-stone-950 text-amber-400 text-[11px] font-black">${esc(p.id)}</span>
                        <span class="font-black text-sm text-stone-950">${esc(p.name)}</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${p.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'}">${p.enabled ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div class="text-xs text-stone-500">
                        Network: <strong>${esc(p.networkId)}</strong> &bull; Unit: <strong>${esc(p.unitId)}</strong> &bull;
                        Section: <strong>${esc((p.sections || []).join(', '))}</strong> &bull;
                        Pages: <strong>${(p.pages || []).length}</strong> &bull; Priority: <strong>${p.priority || 1}</strong>
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" data-pl-toggle="${esc(p.id)}" class="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold hover:bg-stone-100">${p.enabled ? 'Deactivate' : 'Activate'}</button>
                    <button type="button" data-pl-edit="${esc(p.id)}" class="px-3 py-1.5 rounded-lg bg-stone-950 text-white text-xs font-bold hover:bg-amber-600">Edit</button>
                    <button type="button" data-pl-dup="${esc(p.id)}" class="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold hover:bg-stone-100">Duplicate</button>
                    <button type="button" data-pl-del="${esc(p.id)}" class="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-600 hover:text-white">Delete</button>
                </div>
            </div>
        `).join('') : '<div class="bg-white rounded-2xl border border-stone-200 p-8 text-center text-xs text-stone-500">No placements configured. Click "+ New Placement" to add one.</div>';

        list.querySelectorAll('[data-pl-toggle]').forEach(b => b.addEventListener('click', () => {
            const p = state.placements.find(x => x.id === b.getAttribute('data-pl-toggle'));
            if (p) { p.enabled = !p.enabled; addAudit('PLACEMENT_TOGGLE', p.id + ' -> ' + p.enabled); saveDraft(true); renderPlacements(); }
        }));
        list.querySelectorAll('[data-pl-edit]').forEach(b => b.addEventListener('click', () => {
            const p = state.placements.find(x => x.id === b.getAttribute('data-pl-edit'));
            if (p) openPlacementModal(p, false);
        }));
        list.querySelectorAll('[data-pl-dup]').forEach(b => b.addEventListener('click', () => {
            const p = state.placements.find(x => x.id === b.getAttribute('data-pl-dup'));
            if (!p) return;
            const nextNum = state.placements.length + 1;
            let newId = 'AD-' + String(nextNum).padStart(3, '0');
            while (state.placements.some(x => x.id === newId)) newId = 'AD-' + Math.floor(100 + Math.random() * 900);
            const copy = JSON.parse(JSON.stringify(p));
            copy.id = newId;
            copy.name = p.name + ' (Copy)';
            copy.enabled = false;
            state.placements.push(copy);
            addAudit('DUPLICATE_PLACEMENT', 'Duplicated ' + p.id + ' as ' + newId);
            saveDraft(true);
            renderPlacements();
        }));
        list.querySelectorAll('[data-pl-del]').forEach(b => b.addEventListener('click', () => {
            const id = b.getAttribute('data-pl-del');
            if (b.dataset.armed !== '1') {
                b.dataset.armed = '1';
                b.textContent = 'Confirm Delete?';
                b.classList.add('bg-rose-600', 'text-white');
                setTimeout(() => {
                    if (b.isConnected && b.dataset.armed === '1') {
                        b.dataset.armed = '0';
                        b.textContent = 'Delete';
                        b.classList.remove('bg-rose-600', 'text-white');
                    }
                }, 3500);
                return;
            }
            state.placements = state.placements.filter(x => x.id !== id);
            addAudit('DELETE_PLACEMENT', 'Deleted ' + id);
            saveDraft(true);
            renderPlacements();
        }));
    }

    function openPlacementModal(pl, isNew) {
        const modal = document.getElementById('ad-modal');
        document.getElementById('ad-modal-title').textContent = isNew ? 'Create Placement' : 'Edit Placement: ' + pl.id;
        const unitOpts = state.units.map(u => `<option value="${esc(u.id)}" ${pl.unitId===u.id?'selected':''}>${esc(u.id)} - ${esc(u.name)}</option>`).join('');
        const netOpts = state.networks.map(n => `<option value="${esc(n.id)}" ${pl.networkId===n.id?'selected':''}>${esc(n.name)}</option>`).join('');
        const secOpts = state.sections.map(s => `<option value="${esc(s.id)}" ${(pl.sections||[])[0]===s.id?'selected':''}>${esc(s.label)}</option>`).join('');
        const pageChecks = state.pages.filter(pg => !pg.policyRestricted).map(pg => `
            <label class="flex items-center gap-1.5 text-[11px]"><input type="checkbox" name="pages" value="${esc(pg.url)}" ${(pl.pages||[]).includes(pg.url)?'checked':''}><span>${esc(pg.name)}</span></label>
        `).join('');

        document.getElementById('ad-modal-body').innerHTML = `
            <form id="placement-form" class="space-y-3 text-xs">
                <div class="grid grid-cols-2 gap-3">
                    <div><label class="font-bold block mb-1">Unique Placement ID (e.g. AD-003)</label><input name="id" required value="${esc(pl.id)}" ${isNew?'':'readonly'} class="w-full px-3 py-2 rounded-xl border border-stone-200 bg-stone-50"></div>
                    <div><label class="font-bold block mb-1">Placement Name</label><input name="name" required value="${esc(pl.name)}" class="w-full px-3 py-2 rounded-xl border border-stone-200"></div>
                </div>
                <div class="grid grid-cols-3 gap-3">
                    <div><label class="font-bold block mb-1">Network</label><select name="networkId" class="w-full px-2.5 py-2 rounded-xl border border-stone-200">${netOpts}</select></div>
                    <div><label class="font-bold block mb-1">Ad Unit</label><select name="unitId" class="w-full px-2.5 py-2 rounded-xl border border-stone-200">${unitOpts}</select></div>
                    <div><label class="font-bold block mb-1">Target Section</label><select name="section" class="w-full px-2.5 py-2 rounded-xl border border-stone-200">${secOpts}</select></div>
                </div>
                <div class="grid grid-cols-4 gap-3">
                    <div><label class="font-bold block mb-1">Priority</label><input name="priority" type="number" min="1" value="${pl.priority||1}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                    <div><label class="font-bold block mb-1">Container ID</label><input name="containerId" value="${esc(pl.containerId)}" class="w-full px-2.5 py-2 rounded-xl border border-stone-200"></div>
                    <label class="flex items-center gap-2 pt-5"><input type="checkbox" name="desktop" ${!pl.devices||pl.devices.desktop?'checked':''}><span>Desktop</span></label>
                    <label class="flex items-center gap-2 pt-5"><input type="checkbox" name="mobile" ${!pl.devices||pl.devices.mobile?'checked':''}><span>Mobile</span></label>
                </div>
                <div>
                    <label class="font-bold block mb-1">Assign Target Pages</label>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-3 rounded-xl bg-stone-50 border border-stone-200">${pageChecks}</div>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                    <button type="button" onclick="document.getElementById('ad-modal').classList.add('hidden')" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                    <button type="submit" class="px-5 py-2 rounded-xl bg-stone-950 text-white font-black hover:bg-amber-600">Save Placement</button>
                </div>
            </form>
        `;
        modal.classList.remove('hidden');
        document.getElementById('placement-form').addEventListener('submit', e => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const id = String(fd.get('id')).trim();
            if (isNew && state.placements.some(x => x.id === id)) { toast('Duplicate Placement ID! Choose a unique ID.', true); return; }
            const unit = state.units.find(u => u.id === fd.get('unitId'));
            const updated = Object.assign({}, pl, {
                id,
                name: String(fd.get('name')).trim(),
                networkId: fd.get('networkId'),
                unitId: fd.get('unitId'),
                format: unit ? unit.format : (pl.format || 'Responsive'),
                width: unit ? unit.width : 'Auto',
                height: unit ? unit.height : 'Auto',
                sizing: unit ? unit.sizing : 'responsive',
                sections: [fd.get('section')],
                pages: fd.getAll('pages'),
                priority: Number(fd.get('priority')) || 1,
                containerId: String(fd.get('containerId')).trim(),
                devices: { desktop: Boolean(fd.get('desktop')), tablet: true, mobile: Boolean(fd.get('mobile')) }
            });
            if (isNew) {
                state.placements.push(updated);
                addAudit('CREATE_PLACEMENT', 'Created placement ' + updated.id);
            } else {
                const idx = state.placements.findIndex(x => x.id === updated.id);
                if (idx >= 0) state.placements[idx] = updated;
                addAudit('EDIT_PLACEMENT', 'Updated placement ' + updated.id);
            }
            saveDraft(true);
            modal.classList.add('hidden');
            renderPlacements();
        });
    }

    function renderPagesAndSections() {
        document.getElementById('pg-global-enabled').checked = Boolean(state.settings.globalEnabled);
        document.getElementById('pg-all-eligible').checked = Boolean(state.settings.showOnAllEligiblePages);
        document.getElementById('pg-dev-desktop').checked = Boolean(state.settings.devices && state.settings.devices.desktop);
        document.getElementById('pg-dev-tablet').checked = Boolean(state.settings.devices && state.settings.devices.tablet);
        document.getElementById('pg-dev-mobile').checked = Boolean(state.settings.devices && state.settings.devices.mobile);

        const q = (document.getElementById('page-search').value || '').trim().toLowerCase();
        const filteredPages = state.pages.filter(p => !q || (p.name + ' ' + p.url + ' ' + p.type).toLowerCase().includes(q));
        document.getElementById('pages-count').textContent = state.pages.length;

        const tbody = document.getElementById('pages-table-body');
        tbody.innerHTML = filteredPages.map(pg => {
            const activeCount = state.placements.filter(pl => pl.enabled && (pl.pages || []).includes(pg.url)).length;
            return `
                <tr class="hover:bg-stone-50">
                    <td class="p-3"><input type="checkbox" data-page-chk="${esc(pg.url)}" ${pg.enabled ? 'checked' : ''} class="w-4 h-4 accent-emerald-600"></td>
                    <td class="p-3 font-bold text-stone-900">${esc(pg.name)} ${pg.policyRestricted ? '<span class="ml-1 px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-black">Policy Sensitive</span>' : ''}</td>
                    <td class="p-3 font-mono text-[11px] text-stone-500">${esc(pg.url)}</td>
                    <td class="p-3"><span class="px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-bold">${esc(pg.type)}</span></td>
                    <td class="p-3">${pg.enabled ? '<span class="text-emerald-700 font-bold">Enabled</span>' : '<span class="text-stone-400">Disabled</span>'}</td>
                    <td class="p-3 font-black">${activeCount}</td>
                </tr>
            `;
        }).join('');

        tbody.querySelectorAll('[data-page-chk]').forEach(cb => {
            cb.addEventListener('change', () => {
                const pg = state.pages.find(x => x.url === cb.getAttribute('data-page-chk'));
                if (pg) {
                    pg.enabled = cb.checked;
                    if (cb.checked && pg.policyRestricted) {
                        toast('Warning: ' + pg.name + ' is policy-sensitive. Review Compliance tab before publishing!', true);
                    }
                    saveDraft(true);
                    renderPagesAndSections();
                }
            });
        });

        document.getElementById('sections-count').textContent = state.sections.length;
        const secGrid = document.getElementById('sections-grid');
        secGrid.innerHTML = state.sections.map((s, idx) => `
            <label class="p-3.5 rounded-xl border ${s.enabled ? 'border-emerald-300 bg-emerald-50/30' : 'border-stone-200 bg-white'} flex items-start gap-3 cursor-pointer">
                <input type="checkbox" data-sec-chk="${idx}" ${s.enabled ? 'checked' : ''} class="w-4 h-4 mt-0.5 accent-emerald-600">
                <div>
                    <div class="font-bold text-xs text-stone-950">${esc(s.label)} <span class="text-[10px] text-stone-400 font-normal">(${esc(s.group)})</span></div>
                    <div class="text-[11px] text-stone-500 mt-0.5">${esc(s.notes)}</div>
                </div>
            </label>
        `).join('');

        secGrid.querySelectorAll('[data-sec-chk]').forEach(cb => {
            cb.addEventListener('change', () => {
                state.sections[Number(cb.getAttribute('data-sec-chk'))].enabled = cb.checked;
                saveDraft(true);
                renderPagesAndSections();
            });
        });
    }

    function renderCodeEditors() {
        document.getElementById('code-head').value = (state.codeIntegration && state.codeIntegration.head) || '';
        document.getElementById('code-body-start').value = (state.codeIntegration && state.codeIntegration.bodyStart) || '';
        document.getElementById('code-body-end').value = (state.codeIntegration && state.codeIntegration.bodyEnd) || '';
    }

    function renderPreview() {
        const sel = document.getElementById('preview-placement-select');
        sel.innerHTML = state.placements.map(p => `<option value="${esc(p.id)}">${esc(p.id)} - ${esc(p.name)} (${esc(p.width)}x${esc(p.height)})</option>`).join('');
        const pl = state.placements.find(p => p.id === sel.value) || state.placements[0];
        const stage = document.getElementById('preview-stage');
        const frameW = previewViewport === 'mobile' ? '375px' : (previewViewport === 'tablet' ? '768px' : '100%');
        if (!pl) {
            stage.innerHTML = '<div class="text-xs text-stone-500 py-8">Create a placement first to preview it.</div>';
            return;
        }
        const adW = pl.sizing === 'responsive' ? '100%' : (Number(pl.width) ? pl.width + 'px' : '100%');
        const adH = Number(pl.height) ? pl.height + 'px' : '120px';
        stage.innerHTML = `
            <div style="width:${frameW}; max-width:100%;" class="bg-white rounded-2xl border border-stone-300 shadow-lg overflow-hidden transition-all">
                <div class="bg-[#10243A] text-white px-4 py-2 text-[11px] font-bold flex justify-between">
                    <span>DE LAW Engineering — ${esc(previewViewport.toUpperCase())} PREVIEW</span>
                    <span>Placement: ${esc(pl.id)} &bull; Section: ${esc((pl.sections||[])[0]||'below-navigation')}</span>
                </div>
                <div class="p-6 space-y-4">
                    <div class="h-10 bg-stone-100 rounded-xl flex items-center px-4 text-xs text-stone-500 font-bold">Website Navigation Bar</div>
                    <div class="border-2 border-dashed border-amber-400 bg-amber-50/70 rounded-xl flex flex-col items-center justify-center text-center p-4 mx-auto" style="width:${adW}; max-width:100%; min-height:${adH};">
                        <span class="px-2 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-black uppercase">Preview Placeholder (${esc(pl.format)})</span>
                        <span class="text-xs font-bold text-stone-700 mt-1">${esc(pl.width)} &times; ${esc(pl.height)} &bull; Network: ${esc(pl.networkId)}</span>
                    </div>
                    <div class="grid grid-cols-3 gap-3">
                        <div class="h-24 bg-stone-100 rounded-xl"></div>
                        <div class="h-24 bg-stone-100 rounded-xl"></div>
                        <div class="h-24 bg-stone-100 rounded-xl"></div>
                    </div>
                </div>
            </div>
        `;
    }

    function renderCompliance() {
        const warnings = [];
        const admob = state.networks.find(n => n.id === 'admob');
        if (admob && admob.enabled) {
            warnings.push('Google AdMob is enabled: ensure AdMob is used ONLY in native mobile apps, never as a web banner.');
        }
        const sensitiveEnabled = state.pages.filter(p => p.policyRestricted && p.enabled);
        if (sensitiveEnabled.length) {
            warnings.push('Policy Warning: Ads are enabled on sensitive pages (' + sensitiveEnabled.map(p => p.url).join(', ') + '). Disable ads on checkout, login, cart, and admin pages.');
        }
        if (Number(state.settings.maxPlacementsPerPage) > 5) {
            warnings.push('Better Ads Standards Warning: Max placements per page is ' + state.settings.maxPlacementsPerPage + '. Recommended maximum is 4-5 per page.');
        }
        if (state.consent && !state.consent.requireCookieConsentForPersonalizedAds) {
            warnings.push('Privacy Warning: Personalized ads are not gated by cookie consent (GDPR / NDPA compliance risk).');
        }

        document.getElementById('compliance-warnings').innerHTML = warnings.length
            ? warnings.map(w => `<div class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-900 flex items-center gap-2"><i class="fas fa-exclamation-triangle"></i><span>${esc(w)}</span></div>`).join('')
            : '<div class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2"><i class="fas fa-check-circle"></i><span>All automated policy checks passed! No compliance violations detected in current configuration.</span></div>';

        document.getElementById('compliance-checklist').innerHTML = COMPLIANCE_RULES.map(r => `
            <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <div class="font-black text-xs text-stone-950 flex items-center gap-2"><i class="fas fa-shield-alt text-emerald-600"></i><span>${esc(r.title)}</span></div>
                <p class="text-xs text-stone-600 mt-1">${esc(r.desc)}</p>
            </div>
        `).join('');
    }

    function renderSettings() {
        document.getElementById('set-loading-strategy').value = state.settings.loadingStrategy || 'lazy';
        document.getElementById('set-max-ads').value = state.settings.maxPlacementsPerPage || 4;
        document.getElementById('set-freq-cap').value = state.settings.frequencyCapMinutes || 0;
        document.getElementById('set-css-class').value = state.settings.customContainerClass || 'hfh-ad-slot';
        document.getElementById('set-id-prefix').value = state.settings.customContainerPrefix || 'hfh-ad-';
        document.getElementById('set-consent-req').checked = Boolean(state.consent && state.consent.requireCookieConsentForPersonalizedAds);
        document.getElementById('set-adblock-detect').checked = Boolean(state.settings.adBlockerDetection);
        document.getElementById('set-excluded-pages').value = ((state.exclusions && state.exclusions.excludedPages) || []).join(', ');
        document.getElementById('set-excluded-sections').value = ((state.exclusions && state.exclusions.excludedSections) || []).join(', ');

        const logs = getAuditLog();
        document.getElementById('settings-audit-log').innerHTML = logs.length ? logs.map(l => `
            <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex justify-between gap-3">
                <div><strong class="text-stone-950">${esc(l.action)}</strong>: ${esc(l.detail)}</div>
                <span class="text-stone-400 shrink-0">${esc(l.ts.slice(0, 19).replace('T', ' '))}</span>
            </div>
        `).join('') : '<div class="text-stone-500">No audit entries.</div>';
    }

    function renderAll() {
        updateStatusPill();
        renderOverview();
        renderNetworks();
        renderUnits();
        renderPlacements();
        renderPagesAndSections();
        renderCodeEditors();
        renderCompliance();
        renderSettings();
    }

    function bindEvents() {
        document.getElementById('sidebar-toggle').addEventListener('click', () => {
            document.getElementById('admin-sidebar').classList.toggle('hidden');
        });
        document.querySelectorAll('.nav-pill').forEach(btn => {
            btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
        });
        document.getElementById('ad-modal-close').addEventListener('click', () => document.getElementById('ad-modal').classList.add('hidden'));

        document.getElementById('sidebar-global-toggle').addEventListener('change', e => {
            state.settings.globalEnabled = e.target.checked;
            addAudit('GLOBAL_TOGGLE', 'Global ads -> ' + (e.target.checked ? 'Enabled' : 'Disabled'));
            saveDraft(true);
            renderAll();
        });

        document.getElementById('btn-save-draft').addEventListener('click', () => saveDraft(false));
        document.getElementById('btn-save-config').addEventListener('click', () => { saveDraft(false); });
        document.getElementById('btn-publish-ads').addEventListener('click', publishConfig);
        document.getElementById('btn-preview-changes').addEventListener('click', () => switchTab('preview'));

        document.getElementById('btn-disable-all').addEventListener('click', (e) => {
            const btn = e.currentTarget;
            if (btn.dataset.armed !== '1') {
                btn.dataset.armed = '1';
                btn.innerHTML = '<i class="fas fa-exclamation-triangle mr-1"></i>Click Again to Disable All';
                setTimeout(() => {
                    if (btn.isConnected && btn.dataset.armed === '1') {
                        btn.dataset.armed = '0';
                        btn.innerHTML = '<i class="fas fa-power-off mr-1"></i>Disable All Ads';
                    }
                }, 4000);
                return;
            }
            btn.dataset.armed = '0';
            btn.innerHTML = '<i class="fas fa-power-off mr-1"></i>Disable All Ads';
            state.settings.globalEnabled = false;
            state.placements.forEach(p => { p.enabled = false; });
            addAudit('DISABLE_ALL', 'Disabled all advertisements');
            publishConfig();
        });

        document.getElementById('btn-reset-config').addEventListener('click', (e) => {
            const btn = e.currentTarget;
            if (btn.dataset.armed !== '1') {
                btn.dataset.armed = '1';
                btn.innerHTML = '<i class="fas fa-exclamation-triangle mr-1"></i>Click Again to Reset';
                setTimeout(() => {
                    if (btn.isConnected && btn.dataset.armed === '1') {
                        btn.dataset.armed = '0';
                        btn.innerHTML = '<i class="fas fa-undo mr-1"></i>Reset Defaults';
                    }
                }, 4000);
                return;
            }
            btn.dataset.armed = '0';
            btn.innerHTML = '<i class="fas fa-undo mr-1"></i>Reset Defaults';
            pushHistorySnapshot();
            state = JSON.parse(JSON.stringify(baseline));
            localStorage.removeItem(KEYS().DRAFT);
            localStorage.removeItem(KEYS().PUBLISHED);
            addAudit('RESET', 'Reset configuration to baseline defaults');
            renderAll();
            toast('Configuration reset to defaults.');
        });

        document.getElementById('btn-restore-prev').addEventListener('click', (e) => {
            const hist = JSON.parse(localStorage.getItem(KEYS().HISTORY) || '[]');
            if (!hist.length) { toast('No previous published configuration found.', true); return; }
            const btn = e.currentTarget;
            if (btn.dataset.armed !== '1') {
                btn.dataset.armed = '1';
                btn.innerHTML = '<i class="fas fa-history mr-1"></i>Confirm Restore?';
                setTimeout(() => {
                    if (btn.isConnected && btn.dataset.armed === '1') {
                        btn.dataset.armed = '0';
                        btn.innerHTML = '<i class="fas fa-history mr-1"></i>Restore Previous';
                    }
                }, 4000);
                return;
            }
            btn.dataset.armed = '0';
            btn.innerHTML = '<i class="fas fa-history mr-1"></i>Restore Previous';
            state = hist[0].config;
            saveDraft(true);
            addAudit('RESTORE', 'Restored previous configuration from ' + hist[0].ts);
            renderAll();
            toast('Previous configuration restored to draft. Click Publish to go live.');
        });

        document.getElementById('btn-export-config').addEventListener('click', () => {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'delaw-advertising-config-' + new Date().toISOString().slice(0, 10) + '.json';
            a.click();
            addAudit('EXPORT', 'Exported advertising JSON configuration');
        });

        document.getElementById('input-import-config').addEventListener('change', e => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                try {
                    const parsed = JSON.parse(reader.result);
                    if (!parsed.settings || !Array.isArray(parsed.networks)) throw new Error('Invalid structure');
                    state = parsed;
                    saveDraft(true);
                    addAudit('IMPORT', 'Imported advertising configuration from ' + file.name);
                    renderAll();
                    toast('Configuration imported into draft.');
                } catch (_) {
                    toast('Invalid JSON configuration file.', true);
                }
            };
            reader.readAsText(file);
        });

        // Add custom network via modal
        document.getElementById('btn-add-network').addEventListener('click', () => {
            const modal = document.getElementById('ad-modal');
            document.getElementById('ad-modal-title').textContent = 'Add Custom Advertising Network';
            document.getElementById('ad-modal-body').innerHTML = `
                <form id="custom-net-form" class="space-y-3 text-xs">
                    <div>
                        <label class="font-bold block mb-1">Network Name</label>
                        <input name="name" required placeholder="e.g., Taboola, Adsterra, Partner Banner" class="w-full px-3 py-2 rounded-xl border border-stone-200">
                    </div>
                    <div class="flex justify-end gap-2 pt-2">
                        <button type="button" onclick="document.getElementById('ad-modal').classList.add('hidden')" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-[#10243A] text-white font-black hover:bg-[#F28C28] hover:text-[#10243A]">Add Network</button>
                    </div>
                </form>
            `;
            modal.classList.remove('hidden');
            document.getElementById('custom-net-form').addEventListener('submit', e => {
                e.preventDefault();
                const name = String(new FormData(e.target).get('name') || '').trim();
                if (!name) return;
                const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                if (state.networks.some(n => n.id === id)) { toast('Network already exists.', true); return; }
                state.networks.push({
                    id, name, icon: 'fas fa-globe', badge: 'Web Supported', sdkType: 'web',
                    enabled: false, publisherId: '', clientId: '', accountId: '', verificationStatus: 'unverified',
                    instructions: 'Custom third-party advertising network.', headCode: '', bodyStartCode: '', bodyEndCode: '', customCode: ''
                });
                addAudit('ADD_NETWORK', 'Added custom network ' + name);
                saveDraft(true);
                modal.classList.add('hidden');
                renderNetworks();
                toast('Added network ' + name);
            });
        });

        // Units filter & create
        document.querySelectorAll('#unit-category-pills button').forEach(btn => {
            btn.addEventListener('click', () => {
                unitCategoryFilter = btn.getAttribute('data-ucat');
                document.querySelectorAll('#unit-category-pills button').forEach(b => {
                    b.className = b === btn ? 'px-3 py-1.5 rounded-lg bg-stone-950 text-white text-xs font-bold' : 'px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold';
                });
                renderUnits();
            });
        });
        document.getElementById('unit-search').addEventListener('input', renderUnits);
        document.getElementById('btn-new-unit').addEventListener('click', () => {
            openUnitModal({
                id: 'UNIT-' + Date.now().toString().slice(-5),
                name: 'Custom Web Ad Unit', category: 'banner', format: 'Responsive banner',
                width: 'Auto', height: 'Auto', sizing: 'responsive', provider: 'custom',
                slotId: '', publisherId: '', containerId: 'hfh-ad-custom', customCss: '', customAttributes: '',
                sdkSupport: 'web', enabled: true, htmlCode: '', jsCode: '', iframeCode: ''
            }, true);
        });

        // New placement
        document.getElementById('btn-new-placement').addEventListener('click', () => {
            const nextId = 'AD-' + String(state.placements.length + 1).padStart(3, '0');
            openPlacementModal({
                id: nextId, name: 'New Ad Placement', unitId: (state.units[0] && state.units[0].id) || '',
                networkId: 'custom', sections: ['below-navigation'], pages: ['index.html'],
                priority: state.placements.length + 1, enabled: false, containerId: 'hfh-ad-' + nextId.toLowerCase(),
                devices: { desktop: true, tablet: true, mobile: true }
            }, true);
        });

        // Pages & Sections controls
        ['pg-global-enabled', 'pg-all-eligible', 'pg-dev-desktop', 'pg-dev-tablet', 'pg-dev-mobile'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                state.settings.globalEnabled = document.getElementById('pg-global-enabled').checked;
                state.settings.showOnAllEligiblePages = document.getElementById('pg-all-eligible').checked;
                state.settings.devices = {
                    desktop: document.getElementById('pg-dev-desktop').checked,
                    tablet: document.getElementById('pg-dev-tablet').checked,
                    mobile: document.getElementById('pg-dev-mobile').checked
                };
                saveDraft(true);
                updateStatusPill();
            });
        });
        document.getElementById('page-search').addEventListener('input', renderPagesAndSections);
        document.getElementById('btn-scan-pages').addEventListener('click', () => {
            const existing = new Set(state.pages.map(p => p.url));
            let added = 0;
            (baseline.pages || []).forEach(bp => {
                if (!existing.has(bp.url)) { state.pages.push(bp); added++; }
            });
            saveDraft(true);
            renderPagesAndSections();
            toast('Website scan complete: ' + state.pages.length + ' pages indexed (' + added + ' new).');
        });
        document.getElementById('btn-add-custom-page').addEventListener('click', () => {
            const modal = document.getElementById('ad-modal');
            document.getElementById('ad-modal-title').textContent = 'Add Custom Website Page URL';
            document.getElementById('ad-modal-body').innerHTML = `
                <form id="custom-page-form" class="space-y-3 text-xs">
                    <div>
                        <label class="font-bold block mb-1">Page URL (relative)</label>
                        <input name="url" required placeholder="e.g., engineering-guides.html" class="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono">
                    </div>
                    <div>
                        <label class="font-bold block mb-1">Page Display Name</label>
                        <input name="name" placeholder="e.g., Engineering Maintenance Guides" class="w-full px-3 py-2 rounded-xl border border-stone-200">
                    </div>
                    <div class="flex justify-end gap-2 pt-2">
                        <button type="button" onclick="document.getElementById('ad-modal').classList.add('hidden')" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                        <button type="submit" class="px-5 py-2 rounded-xl bg-[#10243A] text-white font-black hover:bg-[#F28C28] hover:text-[#10243A]">Add Page</button>
                    </div>
                </form>
            `;
            modal.classList.remove('hidden');
            document.getElementById('custom-page-form').addEventListener('submit', e => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const url = String(fd.get('url') || '').trim();
                if (!url) return;
                const name = String(fd.get('name') || url).trim();
                state.pages.push({ url, name, type: 'Custom', enabled: true, policyRestricted: false });
                saveDraft(true);
                modal.classList.add('hidden');
                renderPagesAndSections();
                toast('Added custom page ' + url);
            });
        });

        // Code editors (exact preservation)
        [['code-head', 'head'], ['code-body-start', 'bodyStart'], ['code-body-end', 'bodyEnd']].forEach(([elId, key]) => {
            document.getElementById(elId).addEventListener('change', e => {
                state.codeIntegration[key] = e.target.value;
                addAudit('CODE_UPDATE', 'Updated ' + key + ' integration code');
                saveDraft(true);
            });
        });

        // Preview controls
        document.getElementById('preview-placement-select').addEventListener('change', renderPreview);
        document.querySelectorAll('.vp-btn').forEach(b => {
            b.addEventListener('click', () => {
                previewViewport = b.getAttribute('data-vp');
                document.querySelectorAll('.vp-btn').forEach(x => {
                    x.className = x === b ? 'vp-btn px-3 py-1 rounded-lg bg-stone-950 text-white text-xs font-bold' : 'vp-btn px-3 py-1 rounded-lg text-stone-600 text-xs font-bold';
                });
                renderPreview();
            });
        });

        // Settings bindings
        ['set-loading-strategy', 'set-max-ads', 'set-freq-cap', 'set-css-class', 'set-id-prefix', 'set-consent-req', 'set-adblock-detect', 'set-excluded-pages', 'set-excluded-sections'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => {
                state.settings.loadingStrategy = document.getElementById('set-loading-strategy').value;
                state.settings.maxPlacementsPerPage = Number(document.getElementById('set-max-ads').value) || 4;
                state.settings.frequencyCapMinutes = Number(document.getElementById('set-freq-cap').value) || 0;
                state.settings.customContainerClass = document.getElementById('set-css-class').value.trim() || 'hfh-ad-slot';
                state.settings.customContainerPrefix = document.getElementById('set-id-prefix').value.trim() || 'hfh-ad-';
                state.consent.requireCookieConsentForPersonalizedAds = document.getElementById('set-consent-req').checked;
                state.settings.adBlockerDetection = document.getElementById('set-adblock-detect').checked;
                state.exclusions.excludedPages = document.getElementById('set-excluded-pages').value.split(',').map(s => s.trim()).filter(Boolean);
                state.exclusions.excludedSections = document.getElementById('set-excluded-sections').value.split(',').map(s => s.trim()).filter(Boolean);
                saveDraft(true);
                renderCompliance();
            });
        });

        document.getElementById('btn-clear-audit').addEventListener('click', () => {
            localStorage.removeItem(KEYS().AUDIT);
            renderSettings();
            renderOverview();
        });
    }

    document.addEventListener('DOMContentLoaded', async () => {
        // 1. Admin Auth Gate
        const authBadge = document.getElementById('admin-auth-badge');
        const gate = window.HFHSupabase ? await window.HFHSupabase.requireAdmin() : { ok: true, mode: 'local-dev-fallback' };
        if (!gate.ok) {
            const shell = document.getElementById('admin-shell');
            shell.innerHTML = '<div class="max-w-xl mx-auto my-16 bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">' +
                '<h1 class="text-2xl font-black text-stone-950">Administrator Access Required</h1>' +
                '<p class="text-sm text-stone-600">Sign in with an authorized administrator account to access the Advertising Management Dashboard.</p>' +
                '<a href="../auth.html?redirect=admin/advertising.html" class="inline-block px-5 py-2.5 rounded-xl bg-stone-950 text-white text-xs font-black">Sign In as Admin</a></div>';
            return;
        }
        if (authBadge) {
            authBadge.textContent = gate.mode === 'supabase-admin' ? 'Verified Supabase Admin' : 'Local Dev Admin Mode';
        }

        // 2. Load Baseline + Draft/Published State
        baseline = await window.HorllarxAdvertising.loadBaselineConfig();
        let savedDraft = null;
        try { savedDraft = JSON.parse(localStorage.getItem(KEYS().DRAFT) || 'null'); } catch (_) {}
        state = savedDraft ? window.HorllarxAdvertising.mergeConfigs(baseline, savedDraft) : JSON.parse(JSON.stringify(baseline));

        bindEvents();
        renderAll();
    });

    window.HFHAdAdmin = { switchTab };
})(window, document);
