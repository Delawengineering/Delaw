/**
 * DE LAW Electrical & Rewinding Engineering Services — Email Management Dashboard Controller
 * Connects /admin/email-management.html to Supabase (email_settings, email_templates, email_logs)
 * and dispatches test emails via Supabase Edge Function or Netlify Function.
 */
(function (window, document) {
    'use strict';

    const STORAGE_TPL_KEY = 'hfh_email_templates_v1';
    const STORAGE_SET_KEY = 'hfh_email_settings_v1';
    const STORAGE_LOGS_KEY = 'hfh_email_logs_v1';

    let templates = [];
    let settings = null;
    let logs = [];
    let activeKey = 'welcome';
    let editorMode = 'visual'; // 'visual' | 'raw'
    let previewMode = 'desktop'; // 'desktop' | 'mobile'
    let authStatus = { ok: false, mode: 'checking' };

    const SAMPLE_VARS = {
        user_name: 'Chukwuemeka Okafor',
        user_email: 'chukwuemeka@example.com',
        verification_link: 'https://delawengineering.netlify.app/auth.html?verify=demo-token',
        reset_password_link: 'https://delawengineering.netlify.app/auth.html?reset=demo-token',
        order_number: 'DELAW-849201',
        order_total: '₦185,000',
        payment_reference: 'PSK-9F3A21C0',
        website_name: 'DE LAW Electrical & Rewinding Engineering Services',
        unsubscribe_url: 'https://delawengineering.netlify.app/newsletter-unsubscribe.html?token=demo'
    };

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(msg, isErr) {
        const el = document.getElementById('email-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-stone-950 text-white border-amber-500/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3500);
    }

    function interpolate(str, vars) {
        return String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, k) => (vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`));
    }

    async function getSb() {
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return null;
        return window.HFHSupabase.getClient();
    }

    async function checkAuth() {
        const badge = document.getElementById('email-auth-badge');
        const gate = document.getElementById('admin-access-gate');
        const shell = document.getElementById('email-admin-shell');
        if (!window.HFHSupabase) return;

        authStatus = await window.HFHSupabase.requireAdmin();
        if (authStatus.ok) {
            if (badge) {
                badge.textContent = authStatus.mode === 'supabase-admin' ? 'Admin Verified' : 'Local Dev Mode';
                badge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ' +
                    (authStatus.mode === 'supabase-admin' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300');
            }
            if (gate) gate.classList.add('hidden');
            if (shell) shell.classList.remove('hidden');
        } else {
            if (badge) {
                badge.textContent = 'Access Locked';
                badge.className = 'px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase tracking-widest';
            }
            if (shell) shell.classList.add('hidden');
            if (gate) {
                const reason = document.getElementById('admin-gate-reason');
                if (reason) reason.textContent = `Access denied (${authStatus.reason}). Please sign in with an administrator account.`;
                gate.classList.remove('hidden');
            }
        }
    }

    async function loadData() {
        const defaults = window.HFHEmailDefaults;
        let localTpls = null;
        try { localTpls = JSON.parse(localStorage.getItem(STORAGE_TPL_KEY) || 'null'); } catch (_) {}
        let localSet = null;
        try { localSet = JSON.parse(localStorage.getItem(STORAGE_SET_KEY) || 'null'); } catch (_) {}

        templates = Array.isArray(localTpls) && localTpls.length ? localTpls : JSON.parse(JSON.stringify(defaults.DEFAULT_TEMPLATES));
        settings = localSet ? Object.assign({}, defaults.DEFAULT_SETTINGS, localSet) : Object.assign({}, defaults.DEFAULT_SETTINGS);

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data: setRow } = await sb.from('email_settings').select('*').eq('id', 'default').maybeSingle();
            if (setRow) settings = Object.assign({}, settings, setRow);

            const { data: tplRows } = await sb.from('email_templates').select('*').order('category', { ascending: true });
            if (Array.isArray(tplRows) && tplRows.length) {
                const byKey = new Map(tplRows.map(r => [r.template_key, r]));
                defaults.DEFAULT_TEMPLATES.forEach(d => {
                    if (!byKey.has(d.template_key)) byKey.set(d.template_key, d);
                });
                templates = Array.from(byKey.values());
            }
        }

        await loadLogs();
        renderTemplateList();
        selectTemplate(activeKey);
        populateSettingsForm();
        renderSupabaseAuthCards();
    }

    async function loadLogs() {
        try { logs = JSON.parse(localStorage.getItem(STORAGE_LOGS_KEY) || '[]'); } catch (_) { logs = []; }
        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data } = await sb.from('email_logs').select('*').order('created_at', { ascending: false }).limit(100);
            if (Array.isArray(data)) logs = data;
        }
        renderLogs();
    }

    function getActiveTemplate() {
        return templates.find(t => t.template_key === activeKey) || templates[0];
    }

    function renderTemplateList() {
        const listEl = document.getElementById('sidebar-template-list');
        const mobSel = document.getElementById('mobile-template-select');
        if (listEl) {
            listEl.innerHTML = templates.map(t => {
                const active = t.template_key === activeKey;
                const badge = t.is_supabase_auth ? '<span class="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-black">AUTH</span>' : '';
                return `<button type="button" data-tpl-key="${esc(t.template_key)}" class="tpl-item w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${active ? 'bg-amber-50 text-amber-950 border border-amber-300' : 'text-stone-700 hover:bg-stone-100'}">
                    <span class="truncate">${esc(t.name)}</span>${badge}
                </button>`;
            }).join('');
            listEl.querySelectorAll('.tpl-item').forEach(btn => {
                btn.addEventListener('click', () => selectTemplate(btn.getAttribute('data-tpl-key')));
            });
        }
        if (mobSel) {
            mobSel.innerHTML = templates.map(t => `<option value="${esc(t.template_key)}" ${t.template_key === activeKey ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
            mobSel.onchange = () => selectTemplate(mobSel.value);
        }
    }

    function selectTemplate(key) {
        activeKey = key;
        const tpl = getActiveTemplate();
        if (!tpl) return;
        renderTemplateList();

        document.getElementById('tpl-category-label').textContent = `${String(tpl.category || 'transactional').toUpperCase()} TEMPLATE${tpl.is_supabase_auth ? ' • SUPABASE AUTH' : ''}`;
        document.getElementById('tpl-heading-title').textContent = tpl.name;
        document.getElementById('tpl-key-badge').textContent = tpl.template_key;
        document.getElementById('inp-tpl-subject').value = tpl.subject || '';
        document.getElementById('inp-tpl-preheader').value = tpl.preheader || '';

        const vc = tpl.visual_config || {};
        document.getElementById('vis-logo').value = vc.logoUrl || settings.brand_logo_url || '';
        document.getElementById('vis-eyebrow').value = vc.eyebrow || '';
        document.getElementById('vis-primary').value = vc.primaryColor || '#10243A';
        document.getElementById('vis-accent').value = vc.accentColor || '#F28C28';
        document.getElementById('vis-bg').value = vc.bgColor || '#F4F6F8';
        document.getElementById('vis-font').value = vc.fontFamily || '"Plus Jakarta Sans", "Public Sans", sans-serif';
        document.getElementById('vis-heading').value = vc.heading || '';
        document.getElementById('vis-body').value = vc.bodyHtml || '';
        document.getElementById('vis-btn-text').value = vc.buttonText || '';
        document.getElementById('vis-btn-url').value = vc.buttonUrl || '';
        document.getElementById('vis-footer').value = vc.footerText || settings.brand_footer_text || '';

        document.getElementById('raw-html-textarea').value = tpl.html_content || '';
        updatePreview();
    }

    function syncVisualToTemplate() {
        const tpl = getActiveTemplate();
        if (!tpl) return;
        tpl.subject = document.getElementById('inp-tpl-subject').value;
        tpl.preheader = document.getElementById('inp-tpl-preheader').value;
        tpl.visual_config = Object.assign({}, tpl.visual_config || {}, {
            logoUrl: document.getElementById('vis-logo').value,
            eyebrow: document.getElementById('vis-eyebrow').value,
            primaryColor: document.getElementById('vis-primary').value,
            accentColor: document.getElementById('vis-accent').value,
            bgColor: document.getElementById('vis-bg').value,
            fontFamily: document.getElementById('vis-font').value,
            heading: document.getElementById('vis-heading').value,
            bodyHtml: document.getElementById('vis-body').value,
            buttonText: document.getElementById('vis-btn-text').value,
            buttonUrl: document.getElementById('vis-btn-url').value,
            footerText: document.getElementById('vis-footer').value,
            showButton: Boolean(document.getElementById('vis-btn-text').value.trim())
        });
        if (editorMode === 'visual') {
            tpl.html_content = window.HFHEmailDefaults.buildEmailHtml(tpl.visual_config);
            document.getElementById('raw-html-textarea').value = tpl.html_content;
        } else {
            tpl.html_content = document.getElementById('raw-html-textarea').value;
        }
        updatePreview();
    }

    function updatePreview() {
        const tpl = getActiveTemplate();
        if (!tpl) return;
        const frame = document.getElementById('email-preview-frame');
        const subjEl = document.getElementById('preview-subject-line');
        if (subjEl) subjEl.textContent = interpolate(tpl.subject, SAMPLE_VARS);
        if (frame) {
            frame.srcdoc = interpolate(tpl.html_content, SAMPLE_VARS);
            frame.style.maxWidth = previewMode === 'mobile' ? '375px' : '620px';
        }
    }

    async function saveActiveTemplate() {
        syncVisualToTemplate();
        const tpl = getActiveTemplate();
        localStorage.setItem(STORAGE_TPL_KEY, JSON.stringify(templates));

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { error } = await sb.from('email_templates').upsert({
                template_key: tpl.template_key,
                name: tpl.name,
                category: tpl.category,
                is_supabase_auth: Boolean(tpl.is_supabase_auth),
                subject: tpl.subject,
                preheader: tpl.preheader,
                html_content: tpl.html_content,
                visual_config: tpl.visual_config,
                variables: tpl.variables || [],
                is_active: true,
                updated_at: new Date().toISOString()
            }, { onConflict: 'template_key' });
            if (error) {
                toast('Supabase save error: ' + error.message, true);
                return;
            }
            toast('Template saved to Supabase!');
        } else {
            toast('Template saved locally (connect Supabase Admin for cloud sync).');
        }
        renderSupabaseAuthCards();
    }

    function populateSettingsForm() {
        if (!settings) return;
        document.getElementById('set-provider').value = settings.provider || 'resend';
        document.getElementById('set-domain').value = settings.verified_domain || '';
        document.getElementById('set-sender-name').value = settings.sender_name || '';
        document.getElementById('set-sender-email').value = settings.sender_email || '';
        document.getElementById('set-reply-to').value = settings.reply_to_email || '';
        document.getElementById('set-failure-email').value = settings.failure_alert_email || '';
        document.getElementById('set-smtp-host').value = settings.smtp_host || '';
        document.getElementById('set-smtp-port').value = settings.smtp_port || 587;
        document.getElementById('set-smtp-user').value = settings.smtp_username || '';
        document.getElementById('set-notify-failure').checked = settings.notify_on_failure !== false;
    }

    async function saveSettings() {
        settings = Object.assign({}, settings, {
            id: 'default',
            provider: document.getElementById('set-provider').value,
            verified_domain: document.getElementById('set-domain').value.trim(),
            sender_name: document.getElementById('set-sender-name').value.trim(),
            sender_email: document.getElementById('set-sender-email').value.trim(),
            reply_to_email: document.getElementById('set-reply-to').value.trim(),
            failure_alert_email: document.getElementById('set-failure-email').value.trim(),
            smtp_host: document.getElementById('set-smtp-host').value.trim(),
            smtp_port: parseInt(document.getElementById('set-smtp-port').value, 10) || 587,
            smtp_username: document.getElementById('set-smtp-user').value.trim(),
            notify_on_failure: document.getElementById('set-notify-failure').checked,
            updated_at: new Date().toISOString()
        });
        localStorage.setItem(STORAGE_SET_KEY, JSON.stringify(settings));

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { error } = await sb.from('email_settings').upsert(settings, { onConflict: 'id' });
            if (error) {
                toast('Failed to save settings: ' + error.message, true);
                return;
            }
            toast('Sender & provider settings saved to Supabase!');
        } else {
            toast('Settings saved locally.');
        }
    }

    function renderSupabaseAuthCards() {
        const container = document.getElementById('supabase-auth-cards');
        if (!container) return;
        const authTpls = templates.filter(t => t.is_supabase_auth);
        container.innerHTML = authTpls.map(t => {
            const goHtml = window.HFHEmailDefaults.toSupabaseAuthTemplate(t.html_content);
            return `<div class="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <h3 class="font-bold text-sm text-stone-950">${esc(t.name)}</h3>
                        <p class="text-[11px] text-stone-500">Subject: <code>${esc(t.subject)}</code></p>
                    </div>
                    <button type="button" data-copy-auth="${esc(t.template_key)}" class="px-3 py-1.5 rounded-lg bg-[#10243A] text-white text-[11px] font-bold hover:bg-slate-800"><i class="fas fa-copy mr-1"></i>Copy Go HTML</button>
                </div>
                <textarea readonly rows="6" class="code-editor w-full text-[11px]">${esc(goHtml)}</textarea>
            </div>`;
        }).join('');

        container.querySelectorAll('[data-copy-auth]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const k = btn.getAttribute('data-copy-auth');
                const tpl = templates.find(x => x.template_key === k);
                if (!tpl) return;
                const goHtml = window.HFHEmailDefaults.toSupabaseAuthTemplate(tpl.html_content);
                try {
                    await navigator.clipboard.writeText(goHtml);
                    toast(`Copied ${tpl.name} (Supabase Go-template syntax) to clipboard!`);
                } catch (_) {
                    toast('Copy failed — select and copy from the box manually.', true);
                }
            });
        });
    }

    function renderLogs() {
        const tbody = document.getElementById('email-logs-tbody');
        const banner = document.getElementById('logs-failure-banner');
        const filter = (document.getElementById('logs-status-filter') || {}).value || 'all';
        if (!tbody) return;

        const failedCount = logs.filter(l => l.status === 'failed' || l.status === 'bounced').length;
        if (banner) {
            if (failedCount > 0) {
                banner.textContent = `Failure Notification: ${failedCount} email(s) failed or bounced. Review the detail column below.`;
                banner.classList.remove('hidden');
            } else {
                banner.classList.add('hidden');
            }
        }

        const filtered = filter === 'all' ? logs : logs.filter(l => l.status === filter);
        if (!filtered.length) {
            tbody.innerHTML = '<tr><td colspan="7" class="px-4 py-8 text-center text-stone-400">No email logs recorded yet. Send a test email to see live status tracking.</td></tr>';
            return;
        }

        const badgeClass = {
            delivered: 'bg-emerald-100 text-emerald-800',
            accepted: 'bg-sky-100 text-sky-800',
            sent: 'bg-indigo-100 text-indigo-800',
            queued: 'bg-amber-100 text-amber-800',
            bounced: 'bg-rose-100 text-rose-800',
            complained: 'bg-rose-100 text-rose-800',
            failed: 'bg-rose-100 text-rose-800'
        };

        tbody.innerHTML = filtered.map(l => `
            <tr class="hover:bg-stone-50/70">
                <td class="px-4 py-3 font-semibold text-stone-900">${esc(l.recipient_email)}</td>
                <td class="px-4 py-3 font-mono text-[11px]">${esc(l.template_key || 'custom')}</td>
                <td class="px-4 py-3 max-w-[220px] truncate">${esc(l.subject)}</td>
                <td class="px-4 py-3 uppercase text-[10px] font-black text-stone-600">${esc(l.provider)}</td>
                <td class="px-4 py-3"><span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${badgeClass[l.status] || 'bg-stone-100 text-stone-700'}">${esc(l.status)}</span></td>
                <td class="px-4 py-3 text-[11px] text-stone-500 max-w-[260px] truncate" title="${esc(l.error_message || l.status_detail || '')}">${esc(l.error_message || l.status_detail || '')}</td>
                <td class="px-4 py-3 text-[11px] text-stone-400 whitespace-nowrap">${new Date(l.created_at).toLocaleString()}</td>
            </tr>
        `).join('');
    }

    async function sendTestEmail() {
        syncVisualToTemplate();
        const tpl = getActiveTemplate();
        const to = document.getElementById('test-to-email').value.trim();
        const userName = document.getElementById('test-user-name').value.trim() || 'Chukwuemeka Okafor';
        const orderNumber = document.getElementById('test-order-number').value.trim() || 'DELAW-849201';
        if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            toast('Please enter a valid recipient email.', true);
            return;
        }

        const btn = document.getElementById('btn-confirm-send-test');
        btn.disabled = true;
        btn.textContent = 'Dispatching...';

        try {
            const sb = await getSb();
            const cfg = window.HFH_SUPABASE_CONFIG || {};
            let endpoint = '/.netlify/functions/email-send';
            const headers = { 'Content-Type': 'application/json' };

            if (sb && cfg.url) {
                const { data: sess } = await sb.auth.getSession();
                const token = sess?.session?.access_token;
                if (token) headers['Authorization'] = `Bearer ${token}`;
                // Prefer Supabase Edge Function if configured, fallback to Netlify Function
                endpoint = `${cfg.url.replace(/\/$/, '')}/functions/v1/send-email`;
                if (cfg.anonKey) headers['apikey'] = cfg.anonKey;
            }

            const payload = {
                to,
                toName: userName,
                templateKey: tpl.template_key,
                subject: tpl.subject,
                html: tpl.html_content,
                isTest: true,
                provider: settings.provider,
                variables: Object.assign({}, SAMPLE_VARS, { user_name: userName, user_email: to, order_number: orderNumber })
            };

            let res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(payload) });
            if (!res.ok && endpoint.includes('/functions/v1/')) {
                // Fallback to Netlify Function if Edge Function isn't deployed yet
                res = await fetch('/.netlify/functions/email-send', { method: 'POST', headers, body: JSON.stringify(payload) });
            }
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) {
                throw new Error(data.error || `Server returned HTTP ${res.status}`);
            }

            toast(`Accepted by ${settings.provider} (status: ${data.status}). Awaiting delivery webhook.`);
            document.getElementById('test-email-modal').classList.add('hidden');
            await loadLogs();
        } catch (err) {
            toast('Test send failed: ' + err.message, true);
        } finally {
            btn.disabled = false;
            btn.textContent = 'Dispatch Test Email';
        }
    }

    function wireEvents() {
        // Tabs
        document.querySelectorAll('[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.getAttribute('data-tab');
                document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
                document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tab}`));
            });
        });

        // Editor mode
        document.getElementById('mode-visual-btn').addEventListener('click', () => {
            editorMode = 'visual';
            document.getElementById('visual-editor-pane').classList.remove('hidden');
            document.getElementById('raw-editor-pane').classList.add('hidden');
            document.getElementById('mode-visual-btn').className = 'px-3 py-1.5 rounded-lg bg-[#10243A] text-white text-xs font-black';
            document.getElementById('mode-raw-btn').className = 'px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold';
        });
        document.getElementById('mode-raw-btn').addEventListener('click', () => {
            editorMode = 'raw';
            document.getElementById('raw-editor-pane').classList.remove('hidden');
            document.getElementById('visual-editor-pane').classList.add('hidden');
            document.getElementById('mode-raw-btn').className = 'px-3 py-1.5 rounded-lg bg-[#10243A] text-white text-xs font-black';
            document.getElementById('mode-visual-btn').className = 'px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-xs font-bold';
        });

        // Preview viewport
        document.getElementById('prev-desktop-btn').addEventListener('click', () => {
            previewMode = 'desktop';
            document.getElementById('prev-desktop-btn').className = 'px-3 py-1.5 rounded-lg bg-[#10243A] text-white text-[11px] font-bold';
            document.getElementById('prev-mobile-btn').className = 'px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-[11px] font-bold';
            updatePreview();
        });
        document.getElementById('prev-mobile-btn').addEventListener('click', () => {
            previewMode = 'mobile';
            document.getElementById('prev-mobile-btn').className = 'px-3 py-1.5 rounded-lg bg-[#10243A] text-white text-[11px] font-bold';
            document.getElementById('prev-desktop-btn').className = 'px-3 py-1.5 rounded-lg bg-stone-100 text-stone-700 text-[11px] font-bold';
            updatePreview();
        });

        // Live sync inputs
        ['inp-tpl-subject', 'inp-tpl-preheader', 'vis-logo', 'vis-eyebrow', 'vis-primary', 'vis-accent', 'vis-bg', 'vis-font', 'vis-heading', 'vis-body', 'vis-btn-text', 'vis-btn-url', 'vis-footer', 'raw-html-textarea']
            .forEach(id => {
                const el = document.getElementById(id);
                if (el) el.addEventListener('input', syncVisualToTemplate);
            });

        document.getElementById('btn-rebuild-from-visual').addEventListener('click', () => {
            editorMode = 'visual';
            syncVisualToTemplate();
            editorMode = 'raw';
            toast('Raw HTML regenerated from visual settings.');
        });

        // Variable chips
        document.querySelectorAll('.var-chip').forEach(chip => {
            chip.addEventListener('click', async () => {
                const v = chip.getAttribute('data-var');
                try { await navigator.clipboard.writeText(v); toast(`Copied ${v}`); } catch (_) {}
            });
        });

        // New custom template (inline modal)
        document.getElementById('btn-new-template').addEventListener('click', () => {
            let modal = document.getElementById('custom-tpl-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'custom-tpl-modal';
                modal.className = 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4';
                modal.innerHTML = `
                    <div class="bg-white rounded-3xl border border-stone-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div class="flex items-center justify-between">
                            <h2 class="font-editorial text-xl font-black text-stone-950">New Custom Email Template</h2>
                            <button type="button" id="ctm-close" class="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 font-black">&times;</button>
                        </div>
                        <form id="ctm-form" class="space-y-3 text-xs">
                            <div>
                                <label class="block font-bold text-stone-600 mb-1">Template Name</label>
                                <input id="ctm-name" required type="text" value="Preventive Maintenance Notice" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-semibold">
                            </div>
                            <div class="flex justify-end gap-2 pt-2">
                                <button type="button" id="ctm-cancel" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                                <button type="submit" class="px-5 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A] text-white font-black transition">Create Template</button>
                            </div>
                        </form>
                    </div>
                `;
                document.body.appendChild(modal);
                modal.querySelector('#ctm-close').addEventListener('click', () => modal.classList.add('hidden'));
                modal.querySelector('#ctm-cancel').addEventListener('click', () => modal.classList.add('hidden'));
                modal.querySelector('#ctm-form').addEventListener('submit', e => {
                    e.preventDefault();
                    const name = modal.querySelector('#ctm-name').value.trim();
                    if (!name) return;
                    const slug = 'custom_' + name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
                    if (templates.some(t => t.template_key === slug)) {
                        toast('A template with that key already exists.', true);
                        return;
                    }
                    const vc = {
                        logoUrl: settings.brand_logo_url,
                        primaryColor: settings.brand_primary_color || '#10243A',
                        accentColor: settings.brand_accent_color || '#F28C28',
                        bgColor: settings.brand_bg_color || '#F4F6F8',
                        fontFamily: settings.brand_font_family || '"Plus Jakarta Sans", "Public Sans", sans-serif',
                        eyebrow: 'ENGINEERING DISPATCH',
                        heading: name,
                        bodyHtml: '<p>Dear {{user_name}},</p><p>Write your service notification or preventive maintenance message here.</p>',
                        buttonText: 'View Service Portal',
                        buttonUrl: 'https://delawengineering.netlify.app/shop.html',
                        footerText: settings.brand_footer_text,
                        showButton: true
                    };
                    templates.push({
                        template_key: slug,
                        name,
                        category: 'custom',
                        is_supabase_auth: false,
                        subject: `${name} — {{website_name}}`,
                        preheader: '',
                        variables: ['user_name', 'user_email', 'website_name'],
                        visual_config: vc,
                        html_content: window.HFHEmailDefaults.buildEmailHtml(vc),
                        is_active: true
                    });
                    modal.classList.add('hidden');
                    selectTemplate(slug);
                    toast(`Created template "${name}"`);
                });
            }
            modal.classList.remove('hidden');
        });

        document.getElementById('btn-save-template').addEventListener('click', saveActiveTemplate);
        document.getElementById('btn-save-settings').addEventListener('click', saveSettings);
        document.getElementById('btn-refresh-logs').addEventListener('click', loadLogs);
        document.getElementById('logs-status-filter').addEventListener('change', renderLogs);

        // Test modal
        document.getElementById('btn-send-test-modal').addEventListener('click', () => {
            document.getElementById('test-email-modal').classList.remove('hidden');
        });
        document.getElementById('close-test-modal').addEventListener('click', () => {
            document.getElementById('test-email-modal').classList.add('hidden');
        });
        document.getElementById('btn-confirm-send-test').addEventListener('click', sendTestEmail);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        wireEvents();
        await checkAuth();
        await loadData();
    });
})(window, document);
