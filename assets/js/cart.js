/**
 * DE LAW Electrical & Rewinding Engineering Services — Global Service Request, Specs & Saved List Engine
 * Supports Capacity/Rating, Phase/Voltage, Quantity, Live Currency, and Persistent Saved Services
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */

const DEFAULT_DELAW_IMG = 'public/assets/aistudio/inverter__4__1f0b6220.jpg';

const CartSystem = {
    CART_KEY: 'kedi_cart',
    WISHLIST_KEY: 'horllarx_wishlist',

    init() {
        this.updateHeaderCount();
        this.updateWishlistCount();
        this.updateAuthState();
        this.ensureCartVisibility();
        this.attachGlobalListeners();
    },

    updateAuthState() {
        if (window.AuraAuth && typeof window.AuraAuth.checkAuthState === 'function') {
            window.AuraAuth.checkAuthState();
        } else {
            const user = (() => {
                try {
                    return JSON.parse(localStorage.getItem('kedi_user_session') || localStorage.getItem('kedi_user') || 'null');
                } catch (_) { return null; }
            })();
            const userIcons = document.querySelectorAll('.header__icons .icon img[src*="user.svg"]');
            userIcons.forEach(img => {
                const link = img.closest('a');
                if (link) link.href = user ? 'account.html' : 'auth.html';
            });
        }
    },

    ensureCartVisibility() {
        const cartIcons = document.querySelectorAll('.header-cart, .header__icons .cart, a[href*="cart.html"]');
        const cartImages = document.querySelectorAll('img[src*="cart.svg"]');

        cartImages.forEach(img => {
            const link = img.closest('a');
            if (link) {
                link.href = 'cart.html';
                link.style.display = 'flex';
            }
        });

        cartIcons.forEach(icon => {
            icon.style.display = 'flex';
            if (icon.tagName === 'A') icon.href = 'cart.html';
        });
    },

    getCart() {
        try {
            const raw = JSON.parse(localStorage.getItem(this.CART_KEY) || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) {
            return [];
        }
    },

    saveCart(cart) {
        localStorage.setItem(this.CART_KEY, JSON.stringify(cart));
        this.updateHeaderCount();
        window.dispatchEvent(new CustomEvent('horllarxCartUpdated', { detail: { cart } }));
    },

    getCatalog() {
        return (window.DELAW_PRODUCTS && window.DELAW_PRODUCTS.length)
            ? window.DELAW_PRODUCTS
            : (window.HORLLARX_PRODUCTS || []);
    },

    addToCart(item) {
        if (!item) return;

        // Inflation-Safe Gate: route unquoted storefront clicks to WhatsApp Quotation + Pending Window
        if (!item.quoteAccepted && !item.bypassQuoteGate) {
            if (window.DelawQuoteEngine && typeof window.DelawQuoteEngine.openQuoteModal === 'function') {
                window.DelawQuoteEngine.openQuoteModal(item);
                return;
            }
        }

        const cart = this.getCart();
        const qtyToAdd = Math.max(1, parseInt(item.quantity || item.qty, 10) || 1);
        const effectivePrice = Number(item.price) || 0;

        const catalogItem = this.getCatalog().find(p => p.id === item.id);
        const size = item.size || (catalogItem && catalogItem.sizes && catalogItem.sizes[0]) || 'Standard Spec';
        const color = item.color || (catalogItem && catalogItem.colors && catalogItem.colors[0] && catalogItem.colors[0].name) || 'Workshop / Site';

        const existing = cart.find(i =>
            i.id === item.id &&
            (i.quoteCode || '') === (item.quoteCode || '') &&
            (i.size || 'Standard Spec') === size &&
            (i.color || 'Workshop / Site') === color
        );

        if (existing) {
            existing.quantity = (parseInt(existing.quantity || existing.qty, 10) || 1) + qtyToAdd;
            existing.price = effectivePrice;
            if (item.quoteCode) existing.quoteCode = item.quoteCode;
            if (item.quoteToken) existing.quoteToken = item.quoteToken;
            if (item.quoteAccepted) existing.quoteAccepted = true;
            if (item.quotedNote) existing.quotedNote = item.quotedNote;
            delete existing.qty;
        } else {
            cart.push({
                id: item.id,
                name: item.name,
                price: effectivePrice,
                img: item.img || item.image || (catalogItem && catalogItem.img) || DEFAULT_DELAW_IMG,
                size,
                color,
                quantity: qtyToAdd,
                quoteCode: item.quoteCode || undefined,
                quoteToken: item.quoteToken || undefined,
                quoteAccepted: Boolean(item.quoteAccepted),
                quotedNote: item.quotedNote || undefined,
                mobilizationFee: Number(item.mobilizationFee) || 0
            });
        }

        this.saveCart(cart);
        this.showNotification(`Added quoted item ${qtyToAdd > 1 ? qtyToAdd + '× ' : ''}${item.name} (${size}) to your cart!`);
    },

    updateHeaderCount() {
        const cart = this.getCart();
        const totalItems = cart.reduce((acc, item) => acc + (parseInt(item.quantity || item.qty, 10) || 1), 0);
        const countEls = document.querySelectorAll('.cart-count, .header__icons .count, #cart-count, .cart_btn .count');
        countEls.forEach(el => {
            el.innerText = totalItems;
        });
    },

    // ================= SAVED SERVICES / WISHLIST =================
    getWishlist() {
        try {
            const raw = JSON.parse(localStorage.getItem(this.WISHLIST_KEY) || localStorage.getItem('wishlist') || '[]');
            return Array.isArray(raw) ? raw : [];
        } catch (_) {
            return [];
        }
    },

    saveWishlist(list) {
        localStorage.setItem(this.WISHLIST_KEY, JSON.stringify(list));
        localStorage.setItem('wishlist', JSON.stringify(list));
        this.updateWishlistCount();
        window.dispatchEvent(new CustomEvent('horllarxWishlistUpdated', { detail: { wishlist: list } }));
    },

    isWishlisted(id) {
        return this.getWishlist().some(item => item.id === id);
    },

    toggleWishlist(item) {
        const list = this.getWishlist();
        const idx = list.findIndex(w => w.id === item.id);
        let added = false;
        if (idx > -1) {
            list.splice(idx, 1);
            this.showNotification(`Removed ${item.name} from saved services`);
        } else {
            const prod = this.getCatalog().find(p => p.id === item.id) || item;
            list.push({
                id: prod.id,
                name: prod.name,
                price: Number(prod.price) || Number(item.price) || 0,
                img: prod.img || item.img || DEFAULT_DELAW_IMG,
                category: prod.category || item.category || 'Engineering'
            });
            added = true;
            this.showNotification(`Saved ${prod.name} to your service list!`);
        }
        this.saveWishlist(list);
        return added;
    },

    updateWishlistCount() {
        const count = this.getWishlist().length;
        document.querySelectorAll('.wish-count, .wishlist-count, #wishlist-count').forEach(el => {
            el.textContent = count;
        });
    },

    showNotification(message) {
        let toast = document.getElementById('cart-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'cart-toast';
            toast.style.cssText = `
                position: fixed;
                bottom: 92px;
                right: 20px;
                background: #10243A;
                color: #f8fafc;
                border: 1px solid rgba(242, 140, 40, 0.55);
                padding: 12px 22px;
                border-radius: 999px;
                font-weight: 700;
                font-size: 13px;
                box-shadow: 0 14px 35px rgba(15, 23, 42, 0.35);
                z-index: 10000;
                transform: translateY(140px);
                transition: all 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
                display: flex;
                align-items: center;
                gap: 10px;
                max-width: calc(100vw - 40px);
            `;
            document.body.appendChild(toast);
        }

        const safeMsg = String(message || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        toast.innerHTML = `<i class="fas fa-check-circle" style="color:#F28C28;"></i> <span>${safeMsg}</span>`;
        toast.style.transform = 'translateY(0)';

        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => {
            toast.style.transform = 'translateY(160px)';
        }, 3200);
    },

    attachGlobalListeners() {
        document.addEventListener('click', (e) => {
            const addBtn = e.target.closest('.add-to-cart-btn');
            if (addBtn) {
                const { id, name, price, img, size, color } = addBtn.dataset;
                this.addToCart({ id, name, price, img, size, color });
            }
            const wishBtn = e.target.closest('.wishlist-toggle-btn');
            if (wishBtn) {
                e.preventDefault();
                e.stopPropagation();
                const { id, name, price, img, category } = wishBtn.dataset;
                const added = this.toggleWishlist({ id, name, price, img, category });
                const icon = wishBtn.querySelector('i');
                if (icon) {
                    icon.classList.toggle('fas', added);
                    icon.classList.toggle('far', !added);
                    wishBtn.classList.toggle('text-rose-500', added);
                }
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => CartSystem.init());

window.addToCart = function(id, name, price, img, qty = 1, meta = {}) {
    CartSystem.addToCart({
        id,
        name,
        price,
        img,
        quantity: qty,
        size: meta.size,
        color: meta.color,
        category: meta.category,
        notes: meta.notes,
        quoteCode: meta.quoteCode,
        quoteToken: meta.quoteToken,
        quoteAccepted: Boolean(meta.quoteAccepted),
        quotedNote: meta.quotedNote,
        mobilizationFee: meta.mobilizationFee,
        bypassQuoteGate: Boolean(meta.bypassQuoteGate)
    });
};

window.toggleWishlist = function(id, name, price, img, category) {
    return CartSystem.toggleWishlist({ id, name, price, img, category });
};

window.KediCart = CartSystem;
window.HorllarxCart = CartSystem;
window.DelawCart = CartSystem;
