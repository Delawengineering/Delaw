/**
 * DE LAW Electrical & Rewinding Engineering Services — Popup Management Dashboard Controller
 * Connects /admin/popup-management.html to Supabase `popups` table (with local fallback).
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_popups_v1';

    const DEFAULT_POPUPS = [
        {
            id: '00000000-0000-0000-0000-000000000101',
            slug: 'delaw-diagnostic-welcome',
            name: 'Free Load & Motor Diagnostic Request',
            popup_type: 'newsletter',
            is_active: true,
            priority: 10,
            title: 'Request an Engineering Inspection or Quote',
            subtitle: 'DE LAW ENGINEERING DESK',
            body_html: 'Book industrial motor rewinding, solar & inverter sizing, pump servicing, or electrical diagnostics across Ogun, Lagos, Ekiti & nationwide.',
            cta_text: 'Get Engineering Updates & Quote',
            image_url: '../public/assets/aistudio/logo_4fbc1c26.jpg',
            collect_email: true,
            collect_name: true,
            consent_label: 'I agree to receive maintenance advisories and service updates from DE LAW Electrical & Rewinding Engineering Services.',
            success_message: 'Request received! DE LAW Engineering will follow up shortly via email or WhatsApp (08167404788).',
            welcome_template_key: 'welcome',
            visual_config: {
                bgColor: '#ffffff',
                textColor: '#10243A',
                accentColor: '#F28C28',
                position: 'center'
            },
            targeting_config: {
                includePages: ['*', 'index.html', 'shop.html'],
                excludePages: ['checkout.html', 'auth.html', 'admin'],
                trigger: 'delay',
                delaySeconds: 6,
                scrollPercent: 40,
                frequencyDays: 7,
                device: 'all'
            },
            schedule_start: null,
            schedule_end: null,
            animation: 'fade-up',
            impressions_count: 0,
            conversions_count: 0
        }
    ];

    let popups = [];
    let activeSlug = 'delaw-diagnostic-welcome';
    let authStatus = { ok: false, mode: 'checking' };

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function toast(msg, isErr) {
        const el = document.getElementById('popup-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-stone-950 text-white border-amber-500/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
    }

    async function getSb() {
        if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return null;
        return window.HFHSupabase.getClient();
    }

    async function checkAuth() {
        const badge = document.getElementById('popup-auth-badge');
        const gate = document.getElementById('popup-access-gate');
        const shell = document.getElementById('popup-admin-shell');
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
            document.getElementById('popup-gate-reason').textContent = `Access denied (${authStatus.reason}).`;
            gate.classList.remove('hidden');
        }
    }

    async function loadPopups() {
        let local = null;
        try { local = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) {}
        popups = Array.isArray(local) && local.length ? local : JSON.parse(JSON.stringify(DEFAULT_POPUPS));

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const { data } = await sb.from('popups').select('*').order('priority', { ascending: true });
            if (Array.isArray(data) && data.length) {
                popups = data;
            }
        }
        activeSlug = popups[0]?.slug || '';
        renderList();
        populateForm();
    }

    function getActive() {
        return popups.find(p => p.slug === activeSlug) || popups[0];
    }

    function renderList() {
        const el = document.getElementById('popup-list');
        if (!el) return;
        el.innerHTML = popups.map(p => {
            const selected = p.slug === activeSlug;
            return `<button type="button" data-slug="${esc(p.slug)}" class="w-full text-left p-3 rounded-xl border transition ${selected ? 'bg-amber-50 border-amber-300' : 'bg-white border-stone-200 hover:bg-stone-50'}">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black text-stone-900 truncate">${esc(p.name)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-500'}">${p.is_active ? 'Live' : 'Draft'}</span>
                </div>
                <div class="text-[10px] text-stone-500 mt-1">${esc(p.popup_type)} • ${esc(p.animation)}</div>
            </button>`;
        }).join('');
        el.querySelectorAll('[data-slug]').forEach(b => {
            b.addEventListener('click', () => {
                activeSlug = b.getAttribute('data-slug');
                renderList();
                populateForm();
            });
        });
    }

    function toLocalInput(iso) {
        if (!iso) return '';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '';
        const pad = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function populateForm() {
        const p = getActive();
        if (!p) return;
        const vc = p.visual_config || {};
        const tc = p.targeting_config || {};

        document.getElementById('pop-header-name').textContent = p.name;
        document.getElementById('pop-active').checked = Boolean(p.is_active);
        document.getElementById('pop-name').value = p.name || '';
        document.getElementById('pop-type').value = p.popup_type || 'newsletter';
        document.getElementById('pop-title').value = p.title || '';
        document.getElementById('pop-subtitle').value = p.subtitle || '';
        document.getElementById('pop-body').value = p.body_html || '';
        document.getElementById('pop-cta-text').value = p.cta_text || 'Subscribe';
        document.getElementById('pop-image').value = p.image_url || '';
        document.getElementById('pop-collect-email').checked = p.collect_email !== false;
        document.getElementById('pop-collect-name').checked = Boolean(p.collect_name);
        document.getElementById('pop-consent-label').value = p.consent_label || '';
        document.getElementById('pop-welcome-tpl').value = p.welcome_template_key || 'welcome';

        document.getElementById('pop-bg-color').value = vc.bgColor || '#ffffff';
        document.getElementById('pop-text-color').value = vc.textColor || '#10243A';
        document.getElementById('pop-accent-color').value = vc.accentColor || '#F28C28';
        document.getElementById('pop-position').value = vc.position || 'center';
        document.getElementById('pop-animation').value = p.animation || 'fade-up';

        document.getElementById('pop-include-pages').value = (tc.includePages || ['*']).join(', ');
        document.getElementById('pop-exclude-pages').value = (tc.excludePages || []).join(', ');
        document.getElementById('pop-trigger').value = tc.trigger || 'delay';
        document.getElementById('pop-delay').value = tc.delaySeconds ?? 5;
        document.getElementById('pop-scroll').value = tc.scrollPercent ?? 40;
        document.getElementById('pop-freq').value = tc.frequencyDays ?? 7;
        document.getElementById('pop-device').value = tc.device || 'all';
        document.getElementById('pop-priority').value = p.priority ?? 10;

        document.getElementById('pop-sched-start').value = toLocalInput(p.schedule_start);
        document.getElementById('pop-sched-end').value = toLocalInput(p.schedule_end);

        document.getElementById('pop-metrics-line').textContent =
            `Impressions: ${p.impressions_count || 0} • Conversions: ${p.conversions_count || 0}`;
        renderPreview();
    }

    function readFormIntoActive() {
        const p = getActive();
        if (!p) return;
        p.is_active = document.getElementById('pop-active').checked;
        p.name = document.getElementById('pop-name').value.trim() || 'Untitled Popup';
        p.popup_type = document.getElementById('pop-type').value;
        p.title = document.getElementById('pop-title').value;
        p.subtitle = document.getElementById('pop-subtitle').value;
        p.body_html = document.getElementById('pop-body').value;
        p.cta_text = document.getElementById('pop-cta-text').value;
        p.image_url = document.getElementById('pop-image').value.trim();
        p.collect_email = document.getElementById('pop-collect-email').checked;
        p.collect_name = document.getElementById('pop-collect-name').checked;
        p.consent_label = document.getElementById('pop-consent-label').value;
        p.welcome_template_key = document.getElementById('pop-welcome-tpl').value;
        p.animation = document.getElementById('pop-animation').value;
        p.priority = parseInt(document.getElementById('pop-priority').value, 10) || 10;

        const startVal = document.getElementById('pop-sched-start').value;
        const endVal = document.getElementById('pop-sched-end').value;
        p.schedule_start = startVal ? new Date(startVal).toISOString() : null;
        p.schedule_end = endVal ? new Date(endVal).toISOString() : null;

        p.visual_config = {
            bgColor: document.getElementById('pop-bg-color').value,
            textColor: document.getElementById('pop-text-color').value,
            accentColor: document.getElementById('pop-accent-color').value,
            position: document.getElementById('pop-position').value
        };
        p.targeting_config = {
            includePages: document.getElementById('pop-include-pages').value.split(',').map(s => s.trim()).filter(Boolean),
            excludePages: document.getElementById('pop-exclude-pages').value.split(',').map(s => s.trim()).filter(Boolean),
            trigger: document.getElementById('pop-trigger').value,
            delaySeconds: parseInt(document.getElementById('pop-delay').value, 10) || 0,
            scrollPercent: parseInt(document.getElementById('pop-scroll').value, 10) || 40,
            frequencyDays: parseInt(document.getElementById('pop-freq').value, 10) || 0,
            device: document.getElementById('pop-device').value
        };

        document.getElementById('pop-header-name').textContent = p.name;
        renderPreview();
    }

    function renderPreview() {
        const p = getActive();
        const stage = document.getElementById('popup-preview-stage');
        if (!p || !stage) return;
        const vc = p.visual_config || {};
        const animClass = p.animation && p.animation !== 'none' ? `anim-${p.animation}` : '';

        stage.innerHTML = `
            <div class="w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-black/10 relative ${animClass}" style="background:${esc(vc.bgColor || '#ffffff')};color:${esc(vc.textColor || '#10243A')};">
                <button type="button" class="absolute top-3.5 right-3.5 w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-xs font-black">&times;</button>
                ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" class="h-12 w-auto max-w-[160px] rounded-xl object-contain bg-white p-1 mb-3 border" style="border-color:${esc(vc.accentColor || '#F28C28')};">` : ''}
                ${p.subtitle ? `<div class="text-[10px] font-black uppercase tracking-[0.22em] mb-1" style="color:${esc(vc.accentColor || '#F28C28')};">${esc(p.subtitle)}</div>` : ''}
                <h3 class="font-editorial text-2xl font-black leading-tight mb-2">${esc(p.title)}</h3>
                <p class="text-xs opacity-80 leading-relaxed mb-4">${esc(p.body_html)}</p>
                <div class="space-y-2.5">
                    ${p.collect_name ? '<input type="text" placeholder="Your Full Name" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-white">' : ''}
                    ${p.collect_email ? '<input type="email" placeholder="Enter your email address" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-white">' : ''}
                    ${p.collect_email ? `<label class="flex items-start gap-2 text-[11px] opacity-85"><input type="checkbox" checked class="mt-0.5"><span>${esc(p.consent_label)}</span></label>` : ''}
                    <button type="button" class="w-full py-2.5 rounded-full text-xs font-black uppercase tracking-wider text-white shadow-md" style="background:${esc(vc.accentColor || '#F28C28')};">${esc(p.cta_text || 'Subscribe')}</button>
                </div>
            </div>
        `;
    }

    async function saveActivePopup() {
        readFormIntoActive();
        const p = getActive();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(popups));
        renderList();

        const sb = await getSb();
        if (sb && authStatus.mode === 'supabase-admin') {
            const payload = {
                slug: p.slug,
                name: p.name,
                popup_type: p.popup_type,
                is_active: p.is_active,
                priority: p.priority,
                title: p.title,
                subtitle: p.subtitle,
                body_html: p.body_html,
                cta_text: p.cta_text,
                image_url: p.image_url,
                collect_email: p.collect_email,
                collect_name: p.collect_name,
                consent_label: p.consent_label,
                success_message: p.success_message,
                welcome_template_key: p.welcome_template_key,
                visual_config: p.visual_config,
                targeting_config: p.targeting_config,
                schedule_start: p.schedule_start,
                schedule_end: p.schedule_end,
                animation: p.animation,
                updated_at: new Date().toISOString()
            };
            const { data, error } = await sb.from('popups').upsert(payload, { onConflict: 'slug' }).select().single();
            if (error) {
                toast('Supabase save failed: ' + error.message, true);
                return;
            }
            if (data) Object.assign(p, data);
            toast('Popup saved & synced to Supabase!');
        } else {
            toast('Popup saved locally.');
        }
    }

    function wireEvents() {
        [
            'pop-active', 'pop-name', 'pop-type', 'pop-title', 'pop-subtitle', 'pop-body',
            'pop-cta-text', 'pop-image', 'pop-collect-email', 'pop-collect-name', 'pop-consent-label',
            'pop-welcome-tpl', 'pop-bg-color', 'pop-text-color', 'pop-accent-color', 'pop-position',
            'pop-animation', 'pop-include-pages', 'pop-exclude-pages', 'pop-trigger', 'pop-delay',
            'pop-scroll', 'pop-freq', 'pop-device', 'pop-priority', 'pop-sched-start', 'pop-sched-end'
        ].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.addEventListener('input', readFormIntoActive);
            if (el) el.addEventListener('change', readFormIntoActive);
        });

        document.getElementById('btn-replay-anim').addEventListener('click', renderPreview);
        document.getElementById('btn-save-popup').addEventListener('click', saveActivePopup);

        document.getElementById('btn-new-popup').addEventListener('click', () => {
            let modal = document.getElementById('pop-new-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'pop-new-modal';
                modal.className = 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4';
                modal.innerHTML = `
                    <div class="bg-white rounded-3xl border border-stone-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div class="flex items-center justify-between">
                            <h2 class="font-editorial text-xl font-black text-stone-950">New Popup Campaign</h2>
                            <button type="button" id="pnm-close" class="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 font-black">&times;</button>
                        </div>
                        <form id="pnm-form" class="space-y-3 text-xs">
                            <div>
                                <label class="block font-bold text-stone-600 mb-1">Popup Campaign Name</label>
                                <input id="pnm-name" type="text" required value="Solar Maintenance Advisory" class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 font-semibold">
                            </div>
                            <div class="flex justify-end gap-2 pt-2">
                                <button type="button" id="pnm-cancel" class="px-4 py-2 rounded-xl border border-stone-200 font-bold">Cancel</button>
                                <button type="submit" class="px-5 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A] text-white font-black transition">Create Popup</button>
                            </div>
                        </form>
                    </div>
                `;
                document.body.appendChild(modal);
                modal.querySelector('#pnm-close').addEventListener('click', () => modal.classList.add('hidden'));
                modal.querySelector('#pnm-cancel').addEventListener('click', () => modal.classList.add('hidden'));
                modal.querySelector('#pnm-form').addEventListener('submit', e => {
                    e.preventDefault();
                    const name = modal.querySelector('#pnm-name').value.trim();
                    if (!name) return;
                    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString().slice(-4);
                    const copy = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_POPUPS[0])), {
                        id: undefined,
                        slug,
                        name,
                        title: name,
                        is_active: false,
                        impressions_count: 0,
                        conversions_count: 0
                    });
                    popups.push(copy);
                    activeSlug = slug;
                    modal.classList.add('hidden');
                    renderList();
                    populateForm();
                    toast(`Created "${name}"`);
                });
            }
            modal.classList.remove('hidden');
        });

        document.getElementById('btn-delete-popup').addEventListener('click', async (e) => {
            if (popups.length <= 1) {
                toast('Keep at least one popup campaign.', true);
                return;
            }
            const btn = e.currentTarget;
            if (btn.dataset.armed !== '1') {
                btn.dataset.armed = '1';
                btn.innerHTML = '<i class="fas fa-exclamation-triangle mr-1"></i>Confirm?';
                btn.classList.add('bg-rose-600', 'text-white');
                setTimeout(() => {
                    if (btn.isConnected && btn.dataset.armed === '1') {
                        btn.dataset.armed = '0';
                        btn.innerHTML = '<i class="fas fa-trash"></i>';
                        btn.classList.remove('bg-rose-600', 'text-white');
                    }
                }, 3500);
                return;
            }
            btn.dataset.armed = '0';
            btn.innerHTML = '<i class="fas fa-trash"></i>';
            btn.classList.remove('bg-rose-600', 'text-white');
            const p = getActive();
            const sb = await getSb();
            if (sb && authStatus.mode === 'supabase-admin' && p.id) {
                await sb.from('popups').delete().eq('id', p.id);
            }
            popups = popups.filter(x => x.slug !== p.slug);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(popups));
            activeSlug = popups[0].slug;
            renderList();
            populateForm();
            toast('Popup deleted.');
        });
    }

    document.addEventListener('DOMContentLoaded', async () => {
        wireEvents();
        await checkAuth();
        await loadPopups();
    });
})(window, document);
