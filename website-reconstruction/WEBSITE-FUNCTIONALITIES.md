# Website Functionalities

All functionalities below are **VERIFIED** from `assets/js/` and HTML pages:
1. **Product Catalog & Category Filtering (`products.js`, `shop.html`):** 10 categories and 54 products loaded client-side via `HORLLARX_CATEGORIES` and `HORLLARX_PRODUCTS`, filterable by `?cat=` URL parameter, search query, and sorting [VERIFIED].
2. **Product Detail View (`shop-single.html`):** Reads `?id=` query parameter, renders gallery, size/color selectors, pricing, and dynamic `Product` JSON-LD [VERIFIED].
3. **Shopping Cart & Wishlist (`cart.js`, `wishcart.js`, `cart.html`):** Persisted in browser `localStorage` (`kedi_cart` / wishlist keys); supports add, remove, quantity update, and subtotal calculation [VERIFIED].
4. **Checkout & Order Management (`checkout.html`, `order-tracking.html`, `admin-orders.html`, `order-tracking-engine.js`):** Captures customer & tailoring notes, supports Payment on Delivery (₦0 fee) and Bank Transfer (₦2,500 fee), stores orders in `localStorage` (`kedi_orders`, `order_form_entries`) [VERIFIED].
5. **Multi-Currency Switcher (`currency-manager.js`, `currency-switcher.js`):** Switches display currency between `NGN` and `π` (Pi Network) [VERIFIED].
6. **Promotions, Flash Sales & Funnel Engines (`flashsale-engine.js`, `price-effect-engine.js`, `campaign-engine.js`, `ad-campaign-engine.js`, `banner-engine.js`, `sales-funnel-engine.js`):** Client-side promotional overlays, countdowns, and dynamic pricing effects [VERIFIED].
7. **AI Style Concierge (`Ai-Ask.html`):** Client-side fashion Q&A interface backed by `products.js` [VERIFIED].
8. **WhatsApp & Map Widgets (`mobile-wa.js`, `consultant-map-widget.js`):** Floating WhatsApp concierge links to `+2349137925237` / `+2348112967569` [VERIFIED].
9. **Authentication (`auth.html`, `auth.js`, `firebase-init.js`):** Firebase Authentication integration (Email/Password, Google, Facebook) [VERIFIED].
