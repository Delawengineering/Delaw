# Design System — Horllarx Fashion Home

## Visual Style & Theme
- **Aesthetic:** Editorial luxury boutique ("Warm Ivory & Obsidian Gold") pairing dark obsidian headers/footers with warm alabaster backgrounds and antique gold accents [VERIFIED].
- **CSS Frameworks:** Tailwind CSS via CDN (`https://cdn.tailwindcss.com`) on modern storefront/admin pages, alongside legacy Bootstrap/custom stylesheets in `assets/css/` (`main.css`, `responsive.css`, `kedi-optimise.css`) [VERIFIED].

## Color Palette (VERIFIED from `index.html` & `products.js`)
- **Obsidian Dark (Header/Footer):** `#0b0d12`, `#11131a`
- **Warm Alabaster Background:** `#faf8f5`
- **Primary Ink / Charcoal:** `#111827`, `#1c1917`, `#292524`
- **Pure White Surface:** `#ffffff`
- **Antique / Boutique Gold Accent:** `#b48327` (and Tailwind `amber-300` / `amber-400` / `amber-500` / `amber-700`)
- **Category Accents (`HORLLARX_CATEGORIES`):** `#0f172a`, `#92400e`, `#1e293b`, `#1d4ed8`, `#b45309`, `#0369a1`, `#334155`, `#7c2d12`, `#4338ca`, `#9a3412`

## Typography (VERIFIED from Google Fonts)
- **Body / UI Font:** `Inter` (weights 400, 500, 600, 700, 800, 900)
- **Editorial / Display Font:** `Playfair Display` (weights 600, 700, 900, italic 700), applied via `.font-editorial`

## Layout, Components & Responsiveness
- **Containers:** `max-w-7xl mx-auto px-4 md:px-8` (storefront) and `max-w-4xl` / `max-w-5xl` (policy/info pages) [VERIFIED].
- **Cards:** Rounded corners (`rounded-2xl` / `rounded-3xl`), subtle stone borders (`border-stone-200`), hover elevation (`shadow-sm` -> `shadow-xl`), and image zoom transitions [VERIFIED].
- **Responsive Breakpoints:** Mobile-first Tailwind breakpoints (`sm:`, `md:`, `lg:`, `xl:`) plus `<meta name="viewport" content="width=device-width, initial-scale=1.0">` across all pages [VERIFIED].
