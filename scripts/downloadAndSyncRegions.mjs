#!/usr/bin/env node
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { VIETNAM_64_REGIONS } from '../client/src/data/vietnam64Regions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REGIONS_DIR = path.resolve(__dirname, '../client/public/images/regions');
const IMAGES_JSON_PATH = path.resolve(__dirname, '../client/src/data/vietnam64Images.json');
const SERVER_ENV_PATH = path.resolve(__dirname, '../server/.env');
const SERVER_SEED_PATH = path.resolve(__dirname, '../server/seed.js');
const SERVER_MONGOOSE_PATH = path.resolve(__dirname, '../server/node_modules/mongoose/index.js');
const SERVER_DOTENV_PATH = path.resolve(__dirname, '../server/node_modules/dotenv/lib/main.js');

const USER_AGENT = 'TramDuHanhBot/1.0 (educational-heritage-project)';
const API_ENDPOINT = 'https://commons.wikimedia.org/w/api.php';
const TARGET_PER_REGION = 3;
const DOWNLOAD_DELAY_MS = 320;
const BLOCKED_NAME_RE =
  /(?:map|ban_do|bản_đồ|bando|logo|flag|coat|icon|diagram|locator|blank|seal|stamp|chart|emblem|insignia|banner|document|letter|ticket|coin|banknote|signature|administrative|huy_hieu|quoc_huy|crest|arms|schema|svg)/i;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function slugifyVietnamese(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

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

function isValidImageBuffer(buf) {
  if (!buf || buf.length < 5000) return false;
  // JPEG magic: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // WebP magic: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return true;
  }
  // PNG magic: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  return false;
}

async function fileIsValidLocalImage(filePath) {
  try {
    const stat = await fsp.stat(filePath);
    if (stat.size < 5000) return false;
    const fh = await fsp.open(filePath, 'r');
    const head = Buffer.alloc(16);
    await fh.read(head, 0, 16, 0);
    await fh.close();
    return isValidImageBuffer(Buffer.concat([head, Buffer.alloc(5000)]));
  } catch {
    return false;
  }
}

let lastDownloadAt = 0;

async function downloadImageFile(url, outputPath, attempt = 1) {
  const elapsed = Date.now() - lastDownloadAt;
  if (elapsed < DOWNLOAD_DELAY_MS) {
    await sleep(DOWNLOAD_DELAY_MS - elapsed);
  }
  lastDownloadAt = Date.now();

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'image/jpeg,image/webp,image/*;q=0.8',
    },
    signal: AbortSignal.timeout(25000),
  });

  if (res.status === 429 || res.status >= 500) {
    if (attempt <= 4) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000 + 400
          : attempt * 4000;
      console.warn(`    [Retry ${attempt}] HTTP ${res.status} -> waiting ${Math.round(waitMs / 1000)}s`);
      await sleep(waitMs);
      return downloadImageFile(url, outputPath, attempt + 1);
    }
    throw new Error(`HTTP ${res.status}`);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const arrayBuf = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuf);
  if (!isValidImageBuffer(buf)) {
    throw new Error(`Invalid image payload (${buf.length} bytes)`);
  }

  const tmpPath = `${outputPath}.tmp`;
  await fsp.writeFile(tmpPath, buf);
  await fsp.rename(tmpPath, outputPath);
  return buf.length;
}

async function fetchFallbackWikimediaImages(query, limit = 3) {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '12',
    gsrsearch: query,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1200',
    format: 'json',
  });

  const res = await fetch(`${API_ENDPOINT}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data?.query?.pages || {});

  const photos = [];
  for (const page of pages) {
    const title = page?.title || '';
    if (!title || BLOCKED_NAME_RE.test(title)) continue;
    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if ((info.mime !== 'image/jpeg' && info.mime !== 'image/webp') || info.width < 1000) continue;
    const ratio = info.width / (info.height || 1);
    if (ratio < 0.65 || ratio > 2.0) continue;
    const meta = info.extmetadata || {};
    const artist = stripHtml(meta.Artist?.value || '');
    const credit = artist ? `${artist.slice(0, 56)} · Wikimedia Commons` : 'Wikimedia Commons';
    photos.push({
      url: info.thumburl || info.url,
      caption: stripHtml(meta.ImageDescription?.value || '').slice(0, 110) || query,
      credit,
    });
    if (photos.length >= limit) break;
  }
  return photos;
}

async function saveImagesJson(map) {
  const ordered = {};
  for (const reg of VIETNAM_64_REGIONS) {
    ordered[reg.code] = Array.isArray(map[reg.code]) ? map[reg.code] : [];
  }
  await fsp.writeFile(IMAGES_JSON_PATH, `${JSON.stringify(ordered, null, 2)}\n`, 'utf8');
}

async function syncToMongoAtlas() {
  const dotenvMod = await import(pathToFileURL(SERVER_DOTENV_PATH).href);
  const dotenv = dotenvMod.default || dotenvMod;
  dotenv.config({ path: SERVER_ENV_PATH });

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('[Sync] Thiếu MONGODB_URI trong server/.env — bỏ qua đồng bộ MongoDB Atlas.');
    return null;
  }

  const mongooseMod = await import(pathToFileURL(SERVER_MONGOOSE_PATH).href);
  const mongoose = mongooseMod.default || mongooseMod;

  // Dynamic import AFTER vietnam64Images.json is written so SEED_DESTINATIONS picks up 100% local /images/regions/* paths!
  const seedMod = await import(`${pathToFileURL(SERVER_SEED_PATH).href}?v=${Date.now()}`);
  const { syncDestinationsBulkWrite } = seedMod;

  let connected = false;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
      connected = true;
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`  [Atlas Retry ${attempt}/3] ${err.message}`);
      await sleep(attempt * 2000);
    }
  }

  if (!connected) {
    throw lastErr || new Error('Không thể kết nối MongoDB Atlas.');
  }

  try {
    const dbName = mongoose.connection.name;
    console.log(`[Atlas] Đã kết nối MongoDB Atlas (database: ${dbName}).`);
    const summary = await syncDestinationsBulkWrite();
    const Destination = mongoose.models.Destination;
    const featuredCount = await Destination.countDocuments({ isFeatured: true });
    const regionalCount = await Destination.countDocuments({ isFeatured: false });
    const localRegionsCount = await Destination.countDocuments({
      heroImage: { $regex: '^/images/' },
    });

    console.log('════════════════════════════════════════════════════════');
    console.log(`[Atlas] Đồng bộ bulkWrite upsert thành công (${summary.totalSeeded} hồ sơ):`);
    console.log(`  - Cập nhật (matched / modified): ${summary.matchedCount} / ${summary.modifiedCount}`);
    console.log(`  - Tạo mới (upserted):            ${summary.upsertedCount}`);
    console.log(`  - Tổng documents trong ${dbName}.destinations: ${summary.totalInDb}`);
    console.log(`    • Hồ sơ chuyên sâu (isFeatured: true):  ${featuredCount}`);
    console.log(`    • Vùng miền di sản (isFeatured: false): ${regionalCount}`);
    console.log(`    • Hồ sơ dùng ảnh cục bộ /images/*:      ${localRegionsCount}/${summary.totalInDb}`);
    console.log('════════════════════════════════════════════════════════');
    return summary;
  } finally {
    await mongoose.disconnect();
  }
}

async function run() {
  const forceDownload = process.argv.includes('--force');
  const skipMongo = process.argv.includes('--skip-mongo');

  console.log('=== BẮT ĐẦU TẢI 192 ẢNH CỤC BỘ & ĐỒNG BỘ 64 VÙNG MIỀN (TRẠM DU HÀNH) ===');

  if (!fs.existsSync(REGIONS_DIR)) {
    fs.mkdirSync(REGIONS_DIR, { recursive: true });
  }

  let existingMap = {};
  try {
    existingMap = JSON.parse(await fsp.readFile(IMAGES_JSON_PATH, 'utf8'));
  } catch {
    existingMap = {};
  }

  const updatedMap = { ...existingMap };
  let totalLocalFiles = 0;
  let totalBytes = 0;
  let downloadedNow = 0;
  let cachedSkipped = 0;
  let regionsComplete = 0;
  const incompleteRegions = [];

  for (let i = 0; i < VIETNAM_64_REGIONS.length; i++) {
    const region = VIETNAM_64_REGIONS[i];
    const slug = slugifyVietnamese(region.name);
    let candidates = Array.isArray(existingMap[region.code]) ? [...existingMap[region.code]] : [];

    // Fallback to Wikimedia Commons search API only if a region lacks 3 verified source URLs
    if (candidates.length < TARGET_PER_REGION) {
      const q = region.landmarks?.[0]?.searchQuery || `${region.name} Vietnam`;
      const extra = await fetchFallbackWikimediaImages(q, TARGET_PER_REGION - candidates.length);
      candidates = [...candidates, ...extra];
    }

    const localEntries = [];

    for (let idx = 0; idx < Math.min(TARGET_PER_REGION, candidates.length); idx++) {
      const item = candidates[idx];
      const remoteUrl = /^https?:\/\//i.test(item.sourceUrl || '')
        ? item.sourceUrl
        : /^https?:\/\//i.test(item.url || '')
          ? item.url
          : null;

      const fileName = `${slug}-${idx + 1}.jpg`;
      const localAbsPath = path.join(REGIONS_DIR, fileName);
      const publicUrl = `/images/regions/${fileName}`;

      const alreadyValid = !forceDownload && (await fileIsValidLocalImage(localAbsPath));
      if (alreadyValid) {
        const stat = await fsp.stat(localAbsPath);
        totalBytes += stat.size;
        cachedSkipped += 1;
        totalLocalFiles += 1;
        localEntries.push({
          url: publicUrl,
          caption: item.caption || `${region.landmarks?.[idx]?.name || region.name} — ${region.name}`,
          credit: item.credit || 'Wikimedia Commons',
          ...(remoteUrl ? { sourceUrl: remoteUrl } : {}),
        });
        continue;
      }

      if (!remoteUrl) continue;

      let downloadedSize = 0;
      try {
        downloadedSize = await downloadImageFile(remoteUrl, localAbsPath);
      } catch (err) {
        // Fallback retry using 1280px bucket if 1920px timed out or failed
        const fallback1280 = remoteUrl.replace(/\/1920px-/, '/1280px-');
        if (fallback1280 !== remoteUrl) {
          try {
            downloadedSize = await downloadImageFile(fallback1280, localAbsPath);
          } catch (err2) {
            console.warn(`  [Warn] ${region.code} #${idx + 1} (${slug}): ${err2.message}`);
          }
        } else {
          console.warn(`  [Warn] ${region.code} #${idx + 1} (${slug}): ${err.message}`);
        }
      }

      if (downloadedSize > 0) {
        totalBytes += downloadedSize;
        downloadedNow += 1;
        totalLocalFiles += 1;
        localEntries.push({
          url: publicUrl,
          caption: item.caption || `${region.landmarks?.[idx]?.name || region.name} — ${region.name}`,
          credit: item.credit || 'Wikimedia Commons',
          sourceUrl: remoteUrl,
        });
      }
    }

    // If any region got < 3 images due to a dead URL, query Wikimedia live once for a fresh backup
    if (localEntries.length < TARGET_PER_REGION) {
      const backupQuery = region.landmarks?.[localEntries.length]?.searchQuery || `${region.name} Vietnam`;
      const fresh = await fetchFallbackWikimediaImages(backupQuery, TARGET_PER_REGION);
      for (const fItem of fresh) {
        if (localEntries.length >= TARGET_PER_REGION) break;
        const slotIdx = localEntries.length;
        const fileName = `${slug}-${slotIdx + 1}.jpg`;
        const localAbsPath = path.join(REGIONS_DIR, fileName);
        const publicUrl = `/images/regions/${fileName}`;
        try {
          const size = await downloadImageFile(fItem.url, localAbsPath);
          totalBytes += size;
          downloadedNow += 1;
          totalLocalFiles += 1;
          localEntries.push({
            url: publicUrl,
            caption: `${region.landmarks?.[slotIdx]?.name || region.name} — ${region.name}`,
            credit: fItem.credit,
            sourceUrl: fItem.url,
          });
        } catch {
          // try next candidate
        }
      }
    }

    updatedMap[region.code] = localEntries;
    await saveImagesJson(updatedMap);

    if (localEntries.length >= 2) {
      regionsComplete += 1;
    } else {
      incompleteRegions.push(`${region.code} ${region.name} (${localEntries.length} ảnh)`);
    }

    console.log(
      `  [${String(i + 1).padStart(2, '0')}/64] ${region.code} ${region.name.padEnd(22, ' ')} -> ${localEntries.length} ảnh cục bộ (/images/regions/${slug}-*.jpg)`
    );
  }

  console.log('\n────────────────────────────────────────────────────────');
  console.log(`ẢNH CỤC BỘ HOÀN TẤT: ${totalLocalFiles} tệp (${(totalBytes / (1024 * 1024)).toFixed(1)} MB)`);
  console.log(`  - Vùng miền đạt 2–3 ảnh cục bộ: ${regionsComplete}/64`);
  console.log(`  - Tải mới: ${downloadedNow} | Đã có sẵn hợp lệ: ${cachedSkipped}`);
  if (incompleteRegions.length > 0) {
    console.log(`  - Vùng chưa đủ 2 ảnh: ${incompleteRegions.join(', ')}`);
  }
  console.log('────────────────────────────────────────────────────────');

  if (!skipMongo) {
    await syncToMongoAtlas();
  }
}

run().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
