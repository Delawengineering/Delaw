/**
 * DE LAW Electrical & Rewinding Engineering Services — Field Dispatch & Workshop Drop-Off Engine
 * Shared by checkout.html (client booking) and admin/express-dispatch.html (dispatch zone management).
 * Persists to localStorage for instant effect and optionally syncs with Supabase.
 */
(function (window) {
    'use strict';

    const STORAGE_KEY = 'hfh_express_dispatch_config';
    const SUPABASE_TABLE = 'express_dispatch_config';

    const DEFAULT_CONFIG = {
        defaultFee: 3500,
        freeOverAmount: 0,
        podFreeDelivery: false,
        dispatchEnabled: true,
        pickupEnabled: true,
        defaultFulfillment: 'dispatch',
        pickupAddress: 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State (Call/WhatsApp 08167404788)',
        pickupHours: 'Mon – Sat, 8:00 AM – 6:30 PM',
        pickupHoldDays: 3,
        latePickupSurcharge: 0,
        allowPickupWhenInDebt: false,
        blockCheckoutWhenInDebt: false,
        debtBankName: 'OPay / Bank Transfer',
        debtAccountNumber: '08167404788',
        debtAccountName: 'DE LAW Electrical & Rewinding Engineering Services',
        pickupPolicyNote: 'Zero mobilization fee for Workshop Drop-Off at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A. If equipment collection is delayed beyond the hold window and DE LAW dispatches a technician/van, the field dispatch fee applies.',
        updatedAt: new Date().toISOString(),
        zones: [
            {
                id: 'zone-sango-ota',
                name: 'Sango Ota & Ogun Industrial Corridor',
                distanceRange: '0 – 20 km',
                minKm: 0,
                maxKm: 20,
                fee: 2500,
                eta: 'Same Day Dispatch',
                keywords: 'owode, owode ijako, ijako, kuburatu alawa, sango ota, ota, ijoko, agbara, atano, atanda, ogun',
                active: true
            },
            {
                id: 'zone-lagos-mainland',
                name: 'Lagos Mainland (Ikeja, Agege, Surulere, Alimosho)',
                distanceRange: '15 – 40 km',
                minKm: 15,
                maxKm: 40,
                fee: 3500,
                eta: 'Same Day / Next Day',
                keywords: 'ikeja, surulere, yaba, gbagada, festac, magodo, ogba, maryland, anthony, oshodi, agege, ikorodu, alimosho, lagos',
                active: true
            },
            {
                id: 'zone-lagos-island',
                name: 'Lagos Island, Lekki & Victoria Island',
                distanceRange: '30 – 55 km',
                minKm: 30,
                maxKm: 55,
                fee: 5000,
                eta: 'Same Day / Next Day',
                keywords: 'lekki, victoria island, vi, ikoyi, ajah, chevron, lagos island, banana island, oniru, sangotedo',
                active: true
            },
            {
                id: 'zone-southwest-ekiti',
                name: 'Ekiti State, Abeokuta & South-West',
                distanceRange: '40 – 300 km',
                minKm: 40,
                maxKm: 300,
                fee: 6500,
                eta: '1 – 3 Business Days',
                keywords: 'ekiti, ado-ekiti, ikere, oye, abeokuta, ibadan, oyo, osogbo, oshogbo, osun, akure, ondo, sagamu, ijebu',
                active: true
            },
            {
                id: 'zone-abuja-nationwide',
                name: 'Abuja (FCT), South-South, South-East & North',
                distanceRange: '300 – 1200 km',
                minKm: 300,
                maxKm: 1200,
                fee: 9500,
                eta: '2 – 4 Business Days',
                keywords: 'abuja, fct, port harcourt, rivers, benin, edo, warri, delta, enugu, owerri, imo, awka, anambra, uyo, calabar, kano, kaduna, ilorin, jos',
                active: true
            },
            {
                id: 'zone-international',
                name: 'Worldwide Remote Consultation & Equipment Dispatch',
                distanceRange: 'International',
                minKm: 1200,
                maxKm: 20000,
                fee: 45000,
                eta: 'Remote / Custom Schedule',
                keywords: 'uk, united kingdom, london, usa, united states, canada, europe, dubai, ghana, worldwide, international',
                active: true
            }
        ]
    };

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function normalizeConfig(raw) {
        const base = clone(DEFAULT_CONFIG);
        if (!raw || typeof raw !== 'object') return base;
        const zones = Array.isArray(raw.zones) && raw.zones.length
            ? raw.zones.map((z, idx) => ({
                id: String(z.id || `zone-${idx + 1}`),
                name: String(z.name || `Zone ${idx + 1}`).trim(),
                distanceRange: String(z.distanceRange || `${Number(z.minKm) || 0} – ${Number(z.maxKm) || 0} km`).trim(),
                minKm: Math.max(0, Number(z.minKm) || 0),
                maxKm: Math.max(0, Number(z.maxKm) || 0),
                fee: Math.max(0, Number(z.fee) || 0),
                eta: String(z.eta || '2 – 3 Business Days').trim(),
                keywords: String(z.keywords || '').trim(),
                active: z.active !== false
            }))
            : base.zones;

        return {
            defaultFee: Math.max(0, Number(raw.defaultFee ?? base.defaultFee) || 0),
            freeOverAmount: Math.max(0, Number(raw.freeOverAmount ?? base.freeOverAmount) || 0),
            podFreeDelivery: raw.podFreeDelivery !== undefined ? Boolean(raw.podFreeDelivery) : base.podFreeDelivery,
            dispatchEnabled: raw.dispatchEnabled !== undefined ? Boolean(raw.dispatchEnabled) : base.dispatchEnabled,
            pickupEnabled: raw.pickupEnabled !== undefined ? Boolean(raw.pickupEnabled) : base.pickupEnabled,
            defaultFulfillment: raw.defaultFulfillment === 'pickup' ? 'pickup' : 'dispatch',
            pickupAddress: String(raw.pickupAddress || base.pickupAddress).trim(),
            pickupHours: String(raw.pickupHours || base.pickupHours).trim(),
            pickupHoldDays: Math.max(1, Number(raw.pickupHoldDays ?? base.pickupHoldDays) || 3),
            latePickupSurcharge: Math.max(0, Number(raw.latePickupSurcharge ?? base.latePickupSurcharge) || 0),
            allowPickupWhenInDebt: raw.allowPickupWhenInDebt !== undefined ? Boolean(raw.allowPickupWhenInDebt) : base.allowPickupWhenInDebt,
            blockCheckoutWhenInDebt: raw.blockCheckoutWhenInDebt !== undefined ? Boolean(raw.blockCheckoutWhenInDebt) : base.blockCheckoutWhenInDebt,
            debtBankName: String(raw.debtBankName || base.debtBankName).trim(),
            debtAccountNumber: String(raw.debtAccountNumber || base.debtAccountNumber).trim(),
            debtAccountName: String(raw.debtAccountName || base.debtAccountName).trim(),
            pickupPolicyNote: String(raw.pickupPolicyNote || base.pickupPolicyNote).trim(),
            updatedAt: raw.updatedAt || new Date().toISOString(),
            zones
        };
    }

    function getConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return clone(DEFAULT_CONFIG);
            return normalizeConfig(JSON.parse(raw));
        } catch (_) {
            return clone(DEFAULT_CONFIG);
        }
    }

    function saveConfigLocal(config) {
        const normalized = normalizeConfig({ ...config, updatedAt: new Date().toISOString() });
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
            window.dispatchEvent(new CustomEvent('hfhExpressDispatchUpdated', { detail: normalized }));
        } catch (_) {}
        return normalized;
    }

    async function syncFromSupabase() {
        try {
            if (!window.HFHSupabase?.isConfigured?.()) return getConfig();
            const sb = await window.HFHSupabase.getClient();
            if (!sb) return getConfig();
            const { data, error } = await sb
                .from(SUPABASE_TABLE)
                .select('config, updated_at')
                .eq('id', 'default')
                .maybeSingle();
            if (error || !data || !data.config) return getConfig();
            const local = getConfig();
            const remoteTime = new Date(data.updated_at || data.config.updatedAt || 0).getTime();
            const localTime = new Date(local.updatedAt || 0).getTime();
            const hasLocalSaved = Boolean(localStorage.getItem(STORAGE_KEY));
            if (!hasLocalSaved || remoteTime >= localTime) {
                return saveConfigLocal({ ...data.config, updatedAt: data.updated_at || data.config.updatedAt });
            }
            return local;
        } catch (_) {
            return getConfig();
        }
    }

    async function saveConfig(config) {
        const saved = saveConfigLocal(config);
        let supabaseSynced = false;
        let supabaseError = null;
        try {
            if (window.HFHSupabase?.isConfigured?.()) {
                const sb = await window.HFHSupabase.getClient();
                if (sb) {
                    const { error } = await sb
                        .from(SUPABASE_TABLE)
                        .upsert({
                            id: 'default',
                            config: saved,
                            updated_at: saved.updatedAt
                        }, { onConflict: 'id' });
                    if (error) supabaseError = error.message;
                    else supabaseSynced = true;
                }
            }
        } catch (err) {
            supabaseError = err?.message || 'Supabase sync failed';
        }
        return { config: saved, supabaseSynced, supabaseError };
    }

    function getActiveZones(config = getConfig()) {
        return (config.zones || []).filter(z => z.active !== false);
    }

    function matchZoneByLocation(cityStateText, config = getConfig()) {
        const text = String(cityStateText || '').trim().toLowerCase();
        const active = getActiveZones(config);
        if (!text || !active.length) return null;

        // Prefer longer/more specific keyword matches (e.g. "lekki" over generic "lagos")
        let bestZone = null;
        let bestScore = 0;

        for (const zone of active) {
            const kws = String(zone.keywords || '')
                .split(',')
                .map(k => k.trim().toLowerCase())
                .filter(Boolean);
            for (const kw of kws) {
                const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
                if (regex.test(text) && kw.length > bestScore) {
                    bestScore = kw.length;
                    bestZone = zone;
                }
            }
        }
        return bestZone;
    }

    function calculateFee({ zoneId = '', cityState = '', subtotal = 0, paymentMethod = 'bank', fulfillmentType = 'dispatch', config = getConfig() } = {}) {
        const fulfillment = String(fulfillmentType || 'dispatch').toLowerCase() === 'pickup' ? 'pickup' : 'dispatch';
        if (fulfillment === 'pickup') {
            return {
                fee: 0,
                baseFee: 0,
                zone: null,
                matchedBy: 'pickup',
                isFree: true,
                freeReason: 'pickup',
                fulfillmentType: 'pickup'
            };
        }

        const active = getActiveZones(config);
        const method = String(paymentMethod || 'bank').toLowerCase();

        let zone = zoneId ? active.find(z => z.id === zoneId) : null;
        let matchedBy = zone ? 'manual' : 'default';

        if (!zone && cityState) {
            zone = matchZoneByLocation(cityState, config);
            if (zone) matchedBy = 'location';
        }

        const baseFee = zone ? Number(zone.fee) || 0 : (Number(config.defaultFee) || 0);
        const freeThreshold = Number(config.freeOverAmount) || 0;
        const qualifiesFreeThreshold = freeThreshold > 0 && Number(subtotal) >= freeThreshold;
        const isPodFree = method === 'pod' && config.podFreeDelivery === true;

        const fee = (isPodFree || qualifiesFreeThreshold) ? 0 : baseFee;

        return {
            fee,
            baseFee,
            zone,
            matchedBy,
            isFree: fee === 0,
            freeReason: isPodFree ? 'pod' : (qualifiesFreeThreshold ? 'threshold' : null),
            fulfillmentType: 'dispatch'
        };
    }

    window.HFHExpressDispatch = {
        STORAGE_KEY,
        DEFAULT_CONFIG: clone(DEFAULT_CONFIG),
        getConfig,
        saveConfig,
        saveConfigLocal,
        syncFromSupabase,
        getActiveZones,
        matchZoneByLocation,
        calculateFee
    };
})(window);
