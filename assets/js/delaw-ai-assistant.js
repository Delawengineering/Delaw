/**
 * DE LAW Electrical & Rewinding Engineering Services — Universal AI Assistant, Mentor & Quick-Action Concierge
 * User-friendly floating experience backed by server-side Gemini API (/api/assistant).
 */
(function (window, document) {
  'use strict';

  if (window.__DELAW_AI_ASSISTANT_LOADED__) return;
  window.__DELAW_AI_ASSISTANT_LOADED__ = true;

  const CHAT_STORAGE_KEY = 'delaw_ai_chat_history_v1';
  const THREADS_KEY = 'hfh_concierge_threads_v1';
  const CLIENT_ID_KEY = 'hfh_concierge_client_id';
  const OPEN_STATE_KEY = 'delaw_ai_panel_open_v1';

  function resolveAsset(relPath) {
    const clean = String(relPath || '').replace(/^\/+/, '');
    return '/' + clean;
  }

  const LOGO_PATH = resolveAsset('public/assets/aistudio/de-logo_18245a87.jpg');
  const FALLBACK_IMG = resolveAsset('public/assets/aistudio/inverter__4__1f0b6220.jpg');

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(raw) {
    const s = String(raw || '').trim();
    if (!s) return '#';
    if (/^(https?:\/\/|mailto:|tel:|\/)/i.test(s)) return s;
    if (/^[a-z0-9._/-]+(\?[a-z0-9._~:/?#[\]@!$&'()*+,;=%-]*)?$/i.test(s)) {
      return '/' + s.replace(/^\/+/, '');
    }
    return '#';
  }

  function formatSafeMarkdown(text) {
    let out = esc(text || '');
    out = out.replace(/`([^`\n]+)`/g, '<code class="dlai-inline-code">$1</code>');
    out = out.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    const lines = out.split(/\r?\n/);
    const rendered = [];
    let listType = '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^[-*]\s+/.test(trimmed)) {
        if (listType !== 'ul') {
          if (listType) rendered.push('</' + listType + '>');
          rendered.push('<ul class="dlai-md-list">');
          listType = 'ul';
        }
        rendered.push('<li>' + trimmed.replace(/^[-*]\s+/, '') + '</li>');
      } else if (/^\d+\.\s+/.test(trimmed)) {
        if (listType !== 'ol') {
          if (listType) rendered.push('</' + listType + '>');
          rendered.push('<ol class="dlai-md-list dlai-md-ol">');
          listType = 'ol';
        }
        rendered.push('<li>' + trimmed.replace(/^\d+\.\s+/, '') + '</li>');
      } else {
        if (listType) {
          rendered.push('</' + listType + '>');
          listType = '';
        }
        if (/^---+$/.test(trimmed)) {
          rendered.push('<hr class="dlai-md-hr">');
        } else if (/^#{1,3}\s+/.test(trimmed)) {
          rendered.push('<div class="dlai-md-h">' + trimmed.replace(/^#{1,3}\s+/, '') + '</div>');
        } else if (trimmed === '') {
          rendered.push('<div class="dlai-md-gap"></div>');
        } else {
          rendered.push('<p class="dlai-md-p">' + line + '</p>');
        }
      }
    }
    if (listType) rendered.push('</' + listType + '>');
    return rendered.join('');
  }

  function friendlyPageLabel(pageFile) {
    const clean = String(pageFile || '').toLowerCase();
    const map = {
      'index.html': 'Home Page',
      'home-2.html': 'Division Showcase',
      'home-3.html': 'Technical Spec Matrix',
      'home-4.html': 'Workshop Bento',
      'home-5.html': 'Solar & System Builder',
      'shop.html': 'Service Catalog',
      'shop-single.html': 'Service Details',
      'cart.html': 'Request & Quote Cart',
      'checkout.html': 'Confirm Booking',
      'order-tracking.html': 'Job Tracking',
      'contact.html': 'Workshop Contact',
      'about.html': 'About DE LAW',
      'ai-ask.html': 'AI Engineering Desk',
      'advertisements.html': 'Workshop Videos',
      'account.html': 'Client Portal',
      'admin/index.html': 'Admin Quote Control'
    };
    return map[clean] || 'DE LAW Engineering';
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
    } catch (_) {
      return {};
    }
  }

  function saveThreads(threads) {
    localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
    window.dispatchEvent(new CustomEvent('hfhConciergeUpdated'));
  }

  function getMyThread() {
    const cid = getClientId();
    const threads = getThreads();
    if (!threads[cid]) {
      let clientName = 'Engineering Client';
      try {
        const sess = JSON.parse(localStorage.getItem('kedi_user_session') || localStorage.getItem('kedi_user') || 'null');
        if (sess && (sess.name || sess.email)) clientName = sess.name || sess.email;
      } catch (_) {}
      threads[cid] = {
        clientId: cid,
        clientName,
        messages: [],
        unreadAdmin: 0
      };
      saveThreads(threads);
    }
    return threads[cid];
  }

  function appendAdminThreadMessage(clientId, sender, text) {
    const threads = getThreads();
    if (!threads[clientId]) getMyThread();
    const fresh = getThreads();
    const t = fresh[clientId] || getMyThread();
    t.messages.push({
      id: 'm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      sender,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    if (sender === 'admin') t.unreadAdmin = (t.unreadAdmin || 0) + 1;
    fresh[clientId] = t;
    saveThreads(fresh);
  }

  function buildWelcomeMessage() {
    return {
      role: 'model',
      isWelcome: true,
      text: 'Welcome to **DE LAW Engineering**! Ask me any question in plain English — solar inverter sizing, electric motor rewinding, water pump faults, WhatsApp quotes, or site navigation.',
      actions: [],
      sources: [],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
  }

  function loadHistory() {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(CHAT_STORAGE_KEY) || '[]');
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch (_) {}
    return [buildWelcomeMessage()];
  }

  function saveHistory(list) {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(list.slice(-30)));
    } catch (_) {}
  }

  function gatherContext() {
    const pathName = window.location.pathname || '/index.html';
    const params = new URLSearchParams(window.location.search);
    const prods = window.DELAW_PRODUCTS || window.HORLLARX_PRODUCTS || [];
    const prodId = params.get('id') || '';
    const matchedProd = prodId ? prods.find(p => p.id === prodId) : null;

    let cartCount = 0;
    try {
      const cart = JSON.parse(localStorage.getItem('kedi_cart') || '[]');
      if (Array.isArray(cart)) {
        cartCount = cart.reduce((s, item) => s + (parseInt(item.quantity || item.qty, 10) || 1), 0);
      }
    } catch (_) {}

    let pendingQuoteCount = 0;
    let readyQuoteCount = 0;
    try {
      const quotes = JSON.parse(localStorage.getItem('delaw_service_quotes_v1') || '[]');
      if (Array.isArray(quotes)) {
        pendingQuoteCount = quotes.filter(q => q.status === 'pending_quote').length;
        readyQuoteCount = quotes.filter(q => q.status === 'quoted').length;
      }
    } catch (_) {}

    return {
      page: pathName.replace(/^\/+/, '') || 'index.html',
      title: document.title || '',
      category: params.get('cat') || '',
      productId: prodId,
      productName: matchedProd ? matchedProd.name : '',
      cartCount,
      pendingQuoteCount,
      readyQuoteCount
    };
  }

  async function callAssistantAPI(payload) {
    const endpoints = ['/api/assistant', '/.netlify/functions/ai-assistant'];
    let lastError = 'Assistant service unavailable.';
    for (let i = 0; i < endpoints.length; i++) {
      try {
        const res = await fetch(endpoints[i], {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) return data;
        lastError = data.error || `Request failed (${res.status})`;
        if (res.status !== 404) {
          throw new Error(lastError);
        }
      } catch (err) {
        lastError = err.message || lastError;
        if (i === endpoints.length - 1) throw new Error(lastError);
      }
    }
    throw new Error(lastError);
  }

  function executeAction(action) {
    if (!action || typeof action !== 'object') return;
    if (action.type === 'navigate' && action.url) {
      window.location.href = safeHref(action.url);
    } else if (action.type === 'open_quote_modal' && action.payload) {
      if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
        window.DelawQuoteEngine.openQuoteModal(action.payload);
      } else if (action.payload.id) {
        window.location.href = safeHref('shop-single.html?id=' + encodeURIComponent(action.payload.id));
      } else {
        const txt = `Hello DE LAW Engineering! Please quote for: ${action.payload.serviceName || action.payload.name} (${action.payload.specLabel || 'Standard'})`;
        window.location.href = `https://wa.me/2348167404788?text=${encodeURIComponent(txt)}`;
      }
    } else if (action.type === 'open_pending_quotes') {
      if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openPendingWindow === 'function') {
        window.DelawQuoteEngine.openPendingWindow(action.quoteCode || undefined);
      } else {
        window.location.href = safeHref('cart.html');
      }
    } else if (action.type === 'whatsapp' && action.url) {
      const a = document.createElement('a');
      a.href = safeHref(action.url);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  function injectStyles() {
    if (document.getElementById('delaw-ai-assistant-styles')) return;
    const style = document.createElement('style');
    style.id = 'delaw-ai-assistant-styles';
    style.textContent = `
      .dlai-root {
        position: fixed;
        right: max(16px, env(safe-area-inset-right, 16px));
        bottom: max(20px, env(safe-area-inset-bottom, 20px));
        z-index: 99995;
        font-family: 'Public Sans', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 10px;
      }
      .dlai-root.has-wa-dock {
        bottom: max(88px, calc(env(safe-area-inset-bottom, 20px) + 68px));
      }
      .dlai-launcher {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        height: 48px;
        padding: 0 16px 0 9px;
        border-radius: 14px;
        background: #10243A;
        color: #FFFFFF;
        border: 1.5px solid #F28C28;
        box-shadow: 0 12px 28px rgba(10, 22, 36, 0.34);
        cursor: pointer;
        font-size: 13px;
        font-weight: 700;
        transition: transform 0.18s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.18s ease, box-shadow 0.18s ease;
        position: relative;
        white-space: nowrap;
      }
      .dlai-launcher:hover {
        transform: translateY(-2px);
        background: #173454;
        box-shadow: 0 16px 34px rgba(10, 22, 36, 0.42);
      }
      .dlai-launcher:focus-visible {
        outline: 2px solid #F28C28;
        outline-offset: 2px;
      }
      .dlai-launcher-mark {
        width: 32px;
        height: 32px;
        border-radius: 9px;
        background: #F28C28;
        color: #10243A;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlai-badge {
        position: absolute;
        top: -7px;
        right: -7px;
        min-width: 20px;
        height: 20px;
        border-radius: 999px;
        background: #DC2626;
        color: #FFFFFF;
        font-size: 10px;
        font-weight: 800;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 0 5px;
        border: 2px solid #FFFFFF;
        font-variant-numeric: tabular-nums;
      }
      .dlai-drawer {
        width: min(440px, calc(100vw - 24px));
        height: min(640px, calc(100vh - 118px));
        background: #FFFFFF;
        color: #0F172A;
        border-radius: 20px;
        border: 1px solid #CBD5E1;
        box-shadow: 0 24px 68px rgba(10, 22, 36, 0.38);
        display: none;
        flex-direction: column;
        overflow: hidden;
        transform-origin: bottom right;
        transition: width 0.2s ease, height 0.2s ease;
      }
      .dlai-drawer.open {
        display: flex;
      }
      .dlai-drawer.expanded {
        width: min(620px, calc(100vw - 40px));
        height: min(740px, calc(100vh - 110px));
      }
      .dlai-head {
        background: #10243A;
        color: #FFFFFF;
        padding: 13px 15px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      }
      .dlai-head-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .dlai-head-logo {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        object-fit: contain;
        background: #0B1827;
        padding: 3px;
        border: 1px solid rgba(242, 140, 40, 0.75);
        flex-shrink: 0;
      }
      .dlai-head-title {
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 14.5px;
        font-weight: 800;
        color: #FFFFFF;
        line-height: 1.2;
      }
      .dlai-head-sub {
        font-size: 11px;
        color: #CBD5E1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        margin-top: 2px;
      }
      .dlai-head-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .dlai-icon-btn {
        height: 32px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.08);
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        white-space: nowrap;
      }
      .dlai-icon-btn:hover { background: rgba(255, 255, 255, 0.18); }
      .dlai-icon-btn.close-btn { width: 32px; padding: 0; font-size: 17px; }
      .dlai-tabs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        padding: 8px 10px;
        background: #F1F5F9;
        border-bottom: 1px solid #E2E8F0;
      }
      .dlai-tab {
        padding: 8px 6px;
        border-radius: 9px;
        border: 0;
        background: transparent;
        color: #475569;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
      }
      .dlai-tab:hover { color: #10243A; background: rgba(255, 255, 255, 0.65); }
      .dlai-tab.active {
        background: #FFFFFF;
        color: #10243A;
        box-shadow: 0 1px 4px rgba(15, 23, 42, 0.12);
      }
      .dlai-prompts {
        display: flex;
        gap: 6px;
        padding: 8px 12px;
        overflow-x: auto;
        background: #FFFFFF;
        border-bottom: 1px solid #E2E8F0;
        scrollbar-width: none;
      }
      .dlai-prompts::-webkit-scrollbar { display: none; }
      .dlai-prompt-btn {
        padding: 6px 11px;
        border-radius: 9px;
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
        color: #10243A;
        font-size: 11.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        flex-shrink: 0;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .dlai-prompt-btn:hover {
        border-color: #F28C28;
        background: #FFF7ED;
      }
      .dlai-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px 13px;
        background: #F8FAFC;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .dlai-starter-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-top: 2px;
      }
      .dlai-starter-card {
        text-align: left;
        padding: 11px;
        border-radius: 12px;
        border: 1px solid #CBD5E1;
        background: #FFFFFF;
        cursor: pointer;
        transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dlai-starter-card:hover {
        border-color: #F28C28;
        transform: translateY(-1px);
        box-shadow: 0 6px 16px rgba(16, 36, 58, 0.08);
      }
      .dlai-starter-title {
        font-size: 12px;
        font-weight: 800;
        color: #10243A;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dlai-starter-icon {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: #FFF7ED;
        color: #C2410C;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        flex-shrink: 0;
      }
      .dlai-starter-desc {
        font-size: 11px;
        color: #475569;
        line-height: 1.4;
      }
      .dlai-actions-hub {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .dlai-hub-label {
        font-size: 10.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #475569;
        margin-bottom: 6px;
      }
      .dlai-hub-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .dlai-hub-btn {
        text-align: left;
        padding: 10px 11px;
        border-radius: 11px;
        border: 1px solid #CBD5E1;
        background: #FFFFFF;
        color: #10243A;
        cursor: pointer;
        text-decoration: none;
        display: flex;
        flex-direction: column;
        gap: 3px;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }
      .dlai-hub-btn:hover {
        border-color: #F28C28;
        background: #FFF7ED;
      }
      .dlai-hub-btn strong {
        font-size: 12px;
        font-weight: 800;
        color: #10243A;
      }
      .dlai-hub-btn span {
        font-size: 10.5px;
        color: #64748B;
        line-height: 1.35;
      }
      .dlai-hub-btn.wa-accent {
        border-color: #86EFAC;
        background: #ECFDF5;
      }
      .dlai-hub-btn.wa-accent strong { color: #065F46; }
      .dlai-hub-btn.wa-accent span { color: #047857; }
      .dlai-msg {
        max-width: 90%;
        padding: 11px 14px;
        border-radius: 15px;
        font-size: 13.5px;
        line-height: 1.55;
        word-wrap: break-word;
      }
      .dlai-msg.user {
        align-self: flex-end;
        background: #10243A;
        color: #FFFFFF;
        border-bottom-right-radius: 4px;
      }
      .dlai-msg.model {
        align-self: flex-start;
        background: #FFFFFF;
        color: #0F172A;
        border: 1px solid #E2E8F0;
        border-bottom-left-radius: 4px;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .dlai-msg.error {
        align-self: flex-start;
        background: #FEF2F2;
        color: #991B1B;
        border: 1px solid #FECACA;
      }
      .dlai-msg.admin {
        align-self: flex-start;
        background: #ECFDF5;
        color: #064E3B;
        border: 1px solid #A7F3D0;
      }
      .dlai-md-p { margin: 2px 0; }
      .dlai-md-gap { height: 6px; }
      .dlai-md-h { font-weight: 800; color: #10243A; font-size: 14px; margin: 7px 0 3px; }
      .dlai-md-hr { border: 0; border-top: 1px solid #E2E8F0; margin: 8px 0; }
      .dlai-md-list { margin: 6px 0 6px 18px; padding: 0; list-style: disc; }
      .dlai-md-ol { list-style: decimal; }
      .dlai-md-list li { margin: 3px 0; }
      .dlai-inline-code {
        background: #E2E8F0;
        color: #0F172A;
        padding: 1px 5px;
        border-radius: 5px;
        font-size: 12px;
        font-family: 'JetBrains Mono', monospace;
      }
      .dlai-msg-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 7px;
      }
      .dlai-meta {
        font-size: 10px;
        color: #64748B;
      }
      .dlai-msg.user .dlai-meta { color: #CBD5E1; }
      .dlai-copy-btn {
        border: 1px solid #E2E8F0;
        background: #F8FAFC;
        color: #475569;
        font-size: 10px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 6px;
        cursor: pointer;
      }
      .dlai-copy-btn:hover {
        background: #FFF7ED;
        border-color: #F28C28;
        color: #9A3412;
      }
      .dlai-action-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 9px;
      }
      .dlai-act-btn {
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid #F28C28;
        background: #FFF7ED;
        color: #9A3412;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .dlai-act-btn:hover { background: #F28C28; color: #FFFFFF; }
      .dlai-act-btn.wa-solid {
        background: #166534;
        border-color: #166534;
        color: #FFFFFF;
      }
      .dlai-act-btn.wa-solid:hover { background: #14532D; }
      .dlai-svc-card {
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 8px;
        margin-top: 8px;
        border-radius: 10px;
        background: #F8FAFC;
        border: 1px solid #E2E8F0;
      }
      .dlai-svc-card img {
        width: 46px;
        height: 46px;
        border-radius: 8px;
        object-fit: cover;
        flex-shrink: 0;
      }
      .dlai-svc-info {
        flex: 1;
        min-width: 0;
      }
      .dlai-svc-info a {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: #10243A;
        text-decoration: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .dlai-svc-info a:hover { color: #F28C28; }
      .dlai-svc-sub {
        font-size: 10.5px;
        color: #475569;
      }
      .dlai-sources {
        margin-top: 8px;
        padding-top: 6px;
        border-top: 1px solid #E2E8F0;
        font-size: 11px;
        color: #475569;
      }
      .dlai-sources a {
        color: #0369A1;
        text-decoration: underline;
        display: inline-block;
        margin-right: 8px;
      }
      .dlai-typing {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #475569;
        font-size: 12.5px;
        font-weight: 600;
      }
      .dlai-typing-dots {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .dlai-typing-dots span {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: #F28C28;
        animation: dlaiBounce 1.1s infinite ease-in-out both;
      }
      .dlai-typing-dots span:nth-child(2) { animation-delay: 0.16s; }
      .dlai-typing-dots span:nth-child(3) { animation-delay: 0.32s; }
      @keyframes dlaiBounce {
        0%, 80%, 100% { transform: scale(0.65); opacity: 0.45; }
        40% { transform: scale(1); opacity: 1; }
      }
      .dlai-desk-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 9px 10px;
        border-radius: 11px;
        background: #FFFFFF;
        border: 1px solid #CBD5E1;
      }
      .dlai-foot-wrap {
        padding: 10px 11px;
        background: #FFFFFF;
        border-top: 1px solid #E2E8F0;
      }
      .dlai-foot {
        display: flex;
        gap: 7px;
        align-items: flex-end;
      }
      .dlai-foot textarea {
        flex: 1;
        min-width: 0;
        min-height: 40px;
        max-height: 96px;
        padding: 9px 12px;
        border-radius: 11px;
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
        color: #0F172A;
        font-family: inherit;
        font-size: 13.5px;
        line-height: 1.4;
        resize: none;
        outline: none;
        overflow-y: auto;
      }
      .dlai-foot textarea:focus {
        border-color: #F28C28;
        background: #FFFFFF;
      }
      .dlai-mic-btn {
        height: 40px;
        width: 38px;
        border-radius: 10px;
        border: 1px solid #CBD5E1;
        background: #F8FAFC;
        color: #10243A;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .dlai-mic-btn.listening {
        border-color: #DC2626;
        background: #FEF2F2;
        color: #DC2626;
      }
      .dlai-send-btn {
        height: 40px;
        padding: 0 15px;
        border-radius: 10px;
        border: 0;
        background: #F28C28;
        color: #10243A;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background-color 0.15s ease;
      }
      .dlai-send-btn:hover { background: #E07D1E; }
      .dlai-send-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .dlai-foot-hint {
        font-size: 10px;
        color: #64748B;
        margin-top: 5px;
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      @media (max-width: 639px) {
        .dlai-expand-btn { display: none; }
      }
      @media (max-width: 520px) {
        .dlai-launcher-text { display: none; }
        .dlai-launcher { padding: 0 8px; width: 48px; justify-content: center; }
        .dlai-drawer {
          width: calc(100vw - 16px);
          height: min(560px, calc(100vh - 108px));
        }
        .dlai-starter-grid, .dlai-hub-grid {
          grid-template-columns: 1fr;
        }
        .dlai-foot-hint { display: none; }
      }
      @media print {
        .dlai-root { display: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function mountWidget() {
    const legacyRoot = document.getElementById('hfh-ai-3d-root');
    if (legacyRoot) legacyRoot.remove();
    injectStyles();
    if (document.getElementById('delaw-ai-assistant-root')) return;

    const root = document.createElement('div');
    root.id = 'delaw-ai-assistant-root';
    root.className = 'dlai-root';

    const syncDockPosition = () => {
      if (document.getElementById('kedi-wa-sticky')) {
        root.classList.add('has-wa-dock');
      } else {
        root.classList.remove('has-wa-dock');
      }
    };
    syncDockPosition();

    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;

    root.innerHTML = `
      <section id="dlai-drawer" class="dlai-drawer" aria-label="DE LAW Assistant" role="dialog">
        <header class="dlai-head">
          <div class="dlai-head-brand">
            <img src="${LOGO_PATH}" alt="DE LAW" class="dlai-head-logo" onerror="this.style.display='none'">
            <div style="min-width:0;">
              <div class="dlai-head-title">DE LAW Assistant</div>
              <div id="dlai-ctx" class="dlai-head-sub">Ask questions · Sizing help · Quick actions</div>
            </div>
          </div>
          <div class="dlai-head-actions">
            <button type="button" id="dlai-expand" class="dlai-icon-btn dlai-expand-btn" title="Expand chat window" aria-pressed="false">Expand</button>
            <button type="button" id="dlai-clear" class="dlai-icon-btn" title="Start a fresh chat">New</button>
            <button type="button" id="dlai-close" class="dlai-icon-btn close-btn" aria-label="Close assistant">&times;</button>
          </div>
        </header>
        <div class="dlai-tabs" role="tablist">
          <button type="button" class="dlai-tab active" data-mode="guide" role="tab" aria-selected="true">Ask Anything</button>
          <button type="button" class="dlai-tab" data-mode="mentor" role="tab" aria-selected="false">Learn &amp; Size</button>
          <button type="button" class="dlai-tab" data-mode="actions" role="tab" aria-selected="false">Quick Actions</button>
          <button type="button" class="dlai-tab" data-mode="support" role="tab" aria-selected="false">Live Desk</button>
        </div>
        <div id="dlai-prompts" class="dlai-prompts"></div>
        <div id="dlai-body" class="dlai-body"></div>
        <div class="dlai-foot-wrap">
          <form id="dlai-form" class="dlai-foot">
            <textarea id="dlai-input" rows="1" placeholder="Type your question in plain English..." autocomplete="off"></textarea>
            ${SpeechRecognitionCtor ? '<button type="button" id="dlai-mic" class="dlai-mic-btn" title="Speak your question" aria-label="Voice input"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></button>' : ''}
            <button id="dlai-send" class="dlai-send-btn" type="submit">Send</button>
          </form>
          <div class="dlai-foot-hint">
            <span>Press Enter to send &middot; Shift+Enter for new line</span>
            <a href="/Ai-Ask.html" style="color:#0369A1;font-weight:700;text-decoration:none;">Full-screen Desk &rarr;</a>
          </div>
        </div>
      </section>
      <button type="button" id="dlai-launcher" class="dlai-launcher" aria-label="Open DE LAW Assistant">
        <span class="dlai-launcher-mark" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </span>
        <span class="dlai-launcher-text">Need Help? Ask AI</span>
        <span id="dlai-badge" class="dlai-badge">0</span>
      </button>
    `;

    document.body.appendChild(root);
    setTimeout(syncDockPosition, 600);
    setTimeout(syncDockPosition, 1600);

    const drawer = document.getElementById('dlai-drawer');
    const bodyEl = document.getElementById('dlai-body');
    const promptsEl = document.getElementById('dlai-prompts');
    const form = document.getElementById('dlai-form');
    const input = document.getElementById('dlai-input');
    const sendBtn = document.getElementById('dlai-send');
    const badgeEl = document.getElementById('dlai-badge');
    const ctxEl = document.getElementById('dlai-ctx');
    const expandBtn = document.getElementById('dlai-expand');
    const micBtn = document.getElementById('dlai-mic');

    let activeMode = 'guide';
    let isBusy = false;
    let lastUserPrompt = '';
    let history = loadHistory();

    const MODE_PROMPTS = {
      guide: [
        'How do quotes work?',
        'Take me to Solar & Inverters',
        'Where is the workshop?',
        'What services do you offer?'
      ],
      mentor: [
        'Size solar for 2 ACs + fridge + TV',
        'How does 3-phase motor rewinding work?',
        'Why does my water pump trip the breaker?',
        'LiFePO4 vs tubular battery guide'
      ],
      actions: [],
      support: []
    };

    const STARTER_CARDS = [
      {
        title: 'Get a Service Quote',
        badge: 'Q',
        desc: 'Ask for any repair or inverter & send a live WhatsApp request.',
        prompt: 'Help me request a WhatsApp quote for my equipment or project'
      },
      {
        title: 'Size My Solar System',
        badge: 'S',
        desc: 'Calculate inverter kVA and battery bank for your appliances.',
        prompt: 'Size a solar inverter and battery backup for my appliances'
      },
      {
        title: 'Motor Rewinding Help',
        badge: 'M',
        desc: 'Learn rewinding steps, Megger tests & borehole pump care.',
        prompt: 'Explain motor rewinding, Megger testing, and submersible pump checks'
      },
      {
        title: 'Check Pending Quotes',
        badge: 'P',
        desc: 'Open your Pending Quotes window or view your Quote Cart.',
        directAction: { type: 'open_pending_quotes' }
      }
    ];

    function autoResizeInput() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 96) + 'px';
    }

    function updateBadge() {
      const t = getMyThread();
      const count = t.unreadAdmin || 0;
      badgeEl.textContent = String(count);
      badgeEl.style.display = count > 0 ? 'flex' : 'none';
    }

    function switchTab(mode) {
      activeMode = mode || 'guide';
      root.querySelectorAll('.dlai-tab').forEach(t => {
        const match = (t.getAttribute('data-mode') || 'guide') === activeMode;
        t.classList.toggle('active', match);
        t.setAttribute('aria-selected', match ? 'true' : 'false');
      });
      renderPrompts();
      renderMessages();
    }

    function submitUserText(rawText) {
      const clean = String(rawText || '').trim();
      if (!clean || isBusy) return;
      if (activeMode === 'actions') {
        switchTab('guide');
      }
      input.value = clean;
      autoResizeInput();
      form.dispatchEvent(new Event('submit', { cancelable: true }));
    }

    function renderPrompts() {
      const list = MODE_PROMPTS[activeMode] || [];
      if (!list.length) {
        promptsEl.style.display = 'none';
        return;
      }
      promptsEl.style.display = 'flex';
      promptsEl.innerHTML = list.map(q =>
        `<button type="button" class="dlai-prompt-btn" data-prompt="${esc(q)}">${esc(q)}</button>`
      ).join('');
      promptsEl.querySelectorAll('[data-prompt]').forEach(btn => {
        btn.addEventListener('click', () => {
          submitUserText(btn.getAttribute('data-prompt') || '');
        });
      });
    }

    function renderActionBlock(actions, sources) {
      let html = '';
      if (Array.isArray(actions) && actions.length) {
        const svcGroup = actions.find(a => a.type === 'service_cards' && Array.isArray(a.items));
        if (svcGroup) {
          html += svcGroup.items.map(item => `
            <div class="dlai-svc-card">
              <img src="${esc(resolveAsset(item.img || FALLBACK_IMG))}" alt="${esc(item.name)}" onerror="this.src='${FALLBACK_IMG}'">
              <div class="dlai-svc-info">
                <a href="${safeHref('shop-single.html?id=' + encodeURIComponent(item.id))}">${esc(item.name)}</a>
                <div class="dlai-svc-sub">${esc(item.category)} &middot; Live Quote via WhatsApp</div>
              </div>
              <button type="button" class="dlai-act-btn" data-dlai-quote-id="${esc(item.id)}" data-dlai-quote-name="${esc(item.name)}" data-dlai-quote-cat="${esc(item.category)}" data-dlai-quote-img="${esc(item.img || '')}">Quote</button>
            </div>
          `).join('');
        }

        const buttons = actions.filter(a => a.type !== 'service_cards');
        if (buttons.length) {
          html += '<div class="dlai-action-row">' + buttons.map((a, idx) => {
            if (a.type === 'whatsapp') {
              return `<a href="${safeHref(a.url)}" target="_blank" rel="noopener noreferrer" class="dlai-act-btn wa-solid">${esc(a.label || 'WhatsApp Engineer')}</a>`;
            }
            return `<button type="button" class="dlai-act-btn" data-dlai-act-idx="${idx}">${esc(a.label || 'Open')}</button>`;
          }).join('') + '</div>';
        }
      }

      if (Array.isArray(sources) && sources.length) {
        html += `<div class="dlai-sources"><strong>References:</strong> ${sources.map(s =>
          `<a href="${safeHref(s.uri)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`
        ).join('')}</div>`;
      }
      return html;
    }

    function renderQuickActionsHub(ctx) {
      return `
        <div class="dlai-actions-hub">
          <div class="dlai-msg model" style="max-width:100%;">
            <strong>One-Tap Shortcuts</strong> &mdash; jump straight to any DE LAW quote tool, catalog page, or workshop desk without waiting.
          </div>
          <div>
            <div class="dlai-hub-label">Quotes &amp; Job Tracking</div>
            <div class="dlai-hub-grid">
              <button type="button" class="dlai-hub-btn" data-hub-action="pending_quotes">
                <strong>Pending Quotes (${ctx.pendingQuoteCount + ctx.readyQuoteCount})</strong>
                <span>Review approved prices &amp; add to cart</span>
              </button>
              <a href="/shop.html" class="dlai-hub-btn">
                <strong>Request a Quote</strong>
                <span>Pick any service &amp; message via WhatsApp</span>
              </a>
              <a href="/cart.html" class="dlai-hub-btn">
                <strong>Quote Cart (${ctx.cartCount})</strong>
                <span>Check saved quotes &amp; confirm booking</span>
              </a>
              <a href="/order-tracking.html" class="dlai-hub-btn">
                <strong>Track My Job</strong>
                <span>Check repair or installation status</span>
              </a>
            </div>
          </div>
          <div>
            <div class="dlai-hub-label">Engineering &amp; Showcase Pages</div>
            <div class="dlai-hub-grid">
              <a href="/home-5.html" class="dlai-hub-btn">
                <strong>Solar &amp; System Builder</strong>
                <span>Plan hybrid inverter &amp; battery setups</span>
              </a>
              <a href="/advertisements.html" class="dlai-hub-btn">
                <strong>Workshop Video Gallery</strong>
                <span>Watch rewinding &amp; solar field jobs</span>
              </a>
              <a href="/shop.html?cat=Motor+Rewinding+%26+Coil+Repairs" class="dlai-hub-btn">
                <strong>Motor Rewinding</strong>
                <span>Single/3-phase coils &amp; stator repairs</span>
              </a>
              <a href="/admin/index.html" class="dlai-hub-btn">
                <strong>Admin Quote Control</strong>
                <span>Enter quote amounts for customers</span>
              </a>
            </div>
          </div>
          <div>
            <div class="dlai-hub-label">Direct Workshop Contact</div>
            <div class="dlai-hub-grid">
              <a href="https://wa.me/2348167404788?text=Hello%20DE%20LAW%20Engineering!%20I%20need%20assistance." target="_blank" rel="noopener noreferrer" class="dlai-hub-btn wa-accent">
                <strong>WhatsApp Engineer</strong>
                <span>Chat live on 08167404788</span>
              </a>
              <a href="/contact.html" class="dlai-hub-btn">
                <strong>Workshop Address</strong>
                <span>Owode Ijako, Sango Ota Rd, 29A</span>
              </a>
            </div>
          </div>
        </div>
      `;
    }

    function renderMessages() {
      const ctx = gatherContext();
      const pageNice = friendlyPageLabel(ctx.page);
      ctxEl.textContent = `${pageNice} · Cart (${ctx.cartCount}) · Ready Quotes (${ctx.readyQuoteCount})`;

      if (activeMode === 'actions') {
        bodyEl.innerHTML = renderQuickActionsHub(ctx);
        input.placeholder = 'Or ask AI to open any page or quote for you...';
        bodyEl.querySelectorAll('[data-hub-action="pending_quotes"]').forEach(btn => {
          btn.addEventListener('click', () => executeAction({ type: 'open_pending_quotes' }));
        });
        bodyEl.scrollTop = 0;
        return;
      }

      if (activeMode === 'support') {
        const t = getMyThread();
        const msgs = (t.messages && t.messages.length) ? t.messages : [{
          sender: 'admin',
          text: 'Direct Workshop Desk: Leave your motor rating, appliance fault, or quote code here for our engineers, or tap **WhatsApp 08167404788** above for immediate chat.',
          time: 'Workshop Desk'
        }];
        bodyEl.innerHTML = `
          <div class="dlai-desk-bar">
            <a href="https://wa.me/2348167404788?text=Hello%20DE%20LAW%20Engineering!%20I%20need%20workshop%20help." target="_blank" rel="noopener noreferrer" class="dlai-act-btn wa-solid">WhatsApp 08167404788</a>
            <a href="tel:+2348167404788" class="dlai-act-btn">Call Workshop</a>
            <a href="/contact.html" class="dlai-act-btn">Directions</a>
          </div>
        ` + msgs.map(m => {
          const isUser = m.sender === 'user' || m.sender === 'user-admin';
          const cls = isUser ? 'user' : 'admin';
          return `<div class="dlai-msg ${cls}">${formatSafeMarkdown(m.text)}<div class="dlai-msg-foot"><span class="dlai-meta">${esc(m.time || '')}</span></div></div>`;
        }).join('');
        input.placeholder = 'Send a message directly to the DE LAW Workshop Desk...';
        bodyEl.scrollTop = bodyEl.scrollHeight;
        return;
      }

      input.placeholder = activeMode === 'mentor'
        ? 'Ask about solar sizing, motor rewinding, or troubleshooting...'
        : 'Type any question in plain English...';

      let html = history.map((m, msgIdx) => {
        const cls = m.error ? 'error' : (m.role === 'user' ? 'user' : 'model');
        const content = m.role === 'user'
          ? `<p class="dlai-md-p" style="white-space:pre-wrap;">${esc(m.text)}</p>`
          : formatSafeMarkdown(m.text);
        const extras = m.role === 'user' ? '' : renderActionBlock(m.actions, m.sources);
        const errorExtras = m.error ? `
          <div class="dlai-action-row">
            ${lastUserPrompt ? '<button type="button" class="dlai-act-btn" data-dlai-retry="1">Try Again</button>' : ''}
            <a href="https://wa.me/2348167404788?text=${encodeURIComponent(lastUserPrompt || 'Hello DE LAW Engineering! I need help.')}" target="_blank" rel="noopener noreferrer" class="dlai-act-btn wa-solid">Ask on WhatsApp (08167404788)</a>
          </div>
        ` : '';
        const copyBtn = (m.role === 'model' && !m.error && !m.isWelcome)
          ? `<button type="button" class="dlai-copy-btn" data-dlai-copy="${msgIdx}">Copy</button>`
          : '';
        return `
          <div class="dlai-msg ${cls}" data-msg-idx="${msgIdx}">
            ${content}${extras}${errorExtras}
            <div class="dlai-msg-foot">
              <span class="dlai-meta">${esc(m.time || '')}</span>
              ${copyBtn}
            </div>
          </div>
        `;
      }).join('');

      const hasOnlyWelcome = history.length === 1 && history[0].role === 'model' && !isBusy;
      if (hasOnlyWelcome) {
        html += `<div class="dlai-starter-grid">` + STARTER_CARDS.map((card, i) => `
          <button type="button" class="dlai-starter-card" data-starter-idx="${i}">
            <div class="dlai-starter-title">
              <span class="dlai-starter-icon">${esc(card.badge)}</span>
              <span>${esc(card.title)}</span>
            </div>
            <div class="dlai-starter-desc">${esc(card.desc)}</div>
          </button>
        `).join('') + `</div>`;
      }

      bodyEl.innerHTML = html;

      if (isBusy) {
        const thinking = document.createElement('div');
        thinking.className = 'dlai-msg model';
        thinking.innerHTML = `
          <div class="dlai-typing">
            <span>DE LAW Assistant is typing</span>
            <span class="dlai-typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>
          </div>
        `;
        bodyEl.appendChild(thinking);
      }

      bodyEl.querySelectorAll('[data-starter-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const card = STARTER_CARDS[parseInt(btn.getAttribute('data-starter-idx'), 10)];
          if (!card) return;
          if (card.directAction) {
            executeAction(card.directAction);
          } else if (card.prompt) {
            submitUserText(card.prompt);
          }
        });
      });

      bodyEl.querySelectorAll('[data-dlai-copy]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const idx = parseInt(btn.getAttribute('data-dlai-copy'), 10);
          const msgObj = history[idx];
          if (!msgObj || !msgObj.text) return;
          try {
            await navigator.clipboard.writeText(msgObj.text);
            btn.textContent = 'Copied!';
            setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
          } catch (_) {
            btn.textContent = 'Copy';
          }
        });
      });

      bodyEl.querySelectorAll('[data-dlai-retry]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (lastUserPrompt) submitUserText(lastUserPrompt);
        });
      });

      bodyEl.querySelectorAll('[data-dlai-quote-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          executeAction({
            type: 'open_quote_modal',
            payload: {
              id: btn.getAttribute('data-dlai-quote-id'),
              name: btn.getAttribute('data-dlai-quote-name'),
              category: btn.getAttribute('data-dlai-quote-cat'),
              img: btn.getAttribute('data-dlai-quote-img')
            }
          });
        });
      });

      bodyEl.querySelectorAll('[data-dlai-act-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const msgNode = btn.closest('[data-msg-idx]');
          const msgIdx = msgNode ? parseInt(msgNode.getAttribute('data-msg-idx'), 10) : -1;
          const actIdx = parseInt(btn.getAttribute('data-dlai-act-idx'), 10);
          const msgObj = history[msgIdx];
          if (!msgObj || !Array.isArray(msgObj.actions)) return;
          const nonCardActions = msgObj.actions.filter(a => a.type !== 'service_cards');
          const act = nonCardActions[actIdx];
          if (act) executeAction(act);
        });
      });

      bodyEl.scrollTop = bodyEl.scrollHeight;
    }

    function setOpen(open) {
      if (open) {
        drawer.classList.add('open');
        sessionStorage.setItem(OPEN_STATE_KEY, '1');
        const threads = getThreads();
        const cid = getClientId();
        if (threads[cid]) {
          threads[cid].unreadAdmin = 0;
          saveThreads(threads);
        }
        updateBadge();
        renderPrompts();
        renderMessages();
        setTimeout(() => input.focus(), 60);
      } else {
        drawer.classList.remove('open');
        sessionStorage.setItem(OPEN_STATE_KEY, '0');
      }
    }

    document.getElementById('dlai-launcher').addEventListener('click', () => {
      setOpen(!drawer.classList.contains('open'));
    });

    document.getElementById('dlai-close').addEventListener('click', () => setOpen(false));

    if (expandBtn) {
      expandBtn.addEventListener('click', () => {
        const expanded = drawer.classList.toggle('expanded');
        expandBtn.textContent = expanded ? 'Compact' : 'Expand';
        expandBtn.setAttribute('aria-pressed', expanded ? 'true' : 'false');
      });
    }

    document.getElementById('dlai-clear').addEventListener('click', () => {
      lastUserPrompt = '';
      history = [buildWelcomeMessage()];
      saveHistory(history);
      if (activeMode === 'actions') switchTab('guide');
      else renderMessages();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) setOpen(false);
    });

    root.querySelectorAll('.dlai-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        switchTab(tab.getAttribute('data-mode') || 'guide');
      });
    });

    input.addEventListener('input', autoResizeInput);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    if (micBtn && SpeechRecognitionCtor) {
      let recognition = null;
      let isListening = false;
      micBtn.addEventListener('click', () => {
        if (isListening && recognition) {
          recognition.stop();
          return;
        }
        try {
          recognition = new SpeechRecognitionCtor();
          recognition.lang = 'en-NG';
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;
          isListening = true;
          micBtn.classList.add('listening');
          recognition.onresult = (event) => {
            const transcript = event.results && event.results[0] && event.results[0][0] ? event.results[0][0].transcript : '';
            if (transcript) {
              input.value = (input.value ? input.value + ' ' : '') + transcript;
              autoResizeInput();
              input.focus();
            }
          };
          recognition.onend = () => {
            isListening = false;
            micBtn.classList.remove('listening');
          };
          recognition.onerror = () => {
            isListening = false;
            micBtn.classList.remove('listening');
          };
          recognition.start();
        } catch (_) {
          isListening = false;
          micBtn.classList.remove('listening');
        }
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (isBusy) return;
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      autoResizeInput();

      if (activeMode === 'support') {
        appendAdminThreadMessage(getClientId(), 'user-admin', text);
        renderMessages();
        return;
      }

      if (activeMode === 'actions') {
        switchTab('guide');
      }

      lastUserPrompt = text;
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const priorHistory = history.slice(-10).map(m => ({ role: m.role, text: m.text }));
      history.push({ role: 'user', text, time: now });
      saveHistory(history);

      isBusy = true;
      sendBtn.disabled = true;
      renderMessages();

      try {
        const res = await callAssistantAPI({
          message: text,
          mode: activeMode === 'actions' ? 'directives' : activeMode,
          context: gatherContext(),
          history: priorHistory
        });
        const actions = Array.isArray(res.actions) ? res.actions : [];
        const sources = Array.isArray(res.sources) ? res.sources : [];
        history.push({
          role: 'model',
          text: res.reply || 'Done.',
          actions,
          sources,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        saveHistory(history);

        const autoAct = actions.find(a => a && a.auto);
        if (autoAct) {
          setTimeout(() => executeAction(autoAct), 450);
        }
      } catch (err) {
        history.push({
          role: 'model',
          error: true,
          text: err.message || 'Could not reach the assistant right now. Tap Try Again or chat with us on WhatsApp.',
          actions: [],
          sources: [],
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        saveHistory(history);
      } finally {
        isBusy = false;
        sendBtn.disabled = false;
        renderMessages();
      }
    });

    window.addEventListener('hfhConciergeUpdated', () => {
      updateBadge();
      if (drawer.classList.contains('open') && activeMode === 'support') {
        renderMessages();
      }
    });

    updateBadge();
    if (sessionStorage.getItem(OPEN_STATE_KEY) === '1') {
      setOpen(true);
    }
  }

  const conciergeCompatApi = {
    getThreads,
    sendAdminReply(clientId, text) {
      appendAdminThreadMessage(clientId, 'admin', text);
    },
    ask: callAssistantAPI,
    open(initialPrompt) {
      mountWidget();
      const drawer = document.getElementById('dlai-drawer');
      if (drawer && !drawer.classList.contains('open')) {
        document.getElementById('dlai-launcher').click();
      }
      if (initialPrompt) {
        const inp = document.getElementById('dlai-input');
        const frm = document.getElementById('dlai-form');
        if (inp && frm) {
          inp.value = initialPrompt;
          inp.dispatchEvent(new Event('input'));
          frm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      }
    }
  };

  window.DelawAIAssistant = conciergeCompatApi;
  window.DelawAIConcierge = window.DelawAIConcierge || conciergeCompatApi;
  window.HorllarxAIConcierge = window.HorllarxAIConcierge || conciergeCompatApi;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidget);
  } else {
    mountWidget();
  }
})(window, document);
