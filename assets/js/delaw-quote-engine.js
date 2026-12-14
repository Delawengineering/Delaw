/**
 * DE LAW Electrical & Rewinding Engineering Services — Inflation-Safe WhatsApp Quotation & Pending Acceptance Engine
 * Flow: Service Selection -> WhatsApp Quote Request -> Live Pending Quotation Window -> Client Accepts Price -> Add to Cart
 * Hotline / WhatsApp: 08167404788 | Address: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A
 */
(function (window, document) {
    'use strict';

    const STORAGE_KEY = 'delaw_service_quotes_v1';
    const CLIENT_PREFS_KEY = 'delaw_quote_client_prefs_v1';
    const WA_NUMBER = '2348167404788';
    const FALLBACK_IMG = 'public/assets/aistudio/inverter__4__1f0b6220.jpg';
    const CHANNEL_NAME = 'delaw_quotes_channel';

    let bc = null;
    try {
        if ('BroadcastChannel' in window) {
            bc = new BroadcastChannel(CHANNEL_NAME);
        }
    } catch (_) {}

    let activeQuoteCode = null;
    let pollTimer = null;
    let rtSub = null;
    let windowMinimized = false;

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function safeImg(raw) {
        const s = String(raw || '').trim();
        if (!s || /^javascript:/i.test(s) || /^data:text/i.test(s)) return FALLBACK_IMG;
        return s;
    }

    function fmtMoney(amountNGN) {
        const n = Number(amountNGN) || 0;
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(n);
        }
        return '\u20A6' + Math.round(n).toLocaleString('en-NG');
    }

    function readQuotes() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) {
            return [];
        }
    }

    function saveQuotes(list, broadcast = true) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('delawQuotesUpdated', { detail: { quotes: list } }));
        if (broadcast && bc) {
            try { bc.postMessage({ type: 'quotes_updated', ts: Date.now() }); } catch (_) {}
        }
        renderFloatingPill();
    }

    function normalizeQuoteRecord(r) {
        if (!r) return null;
        return {
            id: r.id || ('local-' + (r.quote_code || r.quoteCode || Date.now())),
            quoteCode: r.quote_code || r.quoteCode,
            clientToken: r.client_token || r.clientToken || '',
            productId: r.product_id || r.productId || 'custom-service',
            serviceName: r.service_name || r.serviceName || 'DE LAW Engineering Service',
            category: r.category || 'Engineering Service',
            specLabel: r.spec_label || r.specLabel || 'Standard Spec',
            serviceMode: r.service_mode || r.serviceMode || 'Workshop / Site Inspection',
            quantity: Math.max(1, parseInt(r.quantity, 10) || 1),
            customerName: r.customer_name || r.customerName || '',
            customerPhone: r.customer_phone || r.customerPhone || '',
            customerEmail: r.customer_email || r.customerEmail || '',
            siteAddress: r.site_address || r.siteAddress || '',
            customerNotes: r.customer_notes || r.customerNotes || '',
            img: safeImg(r.img),
            quotedPriceNgn: r.quoted_price_ngn !== undefined && r.quoted_price_ngn !== null
                ? Number(r.quoted_price_ngn)
                : (r.quotedPriceNgn !== undefined && r.quotedPriceNgn !== null ? Number(r.quotedPriceNgn) : null),
            mobilizationFeeNgn: Number(r.mobilization_fee_ngn ?? r.mobilizationFeeNgn ?? 0) || 0,
            currency: r.currency || 'NGN',
            adminQuoteNotes: r.admin_quote_notes || r.adminQuoteNotes || '',
            quotedAt: r.quoted_at || r.quotedAt || null,
            expiresAt: r.expires_at || r.expiresAt || null,
            acceptedAt: r.accepted_at || r.acceptedAt || null,
            declinedAt: r.declined_at || r.declinedAt || null,
            orderCode: r.order_code || r.orderCode || null,
            status: r.status || 'pending_quote',
            createdAt: r.created_at || r.createdAt || new Date().toISOString(),
            updatedAt: r.updated_at || r.updatedAt || new Date().toISOString()
        };
    }

    function upsertLocalQuote(rawQuote, broadcast = true) {
        const q = normalizeQuoteRecord(rawQuote);
        if (!q || !q.quoteCode) return null;
        const list = readQuotes();
        const idx = list.findIndex(x => (x.quoteCode || x.quote_code) === q.quoteCode);
        if (idx > -1) {
            const prev = normalizeQuoteRecord(list[idx]);
            list[idx] = {
                ...prev,
                ...q,
                clientToken: q.clientToken || prev.clientToken,
                img: q.img || prev.img
            };
        } else {
            list.unshift(q);
        }
        saveQuotes(list, broadcast);
        return idx > -1 ? list[idx] : q;
    }

    function getQuoteByCode(code) {
        if (!code) return null;
        const list = readQuotes();
        const found = list.find(x => (x.quoteCode || x.quote_code) === code);
        return found ? normalizeQuoteRecord(found) : null;
    }

    function readClientPrefs() {
        try {
            const sessionUser = JSON.parse(localStorage.getItem('kedi_user_session') || localStorage.getItem('kedi_user') || 'null') || {};
            const saved = JSON.parse(localStorage.getItem(CLIENT_PREFS_KEY) || 'null') || {};
            return {
                name: saved.name || sessionUser.name || sessionUser.full_name || '',
                phone: saved.phone || sessionUser.phone || '',
                email: saved.email || sessionUser.email || '',
                address: saved.address || sessionUser.address || ''
            };
        } catch (_) {
            return { name: '', phone: '', email: '', address: '' };
        }
    }

    function saveClientPrefs(prefs) {
        try {
            localStorage.setItem(CLIENT_PREFS_KEY, JSON.stringify({
                name: prefs.customerName || '',
                phone: prefs.customerPhone || '',
                email: prefs.customerEmail || '',
                address: prefs.siteAddress || ''
            }));
        } catch (_) {}
    }

    function buildWhatsAppUrl(q) {
        const lines = [
            'Hello DE LAW Electrical & Rewinding Engineering Services,',
            `I would like an official live price quotation for *Quote Ref: ${q.quoteCode}*`,
            '',
            `*Service / Equipment:* ${q.serviceName}`,
            `*Division:* ${q.category}`,
            `*Spec / Capacity:* ${q.specLabel}`,
            `*Service Mode:* ${q.serviceMode}`,
            `*Quantity / Units:* ${q.quantity}`,
            `*Client Name:* ${q.customerName}`,
            `*Phone / WhatsApp:* ${q.customerPhone}`
        ];
        if (q.customerEmail) lines.push(`*Email:* ${q.customerEmail}`);
        if (q.siteAddress) lines.push(`*Site Location:* ${q.siteAddress}`);
        if (q.customerNotes) lines.push(`*Technical / Fault Notes:* ${q.customerNotes}`);
        lines.push('', 'Please send your quotation so I can review and accept it in my Pending Quote window.');
        return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
    }

    function injectStyles() {
        if (document.getElementById('delaw-quote-engine-styles')) return;
        const st = document.createElement('style');
        st.id = 'delaw-quote-engine-styles';
        st.textContent = `
            .dlq-backdrop {
                position: fixed; inset: 0; z-index: 10075;
                background: rgba(16, 36, 58, 0.78);
                backdrop-filter: blur(8px);
                display: none; align-items: center; justify-content: center;
                padding: 16px; overflow-y: auto;
            }
            .dlq-backdrop.open { display: flex; }
            .dlq-card {
                width: 100%; max-width: 620px; max-height: 92vh; overflow-y: auto;
                background: #ffffff; border-radius: 22px; border: 1px solid #e2e8f0;
                box-shadow: 0 28px 70px rgba(10, 22, 36, 0.45);
                font-family: 'Public Sans', system-ui, sans-serif; color: #10243A;
            }
            .dlq-pill {
                position: fixed; bottom: 20px; left: 20px; z-index: 9992;
                display: none; align-items: center; gap: 10px;
                padding: 11px 16px; border-radius: 999px;
                background: #10243A; color: #ffffff;
                border: 1.5px solid #F28C28;
                box-shadow: 0 14px 36px rgba(16, 36, 58, 0.42);
                cursor: pointer; font-size: 12px; font-weight: 800;
                transition: transform 0.2s ease, background 0.2s ease;
                max-width: calc(100vw - 96px);
            }
            .dlq-pill.visible { display: inline-flex; }
            .dlq-pill:hover { transform: translateY(-2px); background: #16314f; }
            .dlq-pill.ready { border-color: #10b981; background: #064e3b; }
            .dlq-dot {
                width: 9px; height: 9px; border-radius: 999px; background: #F28C28;
                animation: dlq-pulse 1.6s infinite;
            }
            .dlq-pill.ready .dlq-dot { background: #34d399; }
            @keyframes dlq-pulse {
                0%, 100% { opacity: 1; transform: scale(1); }
                50% { opacity: 0.45; transform: scale(1.3); }
            }
        `;
        document.head.appendChild(st);
    }

    function ensureModals() {
        injectStyles();

        if (!document.getElementById('dlq-request-modal')) {
            const reqModal = document.createElement('div');
            reqModal.id = 'dlq-request-modal';
            reqModal.className = 'dlq-backdrop';
            reqModal.innerHTML = `
                <div class="dlq-card" onclick="event.stopPropagation()">
                    <div class="bg-[#10243A] text-white px-6 py-4 flex items-center justify-between gap-4 rounded-t-[20px]">
                        <div class="flex items-center gap-3 min-w-0">
                            <img id="dlq-req-img" src="${FALLBACK_IMG}" alt="Service" class="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0">
                            <div class="min-w-0">
                                <div class="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F28C28]">Live Market Quote Request</div>
                                <h3 id="dlq-req-title" class="text-sm md:text-base font-extrabold text-white truncate">Request Quotation via WhatsApp</h3>
                                <div id="dlq-req-cat" class="text-[11px] text-slate-300 truncate"></div>
                            </div>
                        </div>
                        <button type="button" id="dlq-req-close" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0" aria-label="Close Quote Request">&times;</button>
                    </div>
                    <form id="dlq-req-form" class="p-6 space-y-4 text-xs">
                        <div class="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-amber-950 leading-relaxed">
                            <strong>No Fixed Catalog Guesswork:</strong> Due to fluctuating electrical &amp; solar equipment rates, submit your specs via WhatsApp (<strong>08167404788</strong>). A live <strong>Pending Quote Window</strong> will wait for DE LAW's official price so you can accept it directly into your Cart.
                        </div>
                        <div id="dlq-req-err" class="hidden rounded-xl bg-rose-50 border border-rose-200 p-3 text-rose-700 font-bold"></div>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Rating / Capacity Spec</label>
                                <input id="dlq-f-spec" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="e.g. 5kVA / 5HP">
                            </div>
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Service Mode</label>
                                <input id="dlq-f-mode" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="Workshop / Site Dispatch">
                            </div>
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Quantity / Units</label>
                                <input id="dlq-f-qty" type="number" min="1" value="1" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-900">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Your Full Name *</label>
                                <input id="dlq-f-name" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="Client or Company Name">
                            </div>
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">WhatsApp / Phone Number *</label>
                                <input id="dlq-f-phone" type="tel" required class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="080...">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Email (Optional)</label>
                                <input id="dlq-f-email" type="email" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="you@example.com">
                            </div>
                            <div>
                                <label class="block font-bold text-slate-600 mb-1">Site / Pickup Location</label>
                                <input id="dlq-f-address" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-900" placeholder="Sango Ota / Lagos / State">
                            </div>
                        </div>
                        <div>
                            <label class="block font-bold text-slate-600 mb-1">Fault Description, Load Scope or Equipment Notes</label>
                            <textarea id="dlq-f-notes" rows="2" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-900" placeholder="Describe coil condition, kVA load, appliances, cable length, or inspection urgency..."></textarea>
                        </div>
                        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                            <button type="button" id="dlq-req-cancel" class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50">Cancel</button>
                            <button type="submit" id="dlq-req-submit" class="flex-1 sm:flex-initial px-5 py-3 rounded-xl bg-[#1E7E48] hover:bg-[#166539] text-white font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 shadow-md">
                                <i class="fab fa-whatsapp text-sm"></i>
                                <span>Request Quote on WhatsApp &amp; Open Pending Window</span>
                            </button>
                        </div>
                    </form>
                </div>
            `;
            document.body.appendChild(reqModal);
            reqModal.addEventListener('click', closeQuoteModal);
            document.getElementById('dlq-req-close').addEventListener('click', closeQuoteModal);
            document.getElementById('dlq-req-cancel').addEventListener('click', closeQuoteModal);
            document.getElementById('dlq-req-form').addEventListener('submit', handleQuoteSubmit);
        }

        if (!document.getElementById('dlq-pending-modal')) {
            const pendModal = document.createElement('div');
            pendModal.id = 'dlq-pending-modal';
            pendModal.className = 'dlq-backdrop';
            pendModal.innerHTML = `<div id="dlq-pending-host" class="dlq-card" onclick="event.stopPropagation()"></div>`;
            document.body.appendChild(pendModal);
            pendModal.addEventListener('click', minimizePendingWindow);
        }

        if (!document.getElementById('dlq-floating-pill')) {
            const pill = document.createElement('button');
            pill.id = 'dlq-floating-pill';
            pill.type = 'button';
            pill.className = 'dlq-pill';
            pill.innerHTML = `<span class="dlq-dot"></span><span id="dlq-pill-label">Pending DE LAW Quote</span>`;
            pill.addEventListener('click', () => {
                windowMinimized = false;
                const quotes = readQuotes();
                const priority = quotes.find(q => q.status === 'quoted') || quotes.find(q => q.status === 'pending_quote') || quotes[0];
                if (priority) {
                    openPendingWindow(priority.quoteCode || priority.quote_code);
                }
            });
            document.body.appendChild(pill);
        }
    }

    let currentDraftService = null;

    function openQuoteModal(item = {}) {
        ensureModals();
        const catalog = (window.DELAW_PRODUCTS && window.DELAW_PRODUCTS.length)
            ? window.DELAW_PRODUCTS
            : (window.HORLLARX_PRODUCTS || []);
        const match = item.id ? catalog.find(p => p.id === item.id) : null;
        const serviceName = item.name || (match && match.name) || 'DE LAW Engineering Service';
        const category = item.category || (match && match.category) || 'Engineering Service';
        const img = safeImg(item.img || item.image || (match && match.img));
        const defaultSpec = item.size || item.specLabel || (match && match.sizes && match.sizes[0]) || 'Standard Spec';
        const defaultMode = item.color || item.serviceMode || 'Workshop / Site Inspection';
        const qty = Math.max(1, parseInt(item.quantity || item.qty, 10) || 1);

        currentDraftService = {
            productId: item.id || (match && match.id) || ('custom-' + Date.now()),
            serviceName,
            category,
            img
        };

        const prefs = readClientPrefs();
        document.getElementById('dlq-req-img').src = img;
        document.getElementById('dlq-req-title').textContent = serviceName;
        document.getElementById('dlq-req-cat').textContent = category;
        document.getElementById('dlq-f-spec').value = defaultSpec;
        document.getElementById('dlq-f-mode').value = defaultMode;
        document.getElementById('dlq-f-qty').value = String(qty);
        document.getElementById('dlq-f-name').value = prefs.name;
        document.getElementById('dlq-f-phone').value = prefs.phone;
        document.getElementById('dlq-f-email').value = prefs.email;
        document.getElementById('dlq-f-address').value = prefs.address;
        document.getElementById('dlq-f-notes').value = item.notes || '';
        document.getElementById('dlq-req-err').classList.add('hidden');

        document.getElementById('dlq-request-modal').classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeQuoteModal() {
        const m = document.getElementById('dlq-request-modal');
        if (m) m.classList.remove('open');
        document.body.style.overflow = '';
    }

    async function handleQuoteSubmit(e) {
        e.preventDefault();
        const errEl = document.getElementById('dlq-req-err');
        const submitBtn = document.getElementById('dlq-req-submit');
        errEl.classList.add('hidden');

        const svc = currentDraftService || {
            productId: 'custom-service',
            serviceName: 'DE LAW Engineering Service',
            category: 'Engineering Service',
            img: FALLBACK_IMG
        };

        const payload = {
            productId: svc.productId,
            serviceName: svc.serviceName,
            category: svc.category,
            img: svc.img,
            specLabel: document.getElementById('dlq-f-spec').value.trim() || 'Standard Spec',
            serviceMode: document.getElementById('dlq-f-mode').value.trim() || 'Workshop / Site Inspection',
            quantity: Math.max(1, parseInt(document.getElementById('dlq-f-qty').value, 10) || 1),
            customerName: document.getElementById('dlq-f-name').value.trim(),
            customerPhone: document.getElementById('dlq-f-phone').value.trim(),
            customerEmail: document.getElementById('dlq-f-email').value.trim(),
            siteAddress: document.getElementById('dlq-f-address').value.trim(),
            customerNotes: document.getElementById('dlq-f-notes').value.trim()
        };

        if (!payload.customerName || !payload.customerPhone) {
            errEl.textContent = 'Please provide your name and WhatsApp/phone number so DE LAW can send your quote.';
            errEl.classList.remove('hidden');
            return;
        }

        saveClientPrefs(payload);
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>Opening Pending Quote Window...</span>';

        let savedQuote = null;
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
            try {
                const { data, error } = await window.HFHSupabase.requestServiceQuote(payload);
                if (!error && data && data.quote_code) {
                    savedQuote = upsertLocalQuote(data, true);
                }
            } catch (_) {}
        }

        if (!savedQuote) {
            const code = 'DLQ-' + Math.random().toString(36).slice(2, 10).toUpperCase();
            const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
            savedQuote = upsertLocalQuote({
                ...payload,
                quoteCode: code,
                clientToken: token,
                status: 'pending_quote',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }, true);
        }

        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fab fa-whatsapp text-sm"></i> <span>Request Quote on WhatsApp &amp; Open Pending Window</span>';

        closeQuoteModal();
        windowMinimized = false;
        openPendingWindow(savedQuote.quoteCode);

        // Trigger safe external WhatsApp link on user submit gesture (pending modal also keeps prominent link visible)
        try {
            const a = document.createElement('a');
            a.href = buildWhatsAppUrl(savedQuote);
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (_) {}
    }

    async function refreshSingleQuote(quoteCode) {
        const local = getQuoteByCode(quoteCode);
        if (!local) return null;
        if (window.HFHSupabase && window.HFHSupabase.isConfigured() && local.clientToken) {
            try {
                const { data, error } = await window.HFHSupabase.getServiceQuoteStatus(local.quoteCode, local.clientToken);
                if (!error && data && data.quote_code) {
                    const updated = upsertLocalQuote({ ...data, clientToken: local.clientToken }, false);
                    return updated;
                }
            } catch (_) {}
        }
        return getQuoteByCode(quoteCode);
    }

    async function acceptAndAddToCart(quoteCode) {
        const q = getQuoteByCode(quoteCode);
        if (!q || q.quotedPriceNgn === null || q.quotedPriceNgn < 0) return;

        if (window.HFHSupabase && window.HFHSupabase.isConfigured() && q.clientToken) {
            try {
                await window.HFHSupabase.acceptServiceQuote(q.quoteCode, q.clientToken);
                const res = await window.HFHSupabase.markQuoteAddedToCart(q.quoteCode, q.clientToken);
                if (res && res.data) {
                    upsertLocalQuote({ ...res.data, clientToken: q.clientToken }, true);
                }
            } catch (_) {}
        }

        const updated = upsertLocalQuote({
            ...q,
            status: 'added_to_cart',
            acceptedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }, true);

        const totalWithMob = (Number(updated.quotedPriceNgn) || 0) + ((Number(updated.mobilizationFeeNgn) || 0) / Math.max(1, updated.quantity));

        if (window.DelawCart && typeof window.DelawCart.addToCart === 'function') {
            window.DelawCart.addToCart({
                id: updated.productId,
                name: `${updated.serviceName} (Quote ${updated.quoteCode})`,
                price: totalWithMob,
                img: updated.img,
                size: updated.specLabel,
                color: updated.serviceMode,
                quantity: updated.quantity,
                quoteCode: updated.quoteCode,
                quoteToken: updated.clientToken,
                quoteAccepted: true,
                quotedNote: updated.adminQuoteNotes,
                mobilizationFee: updated.mobilizationFeeNgn
            });
        }

        renderPendingWindow(updated.quoteCode);
    }

    async function declineQuote(quoteCode) {
        const q = getQuoteByCode(quoteCode);
        if (!q) return;

        if (window.HFHSupabase && window.HFHSupabase.isConfigured() && q.clientToken) {
            try {
                await window.HFHSupabase.declineServiceQuote(q.quoteCode, q.clientToken, 'Client declined quotation from pending window');
            } catch (_) {}
        }

        upsertLocalQuote({
            ...q,
            status: 'declined',
            declinedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }, true);

        renderPendingWindow(q.quoteCode);
    }

    function printQuotePdf(quoteCode) {
        const q = getQuoteByCode(quoteCode);
        if (!q || !window.DelawDocuments) return;
        const unit = Number(q.quotedPriceNgn) || 0;
        const mob = Number(q.mobilizationFeeNgn) || 0;
        const sub = unit * q.quantity;
        window.DelawDocuments.openPrintModal({
            type: 'quotation',
            docNumber: q.quoteCode,
            date: new Date(q.quotedAt || q.createdAt).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' }),
            customer: {
                name: q.customerName,
                email: q.customerEmail,
                phone: q.customerPhone,
                address: q.siteAddress || 'Sango Ota / Field Service',
                state: ''
            },
            serviceMode: q.serviceMode,
            equipmentSpecs: q.customerNotes || q.adminQuoteNotes,
            paymentMethod: 'Official Quotation',
            paymentStatus: q.status.replace(/_/g, ' ').toUpperCase(),
            items: [{
                name: q.serviceName,
                category: `${q.category} · ${q.specLabel}`,
                qty: q.quantity,
                unitPrice: unit
            }],
            subtotal: sub,
            dispatchFee: mob,
            discount: 0,
            total: sub + mob
        });
    }

    function openPendingWindow(quoteCode) {
        ensureModals();
        activeQuoteCode = quoteCode;
        windowMinimized = false;
        const m = document.getElementById('dlq-pending-modal');
        m.classList.add('open');
        document.body.style.overflow = 'hidden';
        renderPendingWindow(quoteCode);
        startLivePolling();
    }

    function minimizePendingWindow() {
        windowMinimized = true;
        const m = document.getElementById('dlq-pending-modal');
        if (m) m.classList.remove('open');
        document.body.style.overflow = '';
        renderFloatingPill();
    }

    function renderPendingWindow(quoteCode) {
        const host = document.getElementById('dlq-pending-host');
        if (!host) return;
        const allQuotes = readQuotes().map(normalizeQuoteRecord).filter(Boolean);
        const q = getQuoteByCode(quoteCode) || allQuotes[0];
        if (!q) {
            minimizePendingWindow();
            return;
        }
        activeQuoteCode = q.quoteCode;
        const waUrl = buildWhatsAppUrl(q);

        const isPending = q.status === 'pending_quote';
        const isQuoted = q.status === 'quoted';
        const isAccepted = q.status === 'accepted' || q.status === 'added_to_cart' || q.status === 'ordered';
        const isDeclined = q.status === 'declined' || q.status === 'cancelled' || q.status === 'expired';

        const unitPrice = Number(q.quotedPriceNgn) || 0;
        const mobFee = Number(q.mobilizationFeeNgn) || 0;
        const totalEstimate = (unitPrice * q.quantity) + mobFee;

        const badgeHtml = isQuoted
            ? `<span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">Quote Received — Ready to Accept</span>`
            : isAccepted
                ? `<span class="px-3 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider">Accepted &amp; Added to Cart</span>`
                : isDeclined
                    ? `<span class="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider">${esc(q.status)}</span>`
                    : `<span class="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black uppercase tracking-wider">Pending DE LAW Quote...</span>`;

        host.innerHTML = `
            <div class="bg-[#10243A] text-white px-6 py-4 flex items-center justify-between gap-4 rounded-t-[20px]">
                <div>
                    <div class="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#F28C28]">Pending Quotation Tracker &bull; ${esc(q.quoteCode)}</div>
                    <h3 class="text-base font-extrabold text-white mt-0.5">DE LAW Live Price Quotation Window</h3>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" id="dlq-pend-refresh" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-extrabold text-white" title="Check for Admin Quotation"><i class="fas fa-sync-alt mr-1"></i>Refresh</button>
                    <button type="button" id="dlq-pend-min" class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center" title="Minimize Window">&minus;</button>
                </div>
            </div>
            <div class="p-6 space-y-4 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    ${badgeHtml}
                    <span class="text-[11px] font-semibold text-slate-500">Client: <strong class="text-slate-800">${esc(q.customerName)}</strong> (${esc(q.customerPhone)})</span>
                </div>

                <div class="flex items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <img src="${esc(q.img)}" alt="${esc(q.serviceName)}" class="w-16 h-14 rounded-lg object-cover border border-slate-200 shrink-0">
                    <div class="min-w-0 flex-1">
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-[#F28C28]">${esc(q.category)}</div>
                        <div class="text-sm font-extrabold text-[#10243A] truncate">${esc(q.serviceName)}</div>
                        <div class="text-[11px] text-slate-600 mt-0.5">Spec: <strong>${esc(q.specLabel)}</strong> &bull; Mode: <strong>${esc(q.serviceMode)}</strong> &bull; Qty: <strong>${q.quantity}</strong></div>
                    </div>
                </div>

                ${isPending ? `
                    <div class="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                        <div class="flex items-start gap-3">
                            <span class="w-8 h-8 rounded-full bg-[#F28C28] text-white flex items-center justify-center shrink-0"><i class="fas fa-hourglass-half"></i></span>
                            <div>
                                <div class="font-extrabold text-amber-950 text-sm">Awaiting DE LAW Engineer's Quotation</div>
                                <p class="text-amber-900 mt-1 leading-relaxed">
                                    Send or confirm your details on WhatsApp (<strong>08167404788</strong>). Keep this window open or minimized—as soon as DE LAW enters your quotation in Admin Control, the official price and <strong>Accept &amp; Add to Cart</strong> button will appear automatically.
                                </p>
                            </div>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl bg-[#1E7E48] hover:bg-[#166539] text-white font-extrabold text-center inline-flex items-center justify-center gap-2">
                                <i class="fab fa-whatsapp text-sm"></i> Open WhatsApp Chat (08167404788)
                            </a>
                            <button type="button" id="dlq-pend-decline" class="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-600 font-bold hover:bg-white">Cancel Request</button>
                        </div>
                    </div>
                ` : ''}

                ${isQuoted ? `
                    <div class="rounded-2xl bg-emerald-50 border-2 border-emerald-400 p-5 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <div class="text-[10px] font-black uppercase tracking-widest text-emerald-700">Official Price Quotation From DE LAW</div>
                                <div class="text-2xl font-black text-[#10243A] tabular-nums mt-0.5">${fmtMoney(totalEstimate)}</div>
                                <div class="text-[11px] text-slate-600 mt-0.5">
                                    Service Rate: <strong>${fmtMoney(unitPrice)}</strong> &times; ${q.quantity}
                                    ${mobFee > 0 ? ` + Site Mobilisation: <strong>${fmtMoney(mobFee)}</strong>` : ''}
                                </div>
                            </div>
                            ${q.expiresAt ? `<span class="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-[10px] font-bold text-emerald-800">Valid until ${esc(new Date(q.expiresAt).toLocaleDateString('en-NG'))}</span>` : ''}
                        </div>
                        ${q.adminQuoteNotes ? `
                            <div class="rounded-xl bg-white/90 border border-emerald-200 p-3 text-slate-700 leading-relaxed">
                                <span class="font-extrabold text-[#10243A] block text-[10px] uppercase mb-1">DE LAW Engineer Breakdown</span>
                                ${esc(q.adminQuoteNotes)}
                            </div>
                        ` : ''}
                        <div class="flex flex-wrap gap-2 pt-1">
                            <button type="button" id="dlq-pend-accept" class="flex-1 min-w-[210px] py-3 px-4 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-[#10243A] font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-md">
                                <i class="fas fa-check-circle"></i> Accept Quote &amp; Add to Cart
                            </button>
                            <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="px-4 py-3 rounded-xl bg-[#1E7E48] hover:bg-[#166539] text-white font-bold inline-flex items-center gap-1.5">
                                <i class="fab fa-whatsapp"></i> Discuss
                            </a>
                            <button type="button" id="dlq-pend-pdf" class="px-4 py-3 rounded-xl bg-white border border-slate-300 text-[#10243A] font-bold hover:bg-slate-50">
                                <i class="fas fa-print mr-1"></i> Quote PDF
                            </button>
                            <button type="button" id="dlq-pend-decline" class="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold hover:bg-rose-100">Decline</button>
                        </div>
                    </div>
                ` : ''}

                ${isAccepted ? `
                    <div class="rounded-2xl bg-emerald-50 border border-emerald-300 p-5 space-y-3">
                        <div class="flex items-center gap-3">
                            <span class="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0"><i class="fas fa-check"></i></span>
                            <div>
                                <div class="font-extrabold text-emerald-950 text-sm">Quotation Accepted &amp; Added to Service Cart!</div>
                                <div class="text-slate-700 mt-0.5">Locked Price: <strong class="text-[#10243A]">${fmtMoney(totalEstimate)}</strong> (Ref: ${esc(q.quoteCode)})</div>
                            </div>
                        </div>
                        <div class="flex flex-wrap gap-2 pt-1">
                            <a href="cart.html" class="flex-1 py-3 px-4 rounded-xl bg-[#10243A] hover:bg-[#F28C28] text-white font-extrabold text-center uppercase tracking-wider">Open Quote Cart</a>
                            <a href="checkout.html" class="flex-1 py-3 px-4 rounded-xl bg-[#F28C28] hover:bg-[#d97719] text-[#10243A] font-black text-center uppercase tracking-wider">Proceed to Booking</a>
                            <button type="button" id="dlq-pend-pdf" class="px-4 py-3 rounded-xl bg-white border border-slate-300 text-[#10243A] font-bold hover:bg-slate-50"><i class="fas fa-print mr-1"></i> PDF</button>
                        </div>
                    </div>
                ` : ''}

                ${isDeclined ? `
                    <div class="rounded-2xl bg-slate-100 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <span class="text-slate-600 font-semibold">This quotation request was marked <strong>${esc(q.status)}</strong>. You can open WhatsApp or submit a fresh request anytime.</span>
                        <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-[#1E7E48] text-white font-bold inline-flex items-center gap-1.5"><i class="fab fa-whatsapp"></i> WhatsApp DE LAW</a>
                    </div>
                ` : ''}

                ${allQuotes.length > 1 ? `
                    <div class="pt-2 border-t border-slate-100">
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Your Recent Quote Requests (${allQuotes.length})</div>
                        <div class="flex flex-wrap gap-1.5">
                            ${allQuotes.slice(0, 6).map(item => `
                                <button type="button" data-dlq-switch="${esc(item.quoteCode)}" class="px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${item.quoteCode === q.quoteCode ? 'bg-[#10243A] text-white border-[#10243A]' : 'bg-white text-slate-700 border-slate-200 hover:border-[#F28C28]'}">
                                    ${esc(item.quoteCode)} &bull; ${item.status === 'quoted' ? 'Quote Ready!' : esc(item.status.replace(/_/g, ' '))}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        document.getElementById('dlq-pend-min')?.addEventListener('click', minimizePendingWindow);
        document.getElementById('dlq-pend-refresh')?.addEventListener('click', async () => {
            await refreshSingleQuote(q.quoteCode);
            renderPendingWindow(q.quoteCode);
        });
        document.getElementById('dlq-pend-accept')?.addEventListener('click', () => acceptAndAddToCart(q.quoteCode));
        document.getElementById('dlq-pend-decline')?.addEventListener('click', () => declineQuote(q.quoteCode));
        document.getElementById('dlq-pend-pdf')?.addEventListener('click', () => printQuotePdf(q.quoteCode));
        host.querySelectorAll('[data-dlq-switch]').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetCode = btn.getAttribute('data-dlq-switch');
                activeQuoteCode = targetCode;
                renderPendingWindow(targetCode);
            });
        });
    }

    function renderFloatingPill() {
        const pill = document.getElementById('dlq-floating-pill');
        const label = document.getElementById('dlq-pill-label');
        if (!pill || !label) return;
        const quotes = readQuotes().map(normalizeQuoteRecord).filter(Boolean);
        const ready = quotes.filter(q => q.status === 'quoted');
        const pending = quotes.filter(q => q.status === 'pending_quote');

        if (!ready.length && !pending.length) {
            pill.classList.remove('visible', 'ready');
            return;
        }
        pill.classList.add('visible');
        if (ready.length) {
            pill.classList.add('ready');
            label.textContent = `Quote Ready (${ready.length}) — Accept & Add to Cart`;
        } else {
            pill.classList.remove('ready');
            label.textContent = `Pending DE LAW Quote (${pending.length})`;
        }
    }

    async function pollActiveQuotes() {
        const quotes = readQuotes().map(normalizeQuoteRecord).filter(Boolean);
        const watchList = quotes.filter(q => q.status === 'pending_quote' || q.status === 'quoted');
        if (!watchList.length) return;
        let changed = false;
        for (const q of watchList) {
            const before = q.status + ':' + (q.quotedPriceNgn ?? '');
            const afterObj = await refreshSingleQuote(q.quoteCode);
            if (afterObj) {
                const after = afterObj.status + ':' + (afterObj.quotedPriceNgn ?? '');
                if (after !== before) {
                    changed = true;
                    if (afterObj.status === 'quoted' && windowMinimized) {
                        openPendingWindow(afterObj.quoteCode);
                    }
                }
            }
        }
        if (changed && !windowMinimized && activeQuoteCode) {
            renderPendingWindow(activeQuoteCode);
        }
        renderFloatingPill();
    }

    function startLivePolling() {
        if (!pollTimer) {
            pollTimer = setInterval(() => {
                pollActiveQuotes().catch(() => {});
            }, 6000);
        }
        if (!rtSub && window.HFHSupabase && window.HFHSupabase.isConfigured() && typeof window.HFHSupabase.subscribeQuoteChanges === 'function') {
            rtSub = 'connecting';
            window.HFHSupabase.subscribeQuoteChanges(() => {
                pollActiveQuotes().catch(() => {});
            }).then(sub => { rtSub = sub; }).catch(() => { rtSub = null; });
        }
    }

    function handleCrossTabSync() {
        const m = document.getElementById('dlq-pending-modal');
        const quotes = readQuotes().map(normalizeQuoteRecord).filter(Boolean);
        const ready = quotes.find(q => q.status === 'quoted');
        if (ready && (!m || !m.classList.contains('open'))) {
            // Notify visibly via pill or auto-pop when user is actively browsing
            renderFloatingPill();
        }
        if (m && m.classList.contains('open') && activeQuoteCode) {
            renderPendingWindow(activeQuoteCode);
        }
        renderFloatingPill();
    }

    if (bc) {
        bc.onmessage = () => handleCrossTabSync();
    }
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) handleCrossTabSync();
    });

    document.addEventListener('DOMContentLoaded', () => {
        ensureModals();
        renderFloatingPill();
        const quotes = readQuotes().map(normalizeQuoteRecord).filter(Boolean);
        if (quotes.some(q => q.status === 'pending_quote' || q.status === 'quoted')) {
            startLivePolling();
            pollActiveQuotes().catch(() => {});
        }

        // Global delegated handler for [data-request-quote] buttons
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-request-quote], .request-quote-btn');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            openQuoteModal({
                id: btn.dataset.id || btn.dataset.productId || '',
                name: btn.dataset.name || '',
                category: btn.dataset.category || '',
                img: btn.dataset.img || '',
                size: btn.dataset.size || btn.dataset.spec || '',
                color: btn.dataset.color || btn.dataset.mode || '',
                quantity: parseInt(btn.dataset.qty || '1', 10) || 1
            });
        });
    });

    window.DelawQuoteEngine = {
        STORAGE_KEY,
        openQuoteModal,
        closeQuoteModal,
        openPendingWindow,
        minimizePendingWindow,
        readQuotes,
        saveQuotes,
        upsertLocalQuote,
        normalizeQuoteRecord,
        getQuoteByCode,
        refreshSingleQuote,
        acceptAndAddToCart,
        declineQuote,
        buildWhatsAppUrl
    };

    window.requestServiceQuote = openQuoteModal;
})(window, document);
