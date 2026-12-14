/**
 * DE LAW Electrical & Rewinding Engineering Services — Developer Commission & Payments Dashboard Controller
 * Shared secure UI module for:
 *   - Shop Owner section ("DEVELOPER COMMISSION & PAYMENTS" in admin-orders.html)
 *   - Website Developer dashboard (admin/developer-commissions.html)
 */
(function (window, document) {
  'use strict';

  const API_URL = '/.netlify/functions/commission-admin';

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function fmtMoney(n) {
    const num = Number(n) || 0;
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString('en-NG', {
      minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    });
    return (num < 0 ? '-' : '') + '\u20A6' + formatted;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-NG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function statusBadge(status) {
    const map = {
      Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      Pending: 'bg-amber-100 text-amber-800 border-amber-200',
      Overdue: 'bg-rose-100 text-rose-800 border-rose-200',
      Disputed: 'bg-purple-100 text-purple-800 border-purple-200',
      pending_verification: 'bg-sky-100 text-sky-800 border-sky-200',
      confirmed: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      rejected: 'bg-rose-100 text-rose-800 border-rose-200',
    };
    const cls = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-black uppercase tracking-wider ${cls}">${esc(status)}</span>`;
  }

  async function getAccessToken() {
    if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return null;
    const session = await window.HFHSupabase.getSession().catch(() => null);
    return session?.access_token || null;
  }

  async function apiGet(params = {}) {
    const token = await getAccessToken();
    if (!token) throw new Error('Administrator authentication session required.');
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'all') {
        qs.set(k, String(v).trim());
      }
    });
    const res = await fetch(`${API_URL}${qs.toString() ? '?' + qs.toString() : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPost(payload) {
    const token = await getAccessToken();
    if (!token) throw new Error('Administrator authentication session required.');
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function showToast(msg, isError = false) {
    const existing = document.getElementById('dc-toast') || document.getElementById('adm-toast');
    if (existing && existing.id === 'adm-toast') {
      const tx = document.getElementById('adm-toast-text');
      if (tx) tx.textContent = msg;
      existing.classList.add('show');
      setTimeout(() => existing.classList.remove('show'), 4000);
      return;
    }
    let toast = document.getElementById('dc-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'dc-toast';
      document.body.appendChild(toast);
    }
    toast.className = 'fixed bottom-5 right-5 z-[10095] px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold border ' +
      (isError ? 'bg-rose-950 text-rose-100 border-rose-500/40' : 'bg-[#10243A] text-white border-[#F28C28]/40');
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add('hidden'), 4200);
  }

  function openActionDialog({ title, subtitle = '', fields = [], confirmLabel = 'Confirm', danger = false }) {
    return new Promise((resolve) => {
      let modal = document.getElementById('dc-dialog-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'dc-dialog-modal';
        modal.className = 'fixed inset-0 z-[10080] hidden items-center justify-center bg-[#10243A]/75 backdrop-blur-sm p-4';
        modal.innerHTML = `
          <div class="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div class="flex items-start justify-between gap-2">
              <div>
                <h3 id="dc-dlg-title" class="text-lg font-extrabold text-[#10243A]"></h3>
                <p id="dc-dlg-sub" class="text-xs text-slate-600 mt-0.5"></p>
              </div>
              <button type="button" id="dc-dlg-x" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold">&times;</button>
            </div>
            <form id="dc-dlg-form" class="space-y-3">
              <div id="dc-dlg-fields" class="space-y-3"></div>
              <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" id="dc-dlg-cancel" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-black uppercase">Cancel</button>
                <button type="submit" id="dc-dlg-ok" class="px-5 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider"></button>
              </div>
            </form>
          </div>
        `;
        document.body.appendChild(modal);
      }

      modal.querySelector('#dc-dlg-title').textContent = title;
      const subEl = modal.querySelector('#dc-dlg-sub');
      subEl.textContent = subtitle;
      subEl.classList.toggle('hidden', !subtitle);

      const fieldsHost = modal.querySelector('#dc-dlg-fields');
      fieldsHost.innerHTML = fields.map((f) => {
        if (f.type === 'select') {
          return `
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">${esc(f.label)}</label>
              <select name="${esc(f.name)}" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-[#10243A]">
                ${(f.options || []).map((opt) => `<option value="${esc(opt)}" ${opt === f.value ? 'selected' : ''}>${esc(opt)}</option>`).join('')}
              </select>
            </div>
          `;
        }
        return `
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">${esc(f.label)}</label>
            <input type="${esc(f.type || 'text')}" name="${esc(f.name)}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}" ${f.required ? 'required' : ''} class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-[#10243A]">
          </div>
        `;
      }).join('');

      const okBtn = modal.querySelector('#dc-dlg-ok');
      okBtn.textContent = confirmLabel;
      okBtn.className = 'px-5 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider ' +
        (danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A]');

      modal.classList.remove('hidden');
      modal.classList.add('flex');

      const form = modal.querySelector('#dc-dlg-form');
      const finish = (val) => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        form.onsubmit = null;
        modal.querySelector('#dc-dlg-cancel').onclick = null;
        modal.querySelector('#dc-dlg-x').onclick = null;
        resolve(val);
      };

      modal.querySelector('#dc-dlg-cancel').onclick = () => finish(null);
      modal.querySelector('#dc-dlg-x').onclick = () => finish(null);
      form.onsubmit = (e) => {
        e.preventDefault();
        const out = {};
        new FormData(form).forEach((v, k) => { out[k] = String(v).trim(); });
        finish(out);
      };
    });
  }

  function renderRecordsTable(rows, mode) {
    if (!rows.length) {
      return `<tr><td colspan="9" class="py-10 px-4 text-center text-xs text-slate-500">No commission records match your current filters. Verified paid orders will automatically appear here.</td></tr>`;
    }
    return rows.map((r) => {
      const products = Array.isArray(r.product_details) && r.product_details.length
        ? r.product_details.map((p) => `${esc(p.product_name)} ×${p.quantity || 1}`).join(', ')
        : `Order #${esc(r.order_code)}`;
      const isReversal = r.entry_type !== 'commission';
      const canSelectForPay = mode === 'shop-owner' && !isReversal && ['Pending', 'Overdue'].includes(r.commission_payment_status);

      return `
        <tr class="hover:bg-slate-50/80 transition align-top ${isReversal ? 'bg-rose-50/40' : ''}">
          ${mode === 'shop-owner' ? `
            <td class="py-3.5 px-3 text-center">
              ${canSelectForPay ? `<input type="checkbox" class="dc-select-row accent-[#F28C28] w-4 h-4 rounded" value="${esc(r.id)}">` : ''}
            </td>` : ''}
          <td class="py-3.5 px-4">
            <div class="font-black text-[#10243A]">#${esc(r.order_code)}</div>
            <div class="text-[10px] font-mono text-slate-500 mt-0.5">${esc(r.payment_reference)}</div>
            ${isReversal ? '<span class="inline-block mt-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[9px] font-black uppercase">Reversal Adjustment</span>' : ''}
          </td>
          <td class="py-3.5 px-4">
            <div class="font-bold text-slate-900">${esc(r.customer_name || 'Customer')}</div>
            <div class="text-[11px] text-slate-500 mt-0.5 max-w-[220px] line-clamp-2" title="${products}">${products}</div>
            <div class="text-[10px] text-slate-400 mt-0.5">${esc(fmtDate(r.payment_verified_at || r.created_at))}</div>
          </td>
          <td class="py-3.5 px-4 font-bold text-slate-900 tabular-nums">
            ${fmtMoney(r.product_subtotal_ngn)}
            <div class="text-[10px] font-normal text-slate-400">Rate: ${Number(r.commission_percentage || 10).toFixed(0)}% (Fixed)</div>
          </td>
          <td class="py-3.5 px-4 font-black text-[#F28C28] tabular-nums">${fmtMoney(r.developer_commission_amount)}</td>
          <td class="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">${fmtMoney(r.shop_owner_remaining_amount)}</td>
          <td class="py-3.5 px-4">
            ${statusBadge(r.commission_payment_status)}
            <div class="text-[10px] text-slate-400 mt-1">Verify: ${esc(r.payment_verification_status)}</div>
          </td>
          <td class="py-3.5 px-4 text-[11px] text-slate-600">
            ${r.commission_payment_reference
              ? `<div class="font-bold text-emerald-700">${esc(r.commission_payment_reference)}</div><div class="text-[10px] text-slate-400">${esc(fmtDate(r.commission_settlement_date))}</div>`
              : (r.owner_payment_submitted_ref
                ? `<div class="font-bold text-sky-700">Submitted: ${esc(r.owner_payment_submitted_ref)}</div><div class="text-[10px] text-slate-400">Awaiting Developer confirmation</div>`
                : '<span class="text-slate-400">Awaiting settlement</span>')}
          </td>
          ${mode === 'developer' ? `
            <td class="py-3.5 px-4 text-right">
              ${!isReversal ? `
                <div class="inline-flex flex-wrap justify-end gap-1.5">
                  ${r.commission_payment_status !== 'Paid' ? `<button type="button" data-dc-act="confirm-paid" data-dc-id="${esc(r.id)}" data-dc-order="${esc(r.order_code)}" data-dc-amt="${esc(r.developer_commission_amount)}" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase">Mark Paid</button>` : ''}
                  ${r.commission_payment_status === 'Pending' ? `<button type="button" data-dc-act="mark-overdue" data-dc-id="${esc(r.id)}" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-black uppercase">Overdue</button>` : ''}
                  ${r.commission_payment_status !== 'Disputed' && r.commission_payment_status !== 'Paid' ? `<button type="button" data-dc-act="mark-disputed" data-dc-id="${esc(r.id)}" class="px-2.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-black uppercase">Dispute</button>` : ''}
                </div>
              ` : '<span class="text-[10px] text-slate-400">—</span>'}
            </td>` : ''}
        </tr>
      `;
    }).join('');
  }

  function renderSettlementHistory(settlements, mode) {
    if (!settlements.length) {
      return '<p class="text-xs text-slate-500 py-3">No commission settlement payments recorded yet.</p>';
    }
    return settlements.map((s) => {
      const orders = Array.isArray(s.order_codes) ? s.order_codes.join(', ') : '';
      const proofLink = safeHref(s.proof_url);
      return `
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="space-y-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-black text-[#10243A] text-sm">${fmtMoney(s.amount_ngn)}</span>
              ${statusBadge(s.status)}
              <span class="font-mono text-[11px] text-slate-600">Ref: ${esc(s.payment_reference)}</span>
              <span class="text-[11px] text-slate-500">&bull; ${esc(s.payment_method)}</span>
            </div>
            <div class="text-[11px] text-slate-600">Orders: <strong>${esc(orders || 'Multiple')}</strong> &bull; Submitted by ${esc(s.submitted_by_email)} on ${esc(fmtDate(s.submitted_at))}</div>
            ${s.payment_note ? `<div class="text-[11px] text-slate-500">Note: ${esc(s.payment_note)}</div>` : ''}
            ${s.rejection_reason ? `<div class="text-[11px] text-rose-700 font-bold">Rejection Reason: ${esc(s.rejection_reason)}</div>` : ''}
            ${proofLink ? `<a href="${esc(proofLink)}" target="_blank" rel="noopener noreferrer" class="inline-block text-[11px] font-bold text-sky-700 underline">View Payment Proof</a>` : ''}
          </div>
          ${mode === 'developer' && s.status === 'pending_verification' ? `
            <div class="flex items-center gap-2">
              <button type="button" data-dc-act="approve-settlement" data-dc-sid="${esc(s.id)}" data-dc-ref="${esc(s.payment_reference)}" data-dc-amt="${esc(s.amount_ngn)}" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase">Confirm Received (Paid)</button>
              <button type="button" data-dc-act="reject-settlement" data-dc-sid="${esc(s.id)}" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-black uppercase">Reject</button>
            </div>
          ` : `<div class="text-[11px] text-slate-400">${s.confirmed_at ? 'Confirmed ' + esc(fmtDate(s.confirmed_at)) : ''}</div>`}
        </div>
      `;
    }).join('');
  }

  async function initShopOwnerSection(container) {
    container.innerHTML = `
      <div class="bg-white rounded-3xl border-2 border-[#F28C28]/40 p-6 md:p-8 shadow-sm space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div class="space-y-1">
            <span class="text-[10px] font-black uppercase tracking-[0.22em] text-[#F28C28]">Admin 2 Ledger &bull; Fixed 10% Agreement</span>
            <h2 class="font-editorial text-2xl md:text-3xl font-black text-[#10243A]">DEVELOPER COMMISSION &amp; PAYMENTS</h2>
            <p class="text-xs text-slate-600">Real-time ledger of verified online &amp; manual paid sales, 10% developer commissions owed, and settlement payment history.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="dc-owner-refresh" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#10243A] text-xs font-black uppercase"><i class="fas fa-sync-alt mr-1.5"></i>Refresh</button>
            <button type="button" id="dc-owner-submit-pay" class="px-4 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A] text-white text-xs font-black uppercase tracking-wider transition"><i class="fas fa-paper-plane mr-1.5"></i>Submit Commission Payment</button>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
          <i class="fas fa-exclamation-triangle text-[#F28C28] text-lg mt-0.5"></i>
          <div class="text-xs text-amber-950 font-bold leading-relaxed">
            Developer Commission Reminder: You are required to pay 10% of each successful product transaction to the website developer.
            <span class="block text-[11px] font-medium text-amber-900 mt-0.5">Payable Developer Email: <strong>Oladelejude@yahoo.com</strong> &bull; Rate is fixed at 10% on discounted product subtotal (excluding shipping &amp; taxes). Submit your payment reference below once transferred; the Website Developer confirms receipt to mark entries Paid.</span>
          </div>
        </div>

        <div id="dc-owner-kpis" class="grid grid-cols-2 md:grid-cols-5 gap-3"></div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <input id="dc-f-order" type="search" placeholder="Filter by Order # or Ref..." class="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold">
          <select id="dc-f-status" class="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold">
            <option value="all">All Commission Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
            <option value="Paid">Paid</option>
            <option value="Disputed">Disputed</option>
          </select>
          <input id="dc-f-from" type="date" aria-label="From date" class="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold">
          <input id="dc-f-to" type="date" aria-label="To date" class="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold">
          <button type="button" id="dc-f-apply" class="px-4 py-2 rounded-xl bg-[#10243A] text-white text-xs font-black uppercase">Apply Filters</button>
        </div>

        <div class="overflow-x-auto border border-slate-200 rounded-2xl">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <tr>
                <th class="py-3 px-3 text-center">Pay</th>
                <th class="py-3 px-4">Order &amp; Tx Ref</th>
                <th class="py-3 px-4">Customer &amp; Products</th>
                <th class="py-3 px-4">Product Subtotal</th>
                <th class="py-3 px-4">10% Commission</th>
                <th class="py-3 px-4">Owner 90%</th>
                <th class="py-3 px-4">Commission Status</th>
                <th class="py-3 px-4">Settlement Ref / Date</th>
              </tr>
            </thead>
            <tbody id="dc-owner-tbody" class="divide-y divide-slate-100"></tbody>
          </table>
        </div>

        <div class="space-y-3 pt-2">
          <h3 class="font-editorial text-lg font-black text-[#10243A]">Commission Payment History</h3>
          <div id="dc-owner-history" class="space-y-2.5"></div>
        </div>
      </div>
    `;

    async function load() {
      try {
        const data = await apiGet({
          orderCode: document.getElementById('dc-f-order')?.value || '',
          status: document.getElementById('dc-f-status')?.value || 'all',
          from: document.getElementById('dc-f-from')?.value || '',
          to: document.getElementById('dc-f-to')?.value || '',
        });
        const s = data.summary || {};
        document.getElementById('dc-owner-kpis').innerHTML = [
          ['Total Successful Sales', fmtMoney(s.totalSuccessfulSales), 'text-[#10243A]'],
          ['Total Commission Owed', fmtMoney(s.totalDeveloperCommissionOwed), 'text-[#F28C28]'],
          ['Total Commission Paid', fmtMoney(s.totalCommissionPaid), 'text-emerald-700'],
          ['Outstanding Commission', fmtMoney(s.outstandingDeveloperCommission), 'text-rose-700'],
          ['Successful Transactions', String(s.successfulTransactionsCount || 0), 'text-sky-700'],
        ].map(([lbl, val, cls]) => `
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div class="text-[10px] font-black uppercase tracking-wider text-slate-500">${esc(lbl)}</div>
            <div class="text-xl font-black ${cls} mt-1 tabular-nums">${esc(val)}</div>
          </div>
        `).join('');

        document.getElementById('dc-owner-tbody').innerHTML = renderRecordsTable(data.commissions || [], 'shop-owner');
        document.getElementById('dc-owner-history').innerHTML = renderSettlementHistory(data.settlementHistory || [], 'shop-owner');
      } catch (err) {
        document.getElementById('dc-owner-tbody').innerHTML =
          `<tr><td colspan="8" class="py-8 px-4 text-center text-xs text-rose-600 font-bold">${esc(err.message)}</td></tr>`;
      }
    }

    document.getElementById('dc-owner-refresh').addEventListener('click', load);
    document.getElementById('dc-f-apply').addEventListener('click', load);
    document.getElementById('dc-f-status').addEventListener('change', load);

    document.getElementById('dc-owner-submit-pay').addEventListener('click', async () => {
      const selectedIds = Array.from(document.querySelectorAll('.dc-select-row:checked')).map((el) => el.value);
      const ans = await openActionDialog({
        title: 'Submit Developer Commission Payment',
        subtitle: selectedIds.length
          ? `Submitting payment reference for ${selectedIds.length} selected transaction(s). Developer will verify and mark as Paid.`
          : 'No specific rows checked — this will submit settlement for ALL currently Pending/Overdue developer commissions.',
        confirmLabel: 'Submit Payment Proof',
        fields: [
          { name: 'paymentReference', label: 'Bank / Transfer Payment Reference *', placeholder: 'e.g. GTB-TRF-9028172', required: true },
          { name: 'paymentMethod', label: 'Payment Method', type: 'select', value: 'Bank Transfer', options: ['Bank Transfer', 'OPay Transfer', 'Paystack Transfer', 'Cash Settlement'] },
          { name: 'paymentNote', label: 'Note for Developer (Optional)', placeholder: 'e.g. Paid into Jude IntelliSoft account' },
        ],
      });
      if (!ans) return;
      try {
        await apiPost({ action: 'submit_settlement_payment', commissionIds: selectedIds, ...ans });
        showToast('Commission payment reference submitted for Developer confirmation!');
        await load();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    window.DelawCommissionDashboard = { reload: load };
    await load();
  }

  async function initDeveloperPage() {
    const shell = document.getElementById('dev-comm-shell');
    const gate = document.getElementById('dev-access-gate');
    const gateMsg = document.getElementById('dev-gate-reason');
    const badge = document.getElementById('dev-auth-badge');

    async function load() {
      try {
        const data = await apiGet({
          orderCode: document.getElementById('dev-f-order')?.value || '',
          status: document.getElementById('dev-f-status')?.value || 'all',
          from: document.getElementById('dev-f-from')?.value || '',
          to: document.getElementById('dev-f-to')?.value || '',
        });

        if (data.adminRole !== 'developer') {
          if (badge) {
            badge.textContent = 'Developer Only';
            badge.className = 'px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase';
          }
          if (shell) shell.classList.add('hidden');
          if (gate) gate.classList.remove('hidden');
          if (gateMsg) gateMsg.textContent = `Signed in as ${data.adminEmail || 'Shop Owner'}. This dashboard is restricted strictly to the Website Developer account (Oladelejude@yahoo.com). Shop Owner commissions are available in Job Orders -> DEVELOPER COMMISSION & PAYMENTS.`;
          return;
        }

        if (badge) {
          badge.textContent = 'Developer Super-Admin Verified';
          badge.className = 'px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase';
        }
        if (gate) gate.classList.add('hidden');
        if (shell) shell.classList.remove('hidden');

        const s = data.summary || {};
        document.getElementById('dev-kpis').innerHTML = [
          ['Total Commission Earned (10%)', fmtMoney(s.totalCommissionEarned), 'text-[#F28C28]'],
          ['Total Commission Received', fmtMoney(s.totalCommissionReceived), 'text-emerald-700'],
          ['Outstanding Commission', fmtMoney(s.outstandingDeveloperCommission), 'text-rose-700'],
          ['Total Successful Transactions', String(s.successfulTransactionsCount || 0), 'text-[#10243A]'],
          ['Pending Settlement Proofs', String(s.pendingSettlementProofsCount || 0), 'text-sky-700'],
        ].map(([lbl, val, cls]) => `
          <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <div class="text-[10px] font-black uppercase tracking-wider text-slate-500">${esc(lbl)}</div>
            <div class="text-2xl font-black ${cls} mt-1 tabular-nums">${esc(val)}</div>
          </div>
        `).join('');

        document.getElementById('dev-records-tbody').innerHTML = renderRecordsTable(data.commissions || [], 'developer');
        document.getElementById('dev-settlements-list').innerHTML = renderSettlementHistory(data.settlementHistory || [], 'developer');

        // Monthly Reports
        const reports = s.monthlyReports || [];
        document.getElementById('dev-monthly-tbody').innerHTML = reports.length
          ? reports.map((m) => `
              <tr class="hover:bg-slate-50">
                <td class="py-3 px-4 font-black text-[#10243A]">${esc(m.month)}</td>
                <td class="py-3 px-4 font-bold">${m.transactions}</td>
                <td class="py-3 px-4 font-bold tabular-nums">${fmtMoney(m.productSubtotalNGN)}</td>
                <td class="py-3 px-4 font-black text-[#F28C28] tabular-nums">${fmtMoney(m.commissionEarnedNGN)}</td>
                <td class="py-3 px-4 font-bold text-emerald-700 tabular-nums">${fmtMoney(m.commissionPaidNGN)}</td>
                <td class="py-3 px-4 font-black text-rose-700 tabular-nums">${fmtMoney(m.outstandingNGN)}</td>
              </tr>
            `).join('')
          : '<tr><td colspan="6" class="py-8 text-center text-xs text-slate-500">No monthly commission data yet.</td></tr>';

        // Notification Audit Logs
        const logs = data.notificationLogs || [];
        document.getElementById('dev-notif-logs').innerHTML = logs.length
          ? logs.map((l) => `
              <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-black text-[#10243A]">${esc(l.notification_type)}</span>
                    ${statusBadge(l.email_status === 'accepted' || l.email_status === 'delivered' || l.email_status === 'sent' ? 'confirmed' : (l.email_status === 'failed' ? 'rejected' : 'pending_verification'))}
                    <span class="text-slate-600 font-bold">&rarr; ${esc(l.recipient_email)}</span>
                  </div>
                  <div class="text-slate-700 font-semibold mt-0.5">${esc(l.subject)}</div>
                  ${l.error_message ? `<div class="text-rose-600 text-[11px] mt-0.5">${esc(l.error_message)}</div>` : ''}
                </div>
                <div class="text-[11px] text-slate-400">${esc(fmtDate(l.sent_at))}</div>
              </div>
            `).join('')
          : '<p class="text-xs text-slate-500">No commission notification logs recorded yet.</p>';

        // Settings form
        if (data.settings) {
          const daysEl = document.getElementById('dev-set-overdue-days');
          const freqEl = document.getElementById('dev-set-freq-hours');
          const enEl = document.getElementById('dev-set-enabled');
          if (daysEl) daysEl.value = data.settings.overdue_after_days || 3;
          if (freqEl) freqEl.value = data.settings.reminder_frequency_hours || 24;
          if (enEl) enEl.checked = data.settings.reminders_enabled !== false;
        }
      } catch (err) {
        if (badge) {
          badge.textContent = 'Access Locked';
          badge.className = 'px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase';
        }
        if (shell) shell.classList.add('hidden');
        if (gate) gate.classList.remove('hidden');
        if (gateMsg) gateMsg.textContent = err.message || 'Sign in with Oladelejude@yahoo.com to access the Developer Commission Dashboard.';
      }
    }

    document.getElementById('dev-f-apply')?.addEventListener('click', load);
    document.getElementById('dev-f-status')?.addEventListener('change', load);
    document.getElementById('dev-refresh-btn')?.addEventListener('click', load);

    document.getElementById('dev-trigger-reminder-btn')?.addEventListener('click', async () => {
      try {
        const res = await apiPost({ action: 'trigger_reminders', force: true });
        showToast(res.remindersSent ? `Reminder email sent to Shop Owner (${fmtMoney(res.outstandingAmount)}).` : `Reminder check complete (${res.action}).`);
        await load();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById('dev-settings-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiPost({
          action: 'update_commission_settings',
          overdueAfterDays: Number(document.getElementById('dev-set-overdue-days').value) || 3,
          reminderFrequencyHours: Number(document.getElementById('dev-set-freq-hours').value) || 24,
          remindersEnabled: document.getElementById('dev-set-enabled').checked,
        });
        showToast('Reminder settings saved.');
        await load();
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-dc-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-dc-act');

      if (act === 'confirm-paid') {
        const id = btn.getAttribute('data-dc-id');
        const orderCode = btn.getAttribute('data-dc-order');
        const amt = btn.getAttribute('data-dc-amt');
        const ans = await openActionDialog({
          title: `Confirm Commission Paid — #${orderCode}`,
          subtitle: `Amount: ${fmtMoney(amt)}. Enter settlement reference to record receipt and notify Shop Owner.`,
          confirmLabel: 'Confirm & Mark Paid',
          fields: [
            { name: 'commissionPaymentReference', label: 'Settlement / Bank Reference *', placeholder: 'e.g. GTB-99102', required: true },
            { name: 'note', label: 'Confirmation Note', value: 'Confirmed received by Website Developer' },
          ],
        });
        if (!ans) return;
        try {
          await apiPost({ action: 'confirm_paid', commissionIds: [id], ...ans });
          showToast(`Commission for #${orderCode} marked Paid!`);
          await load();
        } catch (err) { showToast(err.message, true); }
      } else if (act === 'approve-settlement') {
        const sid = btn.getAttribute('data-dc-sid');
        const ref = btn.getAttribute('data-dc-ref');
        const amt = btn.getAttribute('data-dc-amt');
        const ans = await openActionDialog({
          title: 'Confirm Shop Owner Settlement Received',
          subtitle: `Amount: ${fmtMoney(amt)} | Ref: ${ref}`,
          confirmLabel: 'Mark All Included Paid',
          fields: [
            { name: 'commissionPaymentReference', label: 'Settlement Reference *', value: ref, required: true },
            { name: 'note', label: 'Confirmation Note', value: 'Verified & confirmed by Developer' },
          ],
        });
        if (!ans) return;
        try {
          await apiPost({ action: 'confirm_paid', settlementId: sid, ...ans });
          showToast('Settlement confirmed and all covered commissions marked Paid!');
          await load();
        } catch (err) { showToast(err.message, true); }
      } else if (act === 'reject-settlement') {
        const sid = btn.getAttribute('data-dc-sid');
        const ans = await openActionDialog({
          title: 'Reject Settlement Proof',
          danger: true,
          confirmLabel: 'Reject Submission',
          fields: [
            { name: 'rejectionReason', label: 'Rejection Reason *', placeholder: 'e.g. Transfer not yet credited', required: true },
          ],
        });
        if (!ans) return;
        try {
          await apiPost({ action: 'reject_settlement_payment', settlementId: sid, ...ans });
          showToast('Settlement proof rejected.');
          await load();
        } catch (err) { showToast(err.message, true); }
      } else if (act === 'mark-overdue' || act === 'mark-disputed') {
        const id = btn.getAttribute('data-dc-id');
        const nextStatus = act === 'mark-overdue' ? 'Overdue' : 'Disputed';
        try {
          await apiPost({ action: 'update_commission_status', commissionId: id, status: nextStatus });
          showToast(`Commission marked ${nextStatus}.`);
          await load();
        } catch (err) { showToast(err.message, true); }
      }
    });

    await load();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const ownerHost = document.getElementById('developer-commission-payments');
    if (ownerHost) initShopOwnerSection(ownerHost);

    const devShell = document.getElementById('dev-comm-shell');
    if (devShell) initDeveloperPage();
  });
})(window, document);
