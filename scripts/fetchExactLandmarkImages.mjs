#!/usr/bin/env node
/**
 * TRẠM DU HÀNH — Exact Landmark Image Fetcher (100% Entity-Matched via vi.wikipedia.org)
 *
 * Rules:
 * 1. Skip the 6 featured original dossiers (isFeatured: true) — preserve their 18 curated images
 *    and mark them imageStatus: 'verified'.
 * 2. Skip already 'verified' destinations unless --force is provided (protects manual Admin uploads).
 * 3. For every other destination, query Vietnamese Wikipedia API strictly by exact title (redirects=1):
 *    https://vi.wikipedia.org/w/api.php?action=query&titles=<Tên địa danh>&prop=pageimages|images&pithumbsize=1200&redirects=1&format=json
 *    (plus revisions/pageprops to read ONLY images embedded in that article's own wikitext,
 *    blocking navbox/portal template leaks and disambiguation pages).
 * 4. Strict validation: width >= 900, MIME image/jpeg or image/webp, no maps/logos/flags/diagrams/coats/seals.
 * 5. ZERO fallback to province-level images, ZERO default-landscape.jpg, ZERO invented URLs.
 *    If no exact article or no qualifying image exists -> imageStatus: 'missing', heroImage: '', gallery: [].
 * 6. Save up to 3 qualifying images locally to client/public/images/regions/{slug}-{1..3}.{jpg|webp},
 *    update MongoDB with imageStatus: 'pending_review' and imageSourceNote: 'Wikipedia (vi): <Article Title>'.
 */
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REGIONS_DIR = path.resolve(__dirname, '../client/public/images/regions');
const SERVER_ENV_PATH = path.resolve(__dirname, '../server/.env');
const SERVER_MONGOOSE_PATH = path.resolve(__dirname, '../server/node_modules/mongoose/index.js');
const SERVER_DOTENV_PATH = path.resolve(__dirname, '../server/node_modules/dotenv/lib/main.js');
const SERVER_MODEL_PATH = path.resolve(__dirname, '../server/models/Destination.js');
const SERVER_PROVINCE_SYNC_PATH = path.resolve(__dirname, '../server/utils/provinceCoverSync.js');

const VI_WIKI_API = 'https://vi.wikipedia.org/w/api.php';
const USER_AGENT = 'TramDuHanhExactImageBot/2.0 (https://tramduhanh.local; heritage-verification)';
const MIN_WIDTH = 900;
const MAX_IMAGES_PER_DESTINATION = 3;
const API_DELAY_MS = 260;
const DOWNLOAD_DELAY_MS = 320;

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/webp']);
const ALLOWED_EXT_RE = /\.(?:jpe?g|webp)$/i;

// Strict blocklist against maps, logos, flags, emblems, diagrams, icons, coats of arms, seals
const BLOCKED_NAME_RE =
  /(?:^|[\s_\-./(])(?:map|maps|ban_do|bando|bản_đồ|location|locator|relief|administrative|topographic|atlas|logo|flag|quoc_ky|co_to_quoc|coat|crest|arms|emblem|insignia|huy_hieu|quoc_huy|icon|diagram|so_do|sơ_đồ|schema|chart|graph|blank|seal|stamp|con_dau|signature|chu_ky|banner|ticket|coin|banknote|commons-logo|wikimedia|wikipedia|stub|edit-clear|question_book|red_pog|ambox|padlock|nuvola|crystal_clear|disambig|portrait|chan_dung|poster|book_cover|bia_sach|svg)(?:$|[\s_\-.)0-9])/i;

const BLOCKED_META_RE =
  /(?:locator map|administrative map|relief map|location map|topographic map|maps of|coat of arms|coats of arms|flag of|flags of|logo of|logos of|diagrams|postage stamps|banknotes|svg map)/i;

const GENERIC_NON_LANDMARK_TITLES = new Set([
  'hai dang',
  'rung nguyen sinh',
  'rung ngap man',
  'bo bien',
  'cho noi',
  'chua',
  'den',
  'thac',
  'nui',
  'song',
  'ho',
  'dao',
  'vinh',
  'deo',
  'lang co',
  'nha tho',
  'nha co',
  'di tich',
  'khu di tich',
  'hang dong',
  'vuon quoc gia',
  'bien dao',
]);

const PERSON_INFOBOX_RE =
  /\{\{\s*(?:Thông tin nhân vật|Thông tin quân chủ|Thông tin hoàng gia|Thông tin lãnh đạo|Infobox person|Infobox royalty|Infobox monarch|Infobox officeholder)/i;

const LANDMARK_PREFIX_RE =
  /^(?:chùa|đền|tháp|hồ|sông|vịnh|đảo|quần đảo|đèo|thác|động|hang|núi|đồi|vườn quốc gia|khu bảo tồn|khu di tích|cù lao|nhà thờ|cầu|thành|làng|chợ|bãi|bán đảo|cồn|đầm|phá|văn miếu|hải đăng|nhà cổ|mũi|suối|địa đạo|bản|thung lũng|cao nguyên|rừng tràm|rừng dừa|nhà giàn|cột cờ|nhà hát|dinh|bưu điện|tòa thánh|miếu|thiền viện|vương cung)\s+\S/i;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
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

function normalizeFileKey(name) {
  return String(name || '')
    .replace(/^(?:Tập tin|File|Image|Hình)\s*:\s*/i, '')
    .replace(/_/g, ' ')
    .trim()
    .toLowerCase();
}

function isFilenameBlocked(filename) {
  if (!filename) return true;
  if (!ALLOWED_EXT_RE.test(filename)) return true;
  const plain = normalizeText(filename.replace(/_/g, ' '));
  return BLOCKED_NAME_RE.test(filename) || BLOCKED_NAME_RE.test(plain);
}

function detectImageExtFromBuffer(buf) {
  if (!buf || buf.length < 8000) return null;
  // JPEG magic: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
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
    return 'webp';
  }
  return null;
}

let lastApiAt = 0;
async function fetchJsonWithRetry(url, attempt = 1) {
  const elapsed = Date.now() - lastApiAt;
  if (elapsed < API_DELAY_MS) {
    await sleep(API_DELAY_MS - elapsed);
  }
  lastApiAt = Date.now();

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(20000),
  });

  if (res.status === 429 || res.status >= 500) {
    if (attempt <= 4) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 + 500 : attempt * 4000;
      console.warn(`    [API Retry ${attempt}] HTTP ${res.status} -> chờ ${Math.round(waitMs / 1000)}s`);
      await sleep(waitMs);
      return fetchJsonWithRetry(url, attempt + 1);
    }
    throw new Error(`HTTP ${res.status}`);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

let lastDownloadAt = 0;
async function downloadVerifiedImage(url, baseOutputPathNoExt, attempt = 1) {
  const elapsed = Date.now() - lastDownloadAt;
  if (elapsed < DOWNLOAD_DELAY_MS) {
    await sleep(DOWNLOAD_DELAY_MS - elapsed);
  }
  lastDownloadAt = Date.now();

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'image/jpeg,image/webp,*/*;q=0.5',
    },
    signal: AbortSignal.timeout(25000),
  });

  if (res.status === 429 || res.status >= 500) {
    if (attempt <= 4) {
      const retryAfter = Number(res.headers.get('retry-after'));
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 + 500 : attempt * 4500;
      console.warn(`    [DL Retry ${attempt}] HTTP ${res.status} -> chờ ${Math.round(waitMs / 1000)}s`);
      await sleep(waitMs);
      return downloadVerifiedImage(url, baseOutputPathNoExt, attempt + 1);
    }
    throw new Error(`Download HTTP ${res.status}`);
  }

  if (!res.ok) {
    throw new Error(`Download HTTP ${res.status}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const ext = detectImageExtFromBuffer(buf);
  if (!ext) {
    throw new Error(`Payload không phải JPEG/WebP hợp lệ (${buf.length} bytes)`);
  }

  const finalPath = `${baseOutputPathNoExt}.${ext}`;
  const tmpPath = `${finalPath}.tmp`;
  await fsp.writeFile(tmpPath, buf);
  await fsp.rename(tmpPath, finalPath);

  return { ext, size: buf.length, finalPath };
}

/**
 * Extracts filenames directly referenced inside an article's own wikitext
 * (infobox, inline [[Tập tin:...]]/[[File:...]], and <gallery> blocks),
 * completely excluding footer navbox / portal template images.
 */
function extractOwnWikitextFilenames(wikitext) {
  const ordered = [];
  const seen = new Set();

  const pushIfValid = (raw) => {
    const cleaned = String(raw || '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^(?:Tập tin|File|Image|Hình)\s*:\s*/i, '')
      .replace(/[\r\n].*$/, '')
      .trim();
    if (!cleaned || !ALLOWED_EXT_RE.test(cleaned)) return;
    if (cleaned.includes('{{') || cleaned.includes('}}') || cleaned.includes('<')) return;
    const key = normalizeFileKey(cleaned);
    if (!key || seen.has(key)) return;
    seen.add(key);
    ordered.push(cleaned);
  };

  // 1. Infobox / template image fields (image = Foo.jpg, hình = Bar.jpg, ...)
  for (const m of wikitext.matchAll(
    /\|\s*(?:image|image_skyline|image_name|image_photo|photo|picture|hình|hình_ảnh|hình ảnh|ảnh|anh)\d*\s*=\s*([^\n|<{}]+)/gi
  )) {
    pushIfValid(m[1]);
  }

  // 2. Inline [[Tập tin:...]] / [[File:...]] / [[Image:...]] / [[Hình:...]]
  for (const m of wikitext.matchAll(/\[\[\s*(?:Tập tin|File|Image|Hình)\s*:\s*([^|\]]+)/gi)) {
    pushIfValid(m[1]);
  }

  // 3. <gallery>...</gallery> blocks
  for (const gm of wikitext.matchAll(/<gallery[^>]*>([\s\S]*?)<\/gallery>/gi)) {
    for (const line of gm[1].split('\n')) {
      const fname = line.split('|')[0].trim();
      if (fname) pushIfValid(fname);
    }
  }

  return ordered;
}

function isProvinceTitle(candidateTitle, provinceName) {
  if (!provinceName) return false;
  const cand = normalizeText(candidateTitle).replace(/^(?:tinh|thanh pho|tp\.?)\s+/, '');
  const prov = normalizeText(provinceName).replace(/^(?:tinh|thanh pho|tp\.?)\s+/, '');
  return Boolean(cand && prov && cand === prov);
}

/**
 * Builds strict entity-title lookup candidates ONLY from destination.name
 * (never province fallback, never free-text search).
 */
function buildStrictTitleCandidates(dest) {
  const fullName = String(dest.name || '').trim();
  const candidates = [];
  if (fullName) candidates.push(fullName);

  // If destination name explicitly joins two landmarks (e.g. "Đèo Mã Pí Lèng & sông Nho Quế"),
  // allow exact title lookup of a specific named landmark segment — never generic nouns or province names.
  if (/\s+(?:&|–|—|-)\s+/.test(fullName)) {
    const parts = fullName
      .split(/\s+(?:&|–|—|-)\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 4);
    parts.forEach((part, idx) => {
      const norm = normalizeText(part);
      if (GENERIC_NON_LANDMARK_TITLES.has(norm)) return;
      if (idx > 0 && !LANDMARK_PREFIX_RE.test(part)) return;
      if (!candidates.includes(part) && !isProvinceTitle(part, dest.provinceName)) {
        candidates.push(part);
      }
    });
  }

  return candidates;
}

/**
 * Step A: Exact Vietnamese Wikipedia API lookup for the landmark entity.
 */
async function queryExactViWikiArticle(dest) {
  const titleCandidates = buildStrictTitleCandidates(dest);
  const selfIsProvinceRecord = !dest.provinceSlug || isProvinceTitle(dest.name, dest.provinceName);

  for (const candidateTitle of titleCandidates) {
    const params = new URLSearchParams({
      action: 'query',
      titles: candidateTitle,
      prop: 'pageimages|images|revisions|pageprops',
      piprop: 'thumbnail|original|name',
      pithumbsize: '1200',
      imlimit: '40',
      rvprop: 'content',
      rvslots: 'main',
      redirects: '1',
      format: 'json',
    });

    const data = await fetchJsonWithRetry(`${VI_WIKI_API}?${params.toString()}`);
    const pages = Object.values(data?.query?.pages || {});
    const page = pages[0];

    if (!page || 'missing' in page || !page.pageid || page.pageid < 0) {
      continue;
    }

    // Reject disambiguation pages
    if (page.pageprops && 'disambiguation' in page.pageprops) {
      continue;
    }

    // Reject generic non-landmark concept titles
    if (GENERIC_NON_LANDMARK_TITLES.has(normalizeText(page.title))) {
      continue;
    }

    // Reject redirects that collapse a specific child landmark into its parent province article
    if (!selfIsProvinceRecord && dest.provinceName && isProvinceTitle(page.title, dest.provinceName)) {
      continue;
    }

    const wikitext = page.revisions?.[0]?.slots?.main?.['*'] || '';

    // Reject biographies / person articles (e.g. "Gia Long" emperor instead of waterfall)
    if (PERSON_INFOBOX_RE.test(wikitext)) {
      continue;
    }
    const ownWikitextFiles = extractOwnWikitextFilenames(wikitext);

    // Map normalized file keys from prop=images so we pass canonical Wikipedia file titles to imageinfo
    const apiImagesByKey = new Map();
    for (const img of page.images || []) {
      if (img?.title) {
        apiImagesByKey.set(normalizeFileKey(img.title), img.title);
      }
    }

    const candidateFileTitles = [];
    const seenKeys = new Set();

    const addFileCandidate = (rawName, isLead = false) => {
      if (!rawName) return;
      const key = normalizeFileKey(rawName);
      if (!key || seenKeys.has(key)) return;
      const canonical = apiImagesByKey.get(key) || `File:${rawName.replace(/^(?:Tập tin|File|Image|Hình)\s*:\s*/i, '')}`;
      if (isFilenameBlocked(canonical)) return;
      seenKeys.add(key);
      candidateFileTitles.push({ title: canonical, isLead });
    };

    // Priority 1: Article's lead pageimage (if it passes strict filename/extension checks)
    if (page.pageimage) {
      addFileCandidate(page.pageimage, true);
    }

    // Priority 2: Images explicitly embedded in the article's own wikitext (excluding navbox leaks)
    for (const fname of ownWikitextFiles) {
      addFileCandidate(fname, false);
    }

    return {
      found: true,
      resolvedTitle: page.title,
      candidateFileTitles: candidateFileTitles.slice(0, 15),
    };
  }

  return {
    found: false,
    resolvedTitle: '',
    candidateFileTitles: [],
  };
}

/**
 * Step B: Validate candidate article files via imageinfo (width >= 900, JPEG/WebP, non-map/logo/flag/diagram).
 */
async function validateArticleImages(candidateFileTitles) {
  if (!candidateFileTitles.length) return [];

  const leadKeys = new Set(
    candidateFileTitles.filter((c) => c.isLead).map((c) => normalizeFileKey(c.title))
  );
  const titlesParam = candidateFileTitles.map((c) => c.title).join('|');

  const params = new URLSearchParams({
    action: 'query',
    titles: titlesParam,
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1200',
    format: 'json',
  });

  const data = await fetchJsonWithRetry(`${VI_WIKI_API}?${params.toString()}`);
  const pages = Object.values(data?.query?.pages || {});

  const qualified = [];
  const seenUrls = new Set();

  for (const page of pages) {
    const title = page?.title || '';
    if (!title || isFilenameBlocked(title)) continue;

    const info = page?.imageinfo?.[0];
    if (!info) continue;
    if (!ALLOWED_MIMES.has(info.mime)) continue;
    if (typeof info.width !== 'number' || typeof info.height !== 'number') continue;
    if (info.width < MIN_WIDTH || info.height <= 0) continue;

    const ratio = info.width / info.height;
    if (ratio < 0.55 || ratio > 2.5) continue;

    const meta = info.extmetadata || {};
    const metaDesc = stripHtml(meta.ImageDescription?.value || '');
    const metaCats = stripHtml(meta.Categories?.value || '');
    const metaObj = stripHtml(meta.ObjectName?.value || '');
    if (
      BLOCKED_META_RE.test(metaDesc) ||
      BLOCKED_META_RE.test(metaCats) ||
      BLOCKED_META_RE.test(metaObj)
    ) {
      continue;
    }

    const downloadUrl = info.width > 1200 && info.thumburl ? info.thumburl : info.url;
    if (!downloadUrl || !/^https:\/\//i.test(downloadUrl) || seenUrls.has(downloadUrl)) continue;
    seenUrls.add(downloadUrl);

    const isLead = leadKeys.has(normalizeFileKey(title));
    const ratioPenalty = Math.abs(ratio - 1.5) * 90;
    const resBonus = Math.min(info.width, 3200) / 50;
    const score = (isLead ? 500 : 0) + resBonus - ratioPenalty;

    const artist = stripHtml(meta.Artist?.value || '')
      .replace(/^(?:Author|Photographer|By)\s*:\s*/i, '')
      .slice(0, 56);
    const license = stripHtml(meta.LicenseShortName?.value || '').slice(0, 28);
    const creditParts = [];
    if (artist) creditParts.push(artist);
    if (license) creditParts.push(license);
    creditParts.push('Wikipedia / Wikimedia Commons');

    qualified.push({
      title,
      downloadUrl,
      width: info.width,
      height: info.height,
      mime: info.mime,
      credit: creditParts.join(' · '),
      description: metaDesc,
      score,
    });
  }

  qualified.sort((a, b) => b.score - a.score);
  return qualified.slice(0, MAX_IMAGES_PER_DESTINATION);
}

async function run() {
  const args = process.argv.slice(2);
  const forceAll = args.includes('--force');
  const onlyMissing = args.includes('--only-missing');
  const syncProvincesOnly = args.includes('--sync-provinces');
  const dryRun = args.includes('--dry-run');
  const limitArg = args.find((a) => a.startsWith('--limit='));
  const slugArg = args.find((a) => a.startsWith('--slug='));
  const limitCount = limitArg ? Number(limitArg.replace('--limit=', '')) : 0;
  const slugFilter = slugArg
    ? new Set(
        slugArg
          .replace('--slug=', '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      )
    : null;

  console.log('=== TRẠM DU HÀNH: KIỂM SOÁT ẢNH CHÍNH XÁC WIKIPEDIA & ĐỒNG BỘ 64 TỈNH/THÀNH ===');

  const dotenvMod = await import(pathToFileURL(SERVER_DOTENV_PATH).href);
  const dotenv = dotenvMod.default || dotenvMod;
  dotenv.config({ path: SERVER_ENV_PATH });

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('[Lỗi] Thiếu MONGODB_URI trong server/.env');
    process.exit(1);
  }

  const mongooseMod = await import(pathToFileURL(SERVER_MONGOOSE_PATH).href);
  const mongoose = mongooseMod.default || mongooseMod;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });

  const [modelMod, provSyncMod] = await Promise.all([
    import(pathToFileURL(SERVER_MODEL_PATH).href),
    import(pathToFileURL(SERVER_PROVINCE_SYNC_PATH).href),
  ]);
  const Destination = modelMod.default;
  const { ensureFeaturedDestinationsVerified, syncAllProvinceCovers } = provSyncMod;

  if (!fs.existsSync(REGIONS_DIR)) {
    fs.mkdirSync(REGIONS_DIR, { recursive: true });
  }

  try {
    // 1. Guarantee the 6 original featured dossiers keep imageStatus: 'verified', provinceSlug, and untouched 18 images
    const featuredMatched = await ensureFeaturedDestinationsVerified();
    console.log(
      `[Bước 0] Đã khóa trạng thái verified & liên kết tỉnh cho ${featuredMatched} hồ sơ gốc (isFeatured: true).`
    );

    // 1B. Purge any stale references pointing to deleted files inside /images/regions/*
    const existingRegionFiles = new Set(await fsp.readdir(REGIONS_DIR));
    const regionRefDocs = await Destination.find(
      {
        isFeatured: { $ne: true },
        heroImage: { $regex: '^/images/regions/' },
      },
      { _id: 1, slug: 1, heroImage: 1, provinceSlug: 1 }
    ).lean();

    let deadRefsCleared = 0;
    for (const d of regionRefDocs) {
      const fname = String(d.heroImage || '').slice('/images/regions/'.length);
      if (!fname || !existingRegionFiles.has(fname)) {
        if (!dryRun) {
          await Destination.updateOne(
            { _id: d._id },
            {
              $set: {
                heroImage: '',
                dayImage: '',
                nightImage: '',
                gallery: [],
                imageStatus: 'missing',
                imageSourceNote: 'Đã gỡ ảnh cấp tỉnh cũ — chờ tư liệu thực tế địa danh',
              },
            }
          );
        }
        deadRefsCleared += 1;
      }
    }
    if (deadRefsCleared > 0) {
      console.log(`[Bước 0B] Đã dọn ${deadRefsCleared} bản ghi trỏ vào ảnh cấp tỉnh cũ đã xóa -> imageStatus: 'missing'.`);
    }

    if (syncProvincesOnly) {
      const provSummary = await syncAllProvinceCovers();
      const [verifiedTotal, pendingTotal, missingTotal, totalAll] = await Promise.all([
        Destination.countDocuments({ imageStatus: 'verified' }),
        Destination.countDocuments({ imageStatus: 'pending_review' }),
        Destination.countDocuments({ imageStatus: 'missing' }),
        Destination.countDocuments({}),
      ]);

      console.log('\n══════════════════════════════════════════════════════════════');
      console.log('HOÀN TẤT ĐỒNG BỘ PROVINCE.COVERIMAGE (KHÓA CỨNG VERIFIED-ONLY)');
      console.log(`  - Tổng số tỉnh/thành trong MongoDB: ${provSummary.totalProvinces}`);
      console.log(`    • Tỉnh có coverImage chuẩn (verified): ${provSummary.verifiedCount}/${provSummary.totalProvinces}`);
      provSummary.verifiedProvinces.forEach((p) =>
        console.log(`      ✓ ${p.code} ${p.name} (${p.slug}) -> ${p.coverImage}`)
      );
      console.log(`    • Tỉnh chưa có điểm verified (coverImage: ''): ${provSummary.missingCount}/${provSummary.totalProvinces}`);
      console.log('  - Thống kê trạng thái ảnh collection destinations:');
      console.log(`    • Đã chuẩn xác (verified):       ${verifiedTotal}/${totalAll}`);
      console.log(`    • Chờ duyệt (pending_review):    ${pendingTotal}/${totalAll}`);
      console.log(`    • Thiếu ảnh (missing):           ${missingTotal}/${totalAll}`);
      console.log('══════════════════════════════════════════════════════════════');
      return;
    }

    // 2. Query non-featured child destinations (require provinceSlug so province-level legacy docs never re-create {provinceSlug}-*.jpg)
    const query = {
      isFeatured: { $ne: true },
      provinceSlug: { $exists: true, $ne: '' },
    };
    if (slugFilter && slugFilter.size > 0) {
      query.slug = { $in: [...slugFilter] };
    } else if (onlyMissing) {
      query.$or = [{ imageStatus: 'missing' }, { imageStatus: { $exists: false } }, { heroImage: '' }];
    } else if (!forceAll) {
      query.imageStatus = { $ne: 'verified' };
    }

    let targets = await Destination.find(query)
      .sort({ provinceCode: 1, createdAt: 1 })
      .lean();

    if (limitCount > 0) {
      targets = targets.slice(0, limitCount);
    }

    console.log(
      `[Bước 1] Sẽ kiểm tra chính xác theo bài Wikipedia (vi) cho ${targets.length} địa danh${dryRun ? ' (DRY RUN)' : ''}...`
    );

    let pendingReviewCount = 0;
    let missingCount = 0;
    let downloadedFiles = 0;

    for (let i = 0; i < targets.length; i++) {
      const dest = targets[i];
      const tag = `[${String(i + 1).padStart(3, '0')}/${String(targets.length).padStart(3, '0')}]`;

      try {
        const article = await queryExactViWikiArticle(dest);

        if (!article.found || article.candidateFileTitles.length === 0) {
          missingCount += 1;
          const note = article.found
            ? `Wikipedia (vi): ${article.resolvedTitle} (bài viết không có ảnh .jpg/.webp đạt chuẩn)`
            : `Không tìm thấy bài Wikipedia khớp chính xác: ${dest.name}`;

          if (!dryRun) {
            await Destination.updateOne(
              { _id: dest._id },
              {
                $set: {
                  heroImage: '',
                  dayImage: '',
                  nightImage: '',
                  gallery: [],
                  imageStatus: 'missing',
                  imageSourceNote: note,
                },
              }
            );
          }

          console.log(`  ${tag} MISSING        | ${dest.name} (${dest.provinceName || dest.slug}) -> ${note}`);
          continue;
        }

        const qualified = await validateArticleImages(article.candidateFileTitles);
        if (qualified.length === 0) {
          missingCount += 1;
          const note = `Wikipedia (vi): ${article.resolvedTitle} (chưa có ảnh đạt chuẩn ≥${MIN_WIDTH}px)`;
          if (!dryRun) {
            await Destination.updateOne(
              { _id: dest._id },
              {
                $set: {
                  heroImage: '',
                  dayImage: '',
                  nightImage: '',
                  gallery: [],
                  imageStatus: 'missing',
                  imageSourceNote: note,
                },
              }
            );
          }
          console.log(`  ${tag} MISSING        | ${dest.name} -> ${note}`);
          continue;
        }

        const savedGallery = [];
        const safeSlug = String(dest.slug || 'dia-danh')
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/(^-|-$)+/g, '');

        for (const item of qualified) {
          if (savedGallery.length >= MAX_IMAGES_PER_DESTINATION) break;
          const slotNum = savedGallery.length + 1;
          const baseOut = path.join(REGIONS_DIR, `${safeSlug}-${slotNum}`);

          if (dryRun) {
            const ext = item.mime === 'image/webp' ? 'webp' : 'jpg';
            savedGallery.push({
              url: `/images/regions/${safeSlug}-${slotNum}.${ext}`,
              caption: `${dest.name}${dest.provinceName ? ` — ${dest.provinceName}` : ''}`,
              cameraSpec: `Wikipedia (vi): ${article.resolvedTitle} (${item.width}×${item.height})`,
              credit: item.credit,
            });
            continue;
          }

          try {
            const { ext } = await downloadVerifiedImage(item.downloadUrl, baseOut);
            downloadedFiles += 1;
            const publicUrl = `/images/regions/${safeSlug}-${slotNum}.${ext}`;
            savedGallery.push({
              url: publicUrl,
              caption:
                slotNum === 1
                  ? `${dest.name}${dest.provinceName ? ` — ${dest.provinceName}` : ''}`
                  : item.description && item.description.length >= 8 && item.description.length <= 120
                    ? item.description
                    : `${dest.name}${dest.provinceName ? ` — ${dest.provinceName}` : ''} (${slotNum})`,
              cameraSpec: `Wikipedia (vi): ${article.resolvedTitle} (${item.width}×${item.height})`,
              credit: item.credit,
            });
          } catch (dlErr) {
            console.warn(`    [Bỏ qua ảnh lỗi] ${dest.slug} (${item.title}): ${dlErr.message}`);
          }
        }

        if (savedGallery.length === 0) {
          missingCount += 1;
          const note = `Wikipedia (vi): ${article.resolvedTitle} (tải ảnh thất bại — chờ bổ sung)`;
          if (!dryRun) {
            await Destination.updateOne(
              { _id: dest._id },
              {
                $set: {
                  heroImage: '',
                  dayImage: '',
                  nightImage: '',
                  gallery: [],
                  imageStatus: 'missing',
                  imageSourceNote: note,
                },
              }
            );
          }
          console.log(`  ${tag} MISSING        | ${dest.name} -> ${note}`);
          continue;
        }

        pendingReviewCount += 1;
        const sourceNote = `Wikipedia (vi): ${article.resolvedTitle}`;
        if (!dryRun) {
          await Destination.updateOne(
            { _id: dest._id },
            {
              $set: {
                heroImage: savedGallery[0].url,
                dayImage: savedGallery[0].url,
                nightImage: savedGallery[1]?.url || savedGallery[0].url,
                gallery: savedGallery,
                imageStatus: 'pending_review',
                imageSourceNote: sourceNote,
              },
            }
          );
        }

        console.log(
          `  ${tag} PENDING_REVIEW | ${dest.name} -> ${savedGallery.length} ảnh (${sourceNote})`
        );
      } catch (err) {
        missingCount += 1;
        console.warn(`  ${tag} ERROR          | ${dest.name}: ${err.message}`);
        if (!dryRun) {
          await Destination.updateOne(
            { _id: dest._id },
            {
              $set: {
                heroImage: '',
                dayImage: '',
                nightImage: '',
                gallery: [],
                imageStatus: 'missing',
                imageSourceNote: `Lỗi tra cứu Wikipedia (${dest.name}): ${err.message}`,
              },
            }
          );
        }
      }
    }

    if (!dryRun) {
      const provSummary = await syncAllProvinceCovers();
      console.log(
        `[Đồng bộ Province] ${provSummary.verifiedCount}/${provSummary.totalProvinces} tỉnh có coverImage chuẩn (verified-only); ${provSummary.missingCount} tỉnh để trống.`
      );
    }

    const [verifiedTotal, pendingTotal, missingTotal, totalAll] = await Promise.all([
      Destination.countDocuments({ imageStatus: 'verified' }),
      Destination.countDocuments({ imageStatus: 'pending_review' }),
      Destination.countDocuments({ imageStatus: 'missing' }),
      Destination.countDocuments({}),
    ]);

    console.log('\n══════════════════════════════════════════════════════════════');
    console.log('HOÀN TẤT KIỂM SOÁT ẢNH CHÍNH XÁC THEO WIKIPEDIA (TRẠM DU HÀNH)');
    console.log(`  - Đã xử lý trong phiên này: ${targets.length} địa danh`);
    console.log(`    • Đạt chuẩn (chờ duyệt):  ${pendingReviewCount} địa danh (${downloadedFiles} tệp mới)`);
    console.log(`    • Thiếu ảnh (missing):    ${missingCount} địa danh`);
    console.log('  - Tổng quan toàn bộ collection destinations trong MongoDB:');
    console.log(`    • Đã chuẩn xác (verified):       ${verifiedTotal}/${totalAll}`);
    console.log(`    • Chờ duyệt (pending_review):    ${pendingTotal}/${totalAll}`);
    console.log(`    • Thiếu ảnh (missing):           ${missingTotal}/${totalAll}`);
    console.log('══════════════════════════════════════════════════════════════');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
