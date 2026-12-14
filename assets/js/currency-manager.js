/**
 * DE LAW Electrical & Rewinding Engineering Services — Global Currency Manager
 * Handles real-time conversion between NGN (₦), USD ($), and PI (π GCV)
 */

const CurrencyManager = {
    current: localStorage.getItem('aura_currency') || 'NGN',

    rates: {
        NGN: 1,
        USD: 1 / 1500,
        PI: 1 / (314159 * 1500)
    },

    disclosures: {
        NGN: "Engineering settlement in Nigerian Naira (₦) — Ekiti, Lagos, Ogun & Worldwide.",
        USD: "Engineering settlement in US Dollars ($) | Rate: $1 = ₦1,500.",
        PI: "Engineering settlement in Pi (π) | GCV Rate: 1π = $314,159 | $1 = ₦1,500"
    },

    symbols: {
        NGN: '₦',
        USD: '$',
        PI: 'π'
    },

    init() {
        this.applyToPage();
        this.setupSwitchers();
        this.loadSwitcher();
        this.loadShareSnippet();
    },

    loadSwitcher() {
        if (window.CurrencySwitcherLoaded) return;
        const path = window.location.pathname;
        let prefix = '';
        if (path.includes('/seo-q/') || path.includes('/blog/')) {
            prefix = '../';
        }
        const script = document.createElement('script');
        script.src = prefix + 'assets/js/currency-switcher.js';
        script.defer = true;
        document.body.appendChild(script);
    },

    loadShareSnippet() {
        if (window.KediShareLoaded) return;
        window.KediShareLoaded = true;
        const path = window.location.pathname;
        let prefix = '';
        if (path.includes('/seo-q/') || path.includes('/blog/')) {
            prefix = '../';
        }
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = prefix + 'assets/css/share.css';
        document.head.appendChild(link);

        const script = document.createElement('script');
        script.src = prefix + 'assets/js/share.js';
        script.defer = true;
        document.body.appendChild(script);
    },

    getCurrentCurrency() {
        return this.current;
    },

    setCurrentCurrency(currency) {
        this.setCurrency(currency);
    },

    subscribe(callback) {
        const handler = (e) => callback(e.detail.currency);
        window.addEventListener('auraCurrencyChanged', handler);
        return () => window.removeEventListener('auraCurrencyChanged', handler);
    },

    setCurrency(currency) {
        if (!this.symbols[currency]) return;
        this.current = currency;
        localStorage.setItem('aura_currency', currency);
        this.applyToPage();
        window.dispatchEvent(new CustomEvent('auraCurrencyChanged', { detail: { currency } }));
    },

    format(baseNgn) {
        const rate = this.rates[this.current];
        const val = baseNgn * rate;
        if (this.current === 'PI') {
            return this.symbols[this.current] + val.toFixed(10);
        }
        return this.symbols[this.current] + val.toLocaleString(undefined, {
            minimumFractionDigits: this.current === 'USD' ? 2 : 0,
            maximumFractionDigits: 2
        });
    },

    applyToPage() {
        document.querySelectorAll('[data-base-price]').forEach(el => {
            const basePrice = parseFloat(el.getAttribute('data-base-price'));
            if (isNaN(basePrice)) return;
            const newText = this.format(basePrice);
            if (el.textContent !== newText) {
                el.textContent = newText;
                el.classList.remove('price-animate');
                void el.offsetWidth;
                el.classList.add('price-animate');
            }
        });

        document.querySelectorAll('[data-currency-set]').forEach(btn => {
            if (btn.getAttribute('data-currency-set') === this.current) {
                btn.classList.add('active-currency');
                btn.classList.remove('opacity-40');
            } else {
                btn.classList.remove('active-currency');
                btn.classList.add('opacity-40');
            }
        });

        document.querySelectorAll('.current-currency-symbol').forEach(el => el.textContent = this.symbols[this.current]);
        document.querySelectorAll('.gcv-disclosure').forEach(el => {
            el.textContent = this.disclosures[this.current];
        });
    },

    setupSwitchers() {
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-currency-set]');
            if (btn) {
                this.setCurrency(btn.getAttribute('data-currency-set'));
            }
        });
    }
};

document.addEventListener('DOMContentLoaded', () => CurrencyManager.init());
window.CurrencyManager = CurrencyManager;
