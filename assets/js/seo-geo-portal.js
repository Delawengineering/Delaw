/**
 * Jude IntelliSoft Limited — Website Owner SEO/GEO Subscription Portal Controller
 * Read-only subscription view + PAY NOW (Paystack/Flutterwave) + Receipt Download.
 * Owners cannot activate services directly; admin confirmation is enforced server-side.
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'hfh_jude_seo_state_v1';
    let currentSub = null;

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    async function verifyGatewayCallback() {
        const params = new URLSearchParams(window.location.search);
        const ref = params.get('reference') || params.get('tx_ref') || params.get('trxref');
        const gateway = params.get('gateway') || 'paystack';
        if (!ref) return;

        const banner = document.getElementById('owner-verify-banner');
        banner.className = 'p-4 rounded-2xl border bg-amber-50 border-amber-200 text-amber-900 text-xs font-bold';
        banner.textContent = `Verifying payment (${ref})...`;
        banner.classList.remove('hidden');

        try {
            const res = await fetch('/.netlify/functions/seo-payment-verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reference: ref, gateway })
            });
            const data = await res.json();
            if (res.ok && data.verified) {
                banner.className = 'p-4 rounded-2xl border bg-emerald-50 border-emerald-200 text-emerald-900 text-xs font-bold';
                banner.textContent = `Payment verified (${ref}). Status is now AWAITING ADMIN CONFIRMATION. Jude IntelliSoft Limited will activate your services upon confirmation.`;
            } else {
                throw new Error(data.error || 'Verification failed.');
            }
        } catch (err) {
            banner.className = 'p-4 rounded-2xl border bg-rose-50 border-rose-200 text-rose-900 text-xs font-bold';
            banner.textContent = 'Payment verification error: ' + err.message;
        }
    }

    async function loadOwnerSubscription() {
        let state = null;
        try { state = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (_) {}

        let sub = state?.websites?.[0] || {
            subscription_id: 'sub-delaw-001',
            business_name: 'DE LAW Electrical & Rewinding Engineering Services',
            website_url: 'https://delawengineering.netlify.app',
            monthly_price_ngn: 75000,
            payment_due_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            status: 'active'
        };
        let payments = state?.payments || [];
        let fileMap = state?.fileStates?.[sub.subscription_id] || {};

        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            const sb = await window.HFHSupabase.getClient();
            if (sb) {
                const { data: subs } = await sb.from('seo_subscriptions').select('*, seo_clients(*)').order('created_at', { ascending: false }).limit(1);
                if (Array.isArray(subs) && subs[0]) {
                    const s = subs[0];
                    sub = {
                        subscription_id: s.id,
                        business_name: s.seo_clients?.business_name || 'DE LAW Electrical & Rewinding Engineering Services',
                        website_url: s.seo_clients?.website_url || 'https://delawengineering.netlify.app',
                        monthly_price_ngn: s.monthly_price_ngn,
                        payment_due_date: s.payment_due_date,
                        status: s.status
                    };
                    const { data: pays } = await sb.from('seo_payments').select('*').eq('subscription_id', s.id).order('created_at', { ascending: false });
                    if (Array.isArray(pays)) payments = pays;
                    const { data: files } = await sb.from('seo_service_files').select('*').eq('subscription_id', s.id);
                    if (Array.isArray(files) && files.length) {
                        fileMap = {};
                        files.forEach(f => { fileMap[f.file_path] = f.is_enabled; });
                    }
                }
            }
        }

        currentSub = sub;
        document.getElementById('own-domain').textContent = sub.website_url;
        document.getElementById('own-fee').textContent = `₦${Number(sub.monthly_price_ngn).toLocaleString()}`;
        document.getElementById('own-due').textContent = sub.payment_due_date || '—';
        document.getElementById('own-status').textContent = String(sub.status || '').replace(/_/g, ' ');
        const outstanding = ['pending_payment', 'overdue', 'grace_period', 'suspended'].includes(sub.status)
            ? Number(sub.monthly_price_ngn)
            : 0;
        document.getElementById('own-outstanding').textContent = `₦${outstanding.toLocaleString()}`;

        const allFiles = [];
        (window.HFHSeoGeoRegistry?.DETECTED_SEO_TREE || []).forEach(g => g.files.forEach(f => allFiles.push(f)));
        const activeFiles = allFiles.filter(f => fileMap[f.path] !== false);
        const suspendedFiles = allFiles.filter(f => fileMap[f.path] === false);

        document.getElementById('own-active-count').textContent = activeFiles.length;
        document.getElementById('own-suspended-count').textContent = suspendedFiles.length;
        document.getElementById('own-active-list').innerHTML = activeFiles.map(f => `<div>&bull; ${esc(f.name)}</div>`).join('') || '<div>None</div>';
        document.getElementById('own-suspended-list').innerHTML = suspendedFiles.map(f => `<div>&bull; ${esc(f.name)}</div>`).join('') || '<div>None</div>';

        const tbody = document.getElementById('own-history-tbody');
        tbody.innerHTML = payments.length
            ? payments.map(p => `
                <tr>
                    <td class="px-4 py-3 font-mono">${esc(p.transaction_reference)}</td>
                    <td class="px-4 py-3 font-bold">₦${Number(p.amount_ngn).toLocaleString()}</td>
                    <td class="px-4 py-3 uppercase">${esc(p.gateway)}</td>
                    <td class="px-4 py-3">${p.paid_at ? new Date(p.paid_at).toLocaleDateString() : '—'}</td>
                    <td class="px-4 py-3 uppercase text-[10px] font-black">${esc(p.status)}</td>
                    <td class="px-4 py-3 text-right">
                        ${p.status === 'confirmed' ? `<button type="button" data-rcpt="${esc(p.transaction_reference)}" class="text-amber-700 font-bold hover:underline">Download Receipt</button>` : '—'}
                    </td>
                </tr>
            `).join('')
            : '<tr><td colspan="6" class="px-4 py-6 text-center text-stone-400">No payments recorded yet.</td></tr>';

        tbody.querySelectorAll('[data-rcpt]').forEach(btn => {
            btn.addEventListener('click', () => {
                const ref = btn.getAttribute('data-rcpt');
                const p = payments.find(x => x.transaction_reference === ref);
                if (!p) return;
                const txt = `JUDE INTELLISOFT LIMITED — PAYMENT RECEIPT\nReceipt: ${p.receipt_number || ref}\nReference: ${ref}\nWebsite: ${sub.website_url}\nAmount: NGN ${Number(p.amount_ngn).toLocaleString()}\nStatus: ${p.status}\nProvider Contact: 09015092132 | Oladelejude@yahoo.com\n`;
                const blob = new Blob([txt], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `receipt-${ref}.txt`;
                a.click();
                URL.revokeObjectURL(url);
            });
        });
    }

    document.addEventListener('DOMContentLoaded', async () => {
        await verifyGatewayCallback();
        await loadOwnerSubscription();

        document.getElementById('btn-owner-pay-now').addEventListener('click', async () => {
            if (!currentSub) return;
            const btn = document.getElementById('btn-owner-pay-now');
            const gateway = document.getElementById('own-gateway').value;
            btn.disabled = true;
            btn.textContent = 'Connecting...';
            try {
                const res = await fetch('/.netlify/functions/seo-payment-init', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ subscriptionId: currentSub.subscription_id, gateway })
                });
                const data = await res.json();
                if (!res.ok || !data.authorization_url) {
                    throw new Error(data.error || 'Could not initialize payment gateway.');
                }
                window.location.href = data.authorization_url;
            } catch (err) {
                const banner = document.getElementById('owner-verify-banner');
                if (banner) {
                    banner.className = 'p-4 rounded-2xl border bg-rose-50 border-rose-200 text-rose-900 text-xs font-bold';
                    banner.textContent = err.message || 'Unable to start gateway session.';
                    banner.classList.remove('hidden');
                }
                btn.disabled = false;
                btn.textContent = 'PAY NOW';
            }
        });
    });
})(window, document);
