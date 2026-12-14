/**
 * DE LAW Electrical & Rewinding Engineering Services — Service Job Tracking & Notification Engine
 * ───────────────────────────────────────────────────────────────────────────
 * Unifies service bookings across checkout (kedi_orders / order_form_entries)
 * and the Admin Service Tracking System (hfh_orders_tracking_v1), supporting full CRUD,
 * real-time cross-tab sync, client job tracking, and multi-channel notifications.
 *
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */
(function (window, document) {
    'use strict';

    const TRACKING_KEY = 'hfh_orders_tracking_v1';
    const CHECKOUT_ORDERS_KEY = 'kedi_orders';
    const ADMIN_ENTRIES_KEY = 'order_form_entries';
    const CUSTOMER_NOTIFS_KEY = 'hfh_order_notifications_v1';
    const NOTIF_LOG_KEY = 'hfh_notification_log_v1';
    const SAMPLES_DISMISSED_KEY = 'hfh_order_samples_dismissed';
    const CHANNEL_NAME = 'hfh_order_tracking_sync';

    const STATUS_PIPELINE = [
        {
            key: 'awaiting_confirmation',
            label: 'Awaiting Confirmation',
            step: 1,
            badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
            darkBadgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
            notifyType: 'info',
            icon: 'fa-clock',
            defaultSummary: 'Your service request has been received and is awaiting inspection or booking confirmation.'
        },
        {
            key: 'confirmed',
            label: 'Booking Confirmed',
            step: 2,
            badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
            darkBadgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
            notifyType: 'success',
            icon: 'fa-check-circle',
            defaultSummary: 'Your engineering job is confirmed and assigned to a DE LAW technician.'
        },
        {
            key: 'tailoring',
            label: 'Inspection & Repair / Rewinding',
            step: 3,
            badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
            darkBadgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
            notifyType: 'info',
            icon: 'fa-tools',
            defaultSummary: 'Our workshop engineers are actively carrying out diagnostics, coil rewinding, or installation.'
        },
        {
            key: 'quality_check',
            label: 'Load Tested & Ready',
            step: 4,
            badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
            darkBadgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
            notifyType: 'info',
            icon: 'fa-bolt',
            defaultSummary: 'Your equipment passed insulation resistance and load testing and is ready for pickup or return.'
        },
        {
            key: 'shipped',
            label: 'Dispatched / Field En Route',
            step: 5,
            badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
            darkBadgeClass: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
            notifyType: 'info',
            icon: 'fa-truck',
            defaultSummary: 'Our engineering dispatch van or field technician is on the way to your location.'
        },
        {
            key: 'out_for_delivery',
            label: 'Technician Arriving / Delivery',
            step: 6,
            badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
            darkBadgeClass: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
            notifyType: 'promo',
            icon: 'fa-shipping-fast',
            defaultSummary: 'Our technician or logistics unit is arriving at your site address.'
        },
        {
            key: 'delivered',
            label: 'Completed & Commissioned',
            step: 7,
            badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
            darkBadgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
            notifyType: 'success',
            icon: 'fa-check-double',
            defaultSummary: 'Your DE LAW engineering job has been completed, tested, and handed over. Thank you for choosing DE LAW!'
        },
        {
            key: 'cancelled',
            label: 'Cancelled',
            step: 0,
            terminal: true,
            badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
            darkBadgeClass: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
            notifyType: 'alert',
            icon: 'fa-times-circle',
            defaultSummary: 'This service job has been cancelled. Contact 08167404788 for assistance.'
        },
        {
            key: 'refunded',
            label: 'Refunded',
            step: 0,
            terminal: true,
            badgeClass: 'bg-stone-200 text-stone-800 border-stone-300',
            darkBadgeClass: 'bg-stone-500/20 text-stone-300 border-stone-400/30',
            notifyType: 'warning',
            icon: 'fa-undo-alt',
            defaultSummary: 'A refund has been processed for this service booking.'
        }
    ];

    const QUICK_NOTES = [
        'Payment/deposit verified — assigned to engineering workshop queue.',
        'Stator stripped, cleaned, and rewound with Class F enameled copper wire.',
        'Insulation megger & load test passed. Ready for Sango Ota pickup or dispatch.',
        'Field engineer dispatched to site with replacement parts and test gear.',
        'Technician is 15–30 minutes away. Please keep 08167404788 / client line open.',
        'Job completed, commissioned, and signed off by client.',
        'Service request cancelled per client request.'
    ];

    function buildSampleOrders() {
        const now = Date.now();
        const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();
        return [
            {
                orderId: 'DELAW-DEMO101',
                source: 'sample',
                isDemo: true,
                createdAt: iso(420),
                updatedAt: iso(45),
                customerDetails: {
                    firstName: 'Tunde',
                    lastName: 'Adeyemi',
                    email: 'tunde.demo@example.com',
                    phone: '08167404788',
                    address: 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A',
                    cityState: 'Sango Ota, Ogun State',
                    fitNotes: '10HP 3-Phase Induction Motor — Class F coil rewind & bearing replacement'
                },
                items: [
                    { id: 'delaw-rew-01', name: '3-Phase Industrial Electric Motor Rewinding (5HP–20HP)', size: '10HP / 415V', color: 'Class F Copper', price: 85000, qty: 1, img: 'public/assets/aistudio/inverter__4__1f0b6220.jpg' }
                ],
                subtotal: 85000,
                logistics: 3500,
                grandTotal: 88500,
                currency: 'NGN',
                paymentMethod: 'BANK',
                paymentReference: 'OPAY-SAMPLE-8812',
                statusKey: 'shipped',
                status: 'Dispatched / Field En Route',
                latestNote: 'Load test passed; dispatched via Sango Ota service van (Sample Demo Job).',
                courier: 'DE LAW Workshop Dispatch',
                trackingCode: 'DELAW-OTA-4092',
                estimatedDelivery: 'Today, 4:00 PM - 6:00 PM',
                notificationCount: 2,
                lastNotifiedAt: iso(45),
                statusHistory: [
                    { id: 'h-101-1', statusKey: 'awaiting_confirmation', status: 'Awaiting Confirmation', note: 'Sample service job logged online.', timestamp: iso(420), updatedBy: 'System', notified: false, channels: [] },
                    { id: 'h-101-2', statusKey: 'confirmed', status: 'Booking Confirmed', note: 'Motor received at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A workshop.', timestamp: iso(300), updatedBy: 'Admin', notified: true, channels: ['in-app'] },
                    { id: 'h-101-3', statusKey: 'shipped', status: 'Dispatched / Field En Route', note: 'Load test passed; dispatched via Sango Ota service van (Sample Demo Job).', timestamp: iso(45), updatedBy: 'Admin', notified: true, channels: ['in-app', 'whatsapp'] }
                ]
            },
            {
                orderId: 'DELAW-DEMO102',
                source: 'sample',
                isDemo: true,
                createdAt: iso(180),
                updatedAt: iso(90),
                customerDetails: {
                    firstName: 'Amina',
                    lastName: 'Bello',
                    email: 'amina.demo@example.com',
                    phone: '08167404788',
                    address: '14 Allen Avenue, Ikeja',
                    cityState: 'Ikeja, Lagos State',
                    fitNotes: '5kVA Hybrid MPPT Solar Inverter & Lithium Battery Installation'
                },
                items: [
                    { id: 'delaw-sol-01', name: 'Hybrid MPPT Solar Inverter System Installation', size: '5kVA / 48V', color: 'Hybrid MPPT', price: 145000, qty: 1, img: 'public/assets/aistudio/inverter__1__9a0427b6.jpg' },
                    { id: 'delaw-sol-02', name: 'Monocrystalline Roof Solar Array Mounting', size: '4x 550W Panels', color: 'On-Site', price: 65000, qty: 1, img: 'public/assets/aistudio/solar1_45f263de.jpg' }
                ],
                subtotal: 210000,
                logistics: 0,
                grandTotal: 210000,
                currency: 'NGN',
                paymentMethod: 'BANK',
                paymentReference: null,
                statusKey: 'tailoring',
                status: 'Inspection & Repair / Rewinding',
                latestNote: 'DC SPD breaker and changeover panel mounted on site.',
                courier: 'DE LAW Field Engineers',
                trackingCode: '',
                estimatedDelivery: 'Within 24 hours',
                notificationCount: 1,
                lastNotifiedAt: iso(90),
                statusHistory: [
                    { id: 'h-102-1', statusKey: 'confirmed', status: 'Booking Confirmed', note: 'Site survey confirmed.', timestamp: iso(180), updatedBy: 'System', notified: false, channels: [] },
                    { id: 'h-102-2', statusKey: 'tailoring', status: 'Inspection & Repair / Rewinding', note: 'DC SPD breaker and changeover panel mounted on site.', timestamp: iso(90), updatedBy: 'Admin', notified: true, channels: ['in-app'] }
                ]
            },
            {
                orderId: 'DELAW-DEMO103',
                source: 'sample',
                isDemo: true,
                createdAt: iso(35),
                updatedAt: iso(35),
                customerDetails: {
                    firstName: 'Damilola',
                    lastName: 'Balogun',
                    email: 'damilola.demo@example.com',
                    phone: '08031234567',
                    address: '7 Ajilosun Street, Ado-Ekiti',
                    cityState: 'Ado-Ekiti, Ekiti State',
                    fitNotes: '1.5HP Surface Water Pump rewinding + Front-Load Washing Machine drain pump service'
                },
                items: [
                    { id: 'delaw-pmp-01', name: 'Water Pumping Machine Coil Rewinding & Seal Overhaul', size: '1.5HP Surface', color: 'Copper Winding', price: 32000, qty: 1, img: 'public/assets/aistudio/pumping_machhine__1__fba0dacf.jpg' },
                    { id: 'delaw-app-01', name: 'Washing Machine Diagnostic, Bearing & Pump Service', size: 'Front Load', color: 'On-Site', price: 25000, qty: 1, img: 'public/assets/aistudio/washing_machine_repair_be9c140c.webp' }
                ],
                subtotal: 57000,
                logistics: 5500,
                grandTotal: 62500,
                currency: 'NGN',
                paymentMethod: 'POD',
                paymentReference: null,
                statusKey: 'awaiting_confirmation',
                status: 'Awaiting Confirmation',
                latestNote: '',
                courier: '',
                trackingCode: '',
                estimatedDelivery: '',
                notificationCount: 0,
                lastNotifiedAt: null,
                statusHistory: [
                    { id: 'h-103-1', statusKey: 'awaiting_confirmation', status: 'Awaiting Confirmation', note: 'Awaiting workshop or field dispatch schedule.', timestamp: iso(35), updatedBy: 'System', notified: false, channels: [] }
                ]
            }
        ];
    }

    let bc = null;
    if ('BroadcastChannel' in window) {
        try {
            bc = new BroadcastChannel(CHANNEL_NAME);
        } catch (_) {}
    }

    function readJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return parsed ?? fallback;
        } catch (_) {
            return fallback;
        }
    }

    function writeJson(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }

    function formatMoney(amount) {
        const val = Number(amount) || 0;
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(val);
        }
        return '\u20A6' + Math.round(val).toLocaleString();
    }

    function resolveStatusMeta(statusInput) {
        const raw = String(statusInput || '').trim();
        const lower = raw.toLowerCase();

        const byKey = STATUS_PIPELINE.find(s => s.key === lower);
        if (byKey) return { ...byKey };

        const byLabel = STATUS_PIPELINE.find(s => s.label.toLowerCase() === lower);
        if (byLabel) return { ...byLabel };

        if (lower.includes('awaiting') || lower.includes('pending')) {
            return { ...STATUS_PIPELINE[0], label: raw || STATUS_PIPELINE[0].label };
        }
        if (lower.includes('confirm')) {
            return { ...STATUS_PIPELINE[1], label: raw || STATUS_PIPELINE[1].label };
        }
        if (lower.includes('tailor') || lower.includes('process') || lower.includes('sewing')) {
            return { ...STATUS_PIPELINE[2], label: raw || STATUS_PIPELINE[2].label };
        }
        if (lower.includes('quality') || lower.includes('pack') || lower.includes('ready')) {
            return { ...STATUS_PIPELINE[3], label: raw || STATUS_PIPELINE[3].label };
        }
        if (lower.includes('out for delivery') || lower.includes('rider')) {
            return { ...STATUS_PIPELINE[5], label: raw || STATUS_PIPELINE[5].label };
        }
        if (lower.includes('ship') || lower.includes('transit') || lower.includes('dispatch')) {
            return { ...STATUS_PIPELINE[4], label: raw || STATUS_PIPELINE[4].label };
        }
        if (lower.includes('deliver') || lower.includes('complet')) {
            return { ...STATUS_PIPELINE[6], label: raw || STATUS_PIPELINE[6].label };
        }
        if (lower.includes('cancel')) {
            return { ...STATUS_PIPELINE[7], label: raw || STATUS_PIPELINE[7].label };
        }
        if (lower.includes('refund')) {
            return { ...STATUS_PIPELINE[8], label: raw || STATUS_PIPELINE[8].label };
        }

        return { ...STATUS_PIPELINE[0], label: raw || 'Awaiting Confirmation' };
    }

    function normalizePhoneForWhatsApp(phone) {
        const digits = String(phone || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
        if (!digits) return '';
        if (digits.startsWith('0') && digits.length === 11) {
            return '234' + digits.slice(1);
        }
        if (digits.length >= 10) return digits;
        return '';
    }

    function normalizeOrder(raw, fallbackSource) {
        const orderId = String(raw?.orderId || raw?.id || ('DELAW-' + Date.now().toString().slice(-7))).trim();
        const cd = raw?.customerDetails || raw?.patientDetails || {};
        const fullNameParts = String(raw?.fullName || '').trim().split(/\s+/).filter(Boolean);
        const firstName = String(cd.firstName || fullNameParts[0] || 'Client').trim();
        const lastName = String(cd.lastName || fullNameParts.slice(1).join(' ') || '').trim();
        const email = String(cd.email || raw?.email || '').trim();
        const phone = String(cd.phone || raw?.phone || '').trim();
        const address = String(cd.address || raw?.street || '').trim();
        const cityState = String(cd.cityState || raw?.city || '').trim();
        const fitNotes = String(cd.fitNotes || raw?.notes || '').trim();

        const items = Array.isArray(raw?.items) ? raw.items.map(it => {
            const qty = Math.max(1, parseInt(it?.qty || it?.quantity, 10) || 1);
            const price = Math.max(0, Number(it?.price ?? it?.unitPrice) || 0);
            let size = it?.size || 'Standard Spec';
            let color = it?.color || 'Workshop / Site';
            if ((!it?.size || !it?.color) && it?.variantLabel) {
                const parts = String(it.variantLabel).split('/').map(s => s.trim());
                if (parts[0]) size = parts[0];
                if (parts[1]) color = parts[1];
            }
            return {
                id: String(it?.id || it?.name || 'item'),
                name: String(it?.name || 'Engineering Service').trim(),
                size: String(size),
                color: String(color),
                price,
                qty,
                img: String(it?.img || it?.image || 'public/assets/aistudio/inverter__4__1f0b6220.jpg').trim()
            };
        }) : [];

        const computedSubtotal = items.reduce((sum, i) => sum + (i.price * i.qty), 0);
        const subtotal = raw?.subtotal !== undefined ? Number(raw.subtotal) || 0 : computedSubtotal;
        const logistics = raw?.logistics !== undefined
            ? (Number(raw.logistics) || 0)
            : (raw?.deliveryFee !== undefined ? (Number(raw.deliveryFee) || 0) : 0);
        const grandTotal = raw?.grandTotal !== undefined
            ? (Number(raw.grandTotal) || 0)
            : (raw?.total !== undefined ? (Number(raw.total) || 0) : (subtotal + logistics));

        const statusMeta = resolveStatusMeta(raw?.statusKey || raw?.status);
        const createdAt = raw?.createdAt || raw?.date || raw?.submittedAt || new Date().toISOString();
        const updatedAt = raw?.updatedAt || createdAt;

        const history = Array.isArray(raw?.statusHistory) && raw.statusHistory.length
            ? raw.statusHistory.map((h, idx) => {
                const hm = resolveStatusMeta(h.statusKey || h.status);
                return {
                    id: h.id || `hist-${orderId}-${idx}`,
                    statusKey: hm.key,
                    status: h.status || hm.label,
                    note: String(h.note || '').trim(),
                    timestamp: h.timestamp || createdAt,
                    updatedBy: h.updatedBy || 'System',
                    notified: Boolean(h.notified),
                    channels: Array.isArray(h.channels) ? h.channels : []
                };
            })
            : [{
                id: `hist-${orderId}-0`,
                statusKey: statusMeta.key,
                status: raw?.status || statusMeta.label,
                note: fitNotes ? `Customer note: ${fitNotes}` : 'Order placed.',
                timestamp: createdAt,
                updatedBy: 'System',
                notified: false,
                channels: []
            }];

        return {
            orderId,
            source: raw?.source || fallbackSource || 'checkout',
            isDemo: Boolean(raw?.isDemo),
            createdAt,
            updatedAt,
            customerDetails: { firstName, lastName, email, phone, address, cityState, fitNotes },
            items,
            subtotal,
            logistics,
            grandTotal,
            currency: raw?.currency || 'NGN',
            paymentMethod: String(raw?.paymentMethod || 'BANK').toUpperCase(),
            paymentReference: raw?.paymentReference || null,
            statusKey: statusMeta.key,
            status: raw?.status || statusMeta.label,
            latestNote: String(raw?.latestNote || '').trim(),
            courier: String(raw?.courier || '').trim(),
            trackingCode: String(raw?.trackingCode || '').trim(),
            estimatedDelivery: String(raw?.estimatedDelivery || '').trim(),
            notificationCount: Number(raw?.notificationCount) || 0,
            lastNotifiedAt: raw?.lastNotifiedAt || null,
            statusHistory: history
        };
    }

    function syncBackToLegacyStores(orders) {
        // Sync back non-demo orders (and any demo orders only if already present) to kedi_orders & order_form_entries
        const existingKedi = readJson(CHECKOUT_ORDERS_KEY, []);
        const existingAdmin = readJson(ADMIN_ENTRIES_KEY, []);

        const kediMap = new Map();
        (Array.isArray(existingKedi) ? existingKedi : []).forEach(o => {
            if (o && o.orderId) kediMap.set(o.orderId, o);
        });

        const adminMap = new Map();
        (Array.isArray(existingAdmin) ? existingAdmin : []).forEach(e => {
            if (e && e.orderId) adminMap.set(e.orderId, e);
        });

        const activeIds = new Set(orders.map(o => o.orderId));

        // Remove deleted orders from legacy stores
        for (const id of Array.from(kediMap.keys())) {
            if (!activeIds.has(id)) kediMap.delete(id);
        }
        for (const id of Array.from(adminMap.keys())) {
            if (!activeIds.has(id)) adminMap.delete(id);
        }

        // Update or insert non-demo orders in kedi_orders & order_form_entries
        orders.forEach(o => {
            if (o.isDemo && !kediMap.has(o.orderId)) return;

            const kediRec = {
                orderId: o.orderId,
                customerDetails: { ...o.customerDetails },
                patientDetails: { ...o.customerDetails },
                items: o.items.map(i => ({ ...i })),
                subtotal: o.subtotal,
                logistics: o.logistics,
                grandTotal: o.grandTotal,
                currency: o.currency,
                paymentMethod: o.paymentMethod,
                paymentReference: o.paymentReference,
                status: o.status,
                statusKey: o.statusKey,
                latestNote: o.latestNote,
                courier: o.courier,
                trackingCode: o.trackingCode,
                estimatedDelivery: o.estimatedDelivery,
                date: o.createdAt,
                updatedAt: o.updatedAt
            };
            kediMap.set(o.orderId, kediRec);

            const prevAdmin = adminMap.get(o.orderId);
            adminMap.set(o.orderId, {
                id: prevAdmin?.id || Date.now(),
                orderId: o.orderId,
                fullName: `${o.customerDetails.firstName} ${o.customerDetails.lastName}`.trim(),
                email: o.customerDetails.email,
                phone: o.customerDetails.phone,
                items: o.items.map(i => ({
                    name: i.name,
                    variantLabel: `${i.size} / ${i.color}`,
                    unitPrice: i.price,
                    qty: i.qty
                })),
                subtotal: o.subtotal,
                deliveryFee: o.logistics,
                total: o.grandTotal,
                paymentMethod: o.paymentMethod,
                status: o.status,
                street: o.customerDetails.address,
                city: o.customerDetails.cityState,
                notes: o.latestNote || o.customerDetails.fitNotes || o.paymentReference || '',
                submittedAt: o.createdAt,
                updatedAt: o.updatedAt
            });
        });

        writeJson(CHECKOUT_ORDERS_KEY, Array.from(kediMap.values()));
        writeJson(ADMIN_ENTRIES_KEY, Array.from(adminMap.values()));
    }

    function broadcastSync(type, payload) {
        if (bc) {
            try { bc.postMessage({ type, payload, ts: Date.now() }); } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('hfhOrdersUpdated', { detail: { type, payload } }));
    }

    function loadOrders() {
        let tracked = readJson(TRACKING_KEY, null);
        const kediOrders = readJson(CHECKOUT_ORDERS_KEY, []);
        const adminEntries = readJson(ADMIN_ENTRIES_KEY, []);
        const samplesDismissed = localStorage.getItem(SAMPLES_DISMISSED_KEY) === '1';

        if (!Array.isArray(tracked)) {
            tracked = [];
        }

        const map = new Map();
        tracked.forEach(raw => {
            if (raw && raw.orderId) {
                map.set(raw.orderId, normalizeOrder(raw, raw.source || 'checkout'));
            }
        });

        let dirty = false;

        // Import any orders from kedi_orders not yet in tracked store
        if (Array.isArray(kediOrders)) {
            kediOrders.forEach(raw => {
                if (raw && raw.orderId && !map.has(raw.orderId)) {
                    map.set(raw.orderId, normalizeOrder(raw, 'checkout'));
                    dirty = true;
                }
            });
        }

        // Import any entries from order_form_entries not yet in tracked store
        if (Array.isArray(adminEntries)) {
            adminEntries.forEach(raw => {
                const oid = raw?.orderId;
                if (oid && !map.has(oid)) {
                    map.set(oid, normalizeOrder(raw, 'checkout'));
                    dirty = true;
                }
            });
        }

        // Seed sample orders only on first launch if no orders exist and samples were not explicitly dismissed
        if (map.size === 0 && !samplesDismissed) {
            buildSampleOrders().forEach(s => map.set(s.orderId, normalizeOrder(s, 'sample')));
            dirty = true;
        }

        const list = Array.from(map.values()).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        if (dirty || !localStorage.getItem(TRACKING_KEY)) {
            writeJson(TRACKING_KEY, list);
        }
        return list;
    }

    function saveOrders(list, syncLegacy = true) {
        const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        writeJson(TRACKING_KEY, sorted);
        if (syncLegacy) {
            syncBackToLegacyStores(sorted);
        }
        broadcastSync('ORDERS_SAVED', { count: sorted.length });
        return sorted;
    }

    function getOrderById(orderId) {
        const needle = String(orderId || '').trim().toLowerCase();
        if (!needle) return null;
        return loadOrders().find(o => o.orderId.toLowerCase() === needle) || null;
    }

    function findOrders(query) {
        const q = String(query || '').trim().toLowerCase();
        const all = loadOrders();
        if (!q) return all;
        return all.filter(o => {
            const c = o.customerDetails || {};
            const hay = [
                o.orderId,
                c.firstName,
                c.lastName,
                `${c.firstName} ${c.lastName}`,
                c.email,
                c.phone,
                c.cityState,
                o.status,
                o.trackingCode,
                o.courier,
                o.latestNote,
                (o.items || []).map(i => i.name).join(' ')
            ].join(' ').toLowerCase();
            return hay.includes(q);
        });
    }

    function upsertFromCheckout(orderData) {
        if (!orderData || !orderData.orderId) return null;
        const orders = loadOrders();
        const normalized = normalizeOrder(orderData, 'checkout');
        const idx = orders.findIndex(o => o.orderId === normalized.orderId);
        if (idx >= 0) {
            orders[idx] = { ...orders[idx], ...normalized };
        } else {
            orders.unshift(normalized);
        }
        saveOrders(orders, true);
        return normalized;
    }

    function createOrder(data) {
        const orders = loadOrders();
        const orderId = String(data?.orderId || ('DELAW-' + Date.now().toString().slice(-7))).trim();
        if (orders.some(o => o.orderId.toLowerCase() === orderId.toLowerCase())) {
            throw new Error(`Service Job #${orderId} already exists.`);
        }

        const statusMeta = resolveStatusMeta(data?.statusKey || data?.status || 'awaiting_confirmation');
        const now = new Date().toISOString();
        const note = String(data?.note || data?.latestNote || '').trim();

        const created = normalizeOrder({
            orderId,
            source: 'manual',
            isDemo: false,
            createdAt: now,
            updatedAt: now,
            customerDetails: {
                firstName: data?.firstName || data?.customerDetails?.firstName || 'Facility',
                lastName: data?.lastName || data?.customerDetails?.lastName || 'Client',
                email: data?.email || data?.customerDetails?.email || '',
                phone: data?.phone || data?.customerDetails?.phone || '',
                address: data?.address || data?.customerDetails?.address || '',
                cityState: data?.cityState || data?.customerDetails?.cityState || '',
                fitNotes: data?.fitNotes || data?.customerDetails?.fitNotes || ''
            },
            items: Array.isArray(data?.items) && data.items.length ? data.items : [
                { id: 'custom-service', name: 'Custom Engineering Service', size: 'Standard Spec', color: 'Workshop / Site', price: Number(data?.subtotal) || 0, qty: 1, img: 'public/assets/aistudio/inverter__4__1f0b6220.jpg' }
            ],
            logistics: Number(data?.logistics) || 0,
            currency: data?.currency || 'NGN',
            paymentMethod: data?.paymentMethod || 'BANK',
            paymentReference: data?.paymentReference || null,
            statusKey: statusMeta.key,
            status: statusMeta.label,
            latestNote: note,
            courier: data?.courier || '',
            trackingCode: data?.trackingCode || '',
            estimatedDelivery: data?.estimatedDelivery || '',
            statusHistory: [{
                id: 'hist-' + Date.now(),
                statusKey: statusMeta.key,
                status: statusMeta.label,
                note: note || 'Manual order created by admin.',
                timestamp: now,
                updatedBy: data?.updatedBy || 'Admin',
                notified: false,
                channels: []
            }]
        }, 'manual');

        orders.unshift(created);
        saveOrders(orders, true);

        if (data?.notify) {
            sendStatusNotification(created.orderId, {
                note,
                channels: data?.channels || ['in-app']
            });
        }
        return getOrderById(created.orderId);
    }

    function updateStatus(orderId, options = {}) {
        const orders = loadOrders();
        const idx = orders.findIndex(o => o.orderId === orderId);
        if (idx === -1) return null;

        const order = orders[idx];
        const statusMeta = resolveStatusMeta(options.statusKey || options.status || order.statusKey);
        const now = new Date().toISOString();
        const note = String(options.note ?? '').trim();
        const channels = Array.isArray(options.channels) ? options.channels : ['in-app'];
        const willNotify = Boolean(options.notify);

        order.statusKey = statusMeta.key;
        order.status = options.customLabel ? String(options.customLabel).trim() : statusMeta.label;
        if (note) {
            order.latestNote = note;
        } else if (options.clearNoteIfEmpty) {
            order.latestNote = '';
        }
        if (options.courier !== undefined) order.courier = String(options.courier || '').trim();
        if (options.trackingCode !== undefined) order.trackingCode = String(options.trackingCode || '').trim();
        if (options.estimatedDelivery !== undefined) order.estimatedDelivery = String(options.estimatedDelivery || '').trim();
        order.updatedAt = now;

        order.statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
        order.statusHistory.push({
            id: 'hist-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6),
            statusKey: order.statusKey,
            status: order.status,
            note,
            timestamp: now,
            updatedBy: options.updatedBy || 'Admin',
            notified: willNotify,
            channels: willNotify ? channels : []
        });

        orders[idx] = order;
        saveOrders(orders, true);

        let notifResult = null;
        if (willNotify) {
            notifResult = sendStatusNotification(order.orderId, {
                note,
                channels,
                customMessage: options.customMessage
            });
        }

        return { order: getOrderById(order.orderId), notification: notifResult };
    }

    function editOrder(orderId, updates = {}) {
        const orders = loadOrders();
        const idx = orders.findIndex(o => o.orderId === orderId);
        if (idx === -1) return null;

        const existing = orders[idx];
        const now = new Date().toISOString();

        const nextCustomer = {
            firstName: String(updates.firstName ?? existing.customerDetails.firstName ?? '').trim(),
            lastName: String(updates.lastName ?? existing.customerDetails.lastName ?? '').trim(),
            email: String(updates.email ?? existing.customerDetails.email ?? '').trim(),
            phone: String(updates.phone ?? existing.customerDetails.phone ?? '').trim(),
            address: String(updates.address ?? existing.customerDetails.address ?? '').trim(),
            cityState: String(updates.cityState ?? existing.customerDetails.cityState ?? '').trim(),
            fitNotes: String(updates.fitNotes ?? existing.customerDetails.fitNotes ?? '').trim()
        };

        const nextItems = Array.isArray(updates.items) && updates.items.length
            ? updates.items.map(it => ({
                id: String(it.id || it.name || 'item'),
                name: String(it.name || 'Engineering Service').trim(),
                size: String(it.size || 'Standard Spec').trim(),
                color: String(it.color || 'Workshop / Site').trim(),
                price: Math.max(0, Number(it.price) || 0),
                qty: Math.max(1, parseInt(it.qty, 10) || 1),
                img: String(it.img || 'public/assets/aistudio/inverter__4__1f0b6220.jpg').trim()
            }))
            : existing.items;

        const subtotal = nextItems.reduce((sum, i) => sum + (i.price * i.qty), 0);
        const logistics = updates.logistics !== undefined ? Math.max(0, Number(updates.logistics) || 0) : existing.logistics;
        const grandTotal = subtotal + logistics;

        const nextStatusMeta = resolveStatusMeta(updates.statusKey || updates.status || existing.statusKey);
        const nextStatusLabel = updates.status && !STATUS_PIPELINE.some(s => s.key === String(updates.status).toLowerCase())
            ? updates.status
            : nextStatusMeta.label;
        const statusChanged = nextStatusMeta.key !== existing.statusKey || (nextStatusLabel !== existing.status);
        const note = updates.note !== undefined ? String(updates.note).trim() : existing.latestNote;

        const nextOrder = {
            ...existing,
            customerDetails: nextCustomer,
            items: nextItems,
            subtotal,
            logistics,
            grandTotal,
            paymentMethod: String(updates.paymentMethod || existing.paymentMethod || 'BANK').toUpperCase(),
            paymentReference: updates.paymentReference !== undefined ? (String(updates.paymentReference).trim() || null) : existing.paymentReference,
            courier: updates.courier !== undefined ? String(updates.courier).trim() : existing.courier,
            trackingCode: updates.trackingCode !== undefined ? String(updates.trackingCode).trim() : existing.trackingCode,
            estimatedDelivery: updates.estimatedDelivery !== undefined ? String(updates.estimatedDelivery).trim() : existing.estimatedDelivery,
            statusKey: nextStatusMeta.key,
            status: nextStatusLabel,
            latestNote: note,
            updatedAt: now
        };

        const willNotify = Boolean(updates.notify);
        const channels = Array.isArray(updates.channels) ? updates.channels : ['in-app'];

        if (statusChanged || (updates.note !== undefined && note !== existing.latestNote)) {
            nextOrder.statusHistory = [...(existing.statusHistory || []), {
                id: 'hist-' + Date.now(),
                statusKey: nextOrder.statusKey,
                status: nextOrder.status,
                note: note || 'Order details updated by admin.',
                timestamp: now,
                updatedBy: updates.updatedBy || 'Admin',
                notified: willNotify,
                channels: willNotify ? channels : []
            }];
        }

        orders[idx] = nextOrder;
        saveOrders(orders, true);

        let notifResult = null;
        if (willNotify) {
            notifResult = sendStatusNotification(nextOrder.orderId, { note, channels });
        }

        return { order: getOrderById(nextOrder.orderId), notification: notifResult };
    }

    function deleteOrder(orderId) {
        const orders = loadOrders();
        const target = orders.find(o => o.orderId === orderId);
        if (!target) return false;
        const remaining = orders.filter(o => o.orderId !== orderId);
        if (remaining.length === 0) {
            localStorage.setItem(SAMPLES_DISMISSED_KEY, '1');
        }
        saveOrders(remaining, true);
        return true;
    }

    function clearSampleOrders() {
        localStorage.setItem(SAMPLES_DISMISSED_KEY, '1');
        const orders = loadOrders().filter(o => !o.isDemo);
        saveOrders(orders, true);
        return orders;
    }

    function resetAllOrders() {
        localStorage.setItem(SAMPLES_DISMISSED_KEY, '1');
        localStorage.setItem(TRACKING_KEY, '[]');
        localStorage.setItem(CHECKOUT_ORDERS_KEY, '[]');
        localStorage.setItem(ADMIN_ENTRIES_KEY, '[]');
        localStorage.removeItem(CUSTOMER_NOTIFS_KEY);
        localStorage.removeItem(NOTIF_LOG_KEY);
        broadcastSync('ORDERS_RESET', {});
        window.dispatchEvent(new CustomEvent('hfhOrdersUpdated', { detail: { orders: [], reset: true } }));
        return [];
    }

    function restoreSampleOrders() {
        localStorage.removeItem(SAMPLES_DISMISSED_KEY);
        const orders = loadOrders();
        const existingIds = new Set(orders.map(o => o.orderId));
        const samples = buildSampleOrders().filter(s => !existingIds.has(s.orderId));
        const merged = [...orders, ...samples];
        saveOrders(merged, false);
        return merged;
    }

    function buildNotificationMessage(order, noteOverride, customMessage) {
        const c = order.customerDetails || {};
        const name = `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Valued Client';
        const note = noteOverride !== undefined ? String(noteOverride).trim() : (order.latestNote || '');
        const meta = resolveStatusMeta(order.statusKey || order.status);
        const trackingUrl = `${window.location.origin && window.location.origin !== 'null' ? window.location.origin + '/' : ''}order-tracking.html?order=${encodeURIComponent(order.orderId)}`;

        if (customMessage && String(customMessage).trim()) {
            return String(customMessage).trim();
        }

        const lines = [
            `Hello ${name},`,
            `Your DE LAW Electrical & Rewinding Engineering Services job *#${order.orderId}* has an engineering update:`,
            `*Status:* ${order.status}`
        ];
        if (order.courier || order.trackingCode) {
            lines.push(`*Unit / Technician:* ${[order.courier, order.trackingCode ? `Ref: ${order.trackingCode}` : ''].filter(Boolean).join(' | ')}`);
        }
        if (order.estimatedDelivery) {
            lines.push(`*ETA:* ${order.estimatedDelivery}`);
        }
        if (note) {
            lines.push(`*Engineering Note:* ${note}`);
        } else if (meta.defaultSummary) {
            lines.push(meta.defaultSummary);
        }
        lines.push(`Track live: ${trackingUrl}`);
        lines.push(`Engineering Desk: 08167404788 | delawjoseph0@gmail.com`);
        return lines.join('\n');
    }

    function sendStatusNotification(orderId, options = {}) {
        const orders = loadOrders();
        const idx = orders.findIndex(o => o.orderId === orderId);
        if (idx === -1) return null;

        const order = orders[idx];
        const statusMeta = resolveStatusMeta(order.statusKey || order.status);
        const note = options.note !== undefined ? String(options.note).trim() : (order.latestNote || '');
        const channels = Array.isArray(options.channels) && options.channels.length ? options.channels : ['in-app'];
        const now = new Date().toISOString();
        const c = order.customerDetails || {};
        const customerName = `${c.firstName || ''} ${c.lastName || ''}`.trim() || 'Valued Client';
        const fullMessage = buildNotificationMessage(order, note, options.customMessage);
        const shortBody = note
            ? `Status: ${order.status} — "${note}"`
            : `Status: ${order.status}. ${statusMeta.defaultSummary}`;
        const trackingRelUrl = `order-tracking.html?order=${encodeURIComponent(order.orderId)}`;

        // 1. Update order notification metadata
        order.notificationCount = (Number(order.notificationCount) || 0) + 1;
        order.lastNotifiedAt = now;
        orders[idx] = order;
        saveOrders(orders, true);

        // 2. Customer portal notification feed (visible on order-tracking.html & account.html)
        const customerNotifs = readJson(CUSTOMER_NOTIFS_KEY, []);
        const custEntry = {
            id: 'onotif-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6),
            orderId: order.orderId,
            email: (c.email || '').toLowerCase(),
            customerName,
            statusKey: order.statusKey,
            status: order.status,
            note,
            message: shortBody,
            fullMessage,
            channels,
            read: false,
            timestamp: now
        };
        customerNotifs.unshift(custEntry);
        if (customerNotifs.length > 100) customerNotifs.length = 100;
        writeJson(CUSTOMER_NOTIFS_KEY, customerNotifs);

        // 3. In-app & Cross-tab Push via KediNotify (plus fallback bus)
        const notifPayload = {
            type: statusMeta.notifyType || 'info',
            title: `Order #${order.orderId}: ${order.status}`,
            body: shortBody,
            url: trackingRelUrl,
            duration: 7000
        };

        if (channels.includes('in-app')) {
            if (window.KediNotify && typeof window.KediNotify.broadcast === 'function') {
                window.KediNotify.broadcast(notifPayload);
            } else {
                // Direct fallback if KediNotify script isn't mounted on caller page
                try {
                    const list = readJson('kedi_notifications', []);
                    list.unshift({ ...notifPayload, id: Date.now(), read: false, ts: now });
                    if (list.length > 50) list.length = 50;
                    writeJson('kedi_notifications', list);
                    localStorage.setItem('kedi_notify_broadcast', JSON.stringify({ ...notifPayload, _t: Date.now() }));
                    if ('BroadcastChannel' in window) {
                        const kbc = new BroadcastChannel('kedi_notify_channel');
                        kbc.postMessage({ type: 'NOTIFY', payload: notifPayload });
                        kbc.close();
                    }
                } catch (_) {}
            }
        }

        // 4. WhatsApp prefilled link
        const waDigits = normalizePhoneForWhatsApp(c.phone);
        const whatsappUrl = waDigits
            ? `https://wa.me/${waDigits}?text=${encodeURIComponent(fullMessage)}`
            : null;

        // 5. Optional Email API dispatch (non-blocking, honest status tracking)
        let emailDelivery = channels.includes('email') ? (c.email ? 'attempted' : 'skipped-no-email') : 'not-selected';
        if (channels.includes('email') && c.email) {
            const apiBase = window.KEDI_EMAIL_API ||
                (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
                    ? 'http://localhost:3003/api/email'
                    : (window.location.origin + '/api/email'));
            fetch(apiBase + '/order-status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: c.email,
                    name: customerName,
                    orderId: order.orderId,
                    status: order.status,
                    note,
                    trackingUrl: trackingRelUrl,
                    message: fullMessage
                })
            }).catch(() => {});
        }

        // 6. Audit Log
        const log = readJson(NOTIF_LOG_KEY, []);
        const logEntry = {
            id: 'nlog-' + Date.now() + '-' + Math.random().toString(16).slice(2, 6),
            orderId: order.orderId,
            customerName,
            email: c.email || '',
            phone: c.phone || '',
            status: order.status,
            note,
            channels,
            emailDelivery,
            whatsappUrl,
            fullMessage,
            timestamp: now
        };
        log.unshift(logEntry);
        if (log.length > 150) log.length = 150;
        writeJson(NOTIF_LOG_KEY, log);

        broadcastSync('STATUS_NOTIFIED', { orderId: order.orderId, logEntry });
        window.dispatchEvent(new CustomEvent('hfhOrderStatusNotified', { detail: logEntry }));

        return { logEntry, whatsappUrl, fullMessage, trackingRelUrl };
    }

    function getOrderNotifications(orderId) {
        const list = readJson(CUSTOMER_NOTIFS_KEY, []);
        if (!orderId) return list;
        return list.filter(n => n.orderId === orderId);
    }

    function getNotificationLog() {
        return readJson(NOTIF_LOG_KEY, []);
    }

    function clearNotificationLog() {
        localStorage.removeItem(NOTIF_LOG_KEY);
        broadcastSync('LOG_CLEARED', {});
    }

    function exportOrdersCsv() {
        const orders = loadOrders();
        const headers = ['OrderID', 'Date', 'Customer', 'Phone', 'Email', 'Address', 'CityState', 'Items', 'Subtotal', 'DeliveryFee', 'GrandTotal', 'PaymentMethod', 'PaymentRef', 'Status', 'Courier', 'TrackingCode', 'LatestNote', 'NotificationsSent'];
        const csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = orders.map(o => {
            const c = o.customerDetails || {};
            const itemsStr = (o.items || []).map(i => `${i.name} (${i.size}/${i.color}) x${i.qty}`).join('; ');
            return [
                o.orderId,
                o.createdAt,
                `${c.firstName} ${c.lastName}`.trim(),
                c.phone,
                c.email,
                c.address,
                c.cityState,
                itemsStr,
                o.subtotal,
                o.logistics,
                o.grandTotal,
                o.paymentMethod,
                o.paymentReference || '',
                o.status,
                o.courier || '',
                o.trackingCode || '',
                o.latestNote || '',
                o.notificationCount || 0
            ].map(csvEsc).join(',');
        });
        return [headers.join(','), ...rows].join('\n');
    }

    // Listen to cross-tab updates so other open pages refresh automatically
    if (bc) {
        bc.onmessage = (e) => {
            window.dispatchEvent(new CustomEvent('hfhOrdersUpdated', { detail: e.data || {} }));
        };
    }
    window.addEventListener('storage', (e) => {
        if ([TRACKING_KEY, CHECKOUT_ORDERS_KEY, CUSTOMER_NOTIFS_KEY, NOTIF_LOG_KEY].includes(e.key)) {
            window.dispatchEvent(new CustomEvent('hfhOrdersUpdated', { detail: { key: e.key } }));
        }
    });

    window.HorllarxOrders = {
        STATUS_PIPELINE,
        QUICK_NOTES,
        resolveStatusMeta,
        formatMoney,
        normalizePhoneForWhatsApp,
        loadOrders,
        getAll: loadOrders,
        getById: getOrderById,
        findOrders,
        upsertFromCheckout,
        createOrder,
        updateStatus,
        editOrder,
        deleteOrder,
        clearSampleOrders,
        resetAllOrders,
        restoreSampleOrders,
        buildNotificationMessage,
        sendStatusNotification,
        getOrderNotifications,
        getNotificationLog,
        clearNotificationLog,
        exportOrdersCsv
    };
})(window, document);
