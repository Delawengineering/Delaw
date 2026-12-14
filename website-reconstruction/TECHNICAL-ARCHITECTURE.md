# Technical Architecture

- **Architecture Pattern:** Multi-page static HTML5 + Vanilla JavaScript (ES6+) + client-side `localStorage` state + Firebase client SDK [VERIFIED].
- **Frontend Styling:** Tailwind CSS (CDN) + modular custom CSS in `assets/css/` [VERIFIED].
- **Data Layer:** Static JS data arrays in `assets/js/products.js` (`HORLLARX_CATEGORIES`, `HORLLARX_PRODUCTS`) and JSON/CSV files in `seo/` and `horlars seo/` [VERIFIED].
- **SEO & Schema Layer:** `assets/js/aeo-schema.js` (Organization/ClothingStore) + `assets/js/geo-seo-engine.js` (dynamic meta tags, Open Graph, Twitter Cards, canonical URLs, Product/Offer/Shipping/ReturnPolicy JSON-LD) [VERIFIED].
- **Backend / Server:** No custom Node/Python backend server in the repository; persistence relies on browser `localStorage` and Firebase client SDK [VERIFIED]. Real server-side payment verification and inventory sync are **UNKNOWN / NOT PRESENT** in the repo.
- **Hosting:** Static hosting configured for Netlify via root `netlify.toml` (`publish = "."`, security headers, cache headers) [VERIFIED].
