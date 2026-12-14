# SEO and Metadata Architecture

- **Dynamic SEO Engine:** `assets/js/geo-seo-engine.js` loads `seo/manifest.json`, `seo/categories.json`, and `seo/seo-keywords.json`, dynamically updating `<title>`, `description`, `keywords`, `robots`, `canonical`, Open Graph (`og:*`), and Twitter/X (`twitter:*`) tags [VERIFIED].
- **Structured Data (JSON-LD):**
  - `aeo-schema.js`: `Organization` + `ClothingStore`
  - `geo-seo-engine.js`: Local `ClothingStore`, `Product` + `Offer` (with `NGN`, `OfferShippingDetails`, and 7-day `MerchantReturnPolicy`), `CollectionPage`, and `FAQPage` [VERIFIED].
- **Sitemaps & Crawlers:** Root `sitemap.xml`, `sitemap-index.xml`, `promo-sitemap.xml`, `robots.txt`, `llms.txt`, `fire.md`, plus `seo/sitemap/*.xml` and `horlars seo/sitemap/*.xml` [VERIFIED].
- **Favicon:** `assets/img/logo/HORLLARS%20FASHION%20HOME.jpg` linked across 30 HTML pages + root `favicon.ico` [VERIFIED].
