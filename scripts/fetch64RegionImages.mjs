#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VIETNAM_64_REGIONS } from '../client/src/data/vietnam64Regions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, '../client/src/data/vietnam64Images.json');

const API_ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'TramDuHanhHeritageBot/1.0 (educational-heritage-project)';
const BASE_DELAY_MS = 1200; // >= 250ms courtesy spacing to stay well under Wikimedia Commons burst limits
const TARGET_IMAGES_PER_REGION = 3;

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/webp']);
const BLOCKED_NAME_RE =
  /(?:map|ban_do|bản_đồ|bando|logo|flag|coat|icon|diagram|locator|blank|seal|stamp|chart|emblem|insignia|banner|document|letter|ticket|coin|banknote|signature|administrative|huy_hieu|quoc_huy|crest|arms|schema|map_of|plan_of|location_in|in_vietnam|svg)/i;
const BLOCKED_META_RE =
  /(?:locator map|administrative map|coat of arms|flag of|logo of|postage stamp|banknote)/i;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function cleanArtistName(raw) {
  const cleaned = stripHtml(raw)
    .replace(/^(?:Author|Photographer|By)\s*:\s*/i, '')
    .replace(/\([^)]*talk[^)]*\)/gi, '')
    .trim();
  if (!cleaned) return '';
  return cleaned.length > 56 ? `${cleaned.slice(0, 52).trim()}…` : cleaned;
}

function buildCredit(extmetadata) {
  const artist = cleanArtistName(extmetadata?.Artist?.value || '');
  const license = stripHtml(extmetadata?.LicenseShortName?.value || '');
  const parts = [];
  if (artist) parts.push(artist);
  if (license && license.length <= 28) parts.push(license);
  parts.push('Wikimedia Commons');
  return parts.join(' · ');
}

function cleanCaptionFromMeta(extmetadata, fallbackLabel, regionName) {
  const rawObj = stripHtml(extmetadata?.ObjectName?.value || '');
  const rawDesc = stripHtml(extmetadata?.ImageDescription?.value || '');
  const candidate = rawDesc && rawDesc.length >= 12 && rawDesc.length <= 130 ? rawDesc : rawObj;

  // Use Wikimedia description only if it reads cleanly and isn't a raw camera filename or URL
  if (
    candidate &&
    candidate.length >= 10 &&
    candidate.length <= 125 &&
    !/^(?:IMG|DSC|DSCF|PXL|DJI|P\d|File:|http)/i.test(candidate) &&
    !/\.jpe?g$|\.png$|\.webp$/i.test(candidate)
  ) {
    const plainCand = stripDiacritics(candidate).toLowerCase();
    const plainRegion = stripDiacritics(regionName).toLowerCase();
    return plainCand.includes(plainRegion) ? candidate : `${candidate} — ${regionName}`;
  }
  return `${fallbackLabel} — ${regionName}`;
}

function isFilenameBlocked(title) {
  const plain = stripDiacritics(title).toLowerCase();
  return BLOCKED_NAME_RE.test(title) || BLOCKED_NAME_RE.test(plain);
}

function scoreCandidate(info) {
  const ratio = info.width / info.height;
  // Prefer cinematic landscape framing (~1.33 to 1.78) and crisp resolution
  const ratioPenalty = Math.abs(ratio - 1.52) * 130;
  const resolutionBonus = Math.min(info.width, 3200) / 40;
  return resolutionBonus - ratioPenalty;
}

let currentDelayMs = BASE_DELAY_MS;
let lastRequestAt = 0;

async function queryWikimediaCommons(searchQuery, attempt = 1) {
  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < currentDelayMs) {
    await sleep(currentDelayMs - elapsed);
  }
  lastRequestAt = Date.now();

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '12',
    gsrsearch: searchQuery,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1400',
    format: 'json',
  });

  const url = `${API_ENDPOINT}?${params.toString()}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
  });

  if (res.status === 429 || res.status >= 500) {
    if (attempt <= 4) {
      const retryHeader = Number(res.headers.get('retry-after'));
      const waitMs =
        Number.isFinite(retryHeader) && retryHeader > 0
          ? retryHeader * 1000 + 500
          : attempt * 8000;
      currentDelayMs = Math.min(2800, currentDelayMs + 350);
      console.warn(
        `  [Throttle ${attempt}] HTTP ${res.status} for "${searchQuery}" -> waiting ${Math.round(waitMs / 1000)}s (delay=${currentDelayMs}ms)`
      );
      await sleep(waitMs);
      return queryWikimediaCommons(searchQuery, attempt + 1);
    }
    throw new Error(`HTTP ${res.status} for "${searchQuery}"`);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for "${searchQuery}"`);
  }

  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  const candidates = [];
  for (const page of pages) {
    const title = page?.title || '';
    if (!title || isFilenameBlocked(title)) continue;

    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if (!ALLOWED_MIMES.has(info.mime)) continue;
    if (typeof info.width !== 'number' || typeof info.height !== 'number') continue;
    if (info.width < 1000 || info.height <= 0) continue;

    const ratio = info.width / info.height;
    if (ratio < 0.65 || ratio > 2.0) continue;

    const metaDesc = stripHtml(info.extmetadata?.ImageDescription?.value || '');
    const metaCats = stripHtml(info.extmetadata?.Categories?.value || '');
    if (BLOCKED_META_RE.test(metaDesc) || BLOCKED_META_RE.test(metaCats)) continue;

    const imageUrl = info.thumburl || info.url;
    if (!imageUrl || !/^https:\/\//i.test(imageUrl)) continue;

    candidates.push({
      title,
      url: imageUrl,
      extmetadata: info.extmetadata,
      credit: buildCredit(info.extmetadata),
      width: info.width,
      height: info.height,
      score: scoreCandidate(info),
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

async function fetchImagesForRegion(region, globalUsedUrls) {
  const picked = [];
  const localUsedTitles = new Set();

  const tryAccept = (candidates, landmarkLabel, maxToTake) => {
    let taken = 0;
    for (const c of candidates) {
      if (picked.length >= TARGET_IMAGES_PER_REGION || taken >= maxToTake) break;
      if (globalUsedUrls.has(c.url) || localUsedTitles.has(c.title)) continue;
      globalUsedUrls.add(c.url);
      localUsedTitles.add(c.title);
      picked.push({
        url: c.url,
        caption: cleanCaptionFromMeta(c.extmetadata, landmarkLabel, region.name),
        credit: c.credit,
      });
      taken += 1;
    }
    return taken;
  };

  const landmarks = region.landmarks || [];

  // Pass 1: Landmark #0 (take up to 2 diverse angles; if landmark #1 later succeeds, we get multi-landmark variety with minimal API calls)
  if (landmarks[0]) {
    try {
      const c0 = await queryWikimediaCommons(landmarks[0].searchQuery);
      // Reserve 1 slot for landmark #1 if available; otherwise fill up to 3
      tryAccept(c0, landmarks[0].name, landmarks.length > 1 ? 2 : 3);
    } catch (err) {
      console.warn(`  [Warn] ${region.code} L0 "${landmarks[0].searchQuery}": ${err.message}`);
    }
  }

  // Pass 2: Landmark #1 (fills remaining 1–3 slots with a distinct landmark)
  if (picked.length < TARGET_IMAGES_PER_REGION && landmarks[1]) {
    try {
      const c1 = await queryWikimediaCommons(landmarks[1].searchQuery);
      tryAccept(c1, landmarks[1].name, TARGET_IMAGES_PER_REGION - picked.length);
    } catch (err) {
      console.warn(`  [Warn] ${region.code} L1 "${landmarks[1].searchQuery}": ${err.message}`);
    }
  }

  // Pass 3: Landmark #2 (only if still < 3 images)
  if (picked.length < TARGET_IMAGES_PER_REGION && landmarks[2]) {
    try {
      const c2 = await queryWikimediaCommons(landmarks[2].searchQuery);
      tryAccept(c2, landmarks[2].name, TARGET_IMAGES_PER_REGION - picked.length);
    } catch (err) {
      console.warn(`  [Warn] ${region.code} L2 "${landmarks[2].searchQuery}": ${err.message}`);
    }
  }

  // Pass 4: Province-level scenic fallback (only if still < 3 images)
  if (picked.length < TARGET_IMAGES_PER_REGION) {
    const cleanProvince = stripDiacritics(
      region.name.replace(/^TP\.\s*/i, '').replace(/^Thành phố\s+/i, '')
    );
    const fallbacks = [`${cleanProvince} Vietnam`, `${region.name} Việt Nam`];
    for (const fq of fallbacks) {
      if (picked.length >= TARGET_IMAGES_PER_REGION) break;
      try {
        const cf = await queryWikimediaCommons(fq);
        const label = landmarks[picked.length]?.name || `Cảnh sắc di sản ${region.name}`;
        tryAccept(cf, label, TARGET_IMAGES_PER_REGION - picked.length);
      } catch (err) {
        console.warn(`  [Warn] ${region.code} fallback "${fq}": ${err.message}`);
      }
    }
  }

  return picked;
}

async function saveOrderedResults(results) {
  const ordered = {};
  for (const reg of VIETNAM_64_REGIONS) {
    ordered[reg.code] = Array.isArray(results[reg.code]) ? results[reg.code] : [];
  }
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(ordered, null, 2)}\n`, 'utf8');
  return ordered;
}

async function main() {
  const forceAll = process.argv.includes('--force');
  const onlyArg = process.argv.find((arg) => arg.startsWith('--only='));
  const onlyCodes = onlyArg
    ? new Set(
        onlyArg
          .replace('--only=', '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    : null;

  let existing = {};
  try {
    const raw = await fs.readFile(OUTPUT_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') existing = parsed;
  } catch {
    existing = {};
  }

  const results = forceAll ? {} : { ...existing };
  const globalUsedUrls = new Set();

  for (const [code, imgs] of Object.entries(results)) {
    if (onlyCodes && onlyCodes.has(code)) continue;
    if (Array.isArray(imgs)) {
      imgs.forEach((img) => img?.url && globalUsedUrls.add(img.url));
    }
  }

  const targets = VIETNAM_64_REGIONS.filter((r) => {
    if (onlyCodes) return onlyCodes.has(r.code);
    if (forceAll) return true;
    return !Array.isArray(results[r.code]) || results[r.code].length < TARGET_IMAGES_PER_REGION;
  });

  console.log(
    `[Trạm Du Hành] Đang thu thập ảnh thật Wikimedia Commons cho ${targets.length}/64 vùng miền (delay khởi điểm ${currentDelayMs}ms)...`
  );

  for (const region of targets) {
    const images = await fetchImagesForRegion(region, globalUsedUrls);
    results[region.code] = images;
    await saveOrderedResults(results);
    console.log(`  ${region.code} ${region.name.padEnd(22, ' ')} -> ${images.length} ảnh`);
  }

  const ordered = await saveOrderedResults(results);

  const count3 = [];
  const count2 = [];
  const under2 = [];
  let totalImages = 0;

  for (const reg of VIETNAM_64_REGIONS) {
    const len = ordered[reg.code].length;
    totalImages += len;
    if (len >= 3) count3.push(reg.code);
    else if (len === 2) count2.push(reg.code);
    else under2.push(`${reg.code} ${reg.name} (${len} ảnh)`);
  }

  console.log('\n════════════════════════════════════════════════════════');
  console.log(`HOÀN TẤT GHI FILE: ${OUTPUT_PATH}`);
  console.log(`Tổng số vùng miền đạt 2–3 ảnh: ${count3.length + count2.length}/64`);
  console.log(`  - Đủ 3 ảnh: ${count3.length} vùng`);
  console.log(`  - Đủ 2 ảnh: ${count2.length} vùng`);
  console.log(`  - Tổng số ảnh thật đã xác minh: ${totalImages}`);
  if (under2.length > 0) {
    console.log(`Các vùng cần bổ sung từ khóa phụ (${under2.length}):`);
    under2.forEach((u) => console.log(`  • ${u}`));
  } else {
    console.log('100% (64/64) vùng miền đều đã có đủ 2–3 ảnh thật từ Wikimedia Commons!');
  }
  console.log('════════════════════════════════════════════════════════');
}

main().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
