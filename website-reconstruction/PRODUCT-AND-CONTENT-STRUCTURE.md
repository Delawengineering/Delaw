# Product and Content Structure

- **Categories (10):** `t-shirts` (T-Shirts), `agbada-collections` (Agbada Collections), `joggers` (Joggers), `baggy-jeans` (Baggy Jeans), `ankara-clothing` (Ankara Clothing), `native-clothes-materials` (Native Clothes & Materials), `senator-materials` (Senator Materials), `jonkoso-materials` (Jonkoso Materials), `dansiki-clothes` (Dansiki Clothes), `vintage-clothes-materials` (Vintage Clothes & Materials) [VERIFIED].
- **Products (54):** Stored in `HORLLARX_PRODUCTS` in `assets/js/products.js` [VERIFIED].
- **Product Object Schema (VERIFIED):**
  - `id` (string, e.g., `hf-ts1`)
  - `name` (string)
  - `category` (string matching `HORLLARX_CATEGORIES[].name`)
  - `type` (string subcategory)
  - `price`, `originalPrice`, `member` (numbers in NGN)
  - `img` (primary image path), `gallery` (array of image paths)
  - `desc`, `sizes`, `colors`, `availability`, `isNewArrival`, `isBestSeller`, `featured`, `salesCount`, `rating`, `fabric`, `fit`, `care`
