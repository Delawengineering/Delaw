/**
 * DE LAW Electrical & Rewinding Engineering Services — Client Balance & Field Dispatch Engine
 * Tracks outstanding inspection/dispatch balances when a client selects Workshop Drop-Off
 * and requests engineering pickup/delivery.
 * Persists to localStorage (hfh_customer_debts_v1) with cross-tab & Supabase sync.
 */
(function (window) {
    'use strict';

    const STORAGE_KEY = 'hfh_customer_debts_v1';
    const CHANNEL_NAME = 'hfh_debt_account_sync';
    const SUPABASE_TABLE = 'customer_debts';
    const VALID_STATUSES = ['unpaid', 'pending_verification', 'paid', 'waived'];

    const channel = typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(CHANNEL_NAME)
        : null;

    function normEmail(v) {
        return String(v || '').trim().toLowerCase();
    }

    function normPhone(v) {
        const digits = String(v || '').replace(/\D+/g, '');
        return digits.length > 10 ? digits.slice(-10) : digits;
    }

    function normOrderId(v) {
        return String(v || '').trim().replace(/^#/, '').toUpperCase();
    }

    function normalizeDebt(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const status = VALID_STATUSES.includes(raw.status) ? raw.status : 'unpaid';
        return {
            id: String(raw.id || ('DEBT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6))).trim(),
            orderId: normOrderId(raw.orderId || raw.order_id || ''),
            customerName: String(raw.customerName || raw.customer_name || 'Customer').trim(),
            customerEmail: normEmail(raw.customerEmail || raw.customer_email || ''),
            customerPhone: String(raw.customerPhone || raw.customer_phone || '').trim(),
            cityState: String(raw.cityState || raw.city_state || '').trim(),
            dispatchZoneId: String(raw.dispatchZoneId || raw.dispatch_zone_id || '').trim(),
            dispatchZoneName: String(raw.dispatchZoneName || raw.dispatch_zone_name || 'Field Dispatch').trim(),
            amount: Math.max(0, Number(raw.amount ?? raw.amount_ngn ?? 0) || 0),
            reason: String(raw.reason || 'Workshop drop-off converted to DE LAW Field Dispatch').trim(),
            status,
            paymentMethod: String(raw.paymentMethod || raw.payment_method || '').trim(),
            paymentReference: String(raw.paymentReference || raw.payment_reference || '').trim(),
            notes: String(raw.notes || '').trim(),
            createdAt: raw.createdAt || raw.created_at || new Date().toISOString(),
            updatedAt: raw.updatedAt || raw.updated_at || new Date().toISOString(),
            paidAt: raw.paidAt || raw.paid_at || null
        };
    }

    function getAll() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            if (!Array.isArray(raw)) return [];
            return raw.map(normalizeDebt).filter(Boolean);
        } catch (_) {
            return [];
        }
    }

    function saveAllLocal(list) {
        const normalized = (Array.isArray(list) ? list : []).map(normalizeDebt).filter(Boolean);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
            window.dispatchEvent(new CustomEvent('hfhDebtAccountUpdated', { detail: normalized }));
            if (channel) channel.postMessage({ type: 'updated', at: Date.now() });
        } catch (_) {}
        return normalized;
    }

    async function upsertSupabaseRow(debt) {
        try {
            if (!window.HFHSupabase?.isConfigured?.()) return false;
            const sb = await window.HFHSupabase.getClient();
            if (!sb) return false;
            const payload = {
                id: debt.id,
                order_id: debt.orderId || null,
                customer_name: debt.customerName,
                customer_email: debt.customerEmail,
                customer_phone: debt.customerPhone,
                city_state: debt.cityState,
                dispatch_zone_id: debt.dispatchZoneId,
                dispatch_zone_name: debt.dispatchZoneName,
                amount_ngn: debt.amount,
                reason: debt.reason,
                status: debt.status,
                payment_method: debt.paymentMethod,
                payment_reference: debt.paymentReference,
                notes: debt.notes,
                created_at: debt.createdAt,
                updated_at: debt.updatedAt,
                paid_at: debt.paidAt
            };
            const { error } = await sb.from(SUPABASE_TABLE).upsert(payload, { onConflict: 'id' });
            return !error;
        } catch (_) {
            return false;
        }
    }

    async function syncFromSupabase() {
        try {
            if (!window.HFHSupabase?.isConfigured?.()) return getAll();
            const sb = await window.HFHSupabase.getClient();
            if (!sb) return getAll();
            const { data, error } = await sb.from(SUPABASE_TABLE).select('*').order('created_at', { ascending: false });
            if (error || !Array.isArray(data)) return getAll();

            const local = getAll();
            const mergedMap = new Map();
            local.forEach(d => mergedMap.set(d.id, d));
            data.forEach(row => {
                const remote = normalizeDebt(row);
                if (!remote) return;
                const existing = mergedMap.get(remote.id);
                if (!existing || new Date(remote.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
                    mergedMap.set(remote.id, remote);
                }
            });
            return saveAllLocal(Array.from(mergedMap.values()));
        } catch (_) {
            return getAll();
        }
    }

    function matchesCustomer(debt, { email = '', phone = '', orderId = '' } = {}) {
        const qEmail = normEmail(email);
        const qPhone = normPhone(phone);
        const qOrder = normOrderId(orderId);
        if (!qEmail && !qPhone && !qOrder) return false;

        if (qOrder && debt.orderId && debt.orderId === qOrder) return true;
        if (qEmail && debt.customerEmail && debt.customerEmail === qEmail) return true;
        if (qPhone && qPhone.length >= 7 && normPhone(debt.customerPhone) === qPhone) return true;
        return false;
    }

    function getDebtsForCustomer(query) {
        return getAll().filter(d => matchesCustomer(d, query));
    }

    function isOutstandingStatus(status) {
        return status === 'unpaid' || status === 'pending_verification';
    }

    function getOutstandingDebts(query) {
        return getDebtsForCustomer(query).filter(d => isOutstandingStatus(d.status));
    }

    function getTotalOutstanding(query) {
        return getOutstandingDebts(query).reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    }

    async function addDebt(input) {
        const now = new Date().toISOString();
        const debt = normalizeDebt({
            ...input,
            id: input?.id || ('DEBT-' + Date.now().toString().slice(-6) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase()),
            status: input?.status || 'unpaid',
            createdAt: now,
            updatedAt: now
        });
        if (!debt) return null;

        const list = getAll();
        list.unshift(debt);
        saveAllLocal(list);
        await upsertSupabaseRow(debt);
        return debt;
    }

    async function updateDebt(id, patch) {
        const list = getAll();
        const idx = list.findIndex(d => d.id === id);
        if (idx < 0) return null;
        const updated = normalizeDebt({
            ...list[idx],
            ...patch,
            updatedAt: new Date().toISOString()
        });
        list[idx] = updated;
        saveAllLocal(list);
        await upsertSupabaseRow(updated);
        return updated;
    }

    async function submitPayment(id, { paymentMethod = 'BANK', paymentReference = '', notes = '' } = {}) {
        const list = getAll();
        const existing = list.find(d => d.id === id);
        if (!existing) return null;
        return updateDebt(id, {
            status: 'pending_verification',
            paymentMethod: String(paymentMethod || 'BANK').toUpperCase(),
            paymentReference: String(paymentReference || '').trim(),
            notes: notes ? `${existing.notes ? existing.notes + ' | ' : ''}${notes}` : existing.notes
        });
    }

    async function markPaid(id, { paymentMethod = '', paymentReference = '', notes = '' } = {}) {
        const list = getAll();
        const existing = list.find(d => d.id === id);
        if (!existing) return null;
        return updateDebt(id, {
            status: 'paid',
            paymentMethod: paymentMethod || existing.paymentMethod || 'ADMIN_VERIFIED',
            paymentReference: paymentReference || existing.paymentReference || 'Verified by Admin',
            notes: notes || existing.notes,
            paidAt: new Date().toISOString()
        });
    }

    async function waiveDebt(id, reasonNote = 'Waived by Admin') {
        const list = getAll();
        const existing = list.find(d => d.id === id);
        if (!existing) return null;
        return updateDebt(id, {
            status: 'waived',
            notes: existing.notes ? `${existing.notes} | ${reasonNote}` : reasonNote,
            paidAt: new Date().toISOString()
        });
    }

    async function deleteDebt(id) {
        const list = getAll().filter(d => d.id !== id);
        saveAllLocal(list);
        try {
            if (window.HFHSupabase?.isConfigured?.()) {
                const sb = await window.HFHSupabase.getClient();
                if (sb) await sb.from(SUPABASE_TABLE).delete().eq('id', id);
            }
        } catch (_) {}
        return list;
    }

    /**
     * Converts a Self-Pickup order (where user avoided delivery fee and failed to pick up)
     * into a DE LAW Dispatched order and creates an unpaid Debt Account entry.
     */
    async function convertPickupOrderToDispatch({ orderId, zoneId = '', customFee = null, cityState = '', reason = '' } = {}) {
        const cleanOrderId = normOrderId(orderId);
        if (!cleanOrderId) throw new Error('Order ID is required.');

        const orders = (() => {
            try { return JSON.parse(localStorage.getItem('kedi_orders') || '[]'); } catch (_) { return []; }
        })();
        const order = orders.find(o => normOrderId(o.orderId) === cleanOrderId);
        const trackedList = window.HorllarxOrders ? window.HorllarxOrders.getAll() : [];
        const tracked = trackedList.find(o => normOrderId(o.orderId) === cleanOrderId);

        const source = order || tracked;
        if (!source) throw new Error(`Order #${cleanOrderId} not found.`);

        const c = source.customerDetails || source.customer || {};
        const effectiveCity = String(cityState || c.cityState || source.cityState || '').trim();
        let fee = customFee !== null && customFee !== '' && !isNaN(Number(customFee)) ? Math.max(0, Number(customFee)) : null;
        let zoneName = 'Express Dispatch';
        let resolvedZoneId = zoneId || '';

        if (window.HFHExpressDispatch) {
            const cfg = window.HFHExpressDispatch.getConfig();
            const quote = window.HFHExpressDispatch.calculateFee({
                zoneId: resolvedZoneId,
                cityState: effectiveCity,
                subtotal: Number(source.subtotal) || 0,
                paymentMethod: 'bank',
                fulfillmentType: 'dispatch'
            });
            if (fee === null) fee = quote.fee + (Number(cfg.latePickupSurcharge) || 0);
            if (quote.zone) {
                zoneName = quote.zone.name;
                resolvedZoneId = quote.zone.id;
            }
        }
        if (fee === null) fee = 3500;

        const debt = await addDebt({
            orderId: cleanOrderId,
            customerName: `${c.firstName || ''} ${c.lastName || ''}`.trim() || source.customerName || 'Client',
            customerEmail: c.email || source.email || '',
            customerPhone: c.phone || source.phone || '',
            cityState: effectiveCity,
            dispatchZoneId: resolvedZoneId,
            dispatchZoneName: zoneName,
            amount: fee,
            reason: reason || `Workshop unit dispatched — DE LAW arranged Field Dispatch (${zoneName})`,
            notes: `Job #${cleanOrderId} converted from Workshop Drop-Off to Field Dispatch`
        });

        // Annotate local kedi_orders
        if (order) {
            order.fulfillmentType = 'dispatch';
            order.convertedFromPickup = true;
            order.debtId = debt.id;
            order.debtFeeNgn = fee;
            order.dispatchZoneId = resolvedZoneId || null;
            order.dispatchZoneName = zoneName;
            localStorage.setItem('kedi_orders', JSON.stringify(orders));
        }

        // Annotate HorllarxOrders tracking if present
        if (window.HorllarxOrders && tracked) {
            try {
                window.HorllarxOrders.updateStatus(
                    tracked.orderId,
                    tracked.statusKey || 'shipped',
                    `Equipment dispatched via ${zoneName}. Field dispatch fee (₦${Math.round(fee).toLocaleString()}) billed to Client Balance (${debt.id}).`
                );
            } catch (_) {}
        }

        return debt;
    }

    if (channel) {
        channel.onmessage = () => {
            window.dispatchEvent(new CustomEvent('hfhDebtAccountUpdated', { detail: getAll() }));
        };
    }

    window.HFHDebtAccount = {
        STORAGE_KEY,
        getAll,
        syncFromSupabase,
        getDebtsForCustomer,
        getOutstandingDebts,
        getTotalOutstanding,
        addDebt,
        updateDebt,
        submitPayment,
        markPaid,
        waiveDebt,
        deleteDebt,
        convertPickupOrderToDispatch
    };
})(window);
