#!/usr/bin/env node
/**
 * DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES
 * Catalog & Media Integrity Verifier
 * Verifies every local image/video referenced across data/delaw-services-catalog.json,
 * data/delaw-divisions-manifest.json, and data/delaw-media-manifest.json exists on disk
 * and reports SHA-256 uniqueness across all uploaded engineering assets.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function run() {
  const catalogPath = path.resolve('data/delaw-services-catalog.json');
  const divisionsPath = path.resolve('data/delaw-divisions-manifest.json');
  const mediaPath = path.resolve('data/delaw-media-manifest.json');

  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  const divisions = JSON.parse(fs.readFileSync(divisionsPath, 'utf8'));
  const media = JSON.parse(fs.readFileSync(mediaPath, 'utf8'));

  const assetRefs = new Set();
  for (const item of catalog.services || []) {
    if (item.img) assetRefs.add(item.img);
    for (const g of item.gallery || []) assetRefs.add(g);
  }
  for (const div of divisions.divisions || []) {
    if (div.bannerImg) assetRefs.add(div.bannerImg);
  }
  for (const col of divisions.collections || []) {
    if (col.img) assetRefs.add(col.img);
  }
  for (const m of media.items || []) {
    if (m.src) assetRefs.add(m.src);
    if (m.poster) assetRefs.add(m.poster);
  }

  let missing = 0;
  const hashMap = new Map();

  for (const rel of assetRefs) {
    const cleanRel = rel.replace(/^\/+/, '');
    if (!fs.existsSync(cleanRel)) {
      console.error(`MISSING ASSET: ${cleanRel}`);
      missing++;
      continue;
    }
    const h = sha256File(cleanRel);
    if (!hashMap.has(h)) hashMap.set(h, []);
    hashMap.get(h).push(cleanRel);
  }

  const duplicateHashes = Array.from(hashMap.values()).filter(list => list.length > 1);
  console.log(JSON.stringify({
    status: missing === 0 ? 'VERIFIED' : 'MISSING_ASSETS',
    servicesCount: (catalog.services || []).length,
    divisionsCount: (divisions.divisions || []).length,
    mediaCount: (media.items || []).length,
    uniqueAssetsChecked: assetRefs.size,
    missingAssets: missing,
    duplicateContentHashes: duplicateHashes.length
  }, null, 2));

  if (missing > 0) process.exit(1);
}

run();
