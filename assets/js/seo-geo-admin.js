/**
 * Jude IntelliSoft Limited — Admin SEO/GEO Subscription Management Controller
 * Manages registered websites, monthly billing, hierarchical SEO/GEO file tree controls,
 * payment confirmation queue, 7 automated email notifications, and audit logs.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_jude_seo_state_v1';

    let state = {
        websites: [],
        fileStates: {}, // { [subId]: { [filePath]: boolean } }
        payments: [],
        emailTemplates: [],
        emailHistory: [],
        auditLogs: []
    };
    let activeSubId = null;
    let authStatus = { ok: false, mode: 'checking' };

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(msg, isErr) {
        const el = document.getElementById('sg-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-[#10243A] text-white border-[#F28C28]/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3500);
    }

    function openSeoDialog({ title, message, confirmLabel = 'Confirm', danger = false, inputLabel = '', inputDefault = '', inputType = 'text' }) {
        return new Promise((resolve) => {
            let modal = document.getElementById('sg-action-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'sg-action-modal';
                modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-[#10243A]/70 backdrop-blur-sm p-4';
                modal.innerHTML = `
                    <div class="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <h3 id="sg-dlg-title" class="text-base font-extrabold text-[#10243A]"></h3>
                            <button type="button" id="sg-dlg-close" class="text-slate-400 hover:text-slate-700 text-lg font-bold leading-none">&times;</button>
                        </div>
                        <p id="sg-dlg-msg" class="text-xs text-slate-600 leading-relaxed"></p>
                        <form id="sg-dlg-form" class="space-y-3">
                            <div id="sg-dlg-input-wrap" class="hidden space-y-1.5">
                                <label id="sg-dlg-input-lbl" class="block text-xs font-bold text-slate-600"></label>
                                <input id="sg-dlg-input" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#F28C28]">
                            </div>
                            <div class="flex justify-end gap-2 pt-2">
                                <button type="button" id="sg-dlg-cancel" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
                                <button type="submit" id="sg-dlg-confirm" class="px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider"></button>
                            </div>
                        </form>
                    </div>
                `;
                document.body.appendChild(modal);
            }

            const titleEl = modal.querySelector('#sg-dlg-title');
            const msgEl = modal.querySelector('#sg-dlg-msg');
            const wrapEl = modal.querySelector('#sg-dlg-input-wrap');
            const lblEl = modal.querySelector('#sg-dlg-input-lbl');
            const inpEl = modal.querySelector('#sg-dlg-input');
            const btnConfirm = modal.querySelector('#sg-dlg-confirm');
            const formEl = modal.querySelector('#sg-dlg-form');

            titleEl.textContent = title;
            msgEl.textContent = message || '';
            msgEl.classList.toggle('hidden', !message);
            if (inputLabel) {
                wrapEl.classList.remove('hidden');
                lblEl.textContent = inputLabel;
                inpEl.type = inputType || 'text';
                inpEl.value = inputDefault || '';
                setTimeout(() => inpEl.focus(), 20);
            } else {
                wrapEl.classList.add('hidden');
            }
            btnConfirm.textContent = confirmLabel;
            btnConfirm.className = 'px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider ' +
                (danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#10243A] hover:bg-[#1a3656]');

            modal.classList.remove('hidden');
            modal.classList.add('flex');

            const done = (result) => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                formEl.onsubmit = null;
                modal.querySelector('#sg-dlg-cancel').onclick = null;
                modal.querySelector('#sg-dlg-close').onclick = null;
                resolve(result);
            };

            modal.querySelector('#sg-dlg-cancel').onclick = () => done(inputLabel ? null : false);
            modal.querySelector('#sg-dlg-close').onclick = () => done(inputLabel ? null : false);
            formEl.onsubmit = (e) => {
                e.preventDefault();
                if (inputLabel) done(inpEl.value.trim() || null);
                else done(true);
            };
        });
    }

    function saveLocal() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    }

    function initDefaultState() {
        const reg = window.HFHSeoGeoRegistry;
        const today = new Date().toISOString().slice(0, 10);
        const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

        const defaultSubId = 'sub-delaw-001';
        const defaultFiles = {};
        reg.DETECTED_SEO_TREE.forEach(group => {
            group.files.forEach(f => { defaultFiles[f.path] = true; });
        });

        state = {
            websites: [{
                client_id: 'cli-delaw-001',
                subscription_id: defaultSubId,
                business_name: 'DE LAW Electrical & Rewinding Engineering Services',
                website_url: 'https://delawengineering.netlify.app',
                owner_name: 'DE LAW Engineering',
                owner_email: 'delawjoseph0@gmail.com',
                contact_phone: '08167404788',
                monthly_price_ngn: 75000,
                commencement_date: today,
                payment_due_date: due,
                renewal_date: due,
                last_payment_date: today,
                grace_period_days: 5,
                status: 'active',
                payment_eligible_for_activation: true
            }],
            fileStates: { [defaultSubId]: defaultFiles },
            payments: [],
            emailTemplates: JSON.parse(JSON.stringify(reg.DEFAULT_SEO_EMAIL_TEMPLATES)),
            emailHistory: [],
            auditLogs: [{
                action: 'SYSTEM_INITIALIZED',
                actor_email: 'Oladelejude@yahoo.com',
                details: { provider: 'Jude IntelliSoft Limited' },
                created_at: new Date().toISOString()
            }]
        };
        saveLocal();
    }

    async function getSb() {
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return null;
        return window.HFHSupabase.getClient();
    }

    async function checkAuth() {
        const badge = document.getElementById('sg-auth-badge');
        const gate = document.getElementById('sg-access-gate');
        const shell = document.getElementById('sg-admin-shell');
        if (!window.HFHSupabase) return;

        authStatus = await window.HFHSupabase.requireAdmin();
        if (authStatus.ok) {
            badge.textContent = authStatus.mode === 'supabase-admin' ? 'Admin Verified' : 'Local Dev Mode';
            badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ' +
                (authStatus.mode === 'supabase-admin' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300');
            gate.classList.add('hidden');
            shell.classList.remove('hidden');
        } else {
            badge.textContent = 'Access Locked';
            badge.className = 'px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-widest';
            shell.classList.add('hidden');
            document.getElementById('sg-gate-reason').textContent = `Access denied (${authStatus.reason}).`;
            gate.classList.remove('hidden');
        }
    }

    async function loadAll() {
        try {
            const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
            if (local && Array.isArray(local.websites) && local.websites.length) state = local;
            else initDefaultState();
        } catch (_) {
            initDefaultState();
        }

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: subs } = await sb.from('seo_subscriptions').select('*, seo_clients(*)').order('created_at', { ascending: false });
            if (Array.isArray(subs) && subs.length) {
                state.websites = subs.map(s => ({
                    client_id: s.client_id,
                    subscription_id: s.id,
                    business_name: s.seo_clients?.business_name || 'Website',
                    website_url: s.seo_clients?.website_url || '',
                    owner_name: s.seo_clients?.owner_name || '',
                    owner_email: s.seo_clients?.owner_email || 'delawjoseph0@gmail.com',
                    contact_phone: s.seo_clients?.contact_phone || '08167404788',
                    monthly_price_ngn: s.monthly_price_ngn,
                    commencement_date: s.commencement_date,
                    payment_due_date: s.payment_due_date,
                    renewal_date: s.renewal_date,
                    last_payment_date: s.last_payment_date,
                    grace_period_days: s.grace_period_days,
                    status: s.status,
                    payment_eligible_for_activation: s.payment_eligible_for_activation
                }));
            }
            const { data: pays } = await sb.from('seo_payments').select('*, seo_clients(business_name, website_url, owner_name, owner_email)').order('created_at', { ascending: false });
            if (Array.isArray(pays)) state.payments = pays;

            const { data: logs } = await sb.from('seo_activity_logs').select('*').order('created_at', { ascending: false }).limit(60);
            if (Array.isArray(logs)) state.auditLogs = logs;

            const { data: emails } = await sb.from('seo_email_notifications').select('*').order('sent_at', { ascending: false }).limit(50);
            if (Array.isArray(emails)) state.emailHistory = emails;
        }

        activeSubId = state.websites[0]?.subscription_id || null;
        renderKpis();
        renderWebsites();
        renderTreeWebsiteSelector();
        renderFileTree();
        renderPayments();
        renderEmailControls();
        renderAuditLogs();
    }

    function countActiveFiles(subId) {
        const map = state.fileStates[subId] || {};
        return Object.values(map).filter(Boolean).length;
    }

    function renderKpis() {
        const el = document.getElementById('sg-kpis');
        if (!el) return;
        const total = state.websites.length;
        const active = state.websites.filter(w => w.status === 'active').length;
        const pendingPay = state.payments.filter(p => p.status === 'pending' || p.status === 'awaiting_admin_confirmation').length;
        const overdue = state.websites.filter(w => w.status === 'overdue' || w.status === 'grace_period').length;
        const suspended = state.websites.filter(w => w.status === 'suspended').length;
        const mrr = state.websites.filter(w => w.status === 'active').reduce((s, w) => s + Number(w.monthly_price_ngn || 0), 0);

        const cards = [
            { label: 'Registered Websites', val: total, tone: 'text-stone-950' },
            { label: 'Active Subscriptions', val: active, tone: 'text-emerald-700' },
            { label: 'Pending Payments', val: pendingPay, tone: 'text-amber-700' },
            { label: 'Overdue Payments', val: overdue, tone: 'text-rose-700' },
            { label: 'Suspended Services', val: suspended, tone: 'text-rose-800' },
            { label: 'Monthly Recurring (₦)', val: '₦' + mrr.toLocaleString(), tone: 'text-sky-700' }
        ];
        el.innerHTML = cards.map(c => `
            <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <div class="text-[10px] font-black uppercase tracking-wider text-stone-400">${c.label}</div>
                <div class="font-editorial text-xl font-black mt-1 ${c.tone}">${c.val}</div>
            </div>
        `).join('');
    }

    function renderWebsites() {
        const el = document.getElementById('websites-list');
        if (!el) return;
        el.innerHTML = state.websites.map(w => `
            <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <h3 class="font-editorial text-xl font-black text-stone-950">${esc(w.business_name)}</h3>
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${w.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${esc(w.status)}</span>
                    </div>
                    <div class="text-xs text-stone-600">
                        <a href="${esc(w.website_url)}" target="_blank" class="text-amber-700 font-bold hover:underline">${esc(w.website_url)}</a>
                        &bull; Owner: <strong>${esc(w.owner_name)}</strong> (${esc(w.owner_email)}) &bull; ${esc(w.contact_phone || '—')}
                    </div>
                    <div class="text-[11px] text-stone-500 flex flex-wrap gap-4 pt-1">
                        <span>Monthly Fee: <strong class="text-stone-900">₦${Number(w.monthly_price_ngn).toLocaleString()}</strong></span>
                        <span>Last Paid: <strong>${w.last_payment_date ? String(w.last_payment_date).slice(0, 10) : '—'}</strong></span>
                        <span>Due Date: <strong>${esc(w.payment_due_date)}</strong></span>
                        <span>Active Services: <strong class="text-emerald-700">${countActiveFiles(w.subscription_id)} files</strong></span>
                    </div>
                </div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-edit-web="${esc(w.subscription_id)}" class="px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold">Edit Billing</button>
                    <button type="button" data-suspend-web="${esc(w.subscription_id)}" class="px-3 py-1.5 rounded-xl ${w.status === 'suspended' ? 'bg-emerald-600 text-white' : 'bg-rose-50 text-rose-700 border border-rose-200'} text-xs font-bold">
                        ${w.status === 'suspended' ? 'Reactivate' : 'Suspend Services'}
                    </button>
                    <button type="button" data-remove-web="${esc(w.subscription_id)}" class="px-3 py-1.5 rounded-xl border border-stone-200 text-rose-600 hover:bg-rose-50 text-xs font-bold">Remove</button>
                </div>
            </div>
        `).join('');

        el.querySelectorAll('[data-edit-web]').forEach(btn => {
            btn.addEventListener('click', () => openWebsiteModal(btn.getAttribute('data-edit-web')));
        });
        el.querySelectorAll('[data-suspend-web]').forEach(btn => {
            btn.addEventListener('click', () => toggleWebsiteSuspension(btn.getAttribute('data-suspend-web')));
        });
        el.querySelectorAll('[data-remove-web]').forEach(btn => {
            btn.addEventListener('click', () => removeWebsite(btn.getAttribute('data-remove-web')));
        });
    }

    function renderTreeWebsiteSelector() {
        const sel = document.getElementById('tree-website-select');
        if (!sel) return;
        sel.innerHTML = state.websites.map(w => `<option value="${esc(w.subscription_id)}" ${w.subscription_id === activeSubId ? 'selected' : ''}>${esc(w.business_name)}</option>`).join('');
        sel.onchange = () => {
            activeSubId = sel.value;
            renderFileTree();
        };
    }

    function renderFileTree() {
        const container = document.getElementById('seo-tree-container');
        if (!container || !activeSubId) return;
        const q = (document.getElementById('tree-search').value || '').trim().toLowerCase();
        const catFilter = document.getElementById('tree-cat-filter').value;
        const fileMap = state.fileStates[activeSubId] || {};

        const tree = window.HFHSeoGeoRegistry.DETECTED_SEO_TREE.filter(g => catFilter === 'all' || g.category === catFilter);
        container.innerHTML = tree.map(group => {
            const files = group.files.filter(f => !q || `${f.name} ${f.path}`.toLowerCase().includes(q));
            if (!files.length) return '';
            const allOn = files.every(f => fileMap[f.path] !== false);
            return `
                <div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
                    <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                        <div>
                            <div class="text-[10px] font-black uppercase tracking-wider text-amber-700">${esc(group.category)}</div>
                            <h3 class="font-bold text-base text-stone-950">${esc(group.folder)} <span class="text-xs font-normal text-stone-400">(${files.length} files)</span></h3>
                            <p class="text-[11px] text-stone-500">${esc(group.desc)}</p>
                        </div>
                        <label class="flex items-center gap-2 text-xs font-black">
                            <span>Folder Master</span>
                            <span class="toggle-switch">
                                <input type="checkbox" data-folder-toggle="${esc(group.folder)}" ${allOn ? 'checked' : ''}>
                                <span class="toggle-track"></span>
                            </span>
                        </label>
                    </div>
                    <div class="divide-y divide-stone-100">
                        ${files.map(f => {
                            const on = fileMap[f.path] !== false;
                            return `
                                <div class="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div class="min-w-0">
                                        <div class="font-bold text-stone-900">${esc(f.name)}</div>
                                        <div class="text-[11px] font-mono text-stone-400">${esc(f.path)}</div>
                                    </div>
                                    <div class="flex items-center gap-3">
                                        <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">${on ? 'Active' : 'Suspended'}</span>
                                        <label class="toggle-switch">
                                            <input type="checkbox" data-file-toggle="${esc(f.path)}" data-folder="${esc(group.folder)}" ${on ? 'checked' : ''}>
                                            <span class="toggle-track"></span>
                                        </label>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }).join('');

        container.querySelectorAll('[data-folder-toggle]').forEach(inp => {
            inp.addEventListener('change', () => setFolderState(inp.getAttribute('data-folder-toggle'), inp.checked));
        });
        container.querySelectorAll('[data-file-toggle]').forEach(inp => {
            inp.addEventListener('change', () => setFileState(inp.getAttribute('data-file-toggle'), inp.checked));
        });
    }

    async function callServiceControl(payload) {
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: sess } = await sb.auth.getSession();
            const token = sess?.session?.access_token;
            const res = await fetch('/.netlify/functions/seo-service-control', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Service control rejected.');
        }
    }

    async function setFileState(filePath, enable) {
        const ok = await openSeoDialog({
            title: `${enable ? 'Activate' : 'Suspend'} SEO/GEO File`,
            message: `${enable ? 'Activate' : 'Suspend'} managed SEO/GEO service for ${filePath}?`,
            confirmLabel: enable ? 'Activate' : 'Suspend',
            danger: !enable
        });
        if (!ok) {
            renderFileTree();
            return;
        }
        try {
            await callServiceControl({ subscriptionId: activeSubId, scope: 'file', targetPath: filePath, enable });
            if (!state.fileStates[activeSubId]) state.fileStates[activeSubId] = {};
            state.fileStates[activeSubId][filePath] = enable;
            state.auditLogs.unshift({ action: enable ? 'FILE_ACTIVATED' : 'FILE_SUSPENDED', actor_email: 'Admin', details: { filePath }, created_at: new Date().toISOString() });
            saveLocal();
            renderWebsites();
            renderFileTree();
            renderAuditLogs();
            toast(`${filePath} ${enable ? 'activated' : 'suspended'}.`);
        } catch (err) {
            toast(err.message, true);
            renderFileTree();
        }
    }

    async function setFolderState(folderName, enable) {
        const ok = await openSeoDialog({
            title: `${enable ? 'Activate' : 'Suspend'} SEO/GEO Folder`,
            message: `${enable ? 'Activate' : 'Suspend'} all services in folder "${folderName}"?`,
            confirmLabel: enable ? 'Activate Folder' : 'Suspend Folder',
            danger: !enable
        });
        if (!ok) {
            renderFileTree();
            return;
        }
        try {
            await callServiceControl({ subscriptionId: activeSubId, scope: 'folder', folderName, enable });
            const group = window.HFHSeoGeoRegistry.DETECTED_SEO_TREE.find(g => g.folder === folderName);
            if (group) {
                if (!state.fileStates[activeSubId]) state.fileStates[activeSubId] = {};
                group.files.forEach(f => { state.fileStates[activeSubId][f.path] = enable; });
            }
            saveLocal();
            renderWebsites();
            renderFileTree();
            toast(`Folder "${folderName}" ${enable ? 'activated' : 'suspended'}.`);
        } catch (err) {
            toast(err.message, true);
            renderFileTree();
        }
    }

    async function setWebsiteAllFiles(enable) {
        const ok = await openSeoDialog({
            title: `${enable ? 'Activate All' : 'Deactivate All'} SEO/GEO Services`,
            message: `${enable ? 'Activate all' : 'Deactivate all'} provider-managed SEO/GEO services for this website?`,
            confirmLabel: enable ? 'Activate All' : 'Deactivate All',
            danger: !enable
        });
        if (!ok) return;
        try {
            await callServiceControl({ subscriptionId: activeSubId, scope: 'website', enable });
            if (!state.fileStates[activeSubId]) state.fileStates[activeSubId] = {};
            window.HFHSeoGeoRegistry.DETECTED_SEO_TREE.forEach(g => g.files.forEach(f => { state.fileStates[activeSubId][f.path] = enable; }));
            saveLocal();
            renderWebsites();
            renderFileTree();
            toast(`All SEO/GEO services ${enable ? 'activated' : 'suspended'}.`);
        } catch (err) {
            toast(err.message, true);
        }
    }

    function renderPayments() {
        const tbody = document.getElementById('payments-tbody');
        if (!tbody) return;
        if (!state.payments.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-8 text-center text-stone-400">No payments submitted yet. Payments made by website owners appear here for Admin Confirmation.</td></tr>';
            return;
        }
        tbody.innerHTML = state.payments.map(p => `
            <tr>
                <td class="px-4 py-3">
                    <div class="font-bold text-stone-900">${esc(p.seo_clients?.owner_name || 'Owner')} (${esc(p.seo_clients?.owner_email || '')})</div>
                    <div class="text-[11px] text-stone-500">${esc(p.seo_clients?.website_url || '')}</div>
                </td>
                <td class="px-4 py-3 font-black">₦${Number(p.amount_ngn).toLocaleString()}</td>
                <td class="px-4 py-3 uppercase font-mono text-[11px]">${esc(p.gateway)} &bull; ${esc(p.transaction_reference)}</td>
                <td class="px-4 py-3 text-[11px]">${p.paid_at ? new Date(p.paid_at).toLocaleString() : 'Pending'}</td>
                <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800">${esc(p.status)}</span></td>
                <td class="px-4 py-3 text-right space-x-1.5">
                    ${p.status === 'awaiting_admin_confirmation' ? `
                        <button type="button" data-confirm-pay="${esc(p.id)}" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold">Confirm</button>
                        <button type="button" data-reject-pay="${esc(p.id)}" class="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-[11px] font-bold">Reject</button>
                    ` : `<span class="text-[11px] text-stone-400">${esc(p.receipt_number || 'Processed')}</span>`}
                </td>
            </tr>
        `).join('');

        tbody.querySelectorAll('[data-confirm-pay]').forEach(btn => {
            btn.addEventListener('click', () => handlePaymentDecision(btn.getAttribute('data-confirm-pay'), 'confirm'));
        });
        tbody.querySelectorAll('[data-reject-pay]').forEach(btn => {
            btn.addEventListener('click', () => handlePaymentDecision(btn.getAttribute('data-reject-pay'), 'reject'));
        });
    }

    async function handlePaymentDecision(paymentId, decision) {
        const ok = await openSeoDialog({
            title: `${decision === 'confirm' ? 'Confirm' : 'Reject'} SEO/GEO Payment`,
            message: `Are you sure you want to ${decision} this subscription payment?`,
            confirmLabel: decision === 'confirm' ? 'Confirm Payment' : 'Reject Payment',
            danger: decision !== 'confirm'
        });
        if (!ok) return;
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: sess } = await sb.auth.getSession();
            const res = await fetch('/.netlify/functions/seo-payment-confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sess?.session?.access_token}` },
                body: JSON.stringify({ paymentId, decision })
            });
            const data = await res.json();
            if (!res.ok) { toast(data.error || 'Action failed.', true); return; }
            toast(`Payment ${decision}ed!`);
            await loadAll();
        }
    }

    function renderEmailControls() {
        const list = document.getElementById('seo-email-templates-list');
        if (list) {
            list.innerHTML = state.emailTemplates.map(t => `
                <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2 text-xs">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-stone-950">${esc(t.name)}</span>
                        <label class="toggle-switch">
                            <input type="checkbox" data-tpl-toggle="${esc(t.template_key)}" ${t.is_enabled ? 'checked' : ''}>
                            <span class="toggle-track"></span>
                        </label>
                    </div>
                    <div class="text-[11px] text-stone-500">Subject: <strong>${esc(t.subject)}</strong></div>
                </div>
            `).join('');
        }
        const hist = document.getElementById('seo-email-history');
        if (hist) {
            hist.innerHTML = state.emailHistory.length
                ? state.emailHistory.map(e => `<div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex justify-between"><span><strong>${esc(e.recipient_email)}</strong> — ${esc(e.subject)}</span><span class="uppercase font-black text-[10px]">${esc(e.status)}</span></div>`).join('')
                : '<div class="text-stone-400">No SEO/GEO email notifications dispatched yet.</div>';
        }
    }

    function renderAuditLogs() {
        const el = document.getElementById('seo-audit-list');
        if (!el) return;
        el.innerHTML = state.auditLogs.map(l => `
            <div class="p-3 rounded-xl bg-stone-50 border border-stone-200 flex flex-wrap justify-between gap-2">
                <div><strong>${esc(l.action)}</strong> <span class="text-stone-500">by ${esc(l.actor_email || 'System')}</span></div>
                <div class="text-stone-400">${new Date(l.created_at).toLocaleString()}</div>
            </div>
        `).join('');
    }

    function openWebsiteModal(subId) {
        const w = subId ? state.websites.find(x => x.subscription_id === subId) : null;
        document.getElementById('wm-client-id').value = w?.client_id || '';
        document.getElementById('wm-sub-id').value = w?.subscription_id || '';
        if (w) {
            document.getElementById('wm-biz').value = w.business_name;
            document.getElementById('wm-url').value = w.website_url;
            document.getElementById('wm-owner').value = w.owner_name;
            document.getElementById('wm-email').value = w.owner_email;
            document.getElementById('wm-phone').value = w.contact_phone || '';
            document.getElementById('wm-price').value = w.monthly_price_ngn;
            document.getElementById('wm-grace').value = w.grace_period_days;
            document.getElementById('wm-start').value = w.commencement_date || new Date().toISOString().slice(0, 10);
            document.getElementById('wm-due').value = w.payment_due_date || new Date().toISOString().slice(0, 10);
        } else {
            document.getElementById('wm-start').value = new Date().toISOString().slice(0, 10);
            document.getElementById('wm-due').value = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        }
        document.getElementById('website-modal').classList.remove('hidden');
    }

    async function saveWebsiteForm(e) {
        e.preventDefault();
        const subId = document.getElementById('wm-sub-id').value;
        const clientId = document.getElementById('wm-client-id').value;
        const rec = {
            client_id: clientId || 'cli-' + Date.now().toString(36),
            subscription_id: subId || 'sub-' + Date.now().toString(36),
            business_name: document.getElementById('wm-biz').value.trim(),
            website_url: document.getElementById('wm-url').value.trim(),
            owner_name: document.getElementById('wm-owner').value.trim(),
            owner_email: document.getElementById('wm-email').value.trim(),
            contact_phone: document.getElementById('wm-phone').value.trim(),
            monthly_price_ngn: Number(document.getElementById('wm-price').value) || 0,
            grace_period_days: parseInt(document.getElementById('wm-grace').value, 10) || 5,
            commencement_date: document.getElementById('wm-start').value,
            payment_due_date: document.getElementById('wm-due').value,
            status: 'active',
            payment_eligible_for_activation: true
        };

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: cli } = await sb.from('seo_clients').upsert({
                business_name: rec.business_name,
                website_url: rec.website_url,
                owner_name: rec.owner_name,
                owner_email: rec.owner_email,
                contact_phone: rec.contact_phone
            }).select().single();
            if (cli) {
                await sb.from('seo_subscriptions').upsert({
                    client_id: cli.id,
                    monthly_price_ngn: rec.monthly_price_ngn,
                    commencement_date: rec.commencement_date,
                    payment_due_date: rec.payment_due_date,
                    grace_period_days: rec.grace_period_days,
                    status: 'pending_payment'
                });
            }
            await loadAll();
        } else {
            const idx = state.websites.findIndex(w => w.subscription_id === rec.subscription_id);
            if (idx >= 0) state.websites[idx] = Object.assign(state.websites[idx], rec);
            else state.websites.push(rec);
            saveLocal();
            renderKpis();
            renderWebsites();
            renderTreeWebsiteSelector();
        }
        document.getElementById('website-modal').classList.add('hidden');
        toast('Website subscription saved.');
    }

    async function toggleWebsiteSuspension(subId) {
        const w = state.websites.find(x => x.subscription_id === subId);
        if (!w) return;
        const suspending = w.status !== 'suspended';
        const ok = await openSeoDialog({
            title: `${suspending ? 'Suspend' : 'Reactivate'} SEO/GEO Services`,
            message: `${suspending ? 'Suspend' : 'Reactivate'} SEO/GEO services for ${w.business_name}?`,
            confirmLabel: suspending ? 'Suspend' : 'Reactivate',
            danger: suspending
        });
        if (!ok) return;
        w.status = suspending ? 'suspended' : 'active';
        saveLocal();
        renderKpis();
        renderWebsites();
        toast(`${w.business_name} ${suspending ? 'suspended' : 'reactivated'}.`);
    }

    async function removeWebsite(subId) {
        const ok = await openSeoDialog({
            title: 'Remove Website Subscription',
            message: 'Remove this website subscription record from the console?',
            confirmLabel: 'Remove Record',
            danger: true
        });
        if (!ok) return;
        state.websites = state.websites.filter(w => w.subscription_id !== subId);
        saveLocal();
        renderKpis();
        renderWebsites();
        renderTreeWebsiteSelector();
        toast('Website record removed.');
    }

    function wireEvents() {
        document.querySelectorAll('[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
            });
        });
        document.getElementById('btn-add-website').addEventListener('click', () => openWebsiteModal(null));
        document.getElementById('wm-close').addEventListener('click', () => document.getElementById('website-modal').classList.add('hidden'));
        document.getElementById('wm-cancel').addEventListener('click', () => document.getElementById('website-modal').classList.add('hidden'));
        document.getElementById('wm-form').addEventListener('submit', saveWebsiteForm);

        document.getElementById('tree-search').addEventListener('input', renderFileTree);
        document.getElementById('tree-cat-filter').addEventListener('change', renderFileTree);
        document.getElementById('btn-activate-all').addEventListener('click', () => setWebsiteAllFiles(true));
        document.getElementById('btn-deactivate-all').addEventListener('click', () => setWebsiteAllFiles(false));
        document.getElementById('btn-refresh-payments').addEventListener('click', loadAll);

        document.getElementById('btn-run-reminders').addEventListener('click', async () => {
            try {
                const res = await fetch('/.netlify/functions/seo-notifications-cron', { method: 'POST', body: '{}' });
                const data = await res.json();
                toast(`Checked ${data.processed || 0} subscriptions, sent ${data.remindersCreated || 0} reminders.`);
            } catch (err) {
                toast('Reminder run failed: ' + err.message, true);
            }
        });

        document.getElementById('btn-send-seo-test').addEventListener('click', async () => {
            const to = await openSeoDialog({
                title: 'Send Test SEO/GEO Email',
                message: 'Dispatch a live test notification via Jude IntelliSoft provider.',
                inputLabel: 'Recipient Email Address',
                inputDefault: 'delawjoseph0@gmail.com',
                inputType: 'email',
                confirmLabel: 'Send Test Email'
            });
            if (!to) return;
            try {
                const res = await fetch('/.netlify/functions/seo-notifications-cron', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        directNotification: {
                            subscriptionId: activeSubId,
                            to,
                            notificationType: 'test',
                            subject: 'Test: SEO/GEO Subscription Notification — Jude IntelliSoft Limited',
                            html: '<p>This is a test notification from <strong>Jude IntelliSoft Limited</strong> (09015092132 | Oladelejude@yahoo.com) for <strong>DE LAW Electrical &amp; Rewinding Engineering Services</strong>.</p>'
                        }
                    })
                });
                const data = await res.json();
                toast(data.ok ? `Test email dispatched to ${to}` : 'Test email failed (check provider secrets).', !data.ok);
            } catch (err) {
                toast(err.message, true);
            }
        });
    }

    document.addEventListener('DOMContentLoaded', async () => {
        wireEvents();
        await checkAuth();
        await loadAll();
    });
})(window, document);
