/**
 * DE LAW Electrical & Rewinding Engineering Services — All-Service Funnel Engine
 * ──────────────────────────────────────────────────────────────────────────────
 * Turns DE LAW engineering services and solar/motor repair packages into
 * dedicated 5-stage diagnostic & booking funnels routed straight to
 * index.html, shop.html, shop-single.html, cart.html, checkout.html, Ai-Ask.html.
 */
(function (window, document) {
    'use strict';

    const LEADS_STORAGE_KEY = 'kedi_funnel_leads_v1';
    const METRICS_STORAGE_KEY = 'kedi_funnel_metrics_v1';
    const SPONSOR_ID = 'DELAW-OTA';
    const CONSULTANT_NAME = 'DE LAW Engineering Desk';
    const WA_NUMBER = '2348167404788';
    const MAIN_SITE_ORIGIN = 'https://delawengineering.netlify.app';

    const DEDICATED_PAGES = {};

    const BLOG_KEY_MATCHES = [['rewind','rewinding'],['solar','solar'],['pump','pumps'],['wash','appliances']];

    const CATEGORY_PROFILES = {
        'Motor Rewinding & Coil Repairs': {
            badge: 'COPPER COIL REWINDING',
            hookPrefix: 'Restore Burnt Motors With Precision Copper Stator & Rotor Rewinding',
            painPoints: ['Burnt stator windings or shorted phase coils', 'Overheating motors tripping factory breakers', 'Noisy shaft bearings and dropped torque'],
            benefits: ['High-grade enamelled copper magnet wire', 'Oven-baked insulating varnish & Megger testing', 'Sealed bearing replacement & balanced load run'],
            dosage: 'Install proper thermal overload relay and verify phase balance before load test.',
            eatFoods: ['Voltage Stabilizer & Surge Protection', 'New Motor Cooling Fan & Capacitors', 'Quarterly Insulation Resistance Check'],
            avoidFoods: ['Running motors on severe under-voltage', 'Bypassing thermal overload protection'],
            quizCondition: 'motor-rewinding',
            accent: '#10243A'
        },
        'Electrical Installations & Wiring': {
            badge: 'CONDUIT & SURFACE WIRING',
            hookPrefix: 'Safe NEC-Grade Residential & Commercial Electrical Wiring',
            painPoints: ['Flickering lights and overloaded distribution boards', 'Frequent breaker trips or burnt wall sockets', 'Unsafe ungrounded changeover switches'],
            benefits: ['Balanced 3-phase & single-phase DB distribution', 'Pure copper armored & flexible conduit cabling', 'Tested earth leakage protection & earthing rod'],
            dosage: 'Schedule annual tightening of breaker terminals and RCCB earth leakage tests.',
            eatFoods: ['Digital Changeover & SPD Surge Arrester', 'Phase Indicator & Voltmeter Panel', 'Emergency Inverter Sub-Circuit Split'],
            avoidFoods: ['Undersized aluminium cables on AC circuits', 'Taped open splices inside ceiling voids'],
            quizCondition: 'electrical-installations',
            accent: '#1B3654'
        },
        'Industrial Electrical Engineering': {
            badge: 'FACTORY PANELS & STAR-DELTA',
            hookPrefix: 'Zero-Downtime MCC Panel & Three-Phase Plant Maintenance',
            painPoints: ['Welded contactors halting factory production', 'Star-delta starter timing faults', 'Harmonic distortion and voltage sags'],
            benefits: ['Heavy-duty industrial contactor & relay upgrades', 'Digital phase-failure & under-voltage relays', 'High-capacity servo voltage stabilizer integration'],
            dosage: 'Keep panel enclosures dust-sealed and inspect contactor silver tips quarterly.',
            eatFoods: ['Phase Sequence Protection Relay', 'Industrial Servo Voltage Stabilizer', 'Motor Thermal Overload Calibration'],
            avoidFoods: ['Resetting tripped breakers repeatedly without fault trace', 'Running unbalanced 3-phase feeders'],
            quizCondition: 'industrial-engineering',
            accent: '#F28C28'
        },
        'Solar & Inverter Systems': {
            badge: 'DELAW SOLAR ENGINEERING',
            hookPrefix: '24/7 Clean Hybrid Solar & Inverter Power Built for Nigerian Homes',
            painPoints: ['Blackouts interrupting business & cold storage', 'Premature battery drain from poor MPPT sizing', 'Unprotected DC arrays exposed to surges'],
            benefits: ['PowerZen & Hybrid MPPT inverter installation', 'Proper roof tilt, DC breakers & lightning arresters', 'LiFePO4 & deep-cycle battery bank balancing'],
            dosage: 'Keep solar glass dust-free monthly and avoid deep discharging lead-acid banks below 50%.',
            eatFoods: ['High-Efficiency Monocrystalline PV Panels', 'AC/DC Surge Protection & Battery Balancer', 'Smart Energy Load Audit'],
            avoidFoods: ['Connecting high-surge heaters to small inverters', 'Skipping DC isolator fuses'],
            quizCondition: 'solar-inverter',
            accent: '#10243A'
        },
        'Water Pumps & Pressure Systems': {
            badge: 'PUMP & COMPRESSOR SPECIALISTS',
            hookPrefix: 'High-Pressure Surface & Borehole Pump Rewinding and Seal Overhaul',
            painPoints: ['Pump motor humming without lifting water', 'Leaking mechanical seals flooding motor coils', 'Burnt start/run capacitors & pressure switches'],
            benefits: ['Waterproof winding encapsulation & varnish cure', 'Precision mechanical seal & impeller alignment', 'New start/run capacitors & flow switch check'],
            dosage: 'Never run centrifugal or submersible water pumps dry without flow protection.',
            eatFoods: ['Automatic Float & Pressure Switch', 'Dry-Run Protection Relay', 'Submersible Cable Joint Sealing'],
            avoidFoods: ['Dry-running borehole or booster pumps', 'Connecting corroded check valves'],
            quizCondition: 'water-pumps',
            accent: '#0369A1'
        },
        'Generator Repair & Servicing': {
            badge: 'GAS & PETROL ALTERNATORS',
            hookPrefix: 'Reliable Generator Alternator Rewinding, AVR & Engine Servicing',
            painPoints: ['Generator engine runs but outputs zero AC voltage', 'Voltage surging above 260V damaging appliances', 'Burnt stator/rotor excitation windings'],
            benefits: ['Genuine copper alternator rewinding & AVR tuning', 'Full oil, plug, fuel filter & carburetor servicing', 'Load bank stability verification at 220V–230V'],
            dosage: 'Service engine oil every 100 run hours and stabilize load before switching breakers.',
            eatFoods: ['OEM Automatic Voltage Regulator (AVR)', 'Heavy-Duty Generator Changeover Switch', 'Copper Brush & Slip-Ring Polish'],
            avoidFoods: ['Overloading alternator beyond rated kVA', 'Connecting back-feed plugs into wall sockets'],
            quizCondition: 'generator-servicing',
            accent: '#B45309'
        },
        'Appliance & Heating Repairs': {
            badge: 'PRECISION BENCH REPAIR',
            hookPrefix: 'Fast Workshop Repairs for Cookers, Microwaves, Air Fryers & Fans',
            painPoints: ['Microwaves spinning with zero heating', 'Electric/gas cookers tripping kitchen breakers', 'Burnt thermostats, fans & air fryer elements'],
            benefits: ['Component-level magnetron, IGBT & thermal fuse repair', 'Genuine thermostat, capacitor & heating coil spares', 'Full safety insulation & heat-cycle test'],
            dosage: 'Plug high-wattage cookers and ovens into dedicated 16A/20A protected wall outlets.',
            eatFoods: ['16A Surge Protector Guard', 'Genuine Thermal Cutoff & Thermostat', 'Microwave Mica Sheet & Waveguide Clean'],
            avoidFoods: ['Using cheap multi-extension strips for ovens or irons', 'Blocking cooling fan vents'],
            quizCondition: 'appliance-repairs',
            accent: '#334155'
        },
        'Washing Machine Maintenance': {
            badge: 'WASHER MOTOR & PCB SERVICE',
            hookPrefix: 'Same-Day Front-Load & Top-Load Washing Machine Overhaul',
            painPoints: ['Washer drum failing to spin or drain water', 'Loud knocking bearings or leaky door gaskets', 'PCB error codes after power fluctuations'],
            benefits: ['Drain pump, inlet valve & belt/motor replacement', 'PCB control board fault trace & surge repair', 'Drum bearing & shock absorber quiet-spin rebuild'],
            dosage: 'Clean lint trap bi-weekly and pair your washer with a surge/voltage guard.',
            eatFoods: ['Voltage Protector Delay Guard', 'Drum Descale & Drain Trap Clean', 'Inlet Hose Filter Flush'],
            avoidFoods: ['Overloading wet heavy blankets', 'Running spin cycles on unstable grid voltage'],
            quizCondition: 'washing-machine',
            accent: '#0369A1'
        }
    };

    let state = {
        selectedProductId: 'dl-rw-01',
        activeStage: 1,
        searchQuery: '',
        activeCategory: 'all',
        funnelMode: 'all' // all | active | upcoming | devices | pairs
    };

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function slugify(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');
    }

    function getAllProducts() {
        if (window.KediCatalogRegistry && typeof window.KediCatalogRegistry.getAllProducts === 'function') {
            return window.KediCatalogRegistry.getAllProducts();
        }
        const active = Array.isArray(window.KEDI_PRODUCTS) ? window.KEDI_PRODUCTS : [];
        const upcoming = Array.isArray(window.KEDI_UPCOMING_PRODUCTS) ? window.KEDI_UPCOMING_PRODUCTS : [];
        return [...active, ...upcoming];
    }

    function findProductByParam(param) {
        const all = getAllProducts();
        if (!all.length) return null;
        if (!param) return all[0];

        const raw = String(param).trim().toLowerCase();
        // 1. Exact ID match
        let found = all.find(p => String(p.id).toLowerCase() === raw);
        if (found) return found;

        // 2. Slug match
        found = all.find(p => slugify(p.name) === raw);
        if (found) return found;

        // 3. Partial name match
        found = all.find(p => String(p.name).toLowerCase().includes(raw));
        return found || all[0];
    }

    function getEffectivePrice(p) {
        let price = Number(p && p.price) || 0;
        if (window.KediPriceEffects && typeof window.KediPriceEffects.getEffectivePrice === 'function') {
            price = window.KediPriceEffects.getEffectivePrice(p.id, p.category, price, 'sales-funnel.html');
        } else if (window.KediFlashSale && typeof window.KediFlashSale.getEffectivePrice === 'function') {
            price = window.KediFlashSale.getEffectivePrice(p.id, price);
        }
        return price;
    }

    function formatCurrency(ngn) {
        const amount = Number(ngn) || 0;
        if (window.CurrencyManager && typeof window.CurrencyManager.format === 'function') {
            return window.CurrencyManager.format(amount);
        }
        return '\u20A6' + Math.round(amount).toLocaleString();
    }

    function getMainSiteProductUrl(p) {
        if (!p) return 'shop.html';
        if (p.upcoming) return 'shop.html?cat=' + encodeURIComponent(p.category || '');
        const low = String(p.name || '').toLowerCase();
        for (const [needle, page] of Object.entries(DEDICATED_PAGES)) {
            if (low.includes(needle)) return page;
        }
        return 'shop-single.html?id=' + encodeURIComponent(p.id);
    }

    function getBlogData(p) {
        const blogs = window.KEDI_PRODUCT_BLOGS || {};
        const low = String((p && p.name) || '').toLowerCase();
        for (const [needle, bKey] of BLOG_KEY_MATCHES) {
            if (low.includes(needle) && blogs[bKey]) {
                return blogs[bKey];
            }
        }
        return null;
    }

    function getCategoryProfile(category) {
        return CATEGORY_PROFILES[category] || CATEGORY_PROFILES['Motor Rewinding & Coil Repairs'];
    }

    function getPackSibling(p) {
        const all = getAllProducts();
        if (!p) return null;
        if (String(p.id).endsWith('s')) {
            const bigId = String(p.id).slice(0, -1);
            return all.find(x => x.id === bigId) || null;
        }
        return all.find(x => x.id === p.id + 's') || null;
    }

    function getRelatedProtocols(p) {
        const protocols = Array.isArray(window.KEDI_PROTOCOLS) ? window.KEDI_PROTOCOLS : [];
        if (!p) return protocols.slice(0, 2);
        const direct = protocols.filter(pr => Array.isArray(pr.productIds) && pr.productIds.includes(p.id));
        if (direct.length >= 2) return direct.slice(0, 3);
        const sameCat = protocols.filter(pr => pr.category === p.category && !direct.includes(pr));
        return [...direct, ...sameCat].slice(0, 3);
    }

    function getFunnelShareUrl(p, absolute) {
        const rel = 'sales-funnel.html?product=' + encodeURIComponent(p.id);
        if (!absolute) return rel;
        if (window.location && window.location.origin && window.location.origin !== 'null' && !window.location.origin.startsWith('file')) {
            const basePath = window.location.pathname.replace(/[^/]*$/, '');
            return window.location.origin + basePath + rel;
        }
        return MAIN_SITE_ORIGIN + '/' + rel;
    }

    function buildProductFunnelData(p) {
        const profile = getCategoryProfile(p.category);
        const blog = getBlogData(p);
        const retail = getEffectivePrice(p);
        const baseRetail = Number(p.price) || retail;
        const member = Number(p.member) || Math.round(retail * 0.83);
        const memberSave = Math.max(0, retail - member);
        const sibling = getPackSibling(p);
        const protocols = getRelatedProtocols(p);
        const mainSiteUrl = getMainSiteProductUrl(p);
        const shareUrl = getFunnelShareUrl(p, true);

        const cleanName = String(p.name || '').replace(/\s*\(Upcoming\)/i, '');
        const headline = blog
            ? `${cleanName}: ${blog.tagline}`
            : `${profile.hookPrefix} Meet ${cleanName}`;

        const subheadline = blog
            ? blog.excerpt
            : `${p.desc} Engineered to deliver reliable ${String(p.category || 'electrical engineering').toLowerCase()} execution via DE LAW Electrical & Rewinding Engineering Services (08167404788).`;

        const facts = (blog && Array.isArray(blog.keyFacts) && blog.keyFacts.length)
            ? blog.keyFacts
            : profile.benefits;

        const eatFoods = (blog && Array.isArray(blog.foodsToEat) && blog.foodsToEat.length)
            ? blog.foodsToEat
            : profile.eatFoods;

        const avoidFoods = (blog && Array.isArray(blog.foodsToAvoid) && blog.foodsToAvoid.length)
            ? blog.foodsToAvoid
            : profile.avoidFoods;

        const testimonials = (blog && Array.isArray(blog.testimonials) && blog.testimonials.length)
            ? blog.testimonials
            : [
                {
                    name: 'Engr. Kunle O., Sango Ota',
                    role: 'Factory Facility Manager',
                    stars: 5,
                    text: `"DE LAW handled ${cleanName} cleanly with genuine copper coils and thorough insulation testing. Fast workshop turnaround at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A."`,
                    platform: 'Verified Engineering Job'
                },
                {
                    name: 'Mr. Tunde A., Ikeja Lagos',
                    role: 'Commercial Client',
                    stars: 5,
                    text: `"Prompt fault tracing, clear quote, and dependable follow-up support via 08167404788. Highly recommended across Lagos and Ogun."`,
                    platform: 'WhatsApp Verified Review'
                }
            ];

        const swipeCopy = [
            `⚡ ${cleanName} (${p.category})`,
            `🔧 ${p.desc}`,
            `💬 Rate: Live Market Quote via WhatsApp (08167404788)`,
            `👉 Request Service / View Spec: ${shareUrl}`,
            `🏢 DE LAW Workshop: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A | ${MAIN_SITE_ORIGIN}/${mainSiteUrl}`
        ].join('\n');

        return {
            product: p,
            cleanName,
            profile,
            blog,
            retail,
            baseRetail,
            member,
            memberSave,
            sibling,
            protocols,
            mainSiteUrl,
            shareUrl,
            headline,
            subheadline,
            facts,
            eatFoods,
            avoidFoods,
            testimonials,
            swipeCopy
        };
    }

    /* ── Telemetry & Lead Persistence ───────────────────────────── */
    function readMetrics() {
        try {
            return JSON.parse(localStorage.getItem(METRICS_STORAGE_KEY) || '{}') || {};
        } catch (_) {
            return {};
        }
    }

    function bumpMetric(key) {
        const m = readMetrics();
        m[key] = (Number(m[key]) || 0) + 1;
        m.updatedAt = Date.now();
        try {
            localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(m));
        } catch (_) {}
        renderTelemetryStrip();
    }

    function readLeads() {
        try {
            const raw = JSON.parse(localStorage.getItem(LEADS_STORAGE_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) {
            return [];
        }
    }

    function saveLead(lead) {
        const list = readLeads();
        list.unshift(lead);
        try {
            localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
        } catch (_) {}
        bumpMetric('leadsCaptured');
    }

    function renderTelemetryStrip() {
        const m = readMetrics();
        const leads = readLeads();
        const vEl = document.getElementById('sf-stat-views');
        const cEl = document.getElementById('sf-stat-clicks');
        const lEl = document.getElementById('sf-stat-leads');
        const tEl = document.getElementById('sf-stat-total');
        if (vEl) vEl.textContent = (Number(m.funnelViews) || 1).toLocaleString();
        if (cEl) cEl.textContent = (Number(m.mainSiteHandoffs) || 0).toLocaleString();
        if (lEl) lEl.textContent = leads.length.toLocaleString();
        if (tEl) tEl.textContent = getAllProducts().length.toString();
    }

    /* ── URL / Toast Helpers ────────────────────────────────────── */
    function showToast(msg) {
        const toast = document.getElementById('sf-toast');
        const txt = document.getElementById('sf-toast-text');
        if (!toast || !txt) return;
        txt.textContent = msg;
        toast.classList.add('show');
        clearTimeout(window.__sfToastTimer);
        window.__sfToastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
    }

    function copyText(text, okMsg) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
        } else {
            fallbackCopy(text, okMsg);
        }
    }

    function fallbackCopy(text, okMsg) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); showToast(okMsg); } catch (_) {}
        document.body.removeChild(ta);
    }

    function updateUrlProductParam(productId) {
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('product', productId);
            window.history.replaceState({}, '', url.toString());
        } catch (_) {}
    }

    /* ── Main Renderers ─────────────────────────────────────────── */
    function renderStageStepper() {
        const steps = [
            { n: 1, label: '1. Fault & Offer' },
            { n: 2, label: '2. Technical Proof' },
            { n: 3, label: '3. Bundles & Savings' },
            { n: 4, label: '4. Engineering Pass' },
            { n: 5, label: '5. Workshop Checkout' }
        ];
        const host = document.getElementById('sf-stage-stepper');
        if (!host) return;
        host.innerHTML = steps.map(s => {
            const active = state.activeStage === s.n;
            const passed = state.activeStage > s.n;
            return `
                <button type="button" data-sf-jump-stage="${s.n}" class="px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition cursor-pointer ${active ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-950/30' : (passed ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10')}">
                    ${esc(s.label)}
                </button>
            `;
        }).join('');
        host.querySelectorAll('[data-sf-jump-stage]').forEach(btn => {
            btn.addEventListener('click', () => {
                const n = Number(btn.getAttribute('data-sf-jump-stage')) || 1;
                state.activeStage = n;
                renderStageStepper();
                const target = document.getElementById('sf-stage-' + n);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });
    }

    function renderActiveFunnel() {
        const all = getAllProducts();
        if (!all.length) return;
        const p = all.find(x => x.id === state.selectedProductId) || all[0];
        state.selectedProductId = p.id;
        const f = buildProductFunnelData(p);
        const allProds = all;

        // Update stage 1: Hero & Attention Hook
        const stage1 = document.getElementById('sf-stage-1');
        if (stage1) {
            const isUpcoming = Boolean(p.upcoming);
            const savePct = f.retail > 0 ? Math.max(5, Math.round(((f.retail - f.member) / f.retail) * 100)) : 17;
            const waText = `Hello ${CONSULTANT_NAME} (${SPONSOR_ID}), I viewed ${f.cleanName} on DE LAW Electrical & Rewinding and need an engineering booking.`;
            stage1.innerHTML = `
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div class="lg:col-span-7 space-y-5">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
                                Stage 1 &bull; ${esc(f.profile.badge)}
                            </span>
                            ${isUpcoming
                                ? `<span class="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">Upcoming ${esc(p.releaseDate || '2026')}</span>`
                                : `<span class="px-3 py-1 rounded-full bg-white/10 text-slate-200 text-[10px] font-black uppercase tracking-widest">&#9733; ${esc(p.rating || 4.8)} Verified Rating</span>`
                            }
                        </div>

                        <h2 class="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.1] tracking-tight">
                            ${esc(f.headline)}
                        </h2>
                        <p class="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                            ${esc(f.subheadline)}
                        </p>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                            ${f.profile.painPoints.map(pt => `
                                <div class="bg-white/5 border border-white/10 rounded-2xl p-3.5 text-xs text-slate-200 flex items-start gap-2">
                                    <i class="fas fa-check-circle text-emerald-400 mt-0.5 shrink-0"></i>
                                    <span>${esc(pt)}</span>
                                </div>
                            `).join('')}
                        </div>

                        <div class="bg-slate-950/75 border border-emerald-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Inflation-Protected Pricing</div>
                                <div class="flex flex-wrap items-center gap-2.5 mt-1">
                                    <span class="text-xl sm:text-2xl font-black text-emerald-400"><i class="fab fa-whatsapp mr-1.5"></i>Live Quote via WhatsApp</span>
                                    <span class="text-xs font-bold text-amber-200 bg-amber-500/20 px-2.5 py-1 rounded-full">
                                        Pending Window Approval &rarr; Cart
                                    </span>
                                </div>
                            </div>
                            <div class="flex flex-wrap gap-2.5">
                                <button type="button" id="sf-hero-buy-btn" class="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider border-0 cursor-pointer transition">
                                    <i class="fab fa-whatsapp mr-1.5"></i>Request WhatsApp Quote
                                </button>
                                <a href="${esc(f.mainSiteUrl)}" data-sf-handoff="product-page" class="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-black uppercase tracking-wider no-underline transition">
                                    Open Service Page &rarr;
                                </a>
                            </div>
                        </div>
                    </div>

                    <div class="lg:col-span-5">
                        <div class="relative bg-gradient-to-br from-slate-900 to-slate-950 border border-white/15 rounded-3xl p-6 text-center shadow-2xl space-y-4">
                            <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
                                <span class="text-emerald-400">SKU: ${esc(p.id.toUpperCase())}</span>
                                <span class="text-amber-300">${esc(p.category)}</span>
                            </div>
                            <div class="h-60 bg-white/5 rounded-2xl flex items-center justify-center p-4 overflow-hidden">
                                <img src="${esc(p.img)}" alt="${esc(f.cleanName)}" class="max-h-52 object-contain drop-shadow-2xl transition duration-500 hover:scale-105" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                            </div>
                            <div class="flex flex-wrap gap-2 justify-center">
                                <button type="button" id="sf-copy-link-btn" class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11px] font-black uppercase tracking-wider border border-white/10 cursor-pointer">
                                    <i class="fas fa-link mr-1"></i>Copy Funnel Link
                                </button>
                                <button type="button" id="sf-copy-swipe-btn" class="px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 text-[11px] font-black uppercase tracking-wider border border-indigo-400/30 cursor-pointer">
                                    <i class="far fa-copy mr-1"></i>Copy Ad Swipe
                                </button>
                                <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener" data-sf-handoff="wa-concierge" class="px-3.5 py-2 rounded-xl bg-[#25D366] text-slate-950 text-[11px] font-black uppercase tracking-wider no-underline">
                                    <i class="fab fa-whatsapp mr-1"></i>WhatsApp Desk
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const heroBuyBtn = document.getElementById('sf-hero-buy-btn');
            if (heroBuyBtn) {
                heroBuyBtn.addEventListener('click', () => {
                    bumpMetric('mainSiteHandoffs');
                    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                        window.DelawQuoteEngine.openQuoteModal(p);
                    } else if (typeof window.addToCart === 'function') {
                        window.addToCart(p.id, p.name, 0, p.img, 1);
                    }
                });
            }
            const copyLinkBtn = document.getElementById('sf-copy-link-btn');
            if (copyLinkBtn) copyLinkBtn.addEventListener('click', () => copyText(f.shareUrl, 'Copied shareable funnel link!'));
            const copySwipeBtn = document.getElementById('sf-copy-swipe-btn');
            if (copySwipeBtn) copySwipeBtn.addEventListener('click', () => copyText(f.swipeCopy, 'Copied social ad swipe copy!'));
        }

        // Update stage 2: Atelier Craft, Care & Styling Pairings
        const stage2 = document.getElementById('sf-stage-2');
        if (stage2) {
            stage2.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <div>
                        <span class="text-[10px] font-black uppercase tracking-widest text-emerald-600">Stage 2 &bull; Engineering Spec &amp; Preventive Care</span>
                        <h3 class="text-2xl font-black text-slate-950 mt-0.5">How DE LAW Executes ${esc(f.cleanName)}</h3>
                    </div>
                    <a href="Ai-Ask.html?topic=${encodeURIComponent(f.profile.quizCondition)}" data-sf-handoff="quiz" class="px-4 py-2 rounded-xl bg-slate-950 text-white text-[11px] font-black uppercase tracking-wider no-underline hover:bg-emerald-600 transition">
                        Ask AI Engineer &rarr;
                    </a>
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div class="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                        <div class="text-xs font-black uppercase tracking-wider text-slate-800">Technical Workshop Standards</div>
                        <ul class="space-y-2.5 text-xs text-slate-700 m-0 p-0 list-none">
                            ${f.facts.map(item => `<li class="flex items-start gap-2.5"><i class="fas fa-check-circle text-emerald-600 mt-0.5 shrink-0"></i><span>${esc(item)}</span></li>`).join('')}
                        </ul>
                        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-950">
                            <strong class="block text-[10px] uppercase tracking-wider text-emerald-700 mb-1">Recommended Operation &amp; Protection</strong>
                            ${esc(f.profile.dosage)}
                        </div>
                    </div>

                    <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div class="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 space-y-2.5">
                            <div class="text-xs font-black uppercase tracking-wider text-emerald-800"><i class="fas fa-tools mr-1.5"></i>Recommended Pairings For ${esc(f.cleanName)}</div>
                            <ul class="space-y-2 text-xs text-slate-700 m-0 p-0 list-none">
                                ${f.eatFoods.map(fd => `<li class="flex items-start gap-2"><span class="text-emerald-600 font-black">+</span><span>${esc(fd)}</span></li>`).join('')}
                            </ul>
                        </div>
                        <div class="bg-rose-50/70 border border-rose-200 rounded-2xl p-5 space-y-2.5">
                            <div class="text-xs font-black uppercase tracking-wider text-rose-800"><i class="fas fa-ban mr-1.5"></i>Safety &amp; Load Warnings</div>
                            <ul class="space-y-2 text-xs text-slate-700 m-0 p-0 list-none">
                                ${f.avoidFoods.map(fd => `<li class="flex items-start gap-2"><span class="text-rose-600 font-black">&times;</span><span>${esc(fd)}</span></li>`).join('')}
                            </ul>
                        </div>
                        <div class="sm:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-3">
                            ${f.testimonials.slice(0, 2).map(t => `
                                <div class="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                                    <div class="flex items-center justify-between text-[11px]">
                                        <span class="font-black text-slate-900">${esc(t.name)}</span>
                                        <span class="text-amber-500 font-black">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
                                    </div>
                                    <p class="text-xs text-slate-600 italic m-0">${esc(t.text)}</p>
                                    <div class="text-[10px] font-bold text-emerald-700">${esc(t.platform || t.role || 'Verified Review')}</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        }

        // Update stage 3: Value Stack, Pack Upgrade & Protocol Upsells
        const stage3 = document.getElementById('sf-stage-3');
        if (stage3) {
            const sibHtml = f.sibling ? (() => {
                const sibPrice = getEffectivePrice(f.sibling);
                return `
                    <div class="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div class="text-[10px] font-black uppercase tracking-widest text-indigo-700">Capacity Option Available</div>
                            <div class="text-base font-black text-slate-950 mt-0.5">Compare with ${esc(f.sibling.name)}</div>
                            <div class="text-xs text-slate-600 mt-0.5">${esc(f.sibling.desc)} &bull; <strong>Live WhatsApp Quote</strong></div>
                        </div>
                        <button type="button" data-sf-select-product="${esc(f.sibling.id)}" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider border-0 cursor-pointer shrink-0">
                            Switch Funnel To Option
                        </button>
                    </div>
                `;
            })() : '';

            const protoHtml = f.protocols.map(pr => {
                const items = (pr.productIds || []).map(pid => allProds.find(x => x.id === pid)).filter(Boolean);
                return `
                    <div class="bg-slate-950 text-white rounded-2xl p-5 border border-white/10 flex flex-col justify-between gap-4">
                        <div class="space-y-2">
                            <div class="text-[10px] font-black uppercase tracking-widest text-amber-300">${esc(pr.category)} &bull; ${items.length}-Service Bundle</div>
                            <h4 class="text-base font-black text-white m-0">${esc(pr.name)}</h4>
                            <p class="text-xs text-slate-300 m-0 leading-relaxed">${esc(pr.desc)}</p>
                            <div class="flex flex-wrap gap-1.5 pt-1">
                                ${items.map(it => `<span class="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-emerald-200">${esc(it.name)}</span>`).join('')}
                            </div>
                        </div>
                        <div class="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                            <div>
                                <div class="text-[10px] text-slate-400 uppercase font-bold">Bundle Rate</div>
                                <div class="text-xs font-black text-emerald-400">Quote via WhatsApp</div>
                            </div>
                            <button type="button" data-sf-add-protocol="${esc(pr.id)}" class="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black uppercase tracking-wider border-0 cursor-pointer">
                                Request Bundle Quote
                            </button>
                        </div>
                    </div>
                `;
            }).join('');

            stage3.innerHTML = `
                <div class="space-y-5">
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <span class="text-[10px] font-black uppercase tracking-widest text-indigo-600">Stage 3 &bull; Service Packages &amp; Maintenance Contracts</span>
                            <h3 class="text-2xl font-black text-slate-950 mt-0.5">Bundle With Full Electrical &amp; Rewinding Protection</h3>
                        </div>
                        <a href="partner-with-horlars-fashion-home.html" data-sf-handoff="partner" class="text-xs font-black uppercase text-emerald-700 hover:underline">
                            Request Facility / Estate Contract &rarr;
                        </a>
                    </div>
                    ${sibHtml}
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        ${protoHtml}
                    </div>
                </div>
            `;

            stage3.querySelectorAll('[data-sf-select-product]').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectProduct(btn.getAttribute('data-sf-select-product'), true);
                });
            });
            stage3.querySelectorAll('[data-sf-add-protocol]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const pid = btn.getAttribute('data-sf-add-protocol');
                    const pr = f.protocols.find(x => x.id === pid);
                    bumpMetric('mainSiteHandoffs');
                    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                        window.DelawQuoteEngine.openQuoteModal({
                            id: 'bundle-' + (pid || 'custom'),
                            name: pr ? ('Bundle: ' + pr.name) : f.cleanName,
                            category: (pr && pr.category) || p.category,
                            img: p.img
                        });
                    } else if (typeof window.addProtocolToCart === 'function') {
                        window.addProtocolToCart(pid);
                    }
                });
            });
        }

        // Update stage 4: Lead Capture & Engineering Desk Pass
        const leadProdInput = document.getElementById('sf-lead-product');
        if (leadProdInput) leadProdInput.value = `${f.cleanName} (${p.id})`;

        // Update stage 5: Main Website Conversion Bridge
        const stage5 = document.getElementById('sf-stage-5');
        if (stage5) {
            const catUrl = 'shop.html?cat=' + encodeURIComponent(p.category || '');
            stage5.innerHTML = `
                <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div class="max-w-2xl space-y-2">
                        <span class="text-[10px] font-black uppercase tracking-widest text-emerald-300">Stage 5 &bull; Direct Booking Bridge To Main Workshop</span>
                        <h3 class="text-2xl md:text-3xl font-black text-white m-0">Ready To Book ${esc(f.cleanName)} With DE LAW Engineers?</h3>
                        <p class="text-xs sm:text-sm text-slate-300 m-0">
                            Choose where to continue on DE LAW Electrical &amp; Rewinding Engineering Services: instant booking Checkout, full technical spec page, service catalog, or the AI Fault Diagnostic Assistant.
                        </p>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                        <button type="button" id="sf-stage5-checkout-btn" class="px-5 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black uppercase tracking-wider border-0 cursor-pointer transition">
                            <i class="fab fa-whatsapp mr-1.5"></i>Request Quote Now
                        </button>
                        <a href="${esc(f.mainSiteUrl)}" data-sf-handoff="main-product-detail" class="px-5 py-3.5 rounded-2xl bg-white text-slate-950 hover:bg-emerald-50 text-xs font-black uppercase tracking-wider text-center no-underline transition">
                            <i class="fas fa-external-link-alt mr-1.5"></i>Service Specification
                        </a>
                        <a href="${esc(catUrl)}" data-sf-handoff="main-shop-cat" class="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-black uppercase tracking-wider text-center no-underline transition">
                            <i class="fas fa-th-large mr-1.5"></i>Browse ${esc(p.category)}
                        </a>
                        <a href="index.html" data-sf-handoff="main-home" class="px-5 py-3.5 rounded-2xl bg-indigo-500/30 hover:bg-indigo-500/45 border border-indigo-400/40 text-white text-xs font-black uppercase tracking-wider text-center no-underline transition">
                            <i class="fas fa-home mr-1.5"></i>Visit Main Homepage
                        </a>
                    </div>
                </div>
                <div class="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-300">
                    <div class="flex flex-wrap gap-4">
                        <a href="shop.html" data-sf-handoff="shop" class="text-emerald-300 hover:underline no-underline font-bold">All Services (shop.html)</a>
                        <a href="home-2.html" data-sf-handoff="home2" class="text-slate-200 hover:underline no-underline font-bold">Engineering Showcase</a>
                        <a href="home-3.html" data-sf-handoff="home3" class="text-slate-200 hover:underline no-underline font-bold">Service Matrix</a>
                        <a href="order-tracking.html" data-sf-handoff="order-tracking" class="text-teal-300 hover:underline no-underline font-bold">Track Job Live</a>
                        <a href="Ai-Ask.html?q=${encodeURIComponent(f.cleanName)}" data-sf-handoff="ai-ask" class="text-purple-300 hover:underline no-underline font-bold">Ask AI Fault Engineer</a>
                    </div>
                    <span class="text-amber-300 font-black">Workshop Ref: ${SPONSOR_ID} &bull; 08167404788</span>
                </div>
            `;
            const s5Btn = document.getElementById('sf-stage5-checkout-btn');
            if (s5Btn) {
                s5Btn.addEventListener('click', () => {
                    bumpMetric('mainSiteHandoffs');
                    if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                        window.DelawQuoteEngine.openQuoteModal(p);
                    } else if (typeof window.addToCart === 'function') {
                        window.addToCart(p.id, p.name, 0, p.img, 1);
                    }
                });
            }
        }

        // Track click handoffs on any data-sf-handoff link
        document.querySelectorAll('[data-sf-handoff]').forEach(el => {
            if (el.__sfBound) return;
            el.__sfBound = true;
            el.addEventListener('click', () => bumpMetric('mainSiteHandoffs'));
        });
    }

    function renderDirectory() {
        const all = getAllProducts();
        const cats = ['all', ...Array.from(new Set(all.map(p => p.category)))];

        const catHost = document.getElementById('sf-category-pills');
        if (catHost) {
            catHost.innerHTML = cats.map(c => `
                <button type="button" data-sf-cat="${esc(c)}" class="px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider border cursor-pointer transition ${state.activeCategory === c ? 'bg-slate-950 text-white border-slate-950' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'}">
                    ${c === 'all' ? 'All (' + all.length + ')' : esc(c)}
                </button>
            `).join('');
            catHost.querySelectorAll('[data-sf-cat]').forEach(btn => {
                btn.addEventListener('click', () => {
                    state.activeCategory = btn.getAttribute('data-sf-cat') || 'all';
                    renderDirectory();
                });
            });
        }

        const q = state.searchQuery.toLowerCase();
        const filtered = all.filter(p => {
            if (state.activeCategory !== 'all' && p.category !== state.activeCategory) return false;
            if (state.funnelMode === 'active' && p.upcoming) return false;
            if (state.funnelMode === 'upcoming' && !p.upcoming) return false;
            if (state.funnelMode === 'devices' && p.category !== 'Motor Rewinding & Coil Repairs') return false;
            if (state.funnelMode === 'pairs' && !getPackSibling(p)) return false;
            if (q && !(p.name + ' ' + p.category + ' ' + p.desc + ' ' + p.id).toLowerCase().includes(q)) return false;
            return true;
        });

        const countEl = document.getElementById('sf-directory-count');
        if (countEl) countEl.textContent = `${filtered.length} of ${all.length} Service Funnels`;

        const grid = document.getElementById('sf-directory-grid');
        if (!grid) return;

        if (!filtered.length) {
            grid.innerHTML = `<div class="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500 font-semibold">No engineering service funnels match your filter. Try clearing the search box.</div>`;
            return;
        }

        grid.innerHTML = filtered.map(p => {
            const isSelected = p.id === state.selectedProductId;
            const retail = getEffectivePrice(p);
            const mainUrl = getMainSiteProductUrl(p);
            const profile = getCategoryProfile(p.category);
            return `
                <article class="bg-white rounded-2xl p-4 border ${isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'} flex flex-col justify-between gap-3 shadow-sm hover:shadow-md transition">
                    <div>
                        <div class="flex items-center justify-between gap-2 mb-2">
                            <span class="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${p.upcoming ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'}">
                                ${p.upcoming ? esc(p.releaseDate || 'Upcoming') : esc(p.category)}
                            </span>
                            <span class="text-[10px] font-black text-slate-400">${esc(p.id.toUpperCase())}</span>
                        </div>
                        <div class="h-32 bg-slate-50 rounded-xl flex items-center justify-center p-2 mb-3">
                            <img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" class="h-24 object-contain" onerror="this.src='public/assets/aistudio/inverter__4__1f0b6220.jpg'">
                        </div>
                        <h4 class="text-sm font-black text-slate-950 leading-snug m-0">${esc(p.name)}</h4>
                        <p class="text-[11px] text-slate-500 mt-1 mb-0 line-clamp-2">${esc(profile.hookPrefix)}</p>
                    </div>
                    <div class="pt-3 border-t border-slate-100 space-y-2.5">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-black text-emerald-700"><i class="fab fa-whatsapp mr-1"></i>Quote via WhatsApp</span>
                            <button type="button" data-sf-copy-card="${esc(p.id)}" class="text-[10px] font-black uppercase text-indigo-600 hover:underline bg-transparent border-0 cursor-pointer p-0">
                                <i class="fas fa-link mr-1"></i>Funnel URL
                            </button>
                        </div>
                        <div class="grid grid-cols-2 gap-1.5">
                            <button type="button" data-sf-open-funnel="${esc(p.id)}" class="py-2 px-2 rounded-xl ${isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-950 hover:bg-emerald-600 text-white'} text-[10px] font-black uppercase tracking-wider border-0 cursor-pointer transition">
                                ${isSelected ? 'Active Funnel' : 'Open Funnel'}
                            </button>
                            <a href="${esc(mainUrl)}" data-sf-handoff="card-main-site" class="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-black uppercase tracking-wider text-center no-underline transition">
                                Main Site &rarr;
                            </a>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('[data-sf-open-funnel]').forEach(btn => {
            btn.addEventListener('click', () => {
                selectProduct(btn.getAttribute('data-sf-open-funnel'), true);
            });
        });
        grid.querySelectorAll('[data-sf-copy-card]').forEach(btn => {
            btn.addEventListener('click', () => {
                const prod = all.find(x => x.id === btn.getAttribute('data-sf-copy-card'));
                if (prod) copyText(getFunnelShareUrl(prod, true), `Copied ${prod.name} funnel link!`);
            });
        });
    }

    function selectProduct(id, scrollTop) {
        const all = getAllProducts();
        const p = all.find(x => x.id === id);
        if (!p) return;
        state.selectedProductId = p.id;
        state.activeStage = 1;
        updateUrlProductParam(p.id);
        bumpMetric('funnelViews');
        renderStageStepper();
        renderActiveFunnel();
        renderDirectory();
        if (scrollTop) {
            const topEl = document.getElementById('sf-active-funnel-shell');
            if (topEl) topEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function bindLeadForm() {
        const form = document.getElementById('sf-lead-form');
        if (!form) return;
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            const name = (document.getElementById('sf-lead-name')?.value || '').trim();
            const phone = (document.getElementById('sf-lead-phone')?.value || '').trim();
            const goal = (document.getElementById('sf-lead-goal')?.value || '').trim();
            const prodLabel = (document.getElementById('sf-lead-product')?.value || '').trim();
            const dest = document.getElementById('sf-lead-dest')?.value || 'checkout';
            if (!name || !phone) {
                showToast('Please enter your name and WhatsApp / phone number.');
                return;
            }

            const all = getAllProducts();
            const p = all.find(x => x.id === state.selectedProductId) || all[0];
            const f = buildProductFunnelData(p);
            saveLead({
                id: 'lead-' + Date.now(),
                name,
                phone,
                goal,
                productId: p.id,
                productName: p.name,
                createdAt: new Date().toISOString()
            });

            const statusEl = document.getElementById('sf-lead-status');
            if (statusEl) {
                statusEl.classList.remove('hidden');
                statusEl.innerHTML = `
                    <div class="font-black text-emerald-800">Funnel Pass Unlocked for ${esc(name)}!</div>
                    <div class="text-xs text-emerald-700 mt-1">Sponsor ID <strong>${SPONSOR_ID}</strong> is attached to your inquiry for <strong>${esc(prodLabel)}</strong>.</div>
                `;
            }

            if (dest === 'whatsapp') {
                const msg = `Hello ${CONSULTANT_NAME} (${SPONSOR_ID}), my name is ${name} (${phone}). I completed the service booking request for ${f.cleanName}. Scope: ${goal || 'Electrical Engineering Consultation & Repair'}.`;
                const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
                bumpMetric('mainSiteHandoffs');
                if (statusEl) {
                    statusEl.innerHTML += `
                        <div class="mt-2">
                            <a href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] text-slate-950 font-black text-xs no-underline">
                                <i class="fab fa-whatsapp"></i> Open WhatsApp Engineering Desk (08167404788)
                            </a>
                        </div>
                    `;
                }
            } else if (dest === 'product') {
                bumpMetric('mainSiteHandoffs');
                window.location.href = f.mainSiteUrl;
            } else {
                bumpMetric('mainSiteHandoffs');
                if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                    window.DelawQuoteEngine.openQuoteModal({
                        ...p,
                        customerName: name,
                        customerPhone: phone,
                        customerNotes: goal
                    });
                } else {
                    window.location.href = f.mainSiteUrl;
                }
            }
        });
    }

    function init() {
        const params = new URLSearchParams(window.location.search);
        const paramProduct = params.get('product') || params.get('id') || '';
        const paramCat = params.get('cat') || '';
        const matched = findProductByParam(paramProduct);
        if (matched) state.selectedProductId = matched.id;
        if (paramCat) state.activeCategory = paramCat;

        const searchEl = document.getElementById('sf-search');
        if (searchEl) {
            searchEl.addEventListener('input', () => {
                state.searchQuery = searchEl.value.trim();
                renderDirectory();
            });
        }

        document.querySelectorAll('[data-sf-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                state.funnelMode = btn.getAttribute('data-sf-mode') || 'all';
                document.querySelectorAll('[data-sf-mode]').forEach(b => {
                    const active = b.getAttribute('data-sf-mode') === state.funnelMode;
                    b.classList.toggle('bg-emerald-600', active);
                    b.classList.toggle('text-white', active);
                    b.classList.toggle('border-emerald-600', active);
                    b.classList.toggle('bg-white', !active);
                    b.classList.toggle('text-slate-700', !active);
                });
                renderDirectory();
            });
        });

        bindLeadForm();
        bumpMetric('funnelViews');
        renderStageStepper();
        renderActiveFunnel();
        renderDirectory();
        renderTelemetryStrip();

        window.addEventListener('auraCurrencyChanged', () => {
            renderActiveFunnel();
            renderDirectory();
        });
        window.addEventListener('kediCatalogUpdated', () => {
            renderActiveFunnel();
            renderDirectory();
            renderTelemetryStrip();
        });
        window.addEventListener('kediPriceEffectsUpdated', () => {
            renderActiveFunnel();
            renderDirectory();
        });
        window.addEventListener('kediFlashSaleUpdated', () => {
            renderActiveFunnel();
            renderDirectory();
        });
    }

    window.KediSalesFunnel = {
        getFunnelUrl(productId) {
            return 'sales-funnel.html?product=' + encodeURIComponent(productId || 'dl-rw-01');
        },
        selectProduct,
        getAllProducts
    };

    document.addEventListener('DOMContentLoaded', init);
})(window, document);
