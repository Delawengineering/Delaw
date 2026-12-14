/**
 * DE LAW Electrical & Rewinding Engineering Services Authentication System
 * Supabase/Firebase-first authentication with secure PBKDF2 local fallback,
 * Google Sign-In, password recovery, profile management, and safe redirects.
 */

const AuraAuth = {
    STORAGE_ACCOUNTS: 'kedi_offline_accounts',
    SESSION_KEYS: ['aura_user', 'kedi_user', 'kedi_user_session'],

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    async hashPassword(password, salt = crypto.getRandomValues(new Uint8Array(16)).join(',')) {
        if (!window.crypto?.subtle) return `legacy:${password}`;
        const encoder = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
        const saltBytes = new Uint8Array(salt.split(',').map(Number));
        const derived = await crypto.subtle.deriveBits({
            name: 'PBKDF2',
            salt: saltBytes,
            iterations: 100000,
            hash: 'SHA-256'
        }, key, 256);
        return `${salt}:${Array.from(new Uint8Array(derived)).map(b => b.toString(16).padStart(2, '0')).join('')}`;
    },

    normalizeEmail(email) {
        return String(email || '').trim().toLowerCase();
    },

    validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    },

    evaluatePasswordStrength(password) {
        const val = String(password || '');
        let score = 0;
        if (val.length >= 8) score++;
        if (val.length >= 12) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/[0-9]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        if (!val) return { score: 0, label: '', color: '#e2e8f0', pct: 0 };
        if (val.length < 8 || score <= 2) return { score: 1, label: 'Weak — use 8+ chars with numbers or symbols', color: '#ef4444', pct: 30 };
        if (score === 3) return { score: 2, label: 'Fair — add uppercase or a symbol', color: '#f59e0b', pct: 60 };
        if (score === 4) return { score: 3, label: 'Good password', color: '#10b981', pct: 82 };
        return { score: 4, label: 'Strong password', color: '#059669', pct: 100 };
    },

    getSafeRedirect(fallback = 'account.html') {
        try {
            const params = new URLSearchParams(window.location.search);
            const raw = (params.get('redirect') || params.get('next') || '').trim();
            if (!raw) return fallback;
            // Allow only relative same-site HTML paths
            if (/^(?:https?:)?\/\//i.test(raw) || raw.startsWith('javascript:') || raw.startsWith('data:')) {
                return fallback;
            }
            const clean = raw.replace(/^\/+/, '');
            return clean || fallback;
        } catch (_) {
            return fallback;
        }
    },

    getAccounts() {
        try { return JSON.parse(localStorage.getItem(this.STORAGE_ACCOUNTS) || '{}'); }
        catch (_) { return {}; }
    },

    saveAccounts(accounts) {
        localStorage.setItem(this.STORAGE_ACCOUNTS, JSON.stringify(accounts));
    },

    getSession() {
        for (const key of ['kedi_user_session', 'kedi_user', 'aura_user']) {
            try {
                const raw = localStorage.getItem(key) || sessionStorage.getItem(key);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.email) return parsed;
                }
            } catch (_) {}
        }
        return null;
    },

    setSession(user, options = {}) {
        const remember = options.remember !== false;
        const email = this.normalizeEmail(user.email);
        const fallbackName = email ? email.split('@')[0].replace(/[._-]+/g, ' ') : 'Member';
        const session = {
            id: user.id || user.uid || `local-${Date.now()}`,
            name: (user.name || user.displayName || fallbackName).trim(),
            displayName: (user.displayName || user.name || '').trim(),
            email,
            phone: (user.phone || user.phoneNumber || '').trim(),
            picture: user.picture || user.photoURL || '',
            role: user.role || 'member',
            authProvider: user.authProvider || (user.uid ? 'firebase' : 'local'),
            updatedAt: new Date().toISOString()
        };

        const serialized = JSON.stringify(session);
        const token = session.authProvider === 'firebase' ? 'firebase-token' : (user.accessToken || `local-${Date.now()}`);

        // Always sync localStorage so multi-page navigation works seamlessly;
        // if remember === false, also track session-only marker so tab closure can optionally be respected.
        this.SESSION_KEYS.forEach(k => localStorage.setItem(k, serialized));
        localStorage.setItem('kedi_token', token);
        if (!remember) {
            sessionStorage.setItem('kedi_ephemeral_session', '1');
        } else {
            sessionStorage.removeItem('kedi_ephemeral_session');
        }

        this.syncToDatabase(session);
        this.checkAuthState();
        window.dispatchEvent(new CustomEvent('auraAuthChanged', { detail: { user: session } }));
        return session;
    },

    syncToDatabase(session) {
        try {
            if (!window.KediHarborDB) return;
            const existing = window.KediHarborDB.readMany('users', { email: session.email });
            if (existing && existing.length > 0) {
                window.KediHarborDB.update('users', existing[0].id, {
                    name: session.name,
                    phone: session.phone || existing[0].phone || '',
                    role: session.role || existing[0].role || 'member'
                });
            } else {
                window.KediHarborDB.create('users', {
                    id: session.id,
                    name: session.name,
                    email: session.email,
                    phone: session.phone || '',
                    role: session.role || 'member'
                });
            }
        } catch (_) {}
    },

    createAuthError(message, field = '', code = '') {
        const err = new Error(message);
        if (field) err.field = field;
        if (code) err.code = code;
        return err;
    },

    formatAuthError(err) {
        const code = err?.code || '';
        const map = {
            'auth/email-already-in-use': 'An account already exists for this email. Try signing in instead.',
            'auth/invalid-credential': 'Invalid email or password. Please check your email and password and try again.',
            'auth/wrong-password': 'Invalid email or password. Please check your email and password and try again.',
            'auth/user-not-found': 'No account was found with this email address.',
            'auth/invalid-email': 'Invalid email address. Please enter a valid email (e.g., you@example.com).',
            'auth/weak-password': 'Invalid password. Password must be at least 8 characters.',
            'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
            'auth/popup-closed-by-user': 'Google sign-in popup was closed before finishing.',
            'auth/popup-blocked': 'Your browser blocked the sign-in popup. Please allow popups and try again.',
            'auth/unauthorized-domain': 'Google sign-in is not authorized on this domain yet. Use email & password below.',
            'auth/operation-not-allowed': 'This sign-in method is currently disabled on Firebase.'
        };
        return map[code] || err?.message || 'Could not complete authentication.';
    },

    shouldFallbackToLocal(err) {
        const code = err?.code || '';
        return [
            'auth/network-request-failed',
            'auth/internal-error',
            'auth/operation-not-allowed',
            'auth/configuration-not-found'
        ].includes(code);
    },

    init() {
        this.checkAuthState();
        this.bindEvents();
    },

    checkAuthState() {
        const user = this.getSession();
        const firstName = user ? this.escapeHtml((user.name || 'Member').split(' ')[0]) : '';

        document.querySelectorAll('.login-sign-btn, [data-auth-link]').forEach(element => {
            const anchor = element.tagName === 'A' ? element : element.querySelector('a');
            const target = anchor || element;

            if (user) {
                if (anchor) anchor.href = 'account.html';
                if (element.tagName === 'A') element.href = 'account.html';

                const wrapSpans = target.querySelectorAll('.btn-wrap > span');
                if (wrapSpans.length) {
                    wrapSpans.forEach(sp => {
                        sp.innerHTML = `<i class="fas fa-user-circle" aria-hidden="true"></i> ${firstName}`;
                    });
                } else {
                    target.innerHTML = `<i class="fas fa-user-circle" aria-hidden="true"></i> <span>${firstName}</span>`;
                }
                target.title = `Signed in as ${user.name || user.email} — Open account`;
            } else {
                if (anchor) anchor.href = 'auth.html';
                if (element.tagName === 'A') element.href = 'auth.html';

                const wrapSpans = target.querySelectorAll('.btn-wrap > span');
                if (wrapSpans.length) {
                    wrapSpans.forEach(sp => {
                        sp.textContent = 'Login / Sign Up';
                    });
                } else if (element.hasAttribute('data-auth-link')) {
                    target.innerHTML = '<i class="fas fa-user-circle" aria-hidden="true"></i> <span>Sign in</span>';
                }
                target.title = 'Sign in or create an account';
            }
        });

        // Sync header user SVG icon links
        document.querySelectorAll('.header__icons .icon img[src*="user.svg"]').forEach(img => {
            const link = img.closest('a');
            if (link) {
                link.href = user ? 'account.html' : 'auth.html';
                link.title = user ? `${user.name || 'Member'} — Dashboard` : 'Sign in / Create account';
            }
        });

        document.body.classList.toggle('is-authenticated', Boolean(user));
    },

    async login(email, password, options = {}) {
        email = this.normalizeEmail(email);
        if (!email) throw this.createAuthError('Please enter your email address.', 'email');
        if (!this.validateEmail(email)) throw this.createAuthError('Invalid email address. Please enter a valid email (e.g., you@example.com).', 'email');
        if (!password) throw this.createAuthError('Please enter your password.', 'password');

        if (window.HFHSupabase?.isConfigured?.()) {
            const { data, error } = await window.HFHSupabase.signIn(email, password);
            if (error) {
                const rawMsg = String(error.message || '');
                if (/invalid login credentials/i.test(rawMsg) || error.code === 'invalid_credentials') {
                    throw this.createAuthError('Invalid email or password. Please check your email and password and try again.', 'both');
                }
                if (/email not confirmed/i.test(rawMsg)) {
                    throw this.createAuthError('Your email is not verified yet. Please check your inbox for the verification link.', 'email');
                }
                throw this.createAuthError(rawMsg || 'Invalid email or password.', 'both');
            }
            const profile = await window.HFHSupabase.getProfile().catch(() => null);
            const meta = data?.user?.user_metadata || {};
            const session = this.setSession({
                id: data.user.id,
                email: data.user.email,
                name: profile?.full_name || meta.full_name || '',
                phone: profile?.phone || meta.phone || '',
                role: profile?.role || 'customer',
                authProvider: 'supabase',
                accessToken: data.session?.access_token || 'supabase-token'
            }, options);
            if (window.HFHReferral && typeof window.HFHReferral.syncPendingAttribution === 'function') {
                await window.HFHReferral.syncPendingAttribution('', 'link').catch(() => {});
            }
            return { ok: true, user: session };
        }

        if (window.AuraFirebase?.auth) {
            try {
                const credential = await window.AuraFirebase.signInWithEmailAndPassword(window.AuraFirebase.auth, email, password);
                const accounts = this.getAccounts();
                const localMeta = accounts[email] || {};
                const session = this.setSession({
                    ...credential.user,
                    email: credential.user.email,
                    name: credential.user.displayName || localMeta.name,
                    phone: localMeta.phone || '',
                    authProvider: 'firebase'
                }, options);
                return { ok: true, user: session };
            } catch (error) {
                if (!this.shouldFallbackToLocal(error)) {
                    // Check if user has a local fallback account with matching email before failing
                    const accounts = this.getAccounts();
                    const localAcc = accounts[email];
                    if (!localAcc || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
                        const wrapped = new Error(this.formatAuthError(error));
                        wrapped.code = error.code;
                        throw wrapped;
                    }
                }
            }
        }

        const accounts = this.getAccounts();
        const account = accounts[email];
        if (!account) throw this.createAuthError('No account was found for this email. Check your email or create an account first.', 'email');

        const [salt] = String(account.passwordHash || '').split(':', 2);
        const hash = await this.hashPassword(password, salt);
        if (hash !== account.passwordHash) throw this.createAuthError('Invalid password. Please check your password and try again.', 'password');

        const session = this.setSession({ ...account, authProvider: 'local' }, options);
        return { ok: true, user: session };
    },

    async signup(email, password, name = '', options = {}) {
        email = this.normalizeEmail(email);
        const cleanName = String(name || '').trim();
        const cleanPhone = String(options.phone || '').trim();
        const cleanRefCode = String(options.referralCode || window.HFHReferral?.getStoredReferralCode?.() || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');

        if (!cleanName) throw this.createAuthError('Please enter your full name.', 'name');
        if (!email) throw this.createAuthError('Please enter your email address.', 'email');
        if (!this.validateEmail(email)) throw this.createAuthError('Invalid email address. Please enter a valid email (e.g., you@example.com).', 'email');
        if (String(password || '').length < 8) throw this.createAuthError('Invalid password. Password must be at least 8 characters.', 'password');

        if (window.HFHSupabase?.isConfigured?.()) {
            const { data, error } = await window.HFHSupabase.signUp(email, password, cleanName, cleanPhone, cleanRefCode);
            if (error) throw new Error(error.message || 'Could not create account.');
            if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
                throw new Error('An account already exists for this email. Sign in instead.');
            }
            // If Supabase returned an active session immediately (e.g. confirm-email off), lock referral attribution on server before signOut
            if (data?.session?.access_token && cleanRefCode && window.HFHReferral?.syncPendingAttribution) {
                await window.HFHReferral.syncPendingAttribution(cleanRefCode, options.referralSource || 'link').catch(() => {});
            }
            const needsEmailVerification = !data?.session;
            // Ensure user is never auto-logged in after registration
            try { await window.HFHSupabase.signOut(); } catch (_) {}
            return {
                ok: true,
                requiresLogin: true,
                needsEmailVerification,
                email,
                message: needsEmailVerification
                    ? `Account created for ${email}! Please verify your email, then sign in.`
                    : `Account created for ${email}! Please sign in to continue.`
            };
        }

        if (window.AuraFirebase?.auth) {
            try {
                const credential = await window.AuraFirebase.createUserWithEmailAndPassword(window.AuraFirebase.auth, email, password);
                if (cleanName && window.AuraFirebase.updateProfile) {
                    try {
                        await window.AuraFirebase.updateProfile(credential.user, { displayName: cleanName });
                    } catch (_) {}
                }
                if (window.AuraFirebase.signOut) {
                    try { await window.AuraFirebase.signOut(window.AuraFirebase.auth); } catch (_) {}
                }
                return {
                    ok: true,
                    requiresLogin: true,
                    email,
                    message: `Account created for ${email}! Please sign in to continue.`
                };
            } catch (error) {
                if (!this.shouldFallbackToLocal(error)) {
                    const wrapped = new Error(this.formatAuthError(error));
                    wrapped.code = error.code;
                    throw wrapped;
                }
            }
        }

        const accounts = this.getAccounts();
        if (accounts[email]) throw new Error('An account already exists for this email. Sign in instead.');

        const account = {
            id: `local-${crypto?.randomUUID ? crypto.randomUUID() : Date.now()}`,
            name: cleanName || email.split('@')[0].replace(/[._-]+/g, ' '),
            email,
            phone: cleanPhone,
            passwordHash: await this.hashPassword(password),
            role: 'member',
            authProvider: 'local',
            createdAt: new Date().toISOString()
        };
        accounts[email] = account;
        this.saveAccounts(accounts);
        return {
            ok: true,
            requiresLogin: true,
            email,
            message: `Account created for ${email}! Please sign in to continue.`
        };
    },

    async signInWithGoogle(options = {}) {
        if (window.HFHSupabase?.isConfigured?.()) {
            const redirectTo = window.location.origin + '/' + this.getSafeRedirect('account.html');
            const { error } = await window.HFHSupabase.signInWithGoogle(redirectTo);
            if (error) throw new Error(error.message || 'Google Sign-In could not be completed.');
            return { ok: true, redirecting: true };
        }
        if (!window.AuraFirebase?.auth || !window.AuraFirebase?.GoogleAuthProvider || !window.AuraFirebase?.signInWithPopup) {
            throw new Error('Google Sign-In requires an active internet connection.');
        }
        try {
            const provider = new window.AuraFirebase.GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });
            const credential = await window.AuraFirebase.signInWithPopup(window.AuraFirebase.auth, provider);
            const session = this.setSession({
                ...credential.user,
                email: credential.user.email,
                name: credential.user.displayName,
                picture: credential.user.photoURL,
                authProvider: 'firebase'
            }, options);
            return { ok: true, user: session };
        } catch (error) {
            const wrapped = new Error(this.formatAuthError(error));
            wrapped.code = error.code;
            throw wrapped;
        }
    },

    async resetPassword(email) {
        email = this.normalizeEmail(email);
        if (!email) throw this.createAuthError('Please enter your email address.', 'email');
        if (!this.validateEmail(email)) throw this.createAuthError('Invalid email address. Please enter a valid email (e.g., you@example.com).', 'email');

        if (window.HFHSupabase?.isConfigured?.()) {
            const { error } = await window.HFHSupabase.resetPassword(email);
            if (error) throw new Error(error.message || 'Could not send reset email.');
            return {
                ok: true,
                message: `If an account exists for ${email}, a password reset link has been sent to your inbox.`
            };
        }

        if (window.AuraFirebase?.auth && window.AuraFirebase?.sendPasswordResetEmail) {
            try {
                await window.AuraFirebase.sendPasswordResetEmail(window.AuraFirebase.auth, email);
                return {
                    ok: true,
                    message: `If an account exists for ${email}, a password reset link has been sent to your inbox.`
                };
            } catch (error) {
                if (!this.shouldFallbackToLocal(error)) {
                    const wrapped = new Error(this.formatAuthError(error));
                    wrapped.code = error.code;
                    throw wrapped;
                }
            }
        }

        const accounts = this.getAccounts();
        if (accounts[email]) {
            return {
                ok: true,
                local: true,
                message: 'Local account found. Enter a new password below to update your offline credentials.'
            };
        }
        throw new Error('No online or local account was found for that email.');
    },

    async resetLocalPassword(email, newPassword) {
        email = this.normalizeEmail(email);
        if (!email || !this.validateEmail(email)) throw this.createAuthError('Invalid email address. Please enter a valid email.', 'email');
        if (String(newPassword || '').length < 8) throw this.createAuthError('Invalid password. Password must be at least 8 characters.', 'resetNewPassword');
        const accounts = this.getAccounts();
        if (!accounts[email]) throw new Error('No local account found for this email.');
        accounts[email].passwordHash = await this.hashPassword(newPassword);
        accounts[email].updatedAt = new Date().toISOString();
        this.saveAccounts(accounts);
        return { ok: true, message: 'Password updated! You can now sign in with your new password.' };
    },

    async completePasswordReset(newPassword) {
        const pass = String(newPassword || '');
        if (pass.length < 8) {
            throw this.createAuthError('Invalid password. Password must be at least 8 characters.', 'resetNewPassword');
        }
        if (window.HFHSupabase?.isConfigured?.()) {
            const { error } = await window.HFHSupabase.updatePassword(pass);
            if (error) {
                throw new Error(error.message || 'Could not update password. Your reset link may have expired — please request a new one.');
            }
            try { await window.HFHSupabase.signOut(); } catch (_) {}
            return { ok: true, message: 'Password updated! You can now sign in with your new password.' };
        }
        throw new Error('Password recovery is not configured.');
    },

    async updateUserProfile(updates = {}) {
        const current = this.getSession();
        if (!current) throw new Error('No active session.');

        const nextName = String(updates.name || current.name || '').trim();
        const nextDisplay = String(updates.displayName ?? current.displayName ?? nextName).trim();
        const nextPhone = String(updates.phone ?? current.phone ?? '').trim();

        if (!nextName) throw new Error('Full name cannot be empty.');

        if (window.AuraFirebase?.auth?.currentUser && window.AuraFirebase?.updateProfile) {
            try {
                await window.AuraFirebase.updateProfile(window.AuraFirebase.auth.currentUser, {
                    displayName: nextDisplay || nextName
                });
            } catch (_) {}
        }

        const accounts = this.getAccounts();
        if (accounts[current.email]) {
            accounts[current.email].name = nextName;
            accounts[current.email].displayName = nextDisplay;
            accounts[current.email].phone = nextPhone;
            accounts[current.email].updatedAt = new Date().toISOString();
            this.saveAccounts(accounts);
        }

        const updated = this.setSession({
            ...current,
            name: nextName,
            displayName: nextDisplay,
            phone: nextPhone
        });
        return { ok: true, user: updated };
    },

    async logout(redirectTo = 'auth.html') {
        this.SESSION_KEYS.forEach(k => {
            localStorage.removeItem(k);
            sessionStorage.removeItem(k);
        });
        localStorage.removeItem('kedi_token');
        sessionStorage.removeItem('kedi_ephemeral_session');

        if (window.HFHSupabase?.isConfigured?.()) {
            try { await window.HFHSupabase.signOut(); } catch (_) {}
        }
        if (window.AuraFirebase?.auth && window.AuraFirebase?.signOut) {
            try { await window.AuraFirebase.signOut(window.AuraFirebase.auth); } catch (_) {}
        }
        window.dispatchEvent(new CustomEvent('auraAuthChanged', { detail: { user: null } }));
        if (redirectTo) window.location.href = redirectTo;
    },

    bindEvents() {
        document.querySelectorAll('[data-auth-logout]').forEach(button => {
            button.addEventListener('click', event => {
                event.preventDefault();
                this.logout();
            });
        });
    }
};

window.AuraAuth = AuraAuth;
document.addEventListener('DOMContentLoaded', () => AuraAuth.init());
