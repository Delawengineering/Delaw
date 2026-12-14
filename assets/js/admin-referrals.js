/**
 * DE LAW Electrical & Rewinding Engineering Services — Admin Referral & Rewards Console Controller
 * Communicates strictly with /.netlify/functions/referral-admin using Supabase Admin JWT.
 */
(function (window, document) {
    'use strict';

    const CATEGORIES = [
        'Motor Rewinding & Coil Repairs',
        'Electrical Installations & Wiring',
        'Industrial Electrical Engineering',
        'Solar & Inverter Systems',
        'Water Pumps & Pressure Systems',
        'Generator Repair & Servicing',
        'Appliance & Heating Repairs',
        'Washing Machine Maintenance'
    ];

    let state = {
        data: null,
        selectedUserId: null,
        memberPage: 1,
        pageSize: 12
    };

    function esc(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmtNGN(n) {
        return '\u20A6' + Math.round(Number(n) || 0).toLocaleString();
    }

    function fmtDate(iso) {
        if (!iso) return '—';
        try { return new Date(iso).toLocaleDateString(); } catch (_) { return String(iso); }
    }

    function toast(msg, isErr) {
        const el = document.getElementById('ref-adm-toast');
        if (!el) return;
        el.textContent = msg;
        el.className = 'fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl text-xs font-bold border ' +
            (isErr ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-[#10243A] text-white border-[#F28C28]/40');
        el.classList.remove('hidden');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => el.classList.add('hidden'), 3600);
    }

    function openAuditModal({ title, label, placeholder, defaultValue = '', required = false }) {
        return new Promise((resolve) => {
            let modal = document.getElementById('ref-audit-modal');
            if (!modal) {
                modal = document.createElement('div');
                modal.id = 'ref-audit-modal';
                modal.className = 'fixed inset-0 z-50 hidden items-center justify-center bg-[#10243A]/70 backdrop-blur-sm p-4';
                modal.innerHTML = `
                    <div class="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <h3 id="ref-modal-title" class="text-base font-extrabold text-[#10243A]"></h3>
                            <button type="button" id="ref-modal-close" class="text-slate-400 hover:text-slate-700 text-lg font-bold leading-none">&times;</button>
                        </div>
                        <form id="ref-modal-form" class="space-y-3">
                            <label id="ref-modal-label" class="block text-xs font-bold text-slate-600"></label>
                            <input id="ref-modal-input" type="text" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#F28C28]">
                            <p id="ref-modal-err" class="hidden text-[11px] font-bold text-rose-600">Please enter a note or reason to continue.</p>
                            <div class="flex justify-end gap-2 pt-2">
                                <button type="button" id="ref-modal-cancel" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">Cancel</button>
                                <button type="submit" class="px-4 py-2 rounded-xl bg-[#10243A] text-white text-xs font-black uppercase tracking-wider hover:bg-[#1a3656]">Confirm</button>
                            </div>
                        </form>
                    </div>
                `;
                document.body.appendChild(modal);
            }

            const titleEl = modal.querySelector('#ref-modal-title');
            const labelEl = modal.querySelector('#ref-modal-label');
            const inputEl = modal.querySelector('#ref-modal-input');
            const errEl = modal.querySelector('#ref-modal-err');
            const formEl = modal.querySelector('#ref-modal-form');

            titleEl.textContent = title;
            labelEl.textContent = label;
            inputEl.placeholder = placeholder || '';
            inputEl.value = defaultValue || '';
            errEl.classList.add('hidden');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            setTimeout(() => inputEl.focus(), 20);

            const cleanup = (val) => {
                modal.classList.add('hidden');
                modal.classList.remove('flex');
                formEl.onsubmit = null;
                modal.querySelector('#ref-modal-cancel').onclick = null;
                modal.querySelector('#ref-modal-close').onclick = null;
                resolve(val);
            };

            modal.querySelector('#ref-modal-cancel').onclick = () => cleanup(null);
            modal.querySelector('#ref-modal-close').onclick = () => cleanup(null);
            formEl.onsubmit = (e) => {
                e.preventDefault();
                const val = inputEl.value.trim();
                if (required && !val) {
                    errEl.classList.remove('hidden');
                    return;
                }
                cleanup(val);
            };
        });
    }

    async function apiFetch(path, options = {}) {
        const session = window.HFHSupabase ? await window.HFHSupabase.getSession() : null;
        if (!session?.access_token) throw new Error('Admin Supabase sign-in required.');
        const res = await fetch(path, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`,
                ...(options.headers || {})
            }
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Admin request failed.');
        return data;
    }

    async function loadDashboard() {
        const from = document.getElementById('flt-from')?.value || '';
        const to = document.getElementById('flt-to')?.value || '';
        const qs = new URLSearchParams();
        if (from) qs.set('from', from);
        if (to) qs.set('to', to);
        const data = await apiFetch('/.netlify/functions/referral-admin' + (qs.toString() ? `?${qs.toString()}` : ''));
        state.data = data;
        renderAll();
    }

    function renderAnalytics() {
        const a = state.data?.analytics || {};
        document.getElementById('kpi-reg').textContent = a.totalRegisteredReferrals || 0;
        document.getElementById('kpi-tiers').textContent = `${a.tier1Count || 0} / ${a.tier2Count || 0} / ${a.tier3Count || 0}`;
        document.getElementById('kpi-qual').textContent = `${a.qualifyingReferrals || 0} (${a.conversionRatePct || 0}%)`;
        document.getElementById('kpi-pending').textContent = fmtNGN(a.pendingLiabilityNGN || 0);
        document.getElementById('kpi-approved').textContent = `${fmtNGN(a.approvedValueNGN || 0)} / ${fmtNGN(a.redeemedValueNGN || 0)}`;
        document.getElementById('kpi-flagged-pill').textContent = `${a.flaggedCount || 0} Flagged`;

        const scPool = document.getElementById('kpi-sc-pool');
        const scUsed = document.getElementById('kpi-sc-used');
        const cashPool = document.getElementById('kpi-cash-pool');
        const cashPaid = document.getElementById('kpi-cash-paid');
        const bankProv = document.getElementById('kpi-bank-provider');
        const recOwed = document.getElementById('kpi-recovery-owed');

        if (scPool) scPool.textContent = `${fmtNGN(a.availableStoreCreditNGN || 0)} / ${fmtNGN(a.pendingStoreCreditNGN || 0)}`;
        if (scUsed) scUsed.textContent = `Redeemed: ${fmtNGN(a.redeemedStoreCreditNGN || 0)} • Expired: ${fmtNGN(a.expiredStoreCreditNGN || 0)}`;
        if (cashPool) cashPool.textContent = `${fmtNGN(a.availableCashNGN || 0)} / ${fmtNGN(a.pendingCashNGN || 0)}`;
        if (cashPaid) cashPaid.textContent = `Withdrawn Paid: ${fmtNGN(a.withdrawnCashPaidNGN || 0)}`;
        if (bankProv) {
            bankProv.textContent = state.data?.liveBankVerificationEnabled
                ? 'Paystack Live Resolve Ready'
                : 'Unverified Mode (Paystack Key Unset)';
        }
        if (recOwed) recOwed.textContent = `${fmtNGN(a.recoveryOwedNGN || 0)} (${a.recoveryFlaggedCount || 0} accounts)`;

        const tbody = document.getElementById('top-performers-body');
        const list = state.data?.topPerformers || [];
        tbody.innerHTML = list.length
            ? list.map(p => `
                <tr>
                    <td class="py-2.5 pr-4"><strong>${esc(p.fullName)}</strong><div class="text-[11px] text-stone-400">${esc(p.email)}</div></td>
                    <td class="py-2.5 pr-4 font-mono font-bold text-amber-700">${esc(p.referralCode)}</td>
                    <td class="py-2.5 pr-4 font-bold">${p.t1}</td>
                    <td class="py-2.5 pr-4 font-bold">${p.t2}</td>
                    <td class="py-2.5 pr-4 font-bold">${p.t3}</td>
                    <td class="py-2.5 text-right font-black text-emerald-700">${fmtNGN(p.earned)}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="6" class="py-6 text-center text-stone-400">No referral activity recorded in this window yet.</td></tr>';
    }

    function renderSettings() {
        const s = state.data?.settings || {};
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
        const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

        setVal('set-status', s.program_status || 'paused');
        setVal('set-start', s.start_at ? new Date(s.start_at).toISOString().slice(0, 16) : '');
        setVal('set-end', s.end_at ? new Date(s.end_at).toISOString().slice(0, 16) : '');

        [1, 2, 3].forEach((n) => {
            setVal(`set-t${n}-method`, s[`tier${n}_reward_method`] || 'store_credit');
            setVal(`set-t${n}-mode`, s[`tier${n}_calc_mode`] || (s[`tier${n}_reward_type`] === 'fixed' ? 'fixed' : 'percent'));
            setVal(`set-t${n}-val`, Number(s[`tier${n}_reward_value`]) || 0);
            setVal(`set-t${n}-cash-mode`, s[`tier${n}_cash_calc_mode`] || 'percent');
            setVal(`set-t${n}-cash-val`, Number(s[`tier${n}_cash_value`]) || 0);
        });

        setVal('set-min-order', Number(s.min_order_value_ngn) || 0);
        setVal('set-min-qual', Number(s.min_qualifying_purchase_ngn) || 0);
        setVal('set-hold-days', Number(s.holding_period_days) || 0);
        setVal('set-min-payout', Number(s.min_payout_ngn) || 0);
        setVal('set-max-payout', Number(s.max_payout_ngn) || 0);
        setVal('set-sc-expiry-days', Number(s.store_credit_expiry_days) || 0);
        setVal('set-sc-min-order', Number(s.min_order_for_credit_ngn) || 0);
        setVal('set-sc-max-pct', Number(s.max_credit_redemption_pct ?? 100));
        setVal('set-sc-max-cap', Number(s.max_credit_per_order_ngn) || 0);
        setVal('set-user-cap', Number(s.max_reward_per_user_ngn) || 0);
        setVal('set-camp-cap', Number(s.max_reward_per_campaign_ngn) || 0);
        setVal('set-ip-limit', Number(s.max_signups_per_ip_day) || 5);
        setVal('set-elig-prods', Array.isArray(s.eligible_product_ids) ? s.eligible_product_ids.join(', ') : '');

        const qc = s.qualification_conditions || {};
        setChk('q-reg', qc.require_registration !== false);
        setChk('q-verified', qc.require_verified_account);
        setChk('q-first-order', s.first_order_only);
        setChk('q-paid', true);
        setChk('q-delivered', true);
        setChk('q-no-refund', true);
        setChk('set-allow-credit', s.allow_store_credit_redemption !== false);
        setChk('set-allow-payout', s.allow_payout_requests !== false);
        setChk('set-req-reward-approval', s.require_reward_approval !== false);
        setChk('set-req-withdraw-approval', s.require_withdrawal_approval !== false);
        setChk('set-req-bank-verify', Boolean(s.require_bank_verification));
        setChk('set-auto-approve', s.auto_approve_after_holding);
        setChk('set-auto-reverse', s.auto_reverse_on_refund_cancel !== false);

        const activeCats = new Set(Array.isArray(s.eligible_categories) ? s.eligible_categories : []);
        const catsHost = document.getElementById('set-elig-cats');
        if (catsHost) {
            catsHost.innerHTML = CATEGORIES.map(c => `
                <label class="flex items-center gap-1.5 text-[11px] font-semibold text-stone-700">
                    <input type="checkbox" name="elig-cat" value="${esc(c)}" ${activeCats.has(c) ? 'checked' : ''} class="accent-amber-600">
                    <span class="truncate">${esc(c)}</span>
                </label>
            `).join('');
        }
    }

    function renderMembers() {
        const q = (document.getElementById('mem-search')?.value || '').trim().toLowerCase();
        const members = (state.data?.members || []).filter(m =>
            !q || `${m.full_name || ''} ${m.email || ''} ${m.referral_code || ''}`.toLowerCase().includes(q)
        );
        const totalPages = Math.max(1, Math.ceil(members.length / state.pageSize));
        state.memberPage = Math.min(state.memberPage, totalPages);
        const slice = members.slice((state.memberPage - 1) * state.pageSize, state.memberPage * state.pageSize);
        const walMap = new Map((state.data?.wallets || []).map(w => [w.user_id, w]));

        document.getElementById('mem-page-lbl').textContent = `Page ${state.memberPage} of ${totalPages} (${members.length})`;
        const wrap = document.getElementById('mem-table-wrap');
        wrap.innerHTML = slice.length
            ? slice.map(m => {
                const w = walMap.get(m.id) || {};
                const selected = state.selectedUserId === m.id;
                const owed = Number(w.recovery_owed_ngn || m.recovery_owed_ngn || 0);
                return `
                    <div class="p-3 rounded-2xl border ${selected ? 'border-amber-500 bg-amber-50/50' : 'border-stone-200 bg-stone-50'} flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                            <strong class="text-stone-950">${esc(m.full_name || m.email)}</strong>
                            <span class="ml-1.5 font-mono font-bold text-amber-700">${esc(m.referral_code || '—')}</span>
                            ${owed > 0 ? `<span class="ml-1.5 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">Recovery: ${fmtNGN(owed)}</span>` : ''}
                            <div class="text-[11px] text-stone-500">${esc(m.email)}${m.referred_by_code ? ` • Invited by ${esc(m.referred_by_code)}` : ''}</div>
                        </div>
                        <div class="flex items-center gap-3">
                            <div class="text-right">
                                <div class="font-black text-emerald-700">Cash: ${fmtNGN(w.available_cash_ngn ?? w.available_ngn ?? 0)}</div>
                                <div class="text-[10px] text-stone-500">Credit: ${fmtNGN(w.available_store_credit_ngn ?? w.store_credit_ngn ?? 0)}</div>
                            </div>
                            <button type="button" data-inspect-user="${esc(m.id)}" class="px-3 py-1.5 rounded-xl bg-stone-950 text-white text-[10px] font-black uppercase">Inspect</button>
                        </div>
                    </div>
                `;
            }).join('')
            : '<div class="p-4 text-xs text-stone-400">No members match filter.</div>';

        wrap.querySelectorAll('[data-inspect-user]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.selectedUserId = btn.getAttribute('data-inspect-user');
                renderMembers();
                renderSelectedMemberTree();
            });
        });
        renderSelectedMemberTree();
    }

    function renderSelectedMemberTree() {
        const uid = state.selectedUserId;
        const lbl = document.getElementById('tree-selected-label');
        const host = document.getElementById('adm-tree-preview');
        const adjForm = document.getElementById('adm-adjust-form');
        if (!uid) {
            if (host) host.innerHTML = '';
            if (adjForm) adjForm.classList.add('hidden');
            return;
        }
        const member = (state.data?.members || []).find(m => m.id === uid);
        const profMap = new Map((state.data?.members || []).map(m => [m.id, m]));
        const rels = (state.data?.relationships || []).filter(r => r.ancestor_user_id === uid);
        if (lbl && member) lbl.textContent = `Inspecting ${member.full_name || member.email} (${member.referral_code || '—'}) • ${rels.length} downline connections`;
        if (adjForm) {
            adjForm.classList.remove('hidden');
            document.getElementById('adj-user-id').value = uid;
        }
        if (host) {
            host.innerHTML = rels.length
                ? rels.map(r => {
                    const dp = profMap.get(r.descendant_user_id) || {};
                    return `
                        <div class="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                            <div>
                                <span class="px-2 py-0.5 rounded bg-stone-950 text-amber-400 text-[10px] font-black mr-1">T${esc(r.tier_level)}</span>
                                <strong>${esc(dp.full_name || dp.email || r.descendant_user_id)}</strong>
                                <div class="text-[10px] text-stone-400">${esc(dp.email || '')}</div>
                            </div>
                            <span class="text-[10px] font-bold ${r.is_flagged ? 'text-rose-700' : 'text-emerald-700'}">${r.is_flagged ? 'Flagged' : 'Clean'}</span>
                        </div>
                    `;
                }).join('')
                : '<div class="p-3 rounded-xl bg-stone-50 text-xs text-stone-400">No Tier 1/2/3 descendants yet.</div>';
        }
    }

    function renderRewards() {
        const st = document.getElementById('rew-status-filter')?.value || 'all';
        const profMap = new Map((state.data?.members || []).map(m => [m.id, m]));
        const rows = (state.data?.rewards || []).filter(r => st === 'all' || r.status === st);
        const list = document.getElementById('rew-list');
        list.innerHTML = rows.length
            ? rows.map(r => {
                const ben = profMap.get(r.beneficiary_user_id) || {};
                const refd = profMap.get(r.referred_user_id) || {};
                const canApprove = r.status === 'pending' || r.status === 'approved';
                const canReverse = r.status !== 'reversed' && r.status !== 'rejected';
                const methodLabel = (r.payout_method === 'cash') ? 'Cash Withdrawal' : 'Store Credit';
                return `
                    <div class="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="px-2 py-0.5 rounded bg-stone-950 text-amber-400 text-[10px] font-black">Tier ${esc(r.tier_level)}</span>
                                <span class="px-2 py-0.5 rounded ${r.payout_method === 'cash' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-800'} text-[10px] font-black uppercase">${esc(methodLabel)}</span>
                                <strong class="text-stone-950">${esc(ben.full_name || ben.email || r.beneficiary_user_id)}</strong>
                                <span class="text-stone-500">from <strong>${esc(refd.email || r.referred_user_id)}</strong></span>
                                <span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase">${esc(r.status)}</span>
                            </div>
                            <div class="text-[11px] text-stone-500 mt-1">
                                Order #${esc(r.order_code || '—')} &bull; Basis: ${fmtNGN(r.basis_amount_ngn || 0)} &bull; Qualified: ${esc(fmtDate(r.qualified_at || r.created_at))}
                                ${r.expires_at ? ` &bull; Expires: ${esc(fmtDate(r.expires_at))}` : ''}
                                ${r.reversal_reference ? ` &bull; <span class="text-rose-700 font-mono">Rev: ${esc(r.reversal_reference)}</span>` : ''}
                            </div>
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="font-black text-sm text-stone-950 mr-2">${fmtNGN(r.reward_amount_ngn)}</span>
                            ${canApprove ? `<button type="button" data-rw-dec="release" data-rw-id="${esc(r.id)}" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase">Approve</button>` : ''}
                            ${r.status === 'pending' ? `<button type="button" data-rw-dec="reject" data-rw-id="${esc(r.id)}" class="px-3 py-1.5 rounded-xl bg-stone-200 text-stone-800 text-[10px] font-black uppercase">Reject</button>` : ''}
                            ${canReverse ? `<button type="button" data-rw-dec="reverse" data-rw-id="${esc(r.id)}" class="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase">Reverse</button>` : ''}
                        </div>
                    </div>
                `;
            }).join('')
            : '<div class="p-4 text-xs text-stone-400">No rewards match this status.</div>';

        list.querySelectorAll('[data-rw-dec]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const decision = btn.getAttribute('data-rw-dec');
                const rewardId = btn.getAttribute('data-rw-id');
                let reason = '';
                if (decision === 'reverse' || decision === 'reject') {
                    const entered = await openAuditModal({
                        title: `Confirm Reward ${decision === 'reverse' ? 'Reversal' : 'Rejection'}`,
                        label: `Enter audit reason to ${decision} reward:`,
                        placeholder: `Admin ${decision}`,
                        defaultValue: `Admin ${decision}`,
                        required: true
                    });
                    if (!entered) return;
                    reason = entered;
                }
                try {
                    await apiFetch('/.netlify/functions/referral-admin', {
                        method: 'POST',
                        body: JSON.stringify({ action: 'reward_decision', rewardId, decision, reason })
                    });
                    toast(`Reward ${decision}d successfully.`);
                    await loadDashboard();
                } catch (err) {
                    toast(err.message, true);
                }
            });
        });
    }

    function renderPayouts() {
        const profMap = new Map((state.data?.members || []).map(m => [m.id, m]));
        const rows = state.data?.payoutRequests || [];
        const host = document.getElementById('pay-list');
        host.innerHTML = rows.length
            ? rows.map(p => {
                const u = profMap.get(p.user_id) || {};
                const terminal = ['paid', 'rejected', 'cancelled'].includes(p.status);
                const bankVer = p.bank_verification_status || 'unverified';
                const verClass = bankVer === 'verified'
                    ? 'bg-emerald-100 text-emerald-800'
                    : (bankVer === 'failed' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800');
                return `
                    <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div class="space-y-1">
                            <div class="flex flex-wrap items-center gap-2">
                                <strong class="text-stone-950 font-mono">${esc(p.request_code)}</strong>
                                <span>${esc(u.full_name || u.email || p.user_id)}</span>
                                <span class="px-2 py-0.5 rounded-full bg-stone-900 text-amber-300 text-[10px] font-black uppercase">${esc(String(p.status).replace(/_/g, ' '))}</span>
                                <span class="px-2 py-0.5 rounded-full ${verClass} text-[10px] font-black uppercase">Bank: ${esc(bankVer)}</span>
                            </div>
                            <div class="text-[11px] text-stone-600">${esc(p.bank_name)}${p.bank_code ? ` (${esc(p.bank_code)})` : ''} &bull; <strong>${esc(p.account_number)}</strong> (${esc(p.account_name)})</div>
                            ${p.rejection_reason ? `<div class="text-[11px] text-rose-700 font-bold">Rejection Reason: ${esc(p.rejection_reason)}</div>` : ''}
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-black text-sm text-stone-950 mr-1">${fmtNGN(p.amount_ngn)}</span>
                            ${p.status === 'pending' ? `<button type="button" data-pay-st="under_review" data-pay-id="${esc(p.id)}" class="px-2.5 py-1.5 rounded-xl bg-stone-200 text-stone-800 text-[10px] font-black uppercase">Review</button>` : ''}
                            ${(p.status === 'pending' || p.status === 'under_review') ? `<button type="button" data-pay-st="approved" data-pay-id="${esc(p.id)}" class="px-2.5 py-1.5 rounded-xl bg-sky-600 text-white text-[10px] font-black uppercase">Approve</button>` : ''}
                            ${(p.status === 'approved' || p.status === 'pending' || p.status === 'under_review') ? `<button type="button" data-pay-st="processing" data-pay-id="${esc(p.id)}" class="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[10px] font-black uppercase">Processing</button>` : ''}
                            ${!terminal ? `<button type="button" data-pay-st="paid" data-pay-id="${esc(p.id)}" class="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase">Mark Paid</button>` : ''}
                            ${!terminal ? `<button type="button" data-pay-st="rejected" data-pay-id="${esc(p.id)}" class="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase">Reject</button>` : ''}
                        </div>
                    </div>
                `;
            }).join('')
            : '<div class="p-4 text-xs text-stone-400">No withdrawal requests submitted yet.</div>';

        host.querySelectorAll('[data-pay-st]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const status = btn.getAttribute('data-pay-st');
                const payoutId = btn.getAttribute('data-pay-id');
                let rejectionReason = '';
                let adminNote = '';
                if (status === 'rejected') {
                    const entered = await openAuditModal({
                        title: 'Reject Withdrawal Request',
                        label: 'Enter mandatory rejection reason:',
                        placeholder: 'Reason shown to customer',
                        required: true
                    });
                    if (!entered) return;
                    rejectionReason = entered;
                } else {
                    const entered = await openAuditModal({
                        title: `Update Withdrawal (${status.replace(/_/g, ' ')})`,
                        label: 'Optional admin note for withdrawal audit log:',
                        placeholder: 'Optional transfer reference or note',
                        required: false
                    });
                    if (entered === null) return;
                    adminNote = entered;
                }
                try {
                    await apiFetch('/.netlify/functions/referral-admin', {
                        method: 'POST',
                        body: JSON.stringify({ action: 'payout_decision', payoutId, status, adminNote, rejectionReason })
                    });
                    toast(`Withdrawal marked ${status.replace(/_/g, ' ')}.`);
                    await loadDashboard();
                } catch (err) {
                    toast(err.message, true);
                }
            });
        });
    }

    function renderCampaigns() {
        const list = state.data?.campaigns || [];
        const host = document.getElementById('cmp-list');
        host.innerHTML = list.length
            ? list.map(c => `
                <div class="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                        <strong class="text-stone-950">${esc(c.name)}</strong> <span class="font-mono text-stone-400">(${esc(c.slug)})</span>
                        <div class="text-[11px] text-stone-500">T1: ${Number(c.tier1_reward_value) || 0} &bull; T2: ${Number(c.tier2_reward_value) || 0} &bull; T3: ${Number(c.tier3_reward_value) || 0}</div>
                    </div>
                    <span class="px-2.5 py-1 rounded-full bg-stone-200 text-stone-800 text-[10px] font-black uppercase">${esc(c.status)}</span>
                </div>
            `).join('')
            : '<div class="p-4 text-xs text-stone-400">No custom campaigns saved yet.</div>';
    }

    function renderFraudAndAudit() {
        const profMap = new Map((state.data?.members || []).map(m => [m.id, m]));
        const flagged = (state.data?.relationships || []).filter(r => r.is_flagged);
        const fHost = document.getElementById('fraud-list');
        fHost.innerHTML = flagged.length
            ? flagged.map(r => {
                const anc = profMap.get(r.ancestor_user_id) || {};
                const desc = profMap.get(r.descendant_user_id) || {};
                return `
                    <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                            <strong class="text-rose-900">T${esc(r.tier_level)} Flagged Link</strong>
                            <div class="text-[11px] text-stone-700">${esc(anc.email || r.ancestor_user_id)} &rarr; ${esc(desc.email || r.descendant_user_id)}</div>
                            <div class="text-[10px] text-rose-700 font-bold">${esc(r.flag_reason || 'Suspicious pattern')}</div>
                        </div>
                        <button type="button" data-clear-flag="${esc(r.id)}" class="px-3 py-1.5 rounded-xl bg-stone-950 text-white text-[10px] font-black uppercase">Clear Flag</button>
                    </div>
                `;
            }).join('')
            : '<div class="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">No flagged referral relationships detected.</div>';

        fHost.querySelectorAll('[data-clear-flag]').forEach(btn => {
            btn.addEventListener('click', async () => {
                try {
                    await apiFetch('/.netlify/functions/referral-admin', {
                        method: 'POST',
                        body: JSON.stringify({ action: 'resolve_flag', relationshipId: btn.getAttribute('data-clear-flag'), clearFlag: true, note: 'Cleared by admin review' })
                    });
                    toast('Flag cleared.');
                    await loadDashboard();
                } catch (err) {
                    toast(err.message, true);
                }
            });
        });

        const recList = document.getElementById('recovery-list');
        if (recList) {
            const walMap = new Map((state.data?.wallets || []).map(w => [w.user_id, w]));
            const recoveryProfiles = (state.data?.members || []).filter(m => {
                const w = walMap.get(m.id) || {};
                return m.is_referral_flagged || Number(m.recovery_owed_ngn || w.recovery_owed_ngn || 0) > 0;
            });
            recList.innerHTML = recoveryProfiles.length
                ? recoveryProfiles.map(m => {
                    const w = walMap.get(m.id) || {};
                    const owed = Number(w.recovery_owed_ngn || m.recovery_owed_ngn || 0);
                    return `
                        <div class="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
                            <div class="flex items-center justify-between gap-2">
                                <strong>${esc(m.full_name || m.email)}</strong>
                                <span class="font-black text-rose-700">${fmtNGN(owed)} Owed</span>
                            </div>
                            <div class="text-[11px] text-stone-600">${esc(m.referral_flag_reason || 'Post-redemption reversal recovery')}</div>
                            <button type="button" data-clear-rec="${esc(m.id)}" class="px-3 py-1.5 rounded-xl bg-stone-950 text-white text-[10px] font-black uppercase">Mark Recovery Resolved</button>
                        </div>
                    `;
                }).join('')
                : '<div class="p-4 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">No accounts currently flagged for post-spend recovery.</div>';

            recList.querySelectorAll('[data-clear-rec]').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const reason = await openAuditModal({
                        title: 'Resolve Recovery Flag',
                        label: 'Enter mandatory recovery resolution note:',
                        placeholder: 'Verified / settled by admin',
                        defaultValue: 'Verified / settled by admin',
                        required: true
                    });
                    if (!reason) return;
                    try {
                        await apiFetch('/.netlify/functions/referral-admin', {
                            method: 'POST',
                            body: JSON.stringify({ action: 'clear_recovery_flag', userId: btn.getAttribute('data-clear-rec'), reason })
                        });
                        toast('Recovery flag resolved.');
                        await loadDashboard();
                    } catch (err) {
                        toast(err.message, true);
                    }
                });
            });
        }

        const logs = state.data?.auditLogs || [];
        document.getElementById('audit-list').innerHTML = logs.length
            ? logs.map(l => `
                <div class="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                    <div class="flex justify-between font-bold"><span>${esc(l.action)}</span><span class="text-stone-400 text-[10px]">${l.created_at ? new Date(l.created_at).toLocaleString() : ''}</span></div>
                    <div class="text-[11px] text-stone-500">${esc(l.actor_email || 'System')} &bull; ${esc(l.target_type || '')} ${esc(l.target_id || '')}</div>
                </div>
            `).join('')
            : '<div class="p-4 text-xs text-stone-400">No audit entries yet.</div>';
    }

    function renderAll() {
        renderAnalytics();
        renderSettings();
        renderMembers();
        renderRewards();
        renderPayouts();
        renderCampaigns();
        renderFraudAndAudit();
    }

    function exportReportCsv() {
        const rows = [['Record Type', 'Order/Ref', 'User', 'Tier', 'Method', 'Amount NGN', 'Status', 'Created At']];
        const profMap = new Map((state.data?.members || []).map(m => [m.id, m]));
        for (const r of state.data?.rewards || []) {
            const u = profMap.get(r.beneficiary_user_id) || {};
            rows.push(['Reward', r.order_code || r.id, u.email || r.beneficiary_user_id, `T${r.tier_level}`, r.payout_method || r.reward_type, r.reward_amount_ngn, r.status, r.created_at]);
        }
        for (const p of state.data?.payoutRequests || []) {
            const u = profMap.get(p.user_id) || {};
            rows.push(['Withdrawal', p.request_code, u.email || p.user_id, '', p.bank_name || '', p.amount_ngn, p.status, p.created_at]);
        }
        const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `delaw-referrals-report-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }

    document.addEventListener('DOMContentLoaded', async () => {
        const badge = document.getElementById('ref-adm-auth-badge');
        const gateMsg = document.getElementById('ref-adm-gate-msg');
        const workspace = document.getElementById('ref-adm-workspace');

        const gate = window.HFHSupabase ? await window.HFHSupabase.requireAdmin() : { ok: false, reason: 'not-configured' };
        if (!gate.ok || gate.mode !== 'supabase-admin') {
            badge.textContent = gate.mode === 'local-dev-fallback' ? 'Local Fallback' : 'Restricted';
            gateMsg.classList.remove('hidden');
            gateMsg.innerHTML = `
                <h2 class="font-editorial text-2xl font-black text-stone-950">Administrator Sign-In Required</h2>
                <p class="text-xs text-stone-600 max-w-lg mx-auto">The Three-Level Referral Console verifies live Supabase Admin JWT credentials on the server before returning user referral trees, payouts, and rules.</p>
                <a href="../auth.html?redirect=admin/referrals.html" class="inline-block px-5 py-2.5 rounded-xl bg-stone-950 text-white text-xs font-black uppercase">Sign In as Admin</a>
            `;
            return;
        }

        badge.textContent = 'Admin Verified';
        badge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase tracking-widest';
        workspace.classList.remove('hidden');

        document.querySelectorAll('[data-adm-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = btn.getAttribute('data-adm-tab');
                document.querySelectorAll('[data-adm-tab]').forEach(b => b.classList.toggle('active', b === btn));
                document.querySelectorAll('[data-adm-panel]').forEach(p => p.classList.toggle('hidden', p.getAttribute('data-adm-panel') !== target));
            });
        });

        document.getElementById('btn-reload-admin').addEventListener('click', loadDashboard);
        document.getElementById('btn-export-report').addEventListener('click', exportReportCsv);
        document.getElementById('mem-search').addEventListener('input', () => { state.memberPage = 1; renderMembers(); });
        document.getElementById('mem-prev').addEventListener('click', () => { if (state.memberPage > 1) { state.memberPage--; renderMembers(); } });
        document.getElementById('mem-next').addEventListener('click', () => { state.memberPage++; renderMembers(); });
        document.getElementById('rew-status-filter').addEventListener('change', renderRewards);

        document.getElementById('adm-settings-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const cats = Array.from(document.querySelectorAll('input[name="elig-cat"]:checked')).map(x => x.value);
            const prodIds = (document.getElementById('set-elig-prods').value || '').split(',').map(x => x.trim()).filter(Boolean);
            const payload = {
                program_status: document.getElementById('set-status').value,
                start_at: document.getElementById('set-start').value ? new Date(document.getElementById('set-start').value).toISOString() : null,
                end_at: document.getElementById('set-end').value ? new Date(document.getElementById('set-end').value).toISOString() : null,
                tier1_reward_method: document.getElementById('set-t1-method').value,
                tier1_calc_mode: document.getElementById('set-t1-mode').value,
                tier1_reward_type: document.getElementById('set-t1-mode').value,
                tier1_reward_value: Number(document.getElementById('set-t1-val').value) || 0,
                tier1_cash_calc_mode: document.getElementById('set-t1-cash-mode').value,
                tier1_cash_value: Number(document.getElementById('set-t1-cash-val').value) || 0,
                tier2_reward_method: document.getElementById('set-t2-method').value,
                tier2_calc_mode: document.getElementById('set-t2-mode').value,
                tier2_reward_type: document.getElementById('set-t2-mode').value,
                tier2_reward_value: Number(document.getElementById('set-t2-val').value) || 0,
                tier2_cash_calc_mode: document.getElementById('set-t2-cash-mode').value,
                tier2_cash_value: Number(document.getElementById('set-t2-cash-val').value) || 0,
                tier3_reward_method: document.getElementById('set-t3-method').value,
                tier3_calc_mode: document.getElementById('set-t3-mode').value,
                tier3_reward_type: document.getElementById('set-t3-mode').value,
                tier3_reward_value: Number(document.getElementById('set-t3-val').value) || 0,
                tier3_cash_calc_mode: document.getElementById('set-t3-cash-mode').value,
                tier3_cash_value: Number(document.getElementById('set-t3-cash-val').value) || 0,
                min_order_value_ngn: Number(document.getElementById('set-min-order').value) || 0,
                min_qualifying_purchase_ngn: Number(document.getElementById('set-min-qual').value) || 0,
                holding_period_days: parseInt(document.getElementById('set-hold-days').value, 10) || 0,
                min_payout_ngn: Number(document.getElementById('set-min-payout').value) || 0,
                max_payout_ngn: Number(document.getElementById('set-max-payout').value) || 0,
                store_credit_expiry_days: parseInt(document.getElementById('set-sc-expiry-days').value, 10) || 0,
                min_order_for_credit_ngn: Number(document.getElementById('set-sc-min-order').value) || 0,
                max_credit_redemption_pct: Number(document.getElementById('set-sc-max-pct').value ?? 100),
                max_credit_per_order_ngn: Number(document.getElementById('set-sc-max-cap').value) || 0,
                max_reward_per_user_ngn: Number(document.getElementById('set-user-cap').value) || 0,
                max_reward_per_campaign_ngn: Number(document.getElementById('set-camp-cap').value) || 0,
                max_signups_per_ip_day: parseInt(document.getElementById('set-ip-limit').value, 10) || 5,
                first_order_only: document.getElementById('q-first-order').checked,
                eligible_categories: cats,
                eligible_product_ids: prodIds,
                qualification_conditions: {
                    require_registration: document.getElementById('q-reg').checked,
                    require_verified_account: document.getElementById('q-verified').checked,
                    require_first_purchase: document.getElementById('q-first-order').checked,
                    require_paid_order: true,
                    require_delivered_order: true,
                    require_not_cancelled_or_refunded: true
                },
                allow_store_credit_redemption: document.getElementById('set-allow-credit').checked,
                allow_payout_requests: document.getElementById('set-allow-payout').checked,
                require_reward_approval: document.getElementById('set-req-reward-approval').checked,
                require_withdrawal_approval: document.getElementById('set-req-withdraw-approval').checked,
                require_bank_verification: document.getElementById('set-req-bank-verify').checked,
                auto_approve_after_holding: document.getElementById('set-auto-approve').checked,
                auto_reverse_on_refund_cancel: document.getElementById('set-auto-reverse').checked
            };
            try {
                await apiFetch('/.netlify/functions/referral-admin', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'update_settings', settings: payload })
                });
                document.getElementById('set-save-msg').textContent = 'Programme rules saved!';
                toast('Referral programme rules updated.');
                await loadDashboard();
            } catch (err) {
                toast(err.message, true);
            }
        });

        document.getElementById('adm-adjust-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await apiFetch('/.netlify/functions/referral-admin', {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'adjust_wallet',
                        userId: document.getElementById('adj-user-id').value,
                        bucket: document.getElementById('adj-bucket').value,
                        amountNGN: Number(document.getElementById('adj-amount').value),
                        reason: document.getElementById('adj-reason').value.trim()
                    })
                });
                e.target.reset();
                toast('Wallet balance adjusted and audited.');
                await loadDashboard();
            } catch (err) {
                toast(err.message, true);
            }
        });

        document.getElementById('adm-campaign-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await apiFetch('/.netlify/functions/referral-admin', {
                    method: 'POST',
                    body: JSON.stringify({
                        action: 'save_campaign',
                        campaign: {
                            slug: document.getElementById('cmp-slug').value.trim(),
                            name: document.getElementById('cmp-name').value.trim(),
                            description: document.getElementById('cmp-desc').value.trim(),
                            status: document.getElementById('cmp-status').value,
                            tier1_reward_type: 'percent',
                            tier1_reward_value: Number(document.getElementById('cmp-t1').value) || 0,
                            tier2_reward_type: 'percent',
                            tier2_reward_value: Number(document.getElementById('cmp-t2').value) || 0,
                            tier3_reward_type: 'percent',
                            tier3_reward_value: Number(document.getElementById('cmp-t3').value) || 0
                        }
                    })
                });
                e.target.reset();
                toast('Campaign saved.');
                await loadDashboard();
            } catch (err) {
                toast(err.message, true);
            }
        });

        try {
            await loadDashboard();
        } catch (err) {
            toast(err.message, true);
        }
    });
})(window, document);
