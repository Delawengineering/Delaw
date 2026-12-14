/**
 * Jude IntelliSoft Limited — Automatic SEO/GEO Project File Scanner
 * Scans the workspace and writes seo/detected-seo-tree.json with hierarchical categories
 * covering Technical SEO, Programmatic SEO, Structured Data, plus AEO, GEO, LLMO, AIO, EEAT, SERP, and CTR.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', '.netlify', '.aistudio', 'website-reconstruction', 'assets/img', 'assets/fonts', 'assets/css', 'assets/scss']);

function walk(dir, results = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name) || IGNORE_DIRS.has(rel)) continue;
      walk(full, results);
    } else {
      results.push({ name: entry.name, path: rel, size: fs.statSync(full).size });
    }
  }
  return results;
}

function classify(file) {
  const p = file.path.toLowerCase();
  const n = file.name.toLowerCase();
  const ext = path.extname(n).slice(1) || 'txt';

  if (p.startsWith('aeo/') || n === 'aeo-schema.js') return { category: 'AEO (Answer Engine Optimization)', folder: 'aeo/', type: ext };
  if (p.startsWith('geo/') || p.includes('geo-guides/') || n === 'geo-regions.json' || n === 'geo-seo-engine.js' || n === 'geo-nigeria-states.md') return { category: 'GEO (Generative & Local SEO)', folder: 'geo/', type: ext };
  if (p.startsWith('llmo/') || n.startsWith('llms') || p.includes('ai-knowledge-system/')) return { category: 'LLMO (LLM Optimization)', folder: 'llmo/', type: ext };
  if (p.startsWith('aio/') || n === 'ai.txt' || p.includes('ai-search/')) return { category: 'AIO (AI Overview Optimization)', folder: 'aio/', type: ext };
  if (p.startsWith('eeat/')) return { category: 'E-E-A-T (Trust & Authority)', folder: 'eeat/', type: ext };
  if (p.startsWith('serp/') || n === 'pages-metadata.json' || n === 'categories-metadata.json') return { category: 'SERP & Rich Snippets', folder: 'serp/', type: ext };
  if (p.startsWith('ctr/')) return { category: 'CTR Optimization', folder: 'ctr/', type: ext };

  if (ext === 'xml' || n === 'robots.txt' || (n === 'netlify.toml' && (p.includes('seo') || p === 'netlify.toml'))) {
    return { category: 'Technical SEO', folder: 'Technical SEO', type: ext };
  }
  if (p.includes('schema') || n.includes('schema') || n === 'organization.json' || n === 'product.json' || n === 'breadcrumb.json' || n === 'collection.json' || n === 'image.json' || n === 'video.json' || n === 'website.json') {
    return { category: 'Structured Data', folder: 'Structured Data', type: ext };
  }
  if (
    p.startsWith('seo/') ||
    p.startsWith('delaw-seo/') ||
    p.startsWith('categories/') ||
    n === 'delaw-services-catalog.json' ||
    n === 'delaw-divisions-manifest.json' ||
    n === 'delaw-media-manifest.json'
  ) {
    if (n === 'detected-seo-tree.json') return null;
    return { category: 'Programmatic SEO', folder: 'Programmatic SEO', type: ext };
  }
  return null;
}

const allFiles = walk(ROOT);
const buckets = {
  'AEO (Answer Engine Optimization)': { category: 'AEO (Answer Engine Optimization)', folder: 'aeo/', desc: 'Featured snippets, FAQ answers, HowTo guides & Speakable voice schema', files: [] },
  'GEO (Generative & Local SEO)': { category: 'GEO (Generative & Local SEO)', folder: 'geo/', desc: 'Regional Sango Ota / Ogun / Lagos / Ekiti service areas, local entities & citability facts', files: [] },
  'LLMO (LLM Optimization)': { category: 'LLMO (LLM Optimization)', folder: 'llmo/', desc: 'Canonical LLM profile, entity graph, anti-hallucination rules & llms.txt feeds', files: [] },
  'AIO (AI Overview Optimization)': { category: 'AIO (AI Overview Optimization)', folder: 'aio/', desc: '40–60 word AI Overview summaries, division takeaways & AI crawler policies', files: [] },
  'E-E-A-T (Trust & Authority)': { category: 'E-E-A-T (Trust & Authority)', folder: 'eeat/', desc: 'Workshop credentials, Class-F copper standards, editorial policy & trust signals', files: [] },
  'SERP & Rich Snippets': { category: 'SERP & Rich Snippets', folder: 'serp/', desc: 'Page title/meta registries, Breadcrumb/FAQ/Product rich results & SearchBox schema', files: [] },
  'CTR Optimization': { category: 'CTR Optimization', folder: 'ctr/', desc: 'SERP title formulas, division CTR meta hooks & high-intent quote CTAs', files: [] },
  'Technical SEO': { category: 'Technical SEO', folder: 'Technical SEO', desc: 'Sitemaps, robots.txt, crawl directives, and deployment headers', files: [] },
  'Programmatic SEO': { category: 'Programmatic SEO', folder: 'Programmatic SEO', desc: 'Keyword datasets, division HTML pages, category/product JSON feeds & CSVs', files: [] },
  'Structured Data': { category: 'Structured Data', folder: 'Structured Data', desc: 'Schema.org JSON-LD entities, Organization, Service & Video schemas', files: [] },
};

for (const f of allFiles) {
  const cls = classify(f);
  if (!cls || !buckets[cls.category]) continue;
  buckets[cls.category].files.push({
    name: f.name,
    path: f.path,
    type: cls.type,
    size: f.size,
  });
}

const tree = Object.values(buckets).map((b) => ({
  ...b,
  files: b.files.sort((a, c) => a.path.localeCompare(c.path)),
}));

const outPath = path.join(ROOT, 'seo', 'detected-seo-tree.json');
fs.writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), totalFiles: tree.reduce((s, b) => s + b.files.length, 0), tree }, null, 2));
console.log(`Scanned ${allFiles.length} files -> detected ${tree.reduce((s, b) => s + b.files.length, 0)} SEO/GEO files in ${outPath}`);
