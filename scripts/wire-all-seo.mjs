/**
 * Rebuilds the 9 /categories/<slug>/index.html division landing pages cleanly
 * and wires AEO, GEO, LLMO, AIO, EEAT, SERP, and CTR scripts + discovery links
 * across all HTML pages in the site.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const ORIGIN = 'https://delawengineering.netlify.app';

const categories = JSON.parse(fs.readFileSync(path.join(ROOT, 'seo/categories.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/delaw-services-catalog.json'), 'utf8'));
const ctrHooks = JSON.parse(fs.readFileSync(path.join(ROOT, 'ctr/meta-hooks.json'), 'utf8'));
const aeoFaqs = JSON.parse(fs.readFileSync(path.join(ROOT, 'aeo/faq-answers.json'), 'utf8'));
const aioTakeaways = JSON.parse(fs.readFileSync(path.join(ROOT, 'aio/key-takeaways.json'), 'utf8'));

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveImg(raw) {
  if (!raw) return '/public/assets/aistudio/logo_4fbc1c26.jpg';
  if (/^https?:\/\//i.test(raw)) return raw;
  return '/' + String(raw).replace(/^\/+/, '');
}

// 1. Rebuild all 9 /categories/<slug>/index.html pages
for (const cat of categories) {
  const slug = cat.slug || cat.categoryId;
  const dir = path.join(ROOT, 'categories', slug);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const hook = (ctrHooks.divisions && ctrHooks.divisions[slug]) || {};
  const title = hook.ctrTitle || cat.seoTitle || `${cat.name} | DE LAW Engineering`;
  const description = hook.ctrDescription || cat.metaDescription || cat.description;
  const canonicalUrl = `${ORIGIN}/categories/${slug}/`;
  const bannerImg = resolveImg(cat.bannerImageUrl || cat.bannerImage);
  const fullImgUrl = bannerImg.startsWith('http') ? bannerImg : `${ORIGIN}${bannerImg}`;

  const services = (catalog.services || []).filter((s) => s.categorySlug === slug || s.category === cat.name);
  const takeaways = (aioTakeaways.divisionTakeaways && aioTakeaways.divisionTakeaways[slug]) || [];
  const faqs = ((aeoFaqs.divisionFaqs && aeoFaqs.divisionFaqs[slug]) || []).concat(
    (aeoFaqs.globalFaqs || []).slice(0, 2)
  );

  const serviceCardsHtml = services.map((s) => {
    const imgPath = resolveImg(s.img);
    return `
            <article class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col justify-between">
                <div>
                    <div class="aspect-[16/10] bg-slate-100 overflow-hidden relative">
                        <img src="${esc(imgPath)}" alt="${esc(s.name)}" class="w-full h-full object-cover" loading="lazy">
                        <span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#10243A]/90 text-[#F28C28] text-[10px] font-black uppercase tracking-wider">${esc(s.type || cat.name)}</span>
                    </div>
                    <div class="p-6 space-y-3">
                        <h3 class="font-display text-lg font-extrabold text-[#10243A] leading-snug">${esc(s.name)}</h3>
                        <p class="text-xs text-slate-600 leading-relaxed">${esc(s.desc)}</p>
                        <div class="text-[11px] font-semibold text-slate-500 pt-1">
                            <div><strong class="text-[#10243A]">Spec / Material:</strong> ${esc(s.fabric || 'DE LAW Certified Engineering Spec')}</div>
                            <div><strong class="text-[#10243A]">Availability:</strong> ${esc(s.availability || 'Workshop & On-Site Dispatch')}</div>
                        </div>
                    </div>
                </div>
                <div class="px-6 pb-6 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span class="text-[11px] font-black uppercase tracking-wider text-emerald-700">Live WhatsApp Market Quote</span>
                    <div class="flex items-center gap-2">
                        <a href="/shop-single.html?id=${encodeURIComponent(s.id)}" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#10243A] text-xs font-bold no-underline transition">Specs</a>
                        <a href="https://wa.me/2348167404788?text=${encodeURIComponent('Hello DE LAW Engineering, please share a live quotation for: ' + s.name + ' (' + s.id + ')')}" target="_blank" rel="noopener" class="px-4 py-2 rounded-xl bg-[#10243A] hover:bg-[#F28C28] hover:text-[#10243A] text-white text-xs font-black no-underline transition">Request Quote</a>
                    </div>
                </div>
            </article>`;
  }).join('\n');

  const otherLinksHtml = categories
    .filter((c) => (c.slug || c.categoryId) !== slug)
    .map((c) => {
      const s = c.slug || c.categoryId;
      return `<a href="/categories/${esc(s)}/" class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#F28C28] text-xs font-bold text-[#10243A] no-underline transition">${esc(c.name)}</a>`;
    })
    .join('\n                ');

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#10243A">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="keywords" content="${esc(cat.primaryKeyword || cat.name)}, DE LAW Electrical &amp; Rewinding, Sango Ota, Ogun State, Lagos State, Ekiti State">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="${esc(canonicalUrl)}">
    <link rel="sitemap" type="application/xml" title="Sitemap Index" href="/sitemap-index.xml">
    <link rel="alternate" type="text/plain" title="LLMs.txt AI Knowledge Index" href="/llms.txt">
    <link rel="shortcut icon" href="/public/assets/aistudio/logo_4fbc1c26.jpg" type="image/jpeg">
    <link rel="icon" href="/public/assets/aistudio/logo_4fbc1c26.jpg" type="image/jpeg">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="DE LAW Electrical &amp; Rewinding Engineering Services">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${esc(canonicalUrl)}">
    <meta property="og:image" content="${esc(fullImgUrl)}">
    <meta property="og:locale" content="en_NG">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${esc(fullImgUrl)}">
    <link rel="preconnect" href="https://fonts.googleapis.com" crossorigin>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Public+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="/assets/css/fontawesome.css">
    <link rel="stylesheet" href="/assets/css/delaw-brand.css">
    <link rel="stylesheet" href="/assets/css/site-directory.css">
</head>
<body class="bg-[#F4F6F8] text-[#10243A] antialiased min-h-screen flex flex-col">

    <div class="bg-[#0B1827] text-slate-300 text-[11px] font-semibold border-b border-white/10">
        <div class="max-w-7xl mx-auto px-4 md:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
            <span class="text-[#F28C28]"><i class="fas fa-bolt mr-1.5"></i>Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State</span>
            <div class="flex items-center gap-4 tabular-nums">
                <a href="tel:+2348167404788" class="text-white hover:text-[#F28C28] no-underline"><i class="fas fa-phone-alt text-[#F28C28] mr-1"></i>08167404788</a>
                <a href="mailto:delawjoseph0@gmail.com" class="hidden sm:inline text-slate-200 hover:text-[#F28C28] no-underline">delawjoseph0@gmail.com</a>
            </div>
        </div>
    </div>

    <header class="bg-white/95 backdrop-blur-xl border-b border-slate-200 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 md:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
            <a href="/index.html" class="flex items-center gap-3 no-underline">
                <div class="delaw-logo-frame h-11 w-14"><img src="/public/assets/aistudio/logo_4fbc1c26.jpg" alt="DE LAW Logo" class="delaw-logo-img"></div>
                <div class="leading-tight">
                    <div class="font-display text-base md:text-lg font-extrabold text-[#10243A]">DE LAW</div>
                    <div class="text-[9px] font-bold uppercase tracking-[0.18em] text-[#697586]">Electrical &amp; Rewinding Eng.</div>
                </div>
            </a>
            <nav class="flex flex-wrap items-center gap-4 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <a href="/index.html" class="hover:text-[#F28C28] no-underline">Home</a>
                <a href="/shop.html" class="hover:text-[#F28C28] no-underline">All Services</a>
                <a href="/shop.html?cat=${encodeURIComponent(slug)}" class="text-[#F28C28] no-underline">Division Filter</a>
                <a href="/Ai-Ask.html" class="hover:text-[#F28C28] no-underline">AI Fault Desk</a>
                <a href="/contact.html" class="hover:text-[#F28C28] no-underline">Contact</a>
                <a href="https://wa.me/2348167404788" target="_blank" rel="noopener" class="px-3.5 py-2 rounded-xl bg-[#10243A] text-white hover:bg-[#F28C28] hover:text-[#10243A] no-underline transition">WhatsApp Quote</a>
            </nav>
        </div>
    </header>

    <section class="bg-[#10243A] text-white py-12 px-4 md:px-8 border-b-4 border-[#F28C28]">
        <div class="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div class="lg:col-span-7 space-y-4">
                <nav aria-label="Breadcrumb" class="text-[11px] font-bold uppercase tracking-wider text-slate-300 flex flex-wrap gap-2">
                    <a href="/index.html" class="hover:text-[#F28C28] text-slate-300 no-underline">Home</a>
                    <span>/</span>
                    <a href="/shop.html" class="hover:text-[#F28C28] text-slate-300 no-underline">Services</a>
                    <span>/</span>
                    <span class="text-[#F28C28]">${esc(cat.name)}</span>
                </nav>
                <span class="inline-block px-3 py-1 rounded-full bg-[#F28C28]/20 text-[#F28C28] text-[10px] font-black uppercase tracking-widest">${esc(cat.badge || 'Engineering Division')}</span>
                <h1 class="font-display text-3xl md:text-5xl font-extrabold leading-tight">${esc(cat.name)}</h1>
                <p class="delaw-aeo-summary text-sm md:text-base text-slate-200 leading-relaxed max-w-2xl" data-speakable="true">${esc(cat.description)}</p>
                ${takeaways.length ? `<ul class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs font-semibold text-slate-100">
                    ${takeaways.map((t) => `<li class="bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10"><i class="fas fa-check-circle text-[#F28C28] mr-1.5"></i>${esc(t)}</li>`).join('')}
                </ul>` : ''}
            </div>
            <div class="lg:col-span-5">
                <div class="rounded-3xl overflow-hidden border-2 border-[#F28C28]/50 shadow-2xl aspect-[16/10] bg-slate-900">
                    <img src="${esc(bannerImg)}" alt="${esc(cat.name)}" class="w-full h-full object-cover">
                </div>
            </div>
        </div>
    </section>

    <main class="max-w-7xl mx-auto w-full px-4 md:px-8 py-12 space-y-12 flex-1">
        <section class="space-y-6">
            <div class="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <span class="text-[10px] font-black uppercase tracking-[0.2em] text-[#F28C28]">Live Market Quotation &amp; Dispatch</span>
                    <h2 class="font-display text-2xl md:text-3xl font-extrabold text-[#10243A]">Available ${esc(cat.name)} Services (${services.length})</h2>
                </div>
                <a href="/shop.html?cat=${encodeURIComponent(slug)}" class="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#F28C28] text-xs font-black text-[#10243A] no-underline">Open Interactive Quote Cart View &rarr;</a>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                ${serviceCardsHtml}
            </div>
        </section>

        <section class="bg-white rounded-3xl border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
            <span class="text-[10px] font-black uppercase tracking-[0.2em] text-[#F28C28]">AEO Engineering Answers</span>
            <h2 class="font-display text-2xl font-extrabold text-[#10243A]">Frequently Asked Questions — ${esc(cat.name)}</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${faqs.map((f) => `
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 class="font-bold text-sm text-[#10243A]">${esc(f.question)}</h3>
                    <p class="text-xs text-slate-600 leading-relaxed">${esc(f.answer)}</p>
                </div>`).join('')}
            </div>
        </section>

        <section class="space-y-3">
            <h2 class="font-display text-lg font-extrabold text-[#10243A]">Explore All 9 DE LAW Engineering Divisions</h2>
            <div class="flex flex-wrap gap-2">
                ${otherLinksHtml}
            </div>
        </section>
    </main>

    <footer class="bg-[#08121E] text-slate-300 py-8 px-4 md:px-8 border-t border-white/10 text-xs">
        <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div>
                <strong class="text-white">DE LAW ELECTRICAL &amp; REWINDING ENGINEERING SERVICES</strong><br>
                <span>Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State &bull; 08167404788 &bull; delawjoseph0@gmail.com</span>
            </div>
            <div class="flex flex-wrap gap-4 font-bold">
                <a href="/sitemap-index.xml" class="hover:text-[#F28C28] text-slate-300 no-underline">Sitemaps</a>
                <a href="/llms.txt" class="hover:text-[#F28C28] text-slate-300 no-underline">LLMs.txt</a>
                <a href="/privacy-policy.html" class="hover:text-[#F28C28] text-slate-300 no-underline">Privacy</a>
                <a href="/refund-policy.html" class="hover:text-[#F28C28] text-slate-300 no-underline">Warranty</a>
            </div>
        </div>
    </footer>

    <script defer src="/assets/js/aeo-schema.js"></script>
    <script defer src="/assets/js/geo-seo-engine.js"></script>
    <script defer src="/assets/js/delaw-ai-assistant.js"></script>
</body>
</html>
`;

  fs.writeFileSync(path.join(dir, 'index.html'), html);
  console.log(`Rebuilt categories/${slug}/index.html (${services.length} services)`);
}

// 2. Wire SEO head links + aeo-schema.js + geo-seo-engine.js across all root HTML files
const rootHtmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && !f.startsWith('google'));
const NOINDEX_PAGES = new Set([
  '404.html',
  'account.html',
  'admin-orders.html',
  'admin-products.html',
  'admin-quotes.html',
  'admin-reviews.html',
  'auth.html',
  'banners.html',
  'campaigns.html',
  'cart.html',
  'checkout.html',
  'debt-account.html',
  'flashsale.html',
  'newsletter-unsubscribe.html',
  'price-effects.html',
  'seo-geo-subscriptions.html'
]);

let wiredCount = 0;
for (const file of rootHtmlFiles) {
  const fullPath = path.join(ROOT, file);
  let content = fs.readFileSync(fullPath, 'utf8');
  const orig = content;

  // Skip stub redirect files < 1KB if minimal
  if (!content.includes('</head>') || !content.includes('</body>')) continue;

  // Ensure sitemap + llms discovery links in <head>
  const headAdditions = [];
  if (!content.includes('sitemap-index.xml')) {
    headAdditions.push('    <link rel="sitemap" type="application/xml" title="Sitemap Index" href="/sitemap-index.xml">');
  }
  if (!content.includes('llms.txt')) {
    headAdditions.push('    <link rel="alternate" type="text/plain" title="LLMs.txt AI Knowledge Index" href="/llms.txt">');
  }
  if (!content.includes('name="robots"')) {
    const robotsVal = NOINDEX_PAGES.has(file) ? 'noindex, nofollow' : 'index, follow';
    headAdditions.push(`    <meta name="robots" content="${robotsVal}">`);
  }
  if (headAdditions.length) {
    content = content.replace('</head>', headAdditions.join('\n') + '\n</head>');
  }

  // Ensure aeo-schema.js and geo-seo-engine.js before </body>
  const bodyAdditions = [];
  if (!content.includes('aeo-schema.js')) {
    bodyAdditions.push('    <script defer src="/assets/js/aeo-schema.js"></script>');
  }
  if (!content.includes('geo-seo-engine.js')) {
    bodyAdditions.push('    <script defer src="/assets/js/geo-seo-engine.js"></script>');
  }
  if (bodyAdditions.length) {
    content = content.replace('</body>', bodyAdditions.join('\n') + '\n</body>');
  }

  if (content !== orig) {
    fs.writeFileSync(fullPath, content);
    wiredCount++;
  }
}

console.log(`Updated/wired SEO scripts & head tags across ${wiredCount} root HTML file(s).`);
