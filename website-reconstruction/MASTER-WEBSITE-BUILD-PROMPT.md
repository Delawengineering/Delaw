# MASTER WEBSITE BUILD PROMPT (A–Z): Horllarx Fashion Home

Build the complete **Horllarx Fashion Home** e-commerce web application from scratch following every specification below.

## A. Project Overview
Create a static-first, multi-page contemporary African luxury fashion and modern streetwear e-commerce storefront for **Horllarx Fashion Home** (`https://horllarxfashionhome.netlify.app`), serving Lagos, nationwide Nigeria, and international diaspora customers.

## B. Website Concept & Business Requirements
- **Niche:** African luxury attire (Agbada, Senator Materials, Jonkoso Materials, Ankara, Dansiki, Native Wears) + modern streetwear (280gsm Boxy T-Shirts, Fleece Joggers, 90s Baggy Jeans, Vintage Shirts).
- **Order Modes:** Payment on Delivery (₦0 logistics), Direct Bank Transfer (₦2,500 logistics), and WhatsApp Concierge (`+2349137925237`, `+2348112967569`).
- **Return Policy:** 7-day return/exchange for unworn ready-to-wear garments and uncut fabric bolts; complimentary fit adjustments for bespoke outfits.

## C. Brand Identity & Design Direction
- Warm luxury editorial aesthetic ("Obsidian & Antique Gold on Warm Ivory").
- Brand logo: `assets/img/logo/HORLLARS%20FASHION%20HOME.jpg` (also used as site favicon).

## D. Complete Design System
- **Colors:** Obsidian `#0b0d12`, Dark Slate `#11131a`, Warm Ivory `#faf8f5`, Charcoal `#111827`, Pure White `#ffffff`, Antique Gold `#b48327`.
- **Typography:** Google Fonts `Inter` (400–900) for UI/body and `Playfair Display` (600–900, italic 700) for editorial headings.
- **Components:** Rounded cards (`rounded-2xl`/`rounded-3xl`), stone borders, subtle shadows, responsive Tailwind grids.

## E. Technology Stack
- HTML5, Tailwind CSS (CDN), Vanilla JavaScript (ES6+), `localStorage` state, Firebase Web SDK (Auth/Firestore), and Netlify static hosting.

## F. Project Architecture
- Multi-page static HTML architecture with shared JS engines in `assets/js/` (`products.js`, `cart.js`, `currency-manager.js`, `geo-seo-engine.js`, `aeo-schema.js`, `order-tracking-engine.js`).

## G. Folder and File Structure
- Root: 31 HTML pages, `netlify.toml`, `robots.txt`, `sitemap.xml`, `sitemap-index.xml`, `llms.txt`, `favicon.ico`
- `assets/js/`, `assets/css/`, `assets/img/`
- `seo/` (`categories.json`, `seo-keywords.json`, `products.json`, `categories.csv`, `seo-keywords.csv`, `metadata/`, `schema/`, `technical-seo/`, `sitemap/`)
- `categories/` (`Agbada/`, `Joggers/`, `Ankara/`, `Senator-materials/`, `T-shirts/`, `Face-caps/`)

## H. Complete Page and Route Requirements
Implement all 31 HTML pages including `index.html`, `shop.html`, `shop-single.html`, `cart.html`, `checkout.html`, `about.html`, `contact.html`, `account.html`, `auth.html`, `order-tracking.html`, `admin-orders.html`, `Ai-Ask.html`, `404.html`, and all 5 legal/policy pages.

## I. Detailed Page-by-Page Design Instructions
- **Homepage (`index.html`):** Dark obsidian top bar & header, hero banner, 10 category cards, featured products grid, FAQ section, footer.
- **Catalog (`shop.html`):** Category filter tabs (`?cat=`), search bar, sort controls, responsive product grid.
- **Product Detail (`shop-single.html?id=`):** Gallery viewer, size/color selectors, NGN/Pi price toggle, Add to Cart, WhatsApp order button.
- **Checkout (`checkout.html`):** Customer form, tailoring notes, Payment on Delivery (₦0) vs Transfer (₦2,500), order confirmation ID (`HFH-...`).

## J. All UI Components
Header navigation, mobile drawer, currency switcher, product card, quick-view/detail gallery, cart drawer/table, checkout summary, floating WhatsApp widget, cookie consent banner.

## K. All Interactive Features
Client-side category filtering, search, sorting, cart CRUD, wishlist, multi-currency display (`NGN` / `π`), order tracking, and promotional countdowns.

## L. Product and Content Management
Centralize all 10 categories in `HORLLARX_CATEGORIES` and all 54 products in `HORLLARX_PRODUCTS` inside `assets/js/products.js` with unique `id`s.

## M. Data Structures
Each product requires `id`, `name`, `category`, `type`, `price`, `originalPrice`, `member`, `img`, `gallery`, `desc`, `sizes`, `colors`, `availability`.

## N. API and External Integrations
Integrate Tailwind CDN, Google Fonts, Firebase Auth/Firestore (without hardcoding private server secrets), and WhatsApp `wa.me` links.

## O. User Journeys
Landing -> Category Discovery -> Product Evaluation -> Cart -> Checkout -> Order Tracking.

## P. SEO Implementation
Load `seo/manifest.json`, `seo/categories.json`, and `seo/seo-keywords.json` in `assets/js/geo-seo-engine.js` to dynamically inject title, meta description, keywords, canonical URLs, and `noindex` on utility/admin pages.

## Q. Open Graph and Social Sharing
Dynamically render `og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `og:site_name`, `og:locale` and `twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:url`.

## R. Structured Data
Inject valid Schema.org JSON-LD for `Organization`/`ClothingStore`, `CollectionPage`, `FAQPage`, and `Product` + `Offer` (with `priceCurrency: "NGN"`, `OfferShippingDetails`, and 7-day `MerchantReturnPolicy`).

## S. Mobile Responsiveness
Ensure mobile-first layouts across 360px, 768px, and 1280px+ viewports with zero horizontal overflow.

## T. Accessibility
Include semantic landmarks (`<header>`, `<main>`, `<footer>`), descriptive `alt` attributes on all images, and accessible form labels.

## U. Performance Optimization
Use `defer` on scripts, optimize images (WebP/AVIF recommended for large photos), and configure long-lived `Cache-Control` headers in `netlify.toml`.

## V. Security Requirements
Configure `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` in `netlify.toml`; avoid mixed `http://` content and never expose server secrets.

## W. Hosting and Deployment
Deploy as a static site on Netlify with root `netlify.toml` (`publish = "."`).

## X. Testing and Quality Assurance
Validate all JSON/XML files, run `node --check` on all JS files, verify zero duplicate product IDs, and test Google Rich Results compliance.

## Y. Maintenance and Scalability
Update `assets/js/products.js` and regenerate `seo/` and `ai-knowledge-system/` datasets whenever new products or categories are added.

## Z. Final Acceptance Criteria
All 31 pages render cleanly on mobile and desktop, cart & checkout persist orders, Merchant Listings JSON-LD passes validation, and all sitemaps/robots/AI files resolve without 404s.
