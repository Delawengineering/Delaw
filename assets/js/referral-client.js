/**
 * DE LAW Electrical & Rewinding Engineering Services — Customer & Referral Client Bridge
 * Captures ?ref=USERCODE links across pages, calls authenticated Netlify referral
 * endpoints, renders scannable QR codes, and syncs referral orders.
 */
(function (window, document) {
    'use strict';

    const REF_STORAGE_KEY = 'hfh_pending_referral_code_v1';
    const DEVICE_FP_KEY = 'hfh_device_fp_v1';

    function normalizeCode(raw) {
        return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    }

    function getDeviceFingerprint() {
        try {
            let fp = localStorage.getItem(DEVICE_FP_KEY);
            if (!fp) {
                const raw = [
                    navigator.userAgent || '',
                    navigator.language || '',
                    screen ? `${screen.width}x${screen.height}x${screen.colorDepth}` : '',
                    Intl?.DateTimeFormat?.().resolvedOptions?.().timeZone || ''
                ].join('|');
                let hash = 0;
                for (let i = 0; i < raw.length; i++) {
                    hash = ((hash << 5) - hash) + raw.charCodeAt(i);
                    hash |= 0;
                }
                fp = 'fp-' + Math.abs(hash).toString(36) + '-' + Date.now().toString(36).slice(-4);
                localStorage.setItem(DEVICE_FP_KEY, fp);
            }
            return fp;
        } catch (_) {
            return '';
        }
    }

    function captureRefFromUrl() {
        try {
            const params = new URLSearchParams(window.location.search);
            const raw = params.get('ref') || params.get('referral') || params.get('code') || '';
            const clean = normalizeCode(raw);
            if (clean && clean.length >= 4) {
                localStorage.setItem(REF_STORAGE_KEY, clean);
                sessionStorage.setItem(REF_STORAGE_KEY, clean);
                return clean;
            }
        } catch (_) {}
        return getStoredReferralCode();
    }

    function getStoredReferralCode() {
        try {
            return normalizeCode(sessionStorage.getItem(REF_STORAGE_KEY) || localStorage.getItem(REF_STORAGE_KEY) || '');
        } catch (_) {
            return '';
        }
    }

    function clearStoredReferralCode() {
        try {
            localStorage.removeItem(REF_STORAGE_KEY);
            sessionStorage.removeItem(REF_STORAGE_KEY);
        } catch (_) {}
    }

    async function getAuthHeaders() {
        const headers = {
            'Content-Type': 'application/json',
            'x-device-fingerprint': getDeviceFingerprint()
        };
        if (window.HFHSupabase && typeof window.HFHSupabase.getSession === 'function') {
            const session = await window.HFHSupabase.getSession().catch(() => null);
            if (session && session.access_token) {
                headers.Authorization = `Bearer ${session.access_token}`;
            }
        }
        return headers;
    }

    async function validateReferralCode(code) {
        const clean = normalizeCode(code);
        if (!clean) return { valid: false };
        const res = await fetch(`/.netlify/functions/referral-track?code=${encodeURIComponent(clean)}`);
        if (!res.ok) return { valid: false };
        return res.json();
    }

    async function syncPendingAttribution(explicitCode = '', source = 'link') {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) return null;
        const code = normalizeCode(explicitCode || getStoredReferralCode());
        try {
            const res = await fetch('/.netlify/functions/referral-track', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    referralCode: code,
                    source,
                    deviceFingerprint: getDeviceFingerprint()
                })
            });
            const data = await res.json().catch(() => null);
            if (res.ok && data && (data.attributed || data.alreadyAttributed || data.blocked)) {
                clearStoredReferralCode();
            }
            return data;
        } catch (_) {
            return null;
        }
    }

    async function fetchWalletDashboard() {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) return null;
        const res = await fetch('/.netlify/functions/referral-wallet', { headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load referral wallet.');
        return data;
    }

    async function redeemStoreCredit(amountNGN) {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) throw new Error('Please sign in first.');
        const res = await fetch('/.netlify/functions/referral-wallet', {
            method: 'POST',
            headers,
            body: JSON.stringify({ action: 'redeem_store_credit', amountNGN })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not convert rewards to store credit.');
        return data;
    }

    async function verifyBank({ bankCode, bankName, accountNumber }) {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) throw new Error('Please sign in first.');
        const res = await fetch('/.netlify/functions/referral-wallet', {
            method: 'POST',
            headers,
            body: JSON.stringify({ action: 'verify_bank', bankCode, bankName, accountNumber })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.verification?.error || data.error || 'Could not verify Nigerian bank account.');
        return data;
    }

    async function requestPayout({ amountNGN, bankName, bankCode, accountNumber, accountName }) {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) throw new Error('Please sign in first.');
        const res = await fetch('/.netlify/functions/referral-wallet', {
            method: 'POST',
            headers,
            body: JSON.stringify({ action: 'request_payout', amountNGN, bankName, bankCode, accountNumber, accountName })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not submit payout request.');
        return data;
    }

    async function cancelPayout(payoutId) {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) throw new Error('Please sign in first.');
        const res = await fetch('/.netlify/functions/referral-wallet', {
            method: 'POST',
            headers,
            body: JSON.stringify({ action: 'cancel_payout', payoutId })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not cancel withdrawal request.');
        return data;
    }

    async function syncCheckoutOrder(orderData, applyStoreCreditNGN = 0) {
        try {
            const headers = await getAuthHeaders();
            const res = await fetch('/.netlify/functions/referral-process-order', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    action: 'sync_checkout_order',
                    order: orderData,
                    applyStoreCreditNGN: Number(applyStoreCreditNGN) || 0
                })
            });
            return res.json().catch(() => null);
        } catch (_) {
            return null;
        }
    }

    function buildPersonalReferralUrl(code) {
        const clean = normalizeCode(code);
        const origin = window.location.protocol.startsWith('http')
            ? window.location.origin
            : 'https://delawengineering.netlify.app';
        return `${origin}/register?ref=${encodeURIComponent(clean)}`;
    }

    let _qrLoaderPromise = null;
    function ensureQrLib() {
        if (typeof window.qrcode === 'function') return Promise.resolve(window.qrcode);
        if (!_qrLoaderPromise) {
            _qrLoaderPromise = new Promise((resolve) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';
                script.async = true;
                script.onload = () => resolve(typeof window.qrcode === 'function' ? window.qrcode : null);
                script.onerror = () => resolve(null);
                document.head.appendChild(script);
            });
        }
        return _qrLoaderPromise;
    }

    async function renderQrInto(containerEl, urlText) {
        if (!containerEl) return;
        const qrFactory = await ensureQrLib();
        if (qrFactory) {
            try {
                const qr = qrFactory(0, 'M');
                qr.addData(String(urlText || ''));
                qr.make();
                containerEl.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
                const svg = containerEl.querySelector('svg');
                if (svg) {
                    svg.setAttribute('class', 'w-full h-full');
                    svg.setAttribute('aria-label', 'Personal Referral QR Code');
                }
                return;
            } catch (_) {}
        }
        containerEl.innerHTML = '<div class="text-[10px] font-bold text-stone-500 p-3 text-center">QR Preview Ready Online</div>';
    }

    captureRefFromUrl();

    window.HFHReferral = {
        normalizeCode,
        captureRefFromUrl,
        getStoredReferralCode,
        clearStoredReferralCode,
        getDeviceFingerprint,
        validateReferralCode,
        syncPendingAttribution,
        fetchWalletDashboard,
        redeemStoreCredit,
        verifyBank,
        requestPayout,
        cancelPayout,
        syncCheckoutOrder,
        buildPersonalReferralUrl,
        renderQrInto
    };
})(window, document);
