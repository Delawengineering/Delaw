/**
 * DE LAW Electrical & Rewinding Engineering Services — Unified SEO / AEO / GEO / LLMO / AIO / EEAT / SERP / CTR Engine
 * Dynamically wires SERP meta tags, CTR title/description hooks, OpenGraph & Twitter cards,
 * canonical links, AI discovery links, BreadcrumbList, FAQPage, HowTo, LocalBusiness GEO,
 * Product, CollectionPage, and VideoObject structured data across every page.
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */
(function (window, document) {
    'use strict';

    if (window.__HFH_GEO_SEO_LOADED__) return;
    window.__HFH_GEO_SEO_LOADED__ = true;

    const ORIGIN = (window.location.origin && window.location.origin !== 'null')
        ? window.location.origin
        : 'https://delawengineering.netlify.app';

    function upsertMeta(attrName, attrVal, content) {
        if (!content) return;
        let m = document.head.querySelector(`meta[${attrName}="${attrVal}"]`);
        if (!m) {
            m = document.createElement('meta');
            m.setAttribute(attrName, attrVal);
            document.head.appendChild(m);
        }
        m.setAttribute('content', content);
    }

    function ensureMeta(attrName, attrVal, content) {
        if (document.head.querySelector(`meta[${attrName}="${attrVal}"]`)) return;
        upsertMeta(attrName, attrVal, content);
    }

    function ensureHeadLink(rel, attrs) {
        const selector = attrs.type
            ? `link[rel="${rel}"][type="${attrs.type}"]`
            : `link[rel="${rel}"]`;
        let link = document.head.querySelector(selector);
        if (!link) {
            link = document.createElement('link');
            link.rel = rel;
            Object.entries(attrs).forEach(([k, v]) => link.setAttribute(k, v));
            document.head.appendChild(link);
        }
        return link;
    }

    function upsertCanonical(hrefUrl) {
        let link = document.head.querySelector('link[rel="canonical"]');
        if (!link) {
            link = document.createElement('link');
            link.rel = 'canonical';
            document.head.appendChild(link);
        }
        if (hrefUrl) {
            link.href = hrefUrl;
        } else {
            const cleanPath = window.location.pathname || '/index.html';
            link.href = ORIGIN + cleanPath + (window.location.search && (cleanPath.endsWith('shop-single.html') || cleanPath.endsWith('shop.html')) ? window.location.search : '');
        }
    }

    function ensureCanonical() {
        upsertCanonical();
    }

    function injectGeoSchema(id, payload) {
        if (document.head.querySelector(`script[data-hfh-geo-schema="${id}"]`)) return;
        const s = document.createElement('script');
        s.type = 'application/ld+json';
        s.setAttribute('data-hfh-geo-schema', id);
        s.textContent = JSON.stringify(payload);
        document.head.appendChild(s);
    }

    function applySocialAndMetaTags(opts) {
        if (opts.title) document.title = opts.title;
        if (opts.description) upsertMeta('name', 'description', opts.description);
        if (opts.keywords) upsertMeta('name', 'keywords', opts.keywords);
        if (opts.robots) upsertMeta('name', 'robots', opts.robots);
        if (opts.canonical) upsertCanonical(opts.canonical);

        // Open Graph
        upsertMeta('property', 'og:title', opts.ogTitle || opts.title || document.title);
        upsertMeta('property', 'og:description', opts.ogDescription || opts.description || '');
        upsertMeta('property', 'og:type', opts.ogType || 'website');
        upsertMeta('property', 'og:url', opts.ogUrl || opts.canonical || window.location.href);
        upsertMeta('property', 'og:image', opts.ogImage || (ORIGIN + '/public/assets/aistudio/logo_4fbc1c26.jpg'));
        upsertMeta('property', 'og:site_name', opts.siteName || 'DE LAW Electrical & Rewinding Engineering Services');
        upsertMeta('property', 'og:locale', opts.locale || 'en_NG');

        // Twitter / X
        upsertMeta('name', 'twitter:card', opts.twitterCard || 'summary_large_image');
        upsertMeta('name', 'twitter:title', opts.twitterTitle || opts.ogTitle || opts.title || document.title);
        upsertMeta('name', 'twitter:description', opts.twitterDescription || opts.ogDescription || opts.description || '');
        upsertMeta('name', 'twitter:image', opts.twitterImage || opts.ogImage || (ORIGIN + '/public/assets/aistudio/logo_4fbc1c26.jpg'));
        upsertMeta('name', 'twitter:url', opts.twitterUrl || opts.ogUrl || opts.canonical || window.location.href);
    }

    function safeFetchJson(rootPath) {
        return fetch(rootPath).then((r) => (r && r.ok ? r.json() : null)).catch(() => null);
    }

    function detectDivisionSlug(pathname, searchParams) {
        const catQ = searchParams.get('cat');
        if (catQ) return catQ.trim().toLowerCase();
        const m = String(pathname || '').match(/\/categories\/([a-z0-9-]+)(?:\/|$)/i);
        return m ? m[1].toLowerCase() : '';
    }

    function injectBreadcrumbSchema(pathname, page, divSlug, categoriesData, prods) {
        const items = [{ '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/index.html' }];
        if (divSlug) {
            const catEntry = Array.isArray(categoriesData)
                ? categoriesData.find((c) => c && (String(c.slug || '').toLowerCase() === divSlug || String(c.categoryId || '').toLowerCase() === divSlug || String(c.name || '').toLowerCase() === divSlug))
                : null;
            items.push({ '@type': 'ListItem', position: 2, name: 'Services Catalog', item: ORIGIN + '/shop.html' });
            items.push({
                '@type': 'ListItem',
                position: 3,
                name: (catEntry && catEntry.name) || divSlug.replace(/-/g, ' '),
                item: ORIGIN + pathname + (window.location.search || '')
            });
        } else if (page === 'shop-single.html' && prods.length) {
            const id = new URLSearchParams(window.location.search).get('id') || prods[0].id;
            const p = prods.find((x) => x && x.id === id) || prods[0];
            items.push({ '@type': 'ListItem', position: 2, name: 'Services Catalog', item: ORIGIN + '/shop.html' });
            if (p) {
                items.push({ '@type': 'ListItem', position: 3, name: p.name, item: ORIGIN + '/shop-single.html?id=' + encodeURIComponent(p.id) });
            }
        } else if (page && page !== 'index.html') {
            items.push({
                '@type': 'ListItem',
                position: 2,
                name: (document.title || page).split('|')[0].trim(),
                item: ORIGIN + pathname
            });
        }

        injectGeoSchema('breadcrumb', {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: items
        });
    }

    async function loadDynamicSeoData(page, prods, cats) {
        const pathname = window.location.pathname || '/index.html';
        const params = new URLSearchParams(window.location.search);

        const [
            manifest,
            categoriesData,
            keywordsData,
            serpPages,
            ctrHooks,
            aeoFaqs,
            aeoHowTos,
            geoAreas,
            eeatCreds
        ] = await Promise.all([
            safeFetchJson('/seo/manifest.json'),
            safeFetchJson('/seo/categories.json'),
            safeFetchJson('/seo/seo-keywords.json'),
            safeFetchJson('/serp/page-titles-meta.json'),
            safeFetchJson('/ctr/meta-hooks.json'),
            safeFetchJson('/aeo/faq-answers.json'),
            safeFetchJson('/aeo/how-to-guides.json'),
            safeFetchJson('/geo/service-areas.json'),
            safeFetchJson('/eeat/credentials.json')
        ]);

        const defaults = (manifest && manifest.defaults) || {};
        const site = (manifest && manifest.site) || {};
        const siteName = site.name || 'DE LAW Electrical & Rewinding Engineering Services';
        const locale = site.locale || 'en_NG';
        const defaultImg = defaults.ogImage || (ORIGIN + '/public/assets/aistudio/logo_4fbc1c26.jpg');
        const currentRobots = (document.head.querySelector('meta[name="robots"]') || {}).content;

        const resolveAssetUrl = (raw) => {
            if (!raw || typeof raw !== 'string') return defaultImg;
            return /^https?:\/\//i.test(raw) ? raw : (ORIGIN + '/' + raw.replace(/^\/+/, ''));
        };

        const divSlug = detectDivisionSlug(pathname, params);
        injectBreadcrumbSchema(pathname, page, divSlug, categoriesData, prods);

        // Expose unified SEO runtime snapshot for diagnostics & AI Mentor routing
        window.DELAW_SEO_CONTEXT = {
            manifest,
            serpPages,
            ctrHooks,
            aeoFaqs,
            geoAreas,
            eeatCreds,
            divisionSlug: divSlug
        };

        // Inject page/division AEO FAQPage from /aeo/faq-answers.json
        if (aeoFaqs) {
            let faqList = [];
            if (divSlug && aeoFaqs.divisionFaqs && aeoFaqs.divisionFaqs[divSlug]) {
                faqList = faqList.concat(aeoFaqs.divisionFaqs[divSlug]);
            }
            if (Array.isArray(aeoFaqs.globalFaqs)) {
                const pageMatches = aeoFaqs.globalFaqs.filter((f) => {
                    const pgs = Array.isArray(f.pages) ? f.pages : [];
                    return pgs.some((p) => pathname.endsWith(p) || p === page);
                });
                faqList = faqList.concat(pageMatches);
            }
            if (faqList.length) {
                injectGeoSchema('engineering-faq', {
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    mainEntity: faqList.slice(0, 6).map((item) => ({
                        '@type': 'Question',
                        name: item.question,
                        acceptedAnswer: { '@type': 'Answer', text: item.answer }
                    }))
                });
            }
        }

        // Inject HowTo schemas from /aeo/how-to-guides.json
        if (aeoHowTos && Array.isArray(aeoHowTos.guides)) {
            aeoHowTos.guides.forEach((guide) => {
                const pgs = Array.isArray(guide.pages) ? guide.pages : [];
                if (pgs.some((p) => pathname.endsWith(p) || p === page)) {
                    injectGeoSchema('howto-' + guide.id, {
                        '@context': 'https://schema.org',
                        '@type': 'HowTo',
                        name: guide.name,
                        description: guide.description,
                        totalTime: guide.totalTime,
                        step: guide.step
                    });
                }
            });
        }

        // Division / Category pages (/categories/<slug>/ or shop.html?cat=...)
        if (divSlug) {
            const catEntry = Array.isArray(categoriesData)
                ? categoriesData.find((c) => {
                    if (!c || typeof c !== 'object') return false;
                    const cid = String(c.id || c.categoryId || '').trim().toLowerCase();
                    const cslug = String(c.slug || '').trim().toLowerCase();
                    const cname = String(c.name || '').trim().toLowerCase();
                    return (cid && cid === divSlug) || (cslug && cslug === divSlug) || (cname && cname === divSlug);
                })
                : null;
            const fallbackCat = Array.isArray(cats)
                ? cats.find((c) => {
                    if (!c || typeof c !== 'object') return false;
                    const cid = String(c.id || c.categoryId || '').trim().toLowerCase();
                    const cname = String(c.name || '').trim().toLowerCase();
                    return (cid && cid === divSlug) || (cname && cname === divSlug);
                })
                : null;
            const slugKey = (catEntry && (catEntry.slug || catEntry.categoryId)) || divSlug;
            const ctrHook = ctrHooks && ctrHooks.divisions && ctrHooks.divisions[slugKey];

            if (catEntry) {
                const matchedKw = Array.isArray(keywordsData)
                    ? keywordsData.find((k) => {
                        if (!k || typeof k !== 'object') return false;
                        const kid = String(k.id || k.categoryId || '').trim().toLowerCase();
                        const kslug = String(k.slug || '').trim().toLowerCase();
                        const kname = String(k.name || '').trim().toLowerCase();
                        return (kid && kid === divSlug) || (kslug && kslug === divSlug) || (kname && kname === divSlug);
                    })
                    : null;
                const kwList = [
                    catEntry.primaryKeyword || (matchedKw && matchedKw.primaryKeyword),
                    ...(catEntry.secondaryKeywords || (matchedKw && matchedKw.secondaryKeywords) || []),
                    ...(catEntry.synonyms || (matchedKw && matchedKw.synonyms) || [])
                ].filter(Boolean);
                const isStaticCategoryDir = pathname.includes('/categories/');
                const resolvedUrl = isStaticCategoryDir
                    ? (ORIGIN + '/categories/' + encodeURIComponent(slugKey) + '/')
                    : resolveAssetUrl(catEntry.url || catEntry.canonicalUrl || ('shop.html?cat=' + encodeURIComponent(slugKey)));
                const resolvedImg = resolveAssetUrl(
                    catEntry.bannerImage || catEntry.bannerImageUrl || (fallbackCat && fallbackCat.bannerImg)
                );
                const finalTitle = (ctrHook && ctrHook.ctrTitle) || catEntry.seoTitle || ((catEntry.name || 'Services') + ' | ' + siteName);
                const finalDesc = (ctrHook && ctrHook.ctrDescription) || catEntry.metaDescription || catEntry.description || defaults.description;

                applySocialAndMetaTags({
                    title: finalTitle,
                    description: finalDesc,
                    keywords: kwList.join(', '),
                    robots: currentRobots || defaults.robots || 'index, follow',
                    canonical: resolvedUrl,
                    ogTitle: finalTitle,
                    ogDescription: finalDesc,
                    ogType: 'website',
                    ogUrl: resolvedUrl,
                    ogImage: resolvedImg,
                    siteName,
                    locale,
                    twitterCard: 'summary_large_image',
                    twitterTitle: finalTitle,
                    twitterDescription: finalDesc,
                    twitterImage: resolvedImg,
                    twitterUrl: resolvedUrl
                });
                return;
            } else if (fallbackCat) {
                const catUrl = ORIGIN + '/shop.html?cat=' + encodeURIComponent(fallbackCat.id || fallbackCat.name || divSlug);
                const catImg = resolveAssetUrl(fallbackCat.bannerImg);
                applySocialAndMetaTags({
                    title: (fallbackCat.name || 'Services') + ' | ' + siteName,
                    description: fallbackCat.desc || defaults.description,
                    robots: currentRobots || defaults.robots || 'index, follow',
                    canonical: catUrl,
                    ogUrl: catUrl,
                    ogImage: catImg,
                    siteName,
                    locale
                });
                return;
            }
        }

        // Single Service / Product Detail page
        if (page === 'shop-single.html' && prods.length) {
            const id = params.get('id') || prods[0].id;
            const p = prods.find((x) => x && x.id === id) || prods[0];
            if (p) {
                const pKw = (keywordsData && Array.isArray(keywordsData.products))
                    ? keywordsData.products.find((k) => k && k.productId === p.id)
                    : null;
                const kwList = pKw
                    ? [pKw.primaryKeyword, ...(pKw.secondaryKeywords || []), ...(pKw.synonyms || [])].filter(Boolean)
                    : [p.name, p.category, siteName].filter(Boolean);
                const prodUrl = ORIGIN + '/shop-single.html?id=' + encodeURIComponent(p.id);
                const prodImg = resolveAssetUrl(p.img);
                applySocialAndMetaTags({
                    title: p.name + ' — Live Quote & Dispatch | DE LAW',
                    description: p.desc || defaults.description,
                    keywords: kwList.join(', '),
                    robots: currentRobots || defaults.robots || 'index, follow',
                    canonical: prodUrl,
                    ogTitle: p.name + ' | ' + siteName,
                    ogDescription: p.desc || defaults.description,
                    ogType: 'product',
                    ogUrl: prodUrl,
                    ogImage: prodImg,
                    siteName,
                    locale,
                    twitterCard: defaults.twitterCard || 'summary_large_image',
                    twitterTitle: p.name + ' | ' + siteName,
                    twitterDescription: p.desc || defaults.description,
                    twitterImage: prodImg,
                    twitterUrl: prodUrl
                });
                return;
            }
        }

        // SERP Registry page-specific titles/meta for standard routes
        const normalizedPath = pathname === '/' ? '/index.html' : pathname;
        const serpEntry = (serpPages && Array.isArray(serpPages.pages))
            ? serpPages.pages.find((entry) => entry && (entry.path === normalizedPath || entry.path === '/' + page))
            : null;

        const existingDesc = (document.head.querySelector('meta[name="description"]') || {}).content || defaults.description;
        applySocialAndMetaTags({
            title: (serpEntry && serpEntry.title) || document.title || defaults.title,
            description: (serpEntry && serpEntry.description) || existingDesc,
            robots: currentRobots || (serpEntry && serpEntry.robots) || defaults.robots || 'index, follow',
            canonical: ORIGIN + normalizedPath,
            ogType: (serpEntry && serpEntry.ogType) || defaults.ogType || 'website',
            ogUrl: ORIGIN + normalizedPath,
            ogImage: (serpEntry && serpEntry.ogImage) ? resolveAssetUrl(serpEntry.ogImage) : defaultImg,
            siteName,
            locale,
            twitterCard: defaults.twitterCard || 'summary_large_image'
        });
    }

    function initGeoSeo() {
        ensureCanonical();
        ensureMeta('name', 'geo.region', 'NG-OG');
        ensureMeta('name', 'geo.placename', 'Sango Ota, Ogun State, Nigeria');
        ensureMeta('name', 'geo.position', '6.7072;3.2496');
        ensureMeta('name', 'ICBM', '6.7072, 3.2496');
        ensureMeta('property', 'og:locale', 'en_NG');
        ensureHeadLink('sitemap', { type: 'application/xml', title: 'Sitemap Index', href: '/sitemap-index.xml' });
        ensureHeadLink('alternate', { type: 'text/plain', title: 'LLMs.txt AI Knowledge Index', href: '/llms.txt' });

        const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        const prods = Array.isArray(window.DELAW_PRODUCTS) ? window.DELAW_PRODUCTS : (Array.isArray(window.HORLLARX_PRODUCTS) ? window.HORLLARX_PRODUCTS : []);
        const cats = Array.isArray(window.DELAW_CATEGORIES) ? window.DELAW_CATEGORIES : (Array.isArray(window.HORLLARX_CATEGORIES) ? window.HORLLARX_CATEGORIES : []);
        loadDynamicSeoData(page, prods, cats);

        // 1. LocalBusiness GEO Service-Area Schema (references #organization from aeo-schema.js)
        injectGeoSchema('local-geo', {
            '@context': 'https://schema.org',
            '@type': ['Electrician', 'LocalBusiness'],
            '@id': ORIGIN + '/#sango-ota-workshop',
            name: 'DE LAW Electrical & Rewinding Engineering Services',
            parentOrganization: { '@id': ORIGIN + '/#organization' },
            url: ORIGIN,
            telephone: ['+2348167404788'],
            email: 'delawjoseph0@gmail.com',
            priceRange: '₦₦ (Live WhatsApp Quote)',
            currenciesAccepted: 'NGN, USD',
            paymentAccepted: 'Bank Transfer, OPay, Paystack, Cash on Service',
            address: {
                '@type': 'PostalAddress',
                streetAddress: 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A',
                addressLocality: 'Sango Ota',
                addressRegion: 'Ogun State',
                addressCountry: 'NG'
            },
            geo: {
                '@type': 'GeoCoordinates',
                latitude: 6.7072,
                longitude: 3.2496
            },
            areaServed: [
                { '@type': 'City', name: 'Sango Ota' },
                { '@type': 'State', name: 'Ogun State' },
                { '@type': 'State', name: 'Lagos State' },
                { '@type': 'State', name: 'Ekiti State' },
                { '@type': 'City', name: 'Ikeja' },
                { '@type': 'City', name: 'Ado-Ekiti' },
                { '@type': 'Country', name: 'Nigeria' }
            ]
        });

        // 2. Product Rich Snippet on shop-single.html
        if (page === 'shop-single.html' && prods.length) {
            const id = new URLSearchParams(window.location.search).get('id') || prods[0].id;
            const p = prods.find((x) => x.id === id) || prods[0];
            if (p) {
                const isWorkshopRewind = /rewinding|industrial|generator/i.test(p.category || '');
                const prodUrl = ORIGIN + '/shop-single.html?id=' + encodeURIComponent(p.id);
                const shippingDetails = {
                    '@type': 'OfferShippingDetails',
                    shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'NGN' },
                    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'NG' },
                    deliveryTime: {
                        '@type': 'ShippingDeliveryTime',
                        handlingTime: { '@type': 'QuantitativeValue', minValue: isWorkshopRewind ? 1 : 0, maxValue: isWorkshopRewind ? 3 : 1, unitCode: 'DAY' },
                        transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' }
                    }
                };
                const merchantReturnPolicy = {
                    '@type': 'MerchantReturnPolicy',
                    applicableCountry: 'NG',
                    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                    merchantReturnDays: 7,
                    returnMethod: 'https://schema.org/ReturnByMail',
                    refundType: 'https://schema.org/FullRefund'
                };
                injectGeoSchema('product-detail', {
                    '@context': 'https://schema.org',
                    '@type': 'Product',
                    name: p.name,
                    image: [
                        !p.img
                            ? (ORIGIN + '/public/assets/aistudio/logo_4fbc1c26.jpg')
                            : (/^https?:\/\//i.test(p.img) ? p.img : (ORIGIN + '/' + String(p.img).replace(/^\/+/, '')))
                    ],
                    description: p.desc,
                    sku: p.id,
                    url: prodUrl,
                    category: p.category,
                    brand: { '@type': 'Brand', name: 'DE LAW Electrical & Rewinding' },
                    offers: {
                        '@type': 'Offer',
                        url: prodUrl,
                        priceCurrency: 'NGN',
                        priceSpecification: {
                            '@type': 'PriceSpecification',
                            priceCurrency: 'NGN',
                            description: 'Live market quotation issued via WhatsApp (08167404788) and accepted in client Pending Quote Window prior to checkout.'
                        },
                        availability: p.availability === 'Pre-Order'
                            ? 'https://schema.org/PreOrder'
                            : 'https://schema.org/InStock',
                        shippingDetails: shippingDetails,
                        hasMerchantReturnPolicy: merchantReturnPolicy,
                        seller: { '@id': ORIGIN + '/#organization' }
                    }
                });
            }
        }

        // 3. CollectionPage + ItemList on shop.html
        if (page === 'shop.html' && cats.length) {
            injectGeoSchema('shop-catalog', {
                '@context': 'https://schema.org',
                '@type': 'CollectionPage',
                name: 'DE LAW Electrical & Rewinding — 9 Engineering Service Departments',
                url: ORIGIN + '/shop.html',
                mainEntity: {
                    '@type': 'ItemList',
                    itemListElement: cats.map((c, idx) => ({
                        '@type': 'ListItem',
                        position: idx + 1,
                        name: c.name,
                        url: ORIGIN + '/shop.html?cat=' + encodeURIComponent(c.slug || c.id || c.name)
                    }))
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGeoSeo);
    } else {
        initGeoSeo();
    }
})(window, document);
