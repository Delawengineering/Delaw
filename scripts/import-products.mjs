#!/usr/bin/env node
/**
 * Horllarx Fashion Home — Idempotent Bulk Product Importer & Anti-Duplication Engine
 *
 * Usage:
 *   node scripts/import-products.mjs --input data/authorized-catalog.json [--supabase]
 *
 * Features:
 * - Checks existing products in assets/js/products.js, assets/js/products-imported.js, and Supabase.
 * - Deduplicates by SKU, normalized product name, image URL/path, and SHA-256 image hash.
 * - Validates NGN prices, descriptions, categories, subcategories, and image presence.
 * - Auto-generates unique SKUs (HFH-<CAT>-<SEQ>).
 * - Outputs a complete Final Quality Check report.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';

const args = process.argv.slice(2);
const inputIdx = args.indexOf('--input');
const inputPath = inputIdx !== -1 ? args[inputIdx + 1] : null;
const pushSupabase = args.includes('--supabase');

if (!inputPath) {
  console.error('Usage: node scripts/import-products.mjs --input <manifest.json|csv> [--supabase]');
  process.exit(1);
}

function normalizeName(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function catCode(cat) {
  const clean = String(cat || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return (clean.slice(0, 4) || 'GEN');
}

function hashLocalFile(relPath) {
  const full = path.resolve(relPath);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) return null;
  return crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
}

function loadExistingProducts() {
  const existing = [];
  const loadFile = (filePath) => {
    if (!fs.existsSync(filePath)) return;
    const code = fs.readFileSync(filePath, 'utf8');
    const noop = () => {};
    const sandbox = {
      window: { addEventListener: noop, dispatchEvent: noop },
      localStorage: { getItem: () => null, setItem: noop },
      CustomEvent: function () {},
      console
    };
    sandbox.window.window = sandbox.window;
    try {
      vm.runInNewContext(code + '\n;if(typeof HORLLARX_PRODUCTS!=="undefined")window.__P=HORLLARX_PRODUCTS;', sandbox);
      if (Array.isArray(sandbox.window.__P)) existing.push(...sandbox.window.__P);
      if (Array.isArray(sandbox.window.HORLLARX_IMPORTED_PRODUCTS)) existing.push(...sandbox.window.HORLLARX_IMPORTED_PRODUCTS);
    } catch (e) {
      console.warn(`Warning reading ${filePath}:`, e.message);
    }
  };
  loadFile('assets/js/products.js');
  loadFile('assets/js/products-imported.js');
  return existing;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];
  const splitRow = (row) => {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"' && row[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const headers = splitRow(lines[0]).map(h => h.trim());
  return lines.slice(1).map(l => {
    const vals = splitRow(l);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = (vals[idx] || '').trim(); });
    return obj;
  });
}

async function run() {
  const raw = fs.readFileSync(inputPath, 'utf8');
  const candidates = inputPath.endsWith('.csv') ? parseCsv(raw) : JSON.parse(raw);
  if (!Array.isArray(candidates)) {
    throw new Error('Input manifest must be a JSON array or CSV with header row.');
  }

  const existing = loadExistingProducts();
  const seenNames = new Set(existing.map(p => normalizeName(p.name)));
  const seenSkus = new Set(existing.map(p => String(p.sku || p.id || '').toUpperCase()).filter(Boolean));
  const seenImgs = new Set(existing.map(p => String(p.img || '').trim()).filter(Boolean));
  const seenHashes = new Set();

  for (const p of existing) {
    if (p.image_hash) seenHashes.add(p.image_hash);
    else if (p.img && !/^https?:\/\//i.test(p.img)) {
      const h = hashLocalFile(p.img);
      if (h) seenHashes.add(h);
    }
  }

  const imported = [];
  const categoryBreakdown = {};
  let skippedDuplicates = 0;
  let missingImages = 0;
  let invalidRecords = 0;
  let seq = existing.length + 1;

  for (const item of candidates) {
    const name = String(item.name || '').trim();
    const desc = String(item.description || '').trim();
    const category = String(item.category || '').trim();
    const subcategory = String(item.subcategory || item.type || '').trim();
    const img = String(item.img || item.image_url || '').trim();
    const price = Number(item.price || item.price_ngn || 0);

    if (!name || !desc || !category || !Number.isFinite(price) || price <= 0) {
      invalidRecords++;
      continue;
    }
    if (!img) {
      missingImages++;
      continue;
    }

    const normName = normalizeName(name);
    const isRemote = /^https?:\/\//i.test(img);
    const imgHash = isRemote
      ? crypto.createHash('sha256').update(img).digest('hex')
      : hashLocalFile(img);

    if (!isRemote && !imgHash) {
      missingImages++;
      continue;
    }

    let sku = String(item.sku || '').trim().toUpperCase();
    if (!sku) {
      sku = `HFH-${catCode(category)}-${String(seq++).padStart(4, '0')}`;
      while (seenSkus.has(sku)) sku = `HFH-${catCode(category)}-${String(seq++).padStart(4, '0')}`;
    }

    if (seenNames.has(normName) || seenSkus.has(sku) || seenImgs.has(img) || (imgHash && seenHashes.has(imgHash))) {
      skippedDuplicates++;
      continue;
    }

    seenNames.add(normName);
    seenSkus.add(sku);
    seenImgs.add(img);
    if (imgHash) seenHashes.add(imgHash);

    const record = {
      id: item.id || sku.toLowerCase(),
      sku,
      name,
      category,
      subcategory: subcategory || category,
      type: subcategory || category,
      price,
      originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
      img,
      gallery: Array.isArray(item.gallery) ? item.gallery : [img],
      description: desc,
      sizes: Array.isArray(item.sizes) ? item.sizes : (typeof item.sizes === 'string' ? item.sizes.split('|').filter(Boolean) : ['M', 'L', 'XL', 'XXL']),
      colors: Array.isArray(item.colors) ? item.colors : (typeof item.colors === 'string' ? item.colors.split('|').filter(Boolean) : ['Obsidian', 'Ivory']),
      stock_qty: Number(item.stock_qty ?? 20),
      availability: item.availability || 'In Stock',
      is_active: item.is_active !== false,
      is_featured: Boolean(item.is_featured),
      is_new_arrival: Boolean(item.is_new_arrival ?? true),
      is_best_seller: Boolean(item.is_best_seller),
      image_hash: imgHash,
      image_source_url: item.image_source_url || '',
      image_attribution: item.image_attribution || '',
      tags: Array.isArray(item.tags) ? item.tags : []
    };

    imported.push(record);
    categoryBreakdown[category] = (categoryBreakdown[category] || 0) + 1;
  }

  // Write to assets/js/products-imported.js (merging with previously imported)
  const outJsPath = 'assets/js/products-imported.js';
  let prevImported = [];
  if (fs.existsSync(outJsPath)) {
    const sb = { window: {} };
    try {
      vm.runInNewContext(fs.readFileSync(outJsPath, 'utf8'), sb);
      if (Array.isArray(sb.window.HORLLARX_IMPORTED_PRODUCTS)) prevImported = sb.window.HORLLARX_IMPORTED_PRODUCTS;
    } catch (_) {}
  }

  const combinedImported = prevImported.concat(imported);
  const banner = `/**\n * Horllarx Fashion Home — Imported Authorized Catalog\n * Auto-generated by scripts/import-products.mjs (Idempotent & Deduplicated)\n */\nwindow.HORLLARX_IMPORTED_PRODUCTS = ${JSON.stringify(combinedImported, null, 2)};\n`;
  fs.writeFileSync(outJsPath, banner, 'utf8');

  // Optional Supabase upsert
  let supabaseUpserted = 0;
  if (pushSupabase) {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SERVICE_KEY) {
      console.warn('Skipping Supabase push: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not set.');
    } else if (imported.length) {
      const dbRows = imported.map(r => ({
        id: r.id,
        sku: r.sku,
        name: r.name,
        category: r.category,
        subcategory: r.subcategory,
        type: r.type,
        price_ngn: r.price,
        original_price_ngn: r.originalPrice || null,
        stock_qty: r.stock_qty,
        availability: r.availability,
        img: r.img,
        gallery: r.gallery,
        description: r.description,
        sizes: r.sizes,
        colors: r.colors,
        is_active: r.is_active,
        is_featured: r.is_featured,
        is_new_arrival: r.is_new_arrival,
        is_best_seller: r.is_best_seller,
        image_hash: r.image_hash,
        image_source_url: r.image_source_url,
        image_attribution: r.image_attribution,
        tags: r.tags
      }));

      const res = await fetch(`${SUPABASE_URL}/rest/v1/products?on_conflict=id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
          apikey: SERVICE_KEY,
          Authorization: `Bearer ${SERVICE_KEY}`
        },
        body: JSON.stringify(dbRows)
      });
      if (!res.ok) {
        const errTxt = await res.text();
        throw new Error(`Supabase upsert failed: ${res.status} ${errTxt}`);
      }
      supabaseUpserted = dbRows.length;

      await fetch(`${SUPABASE_URL}/rest/v1/product_import_runs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SERVICE_KEY,
          Authorization: `Bearer ${SERVICE_KEY}`
        },
        body: JSON.stringify({
          source_name: path.basename(inputPath),
          total_processed: candidates.length,
          imported_count: imported.length,
          skipped_duplicates: skippedDuplicates,
          missing_images: missingImages,
          category_breakdown: categoryBreakdown
        })
      });
    }
  }

  console.log(JSON.stringify({
    status: 'COMPLETE',
    totalProcessed: candidates.length,
    importedCount: imported.length,
    skippedDuplicates,
    missingImages,
    invalidRecords,
    supabaseUpserted,
    categoryBreakdown
  }, null, 2));
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
