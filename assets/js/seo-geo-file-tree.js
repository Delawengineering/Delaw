/**
 * Jude IntelliSoft Limited — SEO/GEO Detected Project File Tree & Email Templates
 * Reflects the real SEO, GEO, AI Search, XML Sitemap, and Schema files for DE LAW Electrical & Rewinding Engineering Services.
 */
(function (window) {
    'use strict';

    const PROVIDER_INFO = {
        company: 'Jude IntelliSoft Limited',
        phone: '09015092132',
        email: 'Oladelejude@yahoo.com',
        defaultOwnerEmail: 'delawjoseph0@gmail.com',
        serviceTitle: 'Professional SEO & GEO Management Services'
    };

    const DETECTED_SEO_TREE = [
        {
            category: 'AEO (Answer Engine Optimization)',
            folder: 'aeo/',
            desc: 'Featured snippets, FAQPage Q&A payloads, HowTo guides & Speakable voice schemas',
            files: [
                { name: 'aeo/faq-answers.json', path: 'aeo/faq-answers.json', type: 'json' },
                { name: 'aeo/how-to-guides.json', path: 'aeo/how-to-guides.json', type: 'json' },
                { name: 'aeo/speakable.json', path: 'aeo/speakable.json', type: 'json' },
                { name: 'aeo-schema.js', path: 'assets/js/aeo-schema.js', type: 'js' }
            ]
        },
        {
            category: 'GEO (Generative & Local SEO)',
            folder: 'geo/',
            desc: 'Sango Ota / Ogun / Lagos / Ekiti service areas, local entities & citability facts',
            files: [
                { name: 'geo/service-areas.json', path: 'geo/service-areas.json', type: 'json' },
                { name: 'geo/local-entities.json', path: 'geo/local-entities.json', type: 'json' },
                { name: 'geo/citability-facts.json', path: 'geo/citability-facts.json', type: 'json' },
                { name: 'geo-regions.json', path: 'seo/geo-regions.json', type: 'json' },
                { name: 'geo-seo-engine.js', path: 'assets/js/geo-seo-engine.js', type: 'js' }
            ]
        },
        {
            category: 'LLMO (LLM Optimization)',
            folder: 'llmo/',
            desc: 'Canonical brand memory, entity graph, intent routing & llms.txt endpoints',
            files: [
                { name: 'llmo/llm-profile.json', path: 'llmo/llm-profile.json', type: 'json' },
                { name: 'llmo/entity-graph.json', path: 'llmo/entity-graph.json', type: 'json' },
                { name: 'llmo/prompts-and-intents.json', path: 'llmo/prompts-and-intents.json', type: 'json' },
                { name: 'llms.txt', path: 'llms.txt', type: 'txt' },
                { name: 'ai-knowledge-system/llms.txt', path: 'ai-knowledge-system/llms.txt', type: 'txt' }
            ]
        },
        {
            category: 'AIO (AI Overview Optimization)',
            folder: 'aio/',
            desc: 'Concise AI Overview snippets, division takeaways & AI crawler policy',
            files: [
                { name: 'aio/ai-overview-snippets.json', path: 'aio/ai-overview-snippets.json', type: 'json' },
                { name: 'aio/key-takeaways.json', path: 'aio/key-takeaways.json', type: 'json' },
                { name: 'aio/ai-crawler-policy.json', path: 'aio/ai-crawler-policy.json', type: 'json' },
                { name: 'delaw-seo/ai-search/engineering-knowledge-base.md', path: 'delaw-seo/ai-search/engineering-knowledge-base.md', type: 'md' }
            ]
        },
        {
            category: 'E-E-A-T (Trust & Authority)',
            folder: 'eeat/',
            desc: 'Engineering credentials, editorial transparency & verified workshop trust signals',
            files: [
                { name: 'eeat/credentials.json', path: 'eeat/credentials.json', type: 'json' },
                { name: 'eeat/editorial-policy.json', path: 'eeat/editorial-policy.json', type: 'json' },
                { name: 'eeat/trust-signals.json', path: 'eeat/trust-signals.json', type: 'json' }
            ]
        },
        {
            category: 'SERP & Rich Snippets',
            folder: 'serp/',
            desc: 'Page title/meta registries, rich results config & Sitelinks SearchBox schema',
            files: [
                { name: 'serp/page-titles-meta.json', path: 'serp/page-titles-meta.json', type: 'json' },
                { name: 'serp/rich-results-config.json', path: 'serp/rich-results-config.json', type: 'json' },
                { name: 'serp/sitelinks-searchbox.json', path: 'serp/sitelinks-searchbox.json', type: 'json' },
                { name: 'pages-metadata.json', path: 'seo/pages-metadata.json', type: 'json' },
                { name: 'categories-metadata.json', path: 'seo/categories-metadata.json', type: 'json' }
            ]
        },
        {
            category: 'CTR Optimization',
            folder: 'ctr/',
            desc: 'High-CTR title formulas, division meta hooks & WhatsApp/AI Mentor CTA routing',
            files: [
                { name: 'ctr/title-formulas.json', path: 'ctr/title-formulas.json', type: 'json' },
                { name: 'ctr/meta-hooks.json', path: 'ctr/meta-hooks.json', type: 'json' },
                { name: 'ctr/utm-and-cta-map.json', path: 'ctr/utm-and-cta-map.json', type: 'json' }
            ]
        },
        {
            category: 'Technical SEO',
            folder: 'Technical SEO',
            desc: 'Sitemaps, robots.txt, crawl directives, and web app manifest',
            files: [
                { name: 'sitemap.xml', path: 'sitemap.xml', type: 'xml' },
                { name: 'sitemap-index.xml', path: 'sitemap-index.xml', type: 'xml' },
                { name: 'video-sitemap.xml', path: 'video-sitemap.xml', type: 'xml' },
                { name: 'social-sitemap.xml', path: 'social-sitemap.xml', type: 'xml' },
                { name: 'promo-sitemap.xml', path: 'promo-sitemap.xml', type: 'xml' },
                { name: 'robots.txt', path: 'robots.txt', type: 'txt' },
                { name: 'seo/detected-seo-tree.json', path: 'seo/detected-seo-tree.json', type: 'json' },
                { name: 'delaw-seo/sitemap/seo-pillars-sitemap.xml', path: 'delaw-seo/sitemap/seo-pillars-sitemap.xml', type: 'xml' },
                { name: 'delaw-seo/sitemap/categories-sitemap.xml', path: 'delaw-seo/sitemap/categories-sitemap.xml', type: 'xml' },
                { name: 'delaw-seo/sitemap/geo-sitemap.xml', path: 'delaw-seo/sitemap/geo-sitemap.xml', type: 'xml' }
            ]
        },
        {
            category: 'Programmatic SEO',
            folder: 'Programmatic SEO',
            desc: 'Engineering keyword datasets, category/service JSON feeds, metadata & FAQs',
            files: [
                { name: 'seo-keywords.json', path: 'seo/seo-keywords.json', type: 'json' },
                { name: 'categories.json', path: 'seo/categories.json', type: 'json' },
                { name: 'products.json', path: 'seo/products.json', type: 'json' },
                { name: 'manifest.json', path: 'seo/manifest.json', type: 'json' },
                { name: 'delaw-services-catalog.json', path: 'data/delaw-services-catalog.json', type: 'json' },
                { name: 'delaw-divisions-manifest.json', path: 'data/delaw-divisions-manifest.json', type: 'json' },
                { name: 'long-tail-keywords.csv', path: 'seo/long-tail-keywords.csv', type: 'csv' },
                { name: 'seo-keywords.csv', path: 'seo/seo-keywords.csv', type: 'csv' },
                { name: 'categories.csv', path: 'seo/categories.csv', type: 'csv' }
            ]
        },
        {
            category: 'Structured Data',
            folder: 'Structured Data',
            desc: 'Schema.org JSON-LD entities, Organization, Engineering Service & Video schemas',
            files: [
                { name: 'Organization Schema (organization.json)', path: 'seo/organization.json', type: 'json' },
                { name: 'Service/Product Schema (product.json)', path: 'seo/product.json', type: 'json' },
                { name: 'Service List Schema (product-list-schema.json)', path: 'seo/product-list-schema.json', type: 'json' },
                { name: 'Local Business GEO Schema', path: 'seo/local-business-geo-schema.json', type: 'json' },
                { name: 'FAQ Schema', path: 'seo/faq-schema.json', type: 'json' },
                { name: 'Breadcrumb Schema', path: 'seo/breadcrumb-schema.json', type: 'json' },
                { name: 'Video List Schema (video.json)', path: 'seo/video.json', type: 'json' }
            ]
        }
    ];

    const DEFAULT_SEO_EMAIL_TEMPLATES = [
        {
            template_key: 'subscription_activation',
            name: 'A. Subscription Activation Email',
            subject: 'Your SEO/GEO Subscription Is Now Active',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>Your payment for <strong>{{website_domain}}</strong> has been confirmed and your provider-managed SEO/GEO services have been activated by the administrator.</p><p><strong>Monthly Fee:</strong> ₦{{amount_ngn}}<br><strong>Next Due Date:</strong> {{due_date}}</p><p>Regards,<br><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'upcoming_payment',
            name: 'B. Upcoming Payment Email',
            subject: 'Reminder: Your SEO/GEO Subscription Is Due Soon',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>Your monthly SEO/GEO maintenance subscription for <strong>{{website_domain}}</strong> is approaching its payment due date.</p><p><strong>Subscription Amount:</strong> ₦{{amount_ngn}}<br><strong>Payment Due Date:</strong> {{due_date}}</p><p><a href="{{payment_link}}">Pay Now</a> to maintain uninterrupted SEO and GEO automation.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'payment_due',
            name: 'C. Payment Due Today Email',
            subject: 'Your SEO/GEO Monthly Payment Is Due Today',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>This is a reminder that your monthly SEO/GEO subscription payment of <strong>₦{{amount_ngn}}</strong> for <strong>{{website_domain}}</strong> is due today ({{due_date}}).</p><p><a href="{{payment_link}}">Complete Payment Now</a></p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'overdue_payment',
            name: 'D. Overdue Payment Email',
            subject: 'Action Required: Your SEO/GEO Subscription Payment Is Overdue',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>Your SEO/GEO subscription payment for <strong>{{website_domain}}</strong> is now <strong>overdue</strong>.</p><p><strong>Outstanding Amount:</strong> ₦{{amount_ngn}}<br><strong>Original Due Date:</strong> {{due_date}}</p><p>Please complete payment immediately via <a href="{{payment_link}}">your subscription portal</a> to avoid service suspension.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'payment_confirmation',
            name: 'E. Payment Confirmation Email',
            subject: 'Your SEO/GEO Payment Has Been Confirmed',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>We have confirmed your SEO/GEO subscription payment for <strong>{{website_domain}}</strong>.</p><p><strong>Amount Received:</strong> ₦{{amount_ngn}}<br><strong>Transaction Reference:</strong> {{transaction_reference}}<br><strong>Payment Date:</strong> {{payment_date}}<br><strong>Receipt Number:</strong> {{receipt_number}}<br><strong>Updated Expiry / Next Due Date:</strong> {{due_date}}</p><p>Thank you for choosing <strong>Jude IntelliSoft Limited</strong>.<br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'service_suspension',
            name: 'F. Service Suspension Email',
            subject: 'Notice: Your SEO/GEO Maintenance Services Have Been Suspended',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>Your provider-managed SEO/GEO maintenance and automation services for <strong>{{website_domain}}</strong> have been suspended due to an outstanding subscription payment of <strong>₦{{amount_ngn}}</strong>.</p><p><em>Please note: Your existing website content, sitemaps, and previously delivered SEO assets remain intact.</em></p><p><a href="{{payment_link}}">Renew Subscription</a> to reactivate managed services.</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        },
        {
            template_key: 'service_reactivation',
            name: 'G. Service Reactivation Email',
            subject: 'Your SEO/GEO Services Have Been Reactivated',
            is_enabled: true,
            html_body: `<p>Dear {{owner_name}},</p><p>Your subscription for <strong>{{website_domain}}</strong> has been renewed and the administrator has reactivated your provider-managed SEO/GEO services.</p><p><strong>Next Due Date:</strong> {{due_date}}</p><p><strong>Jude IntelliSoft Limited</strong><br>Phone: 09015092132 | Email: Oladelejude@yahoo.com</p>`
        }
    ];

    window.HFHSeoGeoRegistry = {
        PROVIDER_INFO,
        DETECTED_SEO_TREE,
        DEFAULT_SEO_EMAIL_TEMPLATES
    };
    window.DelawSeoGeoRegistry = window.HFHSeoGeoRegistry;
})(window);
