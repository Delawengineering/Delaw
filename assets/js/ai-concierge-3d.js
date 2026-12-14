/**
 * DE LAW Electrical & Rewinding Engineering Services — 3D Engineering Concierge & Live Support
 * Uses live catalog (DELAW_PRODUCTS / DELAW_CATEGORIES / HORLLARX_PRODUCTS), cart, policies, and two-way Admin<->Client messaging.
 * Contact: 08167404788 | delawjoseph0@gmail.com | Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State
 */
(function (window, document) {
    'use strict';

    if (window.__HFH_AI_3D_LOADED__) return;
    window.__HFH_AI_3D_LOADED__ = true;

    const THREADS_KEY = 'hfh_concierge_threads_v1';
    const CLIENT_ID_KEY = 'hfh_concierge_client_id';
    const LOGO_DARK = 'public/assets/aistudio/de-logo_18245a87.jpg';
    const FALLBACK_IMG = 'public/assets/aistudio/inverter__4__1f0b6220.jpg';

    const KB = {
        dispatch: 'Field engineers dispatch within 24 hours across Sango Ota, Ogun State, Lagos State, and Ekiti State for electrical wiring, inverter installations, generator servicing, and pump repairs. Workshop motor rewinding turnaround is typically 24–72 hours depending on horsepower rating.',
        warranty: 'All stator/rotor copper coil rewinding, solar inverter installations, distribution board upgrades, and appliance repairs include transparent diagnostic reports, post-repair load testing, and workmanship warranty coverage.',
        payment: 'All rates are quoted live on WhatsApp (08167404788) to reflect current equipment/copper pricing. Once DE LAW sends your quote, approve it in your Pending Quote Window to add directly to Cart. We accept Bank/OPay Transfer (08167404788) and Payment on Completion.',
        contact: 'Call or WhatsApp DE LAW Engineering Desk directly on 08167404788, email delawjoseph0@gmail.com, or visit our workshop at Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State (Mon–Sat, 08:00–19:00 WAT).'
    };

    function esc(v) {
        return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function fmtPrice(n) {
        return window.CurrencyManager ? window.CurrencyManager.format(n) : '\u20A6' + Math.round(Number(n) || 0).toLocaleString();
    }

    function getProducts() {
        return window.DELAW_PRODUCTS || window.HORLLARX_PRODUCTS || [];
    }

    function getCategories() {
        return window.DELAW_CATEGORIES || window.HORLLARX_CATEGORIES || [];
    }

    function getClientId() {
        let id = localStorage.getItem(CLIENT_ID_KEY);
        if (!id) {
            id = 'client-' + Date.now().toString(36);
            localStorage.setItem(CLIENT_ID_KEY, id);
        }
        return id;
    }

    function getThreads() {
        try {
            const raw = JSON.parse(localStorage.getItem(THREADS_KEY) || '{}');
            return raw && typeof raw === 'object' ? raw : {};
        } catch (_) { return {}; }
    }

    function saveThreads(threads) {
        localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
        window.dispatchEvent(new CustomEvent('hfhConciergeUpdated'));
    }

    function getMyThread() {
        const cid = getClientId();
        const threads = getThreads();
        if (!threads[cid]) {
            const sess = window.AuraAuth && typeof window.AuraAuth.getSession === 'function' ? window.AuraAuth.getSession() : null;
            threads[cid] = {
                clientId: cid,
                clientName: (sess && (sess.name || sess.email)) || 'Engineering Client',
                messages: [{
                    id: 'm-welcome',
                    sender: 'ai',
                    text: 'Welcome to DE LAW Electrical & Rewinding Engineering 3D Concierge! Ask about motor rewinding, solar & inverter systems, electrical wiring, water pumps, generators, or message our engineering desk directly.',
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }],
                unreadAdmin: 0
            };
            saveThreads(threads);
        }
        return threads[cid];
    }

    function appendMessage(clientId, sender, text, extraHtml = '') {
        const threads = getThreads();
        if (!threads[clientId]) getMyThread();
        const fresh = getThreads();
        const t = fresh[clientId] || getMyThread();
        t.messages.push({
            id: 'm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            sender,
            text,
            extraHtml,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        if (sender === 'admin') t.unreadAdmin = (t.unreadAdmin || 0) + 1;
        fresh[clientId] = t;
        saveThreads(fresh);
    }

    function getPageContext() {
        const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        const params = new URLSearchParams(window.location.search);
        const prods = getProducts();
        const cart = window.HorllarxCart ? window.HorllarxCart.getCart() : [];
        if (page === 'shop-single.html' && params.get('id')) {
            const p = prods.find(x => x.id === params.get('id'));
            if (p) return `Inspecting ${p.name} (${p.category}, Live WhatsApp Quote).`;
        }
        if (page === 'shop.html' && params.get('cat')) {
            return `Browsing ${params.get('cat')} engineering services.`;
        }
        if (cart.length) {
            return `${cart.reduce((a, i) => a + (parseInt(i.quantity || i.qty, 10) || 1), 0)} service item(s) in estimate queue.`;
        }
        return 'DE LAW Electrical & Rewinding Engineering.';
    }

    function generateAIReply(query) {
        const q = query.trim().toLowerCase();
        const prods = getProducts();
        const cats = getCategories();

        if (/ship|deliver|lagos|ogun|ekiti|sango|dispatch|callout|how long/.test(q)) return { text: KB.dispatch };
        if (/warran|return|refund|guarantee|test|megger/.test(q)) return { text: KB.warranty };
        if (/pay|price|currency|naira|dollar|pi\b|opay|transfer|quote|estimate/.test(q)) return { text: KB.payment };
        if (/contact|phone|whatsapp|call|email|support|location|address|workshop/.test(q)) return { text: KB.contact };
        if (/cart|bag|checkout|quote/.test(q)) {
            const cart = window.HorllarxCart ? window.HorllarxCart.getCart() : [];
            return { text: cart.length ? `Your service queue currently has ${cart.length} item(s). Visit cart.html or checkout.html to schedule dispatch or request a quotation.` : 'Your service request queue is empty. Open the Catalog tab to add motor rewinding, solar, or repair services.' };
        }

        const catMatch = cats.find(c => q.includes(c.name.toLowerCase()) || q.includes(c.id.toLowerCase()));
        const matches = prods.filter(p =>
            [p.name, p.category, p.type, p.desc, p.fabric].join(' ').toLowerCase().includes(q)
            || (catMatch && p.category === catMatch.name)
        ).slice(0, 4);

        if (matches.length) {
            const cards = matches.map(p => `
                <div class="hfh-ai-card">
                    <img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='${FALLBACK_IMG}'">
                    <div class="hfh-ai-card-body">
                        <a href="shop-single.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a>
                        <span>${esc(p.category)} &bull; Live WhatsApp Quote</span>
                    </div>
                    <button type="button" data-ai-add="${esc(p.id)}">Quote</button>
                </div>
            `).join('');
            return {
                text: `Found ${matches.length} matching DE LAW engineering service(s):`,
                extraHtml: `<div class="hfh-ai-cards">${cards}</div>`
            };
        }

        return {
            text: `I can help you locate Motor Rewinding, Solar & Inverter Systems, Electrical Wiring, Industrial Control Panels, Water Pumps, Generators, Cookers/Ovens, or Washing Machine Maintenance. Try typing a keyword or open the Catalog tab.`
        };
    }

    function injectStyles() {
        if (document.getElementById('hfh-ai-3d-styles')) return;
        const style = document.createElement('style');
        style.id = 'hfh-ai-3d-styles';
        style.textContent = `
            .hfh-ai-root { position: fixed; bottom: 22px; right: 22px; z-index: 9990; perspective: 1200px; font-family: 'Inter', system-ui, sans-serif; }
            .hfh-ai-orb { width: 64px; height: 64px; border-radius: 999px; background: radial-gradient(circle at 30% 30%, #F28C28, #1B3654 60%, #10243A 100%); border: 2px solid rgba(242,140,40,.85); box-shadow: 0 18px 36px rgba(16,36,58,.45), 0 0 24px rgba(242,140,40,.35); color: #fff; cursor: pointer; display: flex; align-items: center; justify-content: center; transform-style: preserve-3d; transition: transform .35s cubic-bezier(.16,1,.3,1), box-shadow .35s; position: relative; }
            .hfh-ai-orb:hover { transform: rotateX(10deg) rotateY(-12deg) translateY(-4px) scale(1.06); box-shadow: 0 24px 44px rgba(16,36,58,.6), 0 0 32px rgba(242,140,40,.55); }
            .hfh-ai-badge { position: absolute; top: -4px; right: -4px; background: #e11d48; color: #fff; font-size: 10px; font-weight: 900; min-width: 20px; height: 20px; border-radius: 999px; display: none; align-items: center; justify-content: center; border: 2px solid #10243A; }
            .hfh-ai-panel { width: min(390px, calc(100vw - 28px)); height: min(580px, calc(100vh - 110px)); background: linear-gradient(160deg, rgba(16,36,58,.98), rgba(11,24,40,.98)); border: 1px solid rgba(242,140,40,.4); border-radius: 24px; box-shadow: 0 32px 70px rgba(0,0,0,.65); color: #f8fafc; display: none; flex-direction: column; overflow: hidden; transform-style: preserve-3d; transform: rotateX(6deg) scale(.94); opacity: 0; transition: transform .35s cubic-bezier(.16,1,.3,1), opacity .28s; margin-bottom: 12px; backdrop-filter: blur(18px); }
            .hfh-ai-panel.open { display: flex; transform: rotateX(0deg) scale(1); opacity: 1; }
            .hfh-ai-head { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,.1); display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,.03); }
            .hfh-ai-tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 8px 10px; background: rgba(0,0,0,.25); border-bottom: 1px solid rgba(255,255,255,.08); }
            .hfh-ai-tab { font-size: 10px; font-weight: 800; padding: 7px 4px; border-radius: 10px; border: 1px solid transparent; background: transparent; color: #cbd5e1; cursor: pointer; transition: all .2s; text-transform: uppercase; letter-spacing: .04em; }
            .hfh-ai-tab.active { background: #F28C28; color: #10243A; box-shadow: 0 4px 12px rgba(242,140,40,.35); }
            .hfh-ai-body { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
            .hfh-ai-msg { max-width: 88%; padding: 10px 13px; border-radius: 16px; font-size: 12.5px; line-height: 1.45; }
            .hfh-ai-msg.user { align-self: flex-end; background: #F28C28; color: #10243A; font-weight: 700; border-bottom-right-radius: 4px; }
            .hfh-ai-msg.ai { align-self: flex-start; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12); color: #f1f5f9; border-bottom-left-radius: 4px; }
            .hfh-ai-msg.admin { align-self: flex-start; background: rgba(16,185,129,.18); border: 1px solid rgba(16,185,129,.45); color: #ecfdf5; border-bottom-left-radius: 4px; }
            .hfh-ai-cards { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
            .hfh-ai-card { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 12px; background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.1); transition: transform .2s; }
            .hfh-ai-card:hover { transform: translateZ(6px) translateY(-1px); border-color: rgba(242,140,40,.55); }
            .hfh-ai-card img { width: 42px; height: 42px; border-radius: 8px; object-fit: cover; }
            .hfh-ai-card-body { flex: 1; min-width: 0; }
            .hfh-ai-card-body a { display: block; font-size: 11.5px; font-weight: 800; color: #F28C28; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .hfh-ai-card-body span { font-size: 10.5px; color: #cbd5e1; }
            .hfh-ai-card button { padding: 5px 9px; border-radius: 8px; border: 0; background: #F28C28; color: #10243A; font-size: 10px; font-weight: 900; cursor: pointer; }
            .hfh-ai-foot { padding: 10px; border-top: 1px solid rgba(255,255,255,.1); display: flex; gap: 6px; background: rgba(0,0,0,.3); }
            .hfh-ai-foot input { flex: 1; background: rgba(255,255,255,.08); border: 1px solid rgba(255,255,255,.15); border-radius: 12px; padding: 9px 12px; color: #fff; font-size: 12px; outline: none; }
            .hfh-ai-foot button { padding: 9px 14px; border-radius: 12px; border: 0; background: #F28C28; color: #10243A; font-size: 11px; font-weight: 900; cursor: pointer; }
        `;
        document.head.appendChild(style);
    }

    function mountWidget() {
        if (window.__DELAW_AI_ASSISTANT_LOADED__ || document.getElementById('delaw-ai-assistant-root')) return;
        injectStyles();
        if (document.getElementById('hfh-ai-3d-root')) return;

        const root = document.createElement('div');
        root.id = 'hfh-ai-3d-root';
        root.className = 'hfh-ai-root';
        root.innerHTML = `
            <div id="hfh-ai-panel" class="hfh-ai-panel">
                <div class="hfh-ai-head">
                    <div style="display:flex;align-items:center;gap:10px">
                        <img src="${LOGO_DARK}" alt="DE LAW Electrical & Rewinding Engineering Services" style="width:36px;height:36px;border-radius:10px;object-fit:contain;background:#0b1828;padding:3px;border:1.5px solid #F28C28;">
                        <div>
                            <div style="font-size:12px;font-weight:900;color:#F28C28;letter-spacing:.03em">DE LAW 3D ENGINEER DESK</div>
                            <div id="hfh-ai-ctx" style="font-size:10px;color:#cbd5e1">${esc(getPageContext())}</div>
                        </div>
                    </div>
                    <button id="hfh-ai-close" type="button" style="background:rgba(255,255,255,.1);border:0;color:#fff;width:28px;height:28px;border-radius:999px;cursor:pointer;font-weight:900">&times;</button>
                </div>
                <div class="hfh-ai-tabs">
                    <button type="button" class="hfh-ai-tab active" data-ai-tab="chat">Engineer AI</button>
                    <button type="button" class="hfh-ai-tab" data-ai-tab="catalog">Services</button>
                    <button type="button" class="hfh-ai-tab" data-ai-tab="feedback">Review</button>
                    <button type="button" class="hfh-ai-tab" data-ai-tab="admin">Support</button>
                </div>
                <div id="hfh-ai-body" class="hfh-ai-body"></div>
                <form id="hfh-ai-form" class="hfh-ai-foot">
                    <input id="hfh-ai-input" type="text" placeholder="Ask about rewinding, solar, wiring, pumps...">
                    <button type="submit">Send</button>
                </form>
            </div>
            <button id="hfh-ai-orb" type="button" class="hfh-ai-orb" aria-label="Open DE LAW 3D Engineering Concierge" style="padding:4px;">
                <img src="${LOGO_DARK}" alt="DE LAW Engineering" style="width:100%;height:100%;object-fit:contain;background:#0b1828;padding:3px;border-radius:999px;">
                <span id="hfh-ai-badge" class="hfh-ai-badge">0</span>
            </button>
        `;
        document.body.appendChild(root);

        const panel = document.getElementById('hfh-ai-panel');
        const body = document.getElementById('hfh-ai-body');
        const form = document.getElementById('hfh-ai-form');
        const input = document.getElementById('hfh-ai-input');
        const badge = document.getElementById('hfh-ai-badge');
        let activeTab = 'chat';
        let activeCat = 'All';

        function updateBadge() {
            const t = getMyThread();
            const count = t.unreadAdmin || 0;
            badge.textContent = count;
            badge.style.display = count > 0 ? 'flex' : 'none';
        }

        function renderBody() {
            const cid = getClientId();
            const t = getMyThread();

            if (activeTab === 'chat' || activeTab === 'admin') {
                form.style.display = 'flex';
                input.placeholder = activeTab === 'admin'
                    ? 'Message DE LAW Chief Engineer or Workshop Admin...'
                    : 'Ask AI about motor rewinding, solar, wiring, pumps...';

                const msgs = activeTab === 'admin'
                    ? t.messages.filter(m => m.sender === 'user-admin' || m.sender === 'admin')
                    : t.messages;

                body.innerHTML = (msgs.length ? msgs : [{
                    sender: 'admin',
                    text: 'Direct DE LAW Engineering Desk: Send your motor HP rating, inverter load requirement, or fault description. Call/WhatsApp 08167404788 for urgent dispatch from Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A.',
                    time: 'Now'
                }]).map(m => {
                    const cls = (m.sender === 'user' || m.sender === 'user-admin') ? 'user' : (m.sender === 'admin' ? 'admin' : 'ai');
                    const prefix = m.sender === 'admin' ? '<div style="font-size:9px;font-weight:900;text-transform:uppercase;color:#6ee7b7;margin-bottom:3px">DE LAW Engineer Desk</div>' : '';
                    return `<div class="hfh-ai-msg ${cls}">${prefix}<div>${esc(m.text)}</div>${m.extraHtml || ''}<div style="font-size:9px;opacity:.6;margin-top:4px">${esc(m.time || '')}</div></div>`;
                }).join('');
                body.scrollTop = body.scrollHeight;

                body.querySelectorAll('[data-ai-add]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const p = getProducts().find(x => x.id === btn.getAttribute('data-ai-add'));
                        if (p && window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                            panel.classList.remove('open');
                            window.DelawQuoteEngine.openQuoteModal(p);
                        } else if (p && window.HorllarxCart) {
                            window.HorllarxCart.addToCart(p);
                        }
                    });
                });
            } else if (activeTab === 'catalog') {
                form.style.display = 'none';
                const cats = ['All', ...getCategories().map(c => c.name)];
                const prods = getProducts().filter(p => activeCat === 'All' || p.category === activeCat);
                body.innerHTML = `
                    <select id="hfh-ai-cat-sel" style="width:100%;padding:8px;border-radius:10px;background:#1B3654;color:#fff;border:1px solid rgba(255,255,255,.15);font-size:11px;font-weight:700">
                        ${cats.map(c => `<option value="${esc(c)}" ${c === activeCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                    </select>
                    <div class="hfh-ai-cards">
                        ${prods.slice(0, 16).map(p => `
                            <div class="hfh-ai-card">
                                <img src="${esc(p.img)}" alt="${esc(p.name)}" onerror="this.src='${FALLBACK_IMG}'">
                                <div class="hfh-ai-card-body">
                                    <a href="shop-single.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a>
                                    <span>Live Quote via WhatsApp</span>
                                </div>
                                <button type="button" data-ai-add="${esc(p.id)}">Quote</button>
                            </div>
                        `).join('')}
                    </div>
                `;
                document.getElementById('hfh-ai-cat-sel').addEventListener('change', (e) => {
                    activeCat = e.target.value;
                    renderBody();
                });
                body.querySelectorAll('[data-ai-add]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const p = getProducts().find(x => x.id === btn.getAttribute('data-ai-add'));
                        if (p && window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                            panel.classList.remove('open');
                            window.DelawQuoteEngine.openQuoteModal(p);
                        } else if (p && window.HorllarxCart) {
                            window.HorllarxCart.addToCart(p);
                        }
                    });
                });
            } else if (activeTab === 'feedback') {
                form.style.display = 'none';
                body.innerHTML = `
                    <form id="hfh-ai-fb-form" style="display:flex;flex-direction:column;gap:8px;font-size:12px">
                        <div style="font-weight:800;color:#F28C28">Submit Engineering Service Feedback</div>
                        <input id="fb-name" required placeholder="Your Name / Company" style="padding:8px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff">
                        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
                            <select id="fb-rating" style="padding:8px;border-radius:10px;background:#1B3654;color:#fff;border:1px solid rgba(255,255,255,.15)">
                                <option value="5">5 Stars ★★★★★</option>
                                <option value="4">4 Stars ★★★★</option>
                                <option value="3">3 Stars ★★★</option>
                            </select>
                            <select id="fb-emotion" style="padding:8px;border-radius:10px;background:#1B3654;color:#fff;border:1px solid rgba(255,255,255,.15)">
                                <option value="delighted">Reliable Power</option>
                                <option value="impressed">Precision Work</option>
                                <option value="love">Fast Dispatch</option>
                                <option value="neutral">Neutral</option>
                                <option value="concerned">Needs Follow-up</option>
                            </select>
                        </div>
                        <textarea id="fb-text" rows="3" required placeholder="Share feedback on our rewinding, wiring, pump, or solar service..." style="padding:8px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.15);color:#fff"></textarea>
                        <button type="submit" style="padding:10px;border-radius:10px;border:0;background:#F28C28;color:#10243A;font-weight:900;cursor:pointer">Submit Engineering Review</button>
                        <p id="fb-ok" style="display:none;color:#6ee7b7;font-weight:700;font-size:11px">Submitted! Thank you for trusting DE LAW Engineering.</p>
                    </form>
                `;
                document.getElementById('hfh-ai-fb-form').addEventListener('submit', (e) => {
                    e.preventDefault();
                    const nm = document.getElementById('fb-name').value.trim();
                    const rt = parseInt(document.getElementById('fb-rating').value, 10) || 5;
                    const em = document.getElementById('fb-emotion').value;
                    const tx = document.getElementById('fb-text').value.trim();
                    if (window.HorllarxReviews && typeof window.HorllarxReviews.add === 'function') {
                        window.HorllarxReviews.add({ name: nm, rating: rt, emotion: em, review: tx, category: 'Motor Rewinding & Coil Repairs' });
                    }
                    appendMessage(cid, 'user-admin', `[Service Review ${rt}★ ${em}] ${nm}: ${tx}`);
                    document.getElementById('fb-ok').style.display = 'block';
                    e.target.reset();
                });
            }
        }

        document.getElementById('hfh-ai-orb').addEventListener('click', () => {
            panel.classList.toggle('open');
            if (panel.classList.contains('open')) {
                const threads = getThreads();
                const cid = getClientId();
                if (threads[cid]) { threads[cid].unreadAdmin = 0; saveThreads(threads); }
                updateBadge();
                renderBody();
            }
        });

        document.getElementById('hfh-ai-close').addEventListener('click', () => panel.classList.remove('open'));

        root.querySelectorAll('.hfh-ai-tab').forEach(btn => {
            btn.addEventListener('click', () => {
                root.querySelectorAll('.hfh-ai-tab').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                activeTab = btn.getAttribute('data-ai-tab');
                renderBody();
            });
        });

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = input.value.trim();
            if (!val) return;
            input.value = '';
            const cid = getClientId();
            if (activeTab === 'admin') {
                appendMessage(cid, 'user-admin', val);
            } else {
                appendMessage(cid, 'user', val);
                const reply = generateAIReply(val);
                appendMessage(cid, 'ai', reply.text, reply.extraHtml || '');
            }
            renderBody();
        });

        window.addEventListener('hfhConciergeUpdated', () => {
            updateBadge();
            if (panel.classList.contains('open')) renderBody();
        });

        updateBadge();
    }

    const api = {
        getThreads,
        sendAdminReply(clientId, text) {
            appendMessage(clientId, 'admin', text);
        }
    };
    window.HorllarxAIConcierge = api;
    window.DelawAIConcierge = api;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountWidget);
    } else {
        mountWidget();
    }
})(window, document);
