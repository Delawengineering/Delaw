/**
 * DE LAW Electrical & Rewinding Engineering Services — Supabase Client Bridge
 * Safe public anon-key client (RLS enforced). Never place service_role or Paystack secret keys here.
 */
(function (window, document) {
    'use strict';

    const cfg = window.HFH_SUPABASE_CONFIG || {
        url: (document.querySelector('meta[name="supabase-url"]') || {}).content || '',
        anonKey: (document.querySelector('meta[name="supabase-anon-key"]') || {}).content || ''
    };

    let clientPromise = null;

    async function getClient() {
        if (!cfg.url || !cfg.anonKey) return null;
        if (!clientPromise) {
            clientPromise = import('https://esm.sh/@supabase/supabase-js@2')
                .then(({ createClient }) => createClient(cfg.url, cfg.anonKey))
                .catch(() => null);
        }
        return clientPromise;
    }

    const HFHSupabase = {
        isConfigured() {
            return Boolean(cfg.url && cfg.anonKey);
        },

        getClient,

        // 1. Authentication
        async signUp(email, password, fullName, phone = '', referralCode = '') {
            const sb = await getClient();
            if (!sb) throw new Error('Supabase is not configured yet.');
            const emailRedirectTo = window.location.protocol.startsWith('http')
                ? `${window.location.origin}/auth.html?verified=1`
                : 'auth.html?verified=1';
            const cleanRef = String(referralCode || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
            return sb.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo,
                    data: {
                        full_name: fullName,
                        ...(phone ? { phone } : {}),
                        ...(cleanRef ? { referred_by_code: cleanRef } : {})
                    }
                }
            });
        },

        async signIn(email, password) {
            const sb = await getClient();
            if (!sb) throw new Error('Supabase is not configured yet.');
            return sb.auth.signInWithPassword({ email, password });
        },

        async signInWithGoogle(redirectTo = window.location.origin + '/account.html') {
            const sb = await getClient();
            if (!sb) throw new Error('Supabase is not configured yet.');
            return sb.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo }
            });
        },

        async resetPassword(email, redirectTo) {
            const sb = await getClient();
            if (!sb) throw new Error('Supabase is not configured yet.');
            const targetUrl = redirectTo || (window.location.protocol.startsWith('http')
                ? `${window.location.origin}/auth.html?type=recovery`
                : 'auth.html?type=recovery');
            return sb.auth.resetPasswordForEmail(email, { redirectTo: targetUrl });
        },

        async updatePassword(newPassword) {
            const sb = await getClient();
            if (!sb) throw new Error('Supabase is not configured yet.');
            return sb.auth.updateUser({ password: newPassword });
        },

        async getSession() {
            const sb = await getClient();
            if (!sb) return null;
            const { data } = await sb.auth.getSession();
            return data ? data.session : null;
        },

        async onAuthStateChange(callback) {
            const sb = await getClient();
            if (!sb) return null;
            return sb.auth.onAuthStateChange(callback);
        },

        async signOut() {
            const sb = await getClient();
            if (sb) await sb.auth.signOut();
            ['aura_user', 'kedi_user', 'kedi_user_session'].forEach(k => localStorage.removeItem(k));
        },

        async getUser() {
            const sb = await getClient();
            if (!sb) return null;
            const { data } = await sb.auth.getUser();
            return data ? data.user : null;
        },

        async getProfile() {
            const sb = await getClient();
            const user = await this.getUser();
            if (!sb || !user) return null;
            const { data } = await sb.from('profiles').select('*').eq('id', user.id).single();
            return data || null;
        },

        async isAdmin() {
            const profile = await this.getProfile();
            return Boolean(profile && profile.role === 'admin');
        },

        async requireAdmin() {
            const isLocalDev = ['localhost', '127.0.0.1', ''].includes(window.location.hostname)
                || window.location.protocol === 'file:';

            if (!this.isConfigured()) {
                return isLocalDev
                    ? { ok: true, mode: 'local-dev-fallback' }
                    : { ok: false, reason: 'not-configured' };
            }

            try {
                const user = await this.getUser();
                if (!user) return { ok: false, reason: 'unauthenticated' };
                const admin = await this.isAdmin();
                return admin ? { ok: true, mode: 'supabase-admin' } : { ok: false, reason: 'forbidden' };
            } catch (_) {
                return { ok: false, reason: 'verification-failed' };
            }
        },

        async updateProfile(patch) {
            const sb = await getClient();
            const user = await this.getUser();
            if (!sb || !user) throw new Error('Not signed in.');
            return sb.from('profiles').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', user.id).select().single();
        },

        // 2. Cart Synchronization
        async syncCartToCloud(localCart) {
            const sb = await getClient();
            const user = await this.getUser();
            if (!sb || !user) return;
            let { data: cart } = await sb.from('carts').select('id').eq('user_id', user.id).maybeSingle();
            if (!cart) {
                const res = await sb.from('carts').insert({ user_id: user.id }).select('id').single();
                cart = res.data;
            }
            if (!cart) return;
            await sb.from('cart_items').delete().eq('cart_id', cart.id);
            if (Array.isArray(localCart) && localCart.length) {
                const rows = localCart.map(i => ({
                    cart_id: cart.id,
                    product_id: String(i.id),
                    name: i.name || 'Engineering Service',
                    size: i.size || 'Standard Spec',
                    color: i.color || 'Workshop / Site',
                    unit_price: Number(i.price) || 0,
                    quantity: Math.max(1, parseInt(i.quantity || i.qty, 10) || 1),
                    quote_code: i.quoteCode || null,
                    img: i.img || 'public/assets/aistudio/inverter__4__1f0b6220.jpg'
                }));
                const ins = await sb.from('cart_items').insert(rows);
                if (ins.error && /quote_code/i.test(ins.error.message || '')) {
                    await sb.from('cart_items').insert(rows.map(({ quote_code: _q, ...rest }) => rest));
                }
            }
        },

        async loadCartFromCloud() {
            const sb = await getClient();
            const user = await this.getUser();
            if (!sb || !user) return null;
            const { data: cart } = await sb.from('carts').select('id').eq('user_id', user.id).maybeSingle();
            if (!cart) return [];
            const { data: items } = await sb.from('cart_items').select('*').eq('cart_id', cart.id);
            return (items || []).map(i => ({
                id: i.product_id,
                name: i.name,
                size: i.size,
                color: i.color,
                price: Number(i.unit_price),
                quantity: i.quantity,
                quoteCode: i.quote_code || undefined,
                quoteAccepted: Boolean(i.quote_code || Number(i.unit_price) > 0),
                img: i.img
            }));
        },

        // 3. Inflation-Safe Service Quotations (WhatsApp Request -> Admin Quote -> Pending Acceptance -> Cart)
        async requestServiceQuote(payload) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            return sb.rpc('request_service_quote', {
                p_product_id: String(payload.productId || 'custom-service'),
                p_service_name: String(payload.serviceName || 'DE LAW Engineering Service'),
                p_category: String(payload.category || 'Engineering Service'),
                p_spec_label: String(payload.specLabel || 'Standard Spec'),
                p_service_mode: String(payload.serviceMode || 'Workshop / Site Inspection'),
                p_quantity: Math.max(1, parseInt(payload.quantity, 10) || 1),
                p_customer_name: String(payload.customerName || ''),
                p_customer_phone: String(payload.customerPhone || ''),
                p_customer_email: payload.customerEmail || null,
                p_site_address: payload.siteAddress || null,
                p_customer_notes: payload.customerNotes || null,
                p_img: payload.img || null
            });
        },

        async getServiceQuoteStatus(quoteCode, clientToken) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            return sb.rpc('get_service_quote_status', {
                p_quote_code: String(quoteCode || ''),
                p_client_token: String(clientToken || '')
            });
        },

        async acceptServiceQuote(quoteCode, clientToken) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            return sb.rpc('accept_service_quote', {
                p_quote_code: String(quoteCode || ''),
                p_client_token: String(clientToken || '')
            });
        },

        async markQuoteAddedToCart(quoteCode, clientToken) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            return sb.rpc('mark_quote_added_to_cart', {
                p_quote_code: String(quoteCode || ''),
                p_client_token: String(clientToken || '')
            });
        },

        async declineServiceQuote(quoteCode, clientToken, reason = null) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            return sb.rpc('decline_service_quote', {
                p_quote_code: String(quoteCode || ''),
                p_client_token: String(clientToken || ''),
                p_reason: reason || null
            });
        },

        async adminListQuotes(statusFilter = 'all') {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            let q = sb.from('service_quotes').select('*').order('created_at', { ascending: false }).limit(200);
            if (statusFilter && statusFilter !== 'all') {
                q = q.eq('status', statusFilter);
            }
            return q;
        },

        async adminPublishQuote({ id, quoteCode, quotedPriceNgn, mobilizationFeeNgn = 0, currency = 'NGN', adminQuoteNotes = '', expiresAt = null }) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            const user = await this.getUser().catch(() => null);
            const patch = {
                quoted_price_ngn: Math.max(0, Number(quotedPriceNgn) || 0),
                mobilization_fee_ngn: Math.max(0, Number(mobilizationFeeNgn) || 0),
                currency: String(currency || 'NGN'),
                admin_quote_notes: String(adminQuoteNotes || '').trim() || null,
                quoted_by: user ? user.id : null,
                quoted_at: new Date().toISOString(),
                expires_at: expiresAt || null,
                status: 'quoted',
                updated_at: new Date().toISOString()
            };
            const target = id
                ? sb.from('service_quotes').update(patch).eq('id', id).select().single()
                : sb.from('service_quotes').update(patch).eq('quote_code', quoteCode).select().single();
            return target;
        },

        async adminUpdateQuoteStatus(id, status, adminQuoteNotes) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            const patch = { status, updated_at: new Date().toISOString() };
            if (typeof adminQuoteNotes === 'string') {
                patch.admin_quote_notes = adminQuoteNotes.trim() || null;
            }
            return sb.from('service_quotes').update(patch).eq('id', id).select().single();
        },

        async adminCreateManualQuote(payload) {
            const sb = await getClient();
            if (!sb) return { data: null, error: new Error('Supabase not configured') };
            const user = await this.getUser().catch(() => null);
            const hasPrice = payload.quotedPriceNgn !== undefined && payload.quotedPriceNgn !== null && Number(payload.quotedPriceNgn) > 0;
            const quoteCode = payload.quoteCode || ('DLQ-' + Math.random().toString(36).slice(2, 10).toUpperCase());
            return sb.from('service_quotes').insert({
                quote_code: quoteCode,
                product_id: String(payload.productId || 'custom-service'),
                service_name: String(payload.serviceName || 'DE LAW Engineering Service'),
                category: String(payload.category || 'Engineering Service'),
                spec_label: String(payload.specLabel || 'Standard Spec'),
                service_mode: String(payload.serviceMode || 'Workshop / Site Inspection'),
                quantity: Math.max(1, parseInt(payload.quantity, 10) || 1),
                customer_name: String(payload.customerName || 'Client'),
                customer_phone: String(payload.customerPhone || ''),
                customer_email: payload.customerEmail || null,
                site_address: payload.siteAddress || null,
                customer_notes: payload.customerNotes || null,
                img: payload.img || null,
                quoted_price_ngn: hasPrice ? Number(payload.quotedPriceNgn) : null,
                mobilization_fee_ngn: Math.max(0, Number(payload.mobilizationFeeNgn) || 0),
                admin_quote_notes: payload.adminQuoteNotes || null,
                quoted_by: hasPrice && user ? user.id : null,
                quoted_at: hasPrice ? new Date().toISOString() : null,
                status: hasPrice ? 'quoted' : 'pending_quote'
            }).select().single();
        },

        async subscribeQuoteChanges(callback) {
            const sb = await getClient();
            if (!sb || typeof sb.channel !== 'function') return null;
            return sb.channel('delaw-service-quotes-rt')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'service_quotes' }, (payload) => {
                    if (typeof callback === 'function') callback(payload);
                })
                .subscribe();
        },

        // 4. Paystack Checkout (via Netlify Functions)
        async initPaystackCheckout(payload) {
            const res = await fetch('/.netlify/functions/paystack-init', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            return res.json();
        },

        async verifyPaystackPayment(reference) {
            const res = await fetch('/.netlify/functions/paystack-verify?reference=' + encodeURIComponent(reference));
            return res.json();
        }
    };

    // Listen to local cart updates and sync when logged in
    window.addEventListener('horllarxCartUpdated', (e) => {
        if (HFHSupabase.isConfigured() && e.detail && Array.isArray(e.detail.cart)) {
            HFHSupabase.syncCartToCloud(e.detail.cart).catch(() => {});
        }
    });

    window.HFHSupabase = HFHSupabase;
})(window, document);
