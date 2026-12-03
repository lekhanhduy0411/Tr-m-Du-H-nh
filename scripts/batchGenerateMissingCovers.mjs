#!/usr/bin/env node
/**
 * TRẠM DU HÀNH — Batch Generate Noir Heritage AI Cover Images for 64 Provinces
 *
 * 1. Scans all 64 provinces in MongoDB (`vietnam-editorial.provinces`).
 * 2. If a province owns a verified / isFeatured child destination with a valid local photo
 *    (e.g. Trà Vinh -> /images/ao-ba-om-day.jpg), inherits that verified photo cleanly.
 * 3. For every remaining province whose coverImage is empty, missing on disk, or unverified:
 *    - Pulls 2–3 representative landmark names from `destinations` (`provinceSlug === prov.slug`).
 *    - Generates a 16:9 Noir Heritage editorial cover via Gemini/Imagen (if GEMINI_API_KEY)
 *      or Pollinations AI (1280x720, nologo=true).
 *    - Saves locally to `client/public/images/regions/{slug}-cover.jpg`.
 *    - Updates MongoDB `Province`: `coverImage`, `coverDestinationSlug: 'ai-generated'`, `imageStatus: 'verified'`.
 *    - Sleeps 1000ms between each AI generation request.
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SERVER_ENV_PATH = path.resolve(__dirname, '../server/.env');
const SERVER_DOTENV_PATH = path.resolve(__dirname, '../server/node_modules/dotenv/lib/main.js');
const SERVER_MONGOOSE_PATH = path.resolve(__dirname, '../server/node_modules/mongoose/index.js');
const SERVER_PROVINCE_MODEL_PATH = path.resolve(__dirname, '../server/models/Province.js');
const SERVER_DEST_MODEL_PATH = path.resolve(__dirname, '../server/models/Destination.js');
const SERVER_SYNC_PATH = path.resolve(__dirname, '../server/utils/provinceCoverSync.js');
const SERVER_AI_GEN_PATH = path.resolve(__dirname, '../server/utils/aiCoverGenerator.js');

const DELAY_BETWEEN_PROVINCES_MS = 1000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function hasUsableLocalOrRemoteUrl(url, isValidLocalPublicFile) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  if (clean.startsWith('/images/')) return isValidLocalPublicFile(clean);
  return /^https?:\/\//i.test(clean);
}

async function run() {
  const args = process.argv.slice(2);
  const forceRegenerate = args.includes('--force');
  const syncOnly = args.includes('--sync-only');
  const waitFreeTier = args.includes('--wait-free-tier');
  const slugArg = args.find((a) => a.startsWith('--slug='));
  const slugFilter = slugArg
    ? new Set(
        slugArg
          .replace('--slug=', '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      )
    : null;

  console.log('=== TRẠM DU HÀNH: ĐỒNG BỘ & TẠO HÀNG LOẠT ẢNH BÌA AI CHO 64 TỈNH/THÀNH ===');

  const dotenvMod = await import(pathToFileURL(SERVER_DOTENV_PATH).href);
  const dotenv = dotenvMod.default || dotenvMod;
  dotenv.config({ path: SERVER_ENV_PATH });

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('[Lỗi] Thiếu biến môi trường MONGODB_URI trong server/.env');
    process.exit(1);
  }

  const mongooseMod = await import(pathToFileURL(SERVER_MONGOOSE_PATH).href);
  const mongoose = mongooseMod.default || mongooseMod;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });

  const [provMod, destMod, syncMod, aiMod] = await Promise.all([
    import(pathToFileURL(SERVER_PROVINCE_MODEL_PATH).href),
    import(pathToFileURL(SERVER_DEST_MODEL_PATH).href),
    import(pathToFileURL(SERVER_SYNC_PATH).href),
    import(pathToFileURL(SERVER_AI_GEN_PATH).href),
  ]);

  const Province = provMod.default;
  const Destination = destMod.default;
  const { ensureFeaturedDestinationsVerified, syncProvinceCoverBySlug } = syncMod;
  const { generateProvinceCoverImage, isValidLocalPublicFile } = aiMod;

  try {
    // 1. Lock the 6 original featured dossiers with exact province linkage & imageStatus: 'verified'
    await ensureFeaturedDestinationsVerified();

    const provinces = await Province.find({}).sort({ code: 1 }).lean();
    const targets =
      slugFilter && slugFilter.size > 0
        ? provinces.filter((p) => slugFilter.has(p.slug))
        : provinces;

    console.log(
      `[Khởi chạy] Database: ${mongoose.connection.name} | Tổng mục tiêu: ${targets.length}/64 tỉnh/thành | Provider: ${process.env.GEMINI_API_KEY ? 'Gemini Imagen (+Pollinations fallback)' : 'Pollinations AI (1280x720)'}`
    );

    const inheritedVerified = [];
    const preservedExistingAi = [];
    const generatedNewAi = [];
    const failedProvinces = [];

    for (let i = 0; i < targets.length; i++) {
      const prov = targets[i];
      const tag = `[${String(i + 1).padStart(2, '0')}/${String(targets.length).padStart(2, '0')}]`;

      // Query child destinations for this province
      const children = await Destination.find({ provinceSlug: prov.slug })
        .sort({ isFeatured: -1, createdAt: 1 })
        .lean();

      // Step A: Check if province has a verified or isFeatured real destination photo
      const verifiedChildren = children.filter(
        (d) =>
          (d.isFeatured === true || d.imageStatus === 'verified') &&
          hasUsableLocalOrRemoteUrl(d.heroImage, isValidLocalPublicFile)
      );

      if (verifiedChildren.length > 0 && !forceRegenerate) {
        const synced = await syncProvinceCoverBySlug(prov.slug, { force: false });
        inheritedVerified.push({
          code: prov.code,
          slug: prov.slug,
          name: prov.name,
          coverImage: synced?.coverImage || verifiedChildren[0].heroImage,
          coverDestinationSlug: synced?.coverDestinationSlug || verifiedChildren[0].slug,
        });
        console.log(
          `  ${tag} VERIFIED REAL | ${prov.code} ${prov.name.padEnd(20, ' ')} -> ${synced?.coverImage} (${synced?.coverDestinationSlug})`
        );
        continue;
      }

      // Step B: If a valid AI cover file ({slug}-cover.jpg) already exists locally on disk & not --force, register/preserve it
      const expectedAiUrl = `/images/regions/${prov.slug}-cover.jpg`;
      if (!forceRegenerate && isValidLocalPublicFile(expectedAiUrl)) {
        const needsUpdate =
          prov.coverImage !== expectedAiUrl ||
          prov.coverDestinationSlug !== 'ai-generated' ||
          prov.imageStatus !== 'verified' ||
          !Array.isArray(prov.images) ||
          prov.images.length === 0;

        if (needsUpdate) {
          await Province.updateOne(
            { _id: prov._id },
            {
              $set: {
                coverImage: expectedAiUrl,
                coverDestinationSlug: 'ai-generated',
                imageStatus: 'verified',
                images: [
                  {
                    url: expectedAiUrl,
                    caption: `${prov.name} — Không gian Di sản Noir Heritage`,
                    credit: 'AI Editorial Cover · Trạm Du Hành',
                  },
                ],
              },
            }
          );
        }
        preservedExistingAi.push({
          code: prov.code,
          slug: prov.slug,
          name: prov.name,
          coverImage: expectedAiUrl,
        });
        console.log(
          `  ${tag} AI COVER SYNC | ${prov.code} ${prov.name.padEnd(20, ' ')} -> ${expectedAiUrl}`
        );
        continue;
      }

      if (syncOnly) {
        await Province.updateOne(
          { _id: prov._id },
          {
            $set: {
              coverImage: '',
              coverDestinationSlug: '',
              imageStatus: 'missing',
              images: [],
            },
          }
        );
        failedProvinces.push({
          code: prov.code,
          slug: prov.slug,
          name: prov.name,
          error: 'Chưa có tệp ảnh bìa AI trên ổ cứng (chờ chạy tạo AI với GEMINI_API_KEY / POLLINATIONS_API_KEY hoặc --wait-free-tier)',
        });
        continue;
      }

      // Step C: Generate Noir Heritage AI cover image from 2–3 representative child landmarks
      try {
        const result = await generateProvinceCoverImage({
          province: prov,
          destinations: children,
          waitOnRateLimit: waitFreeTier,
        });

        await Province.updateOne(
          { _id: prov._id },
          {
            $set: {
              coverImage: result.publicUrl,
              coverDestinationSlug: 'ai-generated',
              imageStatus: 'verified',
              images: [
                {
                  url: result.publicUrl,
                  caption: `${prov.name} — Không gian Di sản Noir Heritage`,
                  credit: `AI Editorial Cover (${result.provider}) · Trạm Du Hành`,
                },
              ],
            },
          }
        );

        generatedNewAi.push({
          code: prov.code,
          slug: prov.slug,
          name: prov.name,
          coverImage: result.publicUrl,
          bytes: result.bytes,
          provider: result.provider,
        });

        console.log(
          `  ${tag} AI GENERATED  | ${prov.code} ${prov.name.padEnd(20, ' ')} -> ${result.publicUrl} (${(result.bytes / 1024).toFixed(0)} KB · ${result.provider})`
        );
      } catch (err) {
        failedProvinces.push({
          code: prov.code,
          slug: prov.slug,
          name: prov.name,
          error: err.message,
        });
        console.warn(
          `  ${tag} FAILED        | ${prov.code} ${prov.name.padEnd(20, ' ')} -> ${err.message}`
        );
      }

      if (i < targets.length - 1) {
        await sleep(DELAY_BETWEEN_PROVINCES_MS);
      }
    }

    // Final MongoDB verification counts across all 64 provinces
    const allProvsAfter = await Province.find({}, { code: 1, slug: 1, coverImage: 1, coverDestinationSlug: 1, imageStatus: 1 }).lean();
    const realCoverTotal = allProvsAfter.filter(
      (p) => p.coverImage && p.coverDestinationSlug !== 'ai-generated'
    ).length;
    const aiCoverTotal = allProvsAfter.filter(
      (p) => p.coverImage && p.coverDestinationSlug === 'ai-generated'
    ).length;
    const missingCoverTotal = allProvsAfter.filter((p) => !p.coverImage).length;

    console.log('\n══════════════════════════════════════════════════════════════');
    console.log('BÁO CÁO TẠO & ĐỒNG BỘ ẢNH BÌA 64 TỈNH/THÀNH (TRẠM DU HÀNH)');
    console.log(`  - Kế thừa ảnh thật đã duyệt trong phiên: ${inheritedVerified.length} tỉnh`);
    console.log(`  - Ảnh bìa AI vừa tạo mới trong phiên:    ${generatedNewAi.length} tỉnh`);
    if (preservedExistingAi.length > 0) {
      console.log(`  - Ảnh bìa AI đã có sẵn hợp lệ:           ${preservedExistingAi.length} tỉnh`);
    }
    console.log(`  - Tỉnh lỗi:                              ${failedProvinces.length} tỉnh`);
    if (failedProvinces.length > 0) {
      failedProvinces.forEach((f) => console.log(`      ✗ ${f.code} ${f.name} (${f.slug}): ${f.error}`));
    }
    console.log('  - Tổng quan toàn bộ 64 tỉnh trong MongoDB:');
    console.log(`    • Có ảnh bìa thật (đã duyệt):   ${realCoverTotal}/64`);
    console.log(`    • Có ảnh bìa AI Noir Heritage:  ${aiCoverTotal}/64`);
    console.log(`    • Chưa có ảnh bìa:              ${missingCoverTotal}/64`);
    console.log('══════════════════════════════════════════════════════════════');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
