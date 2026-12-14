/**
 * DE LAW Electrical & Rewinding Engineering Services — Newsletter Management Dashboard Controller
 * Connects /admin/newsletter-management.html to Supabase `newsletter_subscribers` and `newsletter_campaigns`,
 * and dispatches campaigns through the System 2 Email Management Edge/Netlify Function.
 */
(function (window, document) {
    'use strict';

    const STORAGE_SUBS = 'hfh_nl_subscribers_v1';
    const STORAGE_CAMPS = 'hfh_nl_campaigns_v1';

    let subscribers = [];
    let campaigns = [];
    let authStatus = { ok: false, mode: 'checking' };

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(msg, isErr) {
        const el = document.getElementById('nl-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-stone-950 text-white border-amber-500/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3400);
    }

    async function getSb() {
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return null;
        return window.HFHSupabase.getClient();
    }

    async function checkAuth() {
        const badge = document.getElementById('nl-auth-badge');
        const gate = document.getElementById('nl-access-gate');
        const shell = document.getElementById('nl-admin-shell');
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
            document.getElementById('nl-gate-reason').textContent = `Access denied (${authStatus.reason}).`;
            gate.classList.remove('hidden');
        }
    }

    async function loadData() {
        try { subscribers = JSON.parse(localStorage.getItem(STORAGE_SUBS) || '[]'); } catch (_) { subscribers = []; }
        try { campaigns = JSON.parse(localStorage.getItem(STORAGE_CAMPS) || '[]'); } catch (_) { campaigns = []; }

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: subRows } = await sb.from('newsletter_subscribers').select('*').order('created_at', { ascending: false });
            if (Array.isArray(subRows)) subscribers = subRows;

            const { data: campRows } = await sb.from('newsletter_campaigns').select('*').order('created_at', { ascending: false });
            if (Array.isArray(campRows)) campaigns = campRows;
        }

        // Pre-fill campaign editor with default branded HTML if empty
        const htmlBox = document.getElementById('camp-html');
        if (htmlBox && !htmlBox.value && window.HFHEmailDefaults) {
            htmlBox.value = window.HFHEmailDefaults.buildEmailHtml({
                eyebrow: 'ENGINEERING DISPATCH',
                heading: 'Preventive Electrical & Solar Maintenance Audit',
                bodyHtml: '<p>Dear {{user_name}},</p><p>Keep your industrial motors, inverters, generators, and pumping machines running at peak efficiency with scheduled servicing and rewinding from DE LAW Electrical &amp; Rewinding Engineering Services.</p>',
                buttonText: 'Explore Engineering Services',
                buttonUrl: 'https://delawengineering.netlify.app/shop.html'
            });
        }

        renderKpis();
        renderSubscribers();
        renderCampaigns();
    }

    function renderKpis() {
        const el = document.getElementById('nl-kpis');
        if (!el) return;
        const total = subscribers.length;
        const active = subscribers.filter(s => s.status === 'subscribed').length;
        const popupLeads = subscribers.filter(s => String(s.source || '').startsWith('popup:')).length;
        const sentCamps = campaigns.filter(c => c.status === 'sent').length;
        const cards = [
            { label: 'Total Subscribers', val: total, tone: 'text-stone-950' },
            { label: 'Active Subscribed', val: active, tone: 'text-emerald-700' },
            { label: 'Captured via Popups', val: popupLeads, tone: 'text-amber-700' },
            { label: 'Campaigns Sent', val: sentCamps, tone: 'text-sky-700' }
        ];
        el.innerHTML = cards.map(c => `
            <div class="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
                <div class="text-[10px] font-black uppercase tracking-wider text-stone-400">${c.label}</div>
                <div class="font-editorial text-2xl font-black mt-1 ${c.tone}">${c.val}</div>
            </div>
        `).join('');
    }

    function renderSubscribers() {
        const tbody = document.getElementById('subscribers-tbody');
        if (!tbody) return;
        const q = (document.getElementById('sub-search').value || '').trim().toLowerCase();
        const st = document.getElementById('sub-status-filter').value;

        const filtered = subscribers.filter(s => {
            if (st !== 'all' && s.status !== st) return false;
            if (q && !`${s.email} ${s.full_name || ''} ${s.source || ''}`.toLowerCase().includes(q)) return false;
            return true;
        });

        if (!filtered.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="px-4 py-8 text-center text-stone-400">No subscribers match the current filter.</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(s => `
            <tr class="hover:bg-stone-50/70">
                <td class="px-4 py-3">
                    <div class="font-bold text-stone-900">${esc(s.email)}</div>
                    <div class="text-[11px] text-stone-500">${esc(s.full_name || '—')}</div>
                </td>
                <td class="px-4 py-3">
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${s.status === 'subscribed' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-600'}">${esc(s.status)}</span>
                </td>
                <td class="px-4 py-3 text-[11px] text-stone-600">${s.consent_given ? 'Yes (Recorded)' : 'No'}</td>
                <td class="px-4 py-3 font-mono text-[11px] text-stone-600">${esc(s.source || 'website')}</td>
                <td class="px-4 py-3 text-[11px]">${s.welcome_email_sent ? '<span class="text-emerald-700 font-bold">Sent</span>' : '<span class="text-stone-400">Pending</span>'}</td>
                <td class="px-4 py-3 text-[11px] text-stone-400">${s.created_at ? new Date(s.created_at).toLocaleDateString() : '—'}</td>
                <td class="px-4 py-3 text-right space-x-2">
                    <button type="button" data-toggle-sub="${esc(s.email)}" class="text-[11px] font-bold text-amber-700 hover:underline">${s.status === 'subscribed' ? 'Unsubscribe' : 'Resubscribe'}</button>
                    <button type="button" data-del-sub="${esc(s.email)}" class="text-[11px] font-bold text-rose-600 hover:underline">Remove</button>
                </td>
            </tr>
        `).join('');

        tbody.querySelectorAll('[data-toggle-sub]').forEach(btn => {
            btn.addEventListener('click', () => toggleSubscriberStatus(btn.getAttribute('data-toggle-sub')));
        });
        tbody.querySelectorAll('[data-del-sub]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (btn.dataset.armed !== '1') {
                    btn.dataset.armed = '1';
                    btn.textContent = 'Confirm?';
                    btn.classList.add('underline');
                    setTimeout(() => {
                        if (btn.isConnected && btn.dataset.armed === '1') {
                            btn.dataset.armed = '0';
                            btn.textContent = 'Remove';
                            btn.classList.remove('underline');
                        }
                    }, 3500);
                    return;
                }
                deleteSubscriber(btn.getAttribute('data-del-sub'));
            });
        });
    }

    async function toggleSubscriberStatus(email) {
        const sub = subscribers.find(s => s.email === email);
        if (!sub) return;
        const next = sub.status === 'subscribed' ? 'unsubscribed' : 'subscribed';
        sub.status = next;
        localStorage.setItem(STORAGE_SUBS, JSON.stringify(subscribers));
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            await sb.from('newsletter_subscribers').update({ status: next, updated_at: new Date().toISOString() }).eq('email', email);
        }
        renderKpis();
        renderSubscribers();
        toast(`${email} marked as ${next}.`);
    }

    async function deleteSubscriber(email) {
        subscribers = subscribers.filter(s => s.email !== email);
        localStorage.setItem(STORAGE_SUBS, JSON.stringify(subscribers));
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            await sb.from('newsletter_subscribers').delete().eq('email', email);
        }
        renderKpis();
        renderSubscribers();
        toast('Subscriber removed.');
    }

    function addSubscriber() {
        let modal = document.getElementById('nl-add-sub-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'nl-add-sub-modal';
            modal.className = 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4';
            modal.innerHTML = `
                <div class="bg-white rounded-3xl border border-stone-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
                    <div class="flex items-center justify-between">
                        <h2 class="font-editorial text-xl font-black text-stone-950">Add Newsletter Subscriber</h2>
                        <button type="button" id="nlas-close" class="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 font-black">&times;</button>
                    </div>
                    <form id="nlas-form" class="space-y-3 text-xs">
                        <div>
                            <label class="block font-bold text-stone-600 mb-1">Subscriber Email</label>
                            <input id="nlas-email" type="email" required placeholder="client@example.com" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-semibold">
                        </div>
                        <div>
                            <label class="block font-bold text-stone-600 mb-1">Full Name / Company (optional)</label>
                            <input id="nlas-name" type="text" placeholder="e.g. Chukwuemeka Okafor" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200">
                        </div>
                        <div class="flex justify-end gap-2 pt-2">
                            <button type="button" id="nlas-cancel" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                            <button type="submit" class="px-5 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A] text-white font-black transition">Add Subscriber</button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(modal);
            modal.querySelector('#nlas-close').addEventListener('click', () => modal.classList.add('hidden'));
            modal.querySelector('#nlas-cancel').addEventListener('click', () => modal.classList.add('hidden'));
            modal.querySelector('#nlas-form').addEventListener('submit', async e => {
                e.preventDefault();
                const emailVal = modal.querySelector('#nlas-email').value.trim();
                const fullName = modal.querySelector('#nlas-name').value.trim();
                if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
                    toast('Invalid email address.', true);
                    return;
                }
                const cleanEmail = emailVal.toLowerCase();
                const row = {
                    email: cleanEmail,
                    full_name: fullName || null,
                    status: 'subscribed',
                    consent_given: true,
                    consent_text: 'Added by administrator',
                    source: 'admin-manual',
                    welcome_email_sent: false,
                    created_at: new Date().toISOString()
                };
                const sb = await getSb();
                if (sb && authStatus.mode === 'supabase-admin') {
                    const { data, error } = await sb.from('newsletter_subscribers').upsert(row, { onConflict: 'email' }).select().single();
                    if (error) { toast('Save error: ' + error.message, true); return; }
                    if (data) subscribers.unshift(data);
                } else {
                    subscribers.unshift(row);
                    localStorage.setItem(STORAGE_SUBS, JSON.stringify(subscribers));
                }
                modal.querySelector('#nlas-form').reset();
                modal.classList.add('hidden');
                renderKpis();
                renderSubscribers();
                toast(`Added ${cleanEmail}`);
            });
        }
        modal.classList.remove('hidden');
    }

    function exportCsv() {
        const header = ['email', 'full_name', 'status', 'consent_given', 'source', 'created_at'];
        const lines = [header.join(',')].concat(
            subscribers.map(s => header.map(h => `"${String(s[h] ?? '').replace(/"/g, '""')}"`).join(','))
        );
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `delaw-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function renderCampaigns() {
        const el = document.getElementById('campaigns-list');
        if (!el) return;
        if (!campaigns.length) {
            el.innerHTML = '<div class="text-stone-400 py-4">No campaigns saved yet.</div>';
            return;
        }
        el.innerHTML = campaigns.map(c => `
            <div class="p-3.5 rounded-xl border border-stone-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <div class="font-bold text-stone-900">${esc(c.title)}</div>
                    <div class="text-[11px] text-stone-500">Subject: ${esc(c.subject)}</div>
                </div>
                <div class="flex items-center gap-3 text-[11px]">
                    <span>Recipients: <strong>${c.total_recipients || 0}</strong> • Accepted: <strong class="text-emerald-700">${c.accepted_count || 0}</strong> • Failed: <strong class="text-rose-700">${c.failed_count || 0}</strong></span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-stone-100 text-stone-700">${esc(c.status)}</span>
                </div>
            </div>
        `).join('');
    }

    async function saveCampaign(status = 'draft') {
        const title = document.getElementById('camp-title').value.trim() || 'Untitled Campaign';
        const subject = document.getElementById('camp-subject').value.trim() || 'Update from {{website_name}}';
        const html_content = document.getElementById('camp-html').value;
        const camp = {
            title,
            subject,
            html_content,
            status,
            total_recipients: 0,
            accepted_count: 0,
            failed_count: 0,
            created_at: new Date().toISOString()
        };
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data, error } = await sb.from('newsletter_campaigns').insert(camp).select().single();
            if (error) { toast('Campaign save error: ' + error.message, true); return null; }
            campaigns.unshift(data);
            renderKpis();
            renderCampaigns();
            toast('Campaign saved to Supabase.');
            return data;
        }
        campaigns.unshift(camp);
        localStorage.setItem(STORAGE_CAMPS, JSON.stringify(campaigns));
        renderKpis();
        renderCampaigns();
        toast('Campaign saved locally.');
        return camp;
    }

    async function sendCampaign() {
        const activeSubs = subscribers.filter(s => s.status === 'subscribed');
        if (!activeSubs.length) {
            toast('No active subscribed recipients to send to.', true);
            return;
        }
        const btn = document.getElementById('btn-send-campaign');
        if (btn.dataset.armed !== '1') {
            btn.dataset.armed = '1';
            btn.innerHTML = `<i class="fas fa-paper-plane mr-1.5"></i>Confirm Send (${activeSubs.length})`;
            setTimeout(() => {
                if (btn.isConnected && btn.dataset.armed === '1' && !btn.disabled) {
                    btn.dataset.armed = '0';
                    btn.innerHTML = '<i class="fas fa-paper-plane mr-1.5"></i>Send to Subscribers';
                }
            }, 4500);
            return;
        }
        btn.dataset.armed = '0';
        btn.disabled = true;
        btn.textContent = 'Sending...';

        const subject = document.getElementById('camp-subject').value.trim();
        const html = document.getElementById('camp-html').value;
        const sb = await getSb();
        const cfg = window.HFH_SUPABASE_CONFIG || {};
        const headers = { 'Content-Type': 'application/json' };
        let endpoint = '/.netlify/functions/email-send';

        if (sb && cfg.url) {
            const { data: sess } = await sb.auth.getSession();
            if (sess?.session?.access_token) headers['Authorization'] = `Bearer ${sess.session.access_token}`;
            if (cfg.anonKey) headers['apikey'] = cfg.anonKey;
            endpoint = `${cfg.url.replace(/\/$/, '')}/functions/v1/send-email`;
        }

        let accepted = 0;
        let failed = 0;
        const origin = window.location.origin;

        for (const sub of activeSubs) {
            const payload = {
                to: sub.email,
                toName: sub.full_name || sub.email.split('@')[0],
                templateKey: 'newsletter_campaign',
                subject,
                html,
                variables: {
                    user_name: sub.full_name || sub.email.split('@')[0],
                    user_email: sub.email,
                    website_name: 'DE LAW Electrical & Rewinding Engineering Services',
                    unsubscribe_url: `${origin}/newsletter-unsubscribe.html?token=${sub.unsubscribe_token || ''}`
                }
            };
            try {
                let res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(payload) });
                if (!res.ok && endpoint.includes('/functions/v1/')) {
                    res = await fetch('/.netlify/functions/email-send', { method: 'POST', headers, body: JSON.stringify(payload) });
                }
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.ok) accepted++;
                else failed++;
            } catch (_) {
                failed++;
            }
        }

        const campRecord = await saveCampaign(accepted > 0 ? 'sent' : 'failed');
        if (campRecord && sb && authStatus.mode === 'supabase-admin' && campRecord.id) {
            await sb.from('newsletter_campaigns').update({
                total_recipients: activeSubs.length,
                accepted_count: accepted,
                failed_count: failed,
                sent_at: new Date().toISOString()
            }).eq('id', campRecord.id);
        }

        await loadData();
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane mr-1.5"></i>Send to Subscribers';
        toast(`Dispatch finished: ${accepted} accepted by provider, ${failed} failed.`);
    }

    function wireEvents() {
        document.querySelectorAll('[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
            });
        });

        document.getElementById('sub-search').addEventListener('input', renderSubscribers);
        document.getElementById('sub-status-filter').addEventListener('change', renderSubscribers);
        document.getElementById('btn-add-sub').addEventListener('click', addSubscriber);
        document.getElementById('btn-export-csv').addEventListener('click', exportCsv);
        document.getElementById('btn-save-campaign').addEventListener('click', () => saveCampaign('draft'));
        document.getElementById('btn-send-campaign').addEventListener('click', sendCampaign);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        wireEvents();
        await checkAuth();
        await loadData();
    });
})(window, document);
