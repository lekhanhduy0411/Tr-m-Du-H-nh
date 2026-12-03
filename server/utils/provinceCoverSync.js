import mongoose from 'mongoose';
import Destination from '../models/Destination.js';
import Province from '../models/Province.js';
import { isValidLocalPublicFile } from './aiCoverGenerator.js';

const FEATURED_PROVINCE_LINKS = {
  'ao-ba-om-tra-vinh': { provinceSlug: 'tra-vinh', provinceName: 'Trà Vinh', provinceCode: '54/64' },
  'chua-hang-tra-vinh': { provinceSlug: 'tra-vinh', provinceName: 'Trà Vinh', provinceCode: '54/64' },
  'co-do-hue': { provinceSlug: 'hue', provinceName: 'Thành phố Huế', provinceCode: '31/64' },
  'vinh-ha-long': { provinceSlug: 'quang-ninh', provinceName: 'Quảng Ninh', provinceCode: '14/64' },
  'mu-cang-chai': { provinceSlug: 'yen-bai', provinceName: 'Yên Bái', provinceCode: '06/64' },
  'pho-co-hoi-an': { provinceSlug: 'quang-nam', provinceName: 'Quảng Nam', provinceCode: '33/64' },
};

function hasUsableImageUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  if (clean.startsWith('/images/')) {
    return isValidLocalPublicFile(clean);
  }
  return /^https?:\/\//i.test(clean);
}

/**
 * Ensures the 6 original featured dossiers have exact province linkage and imageStatus: 'verified'.
 */
export async function ensureFeaturedDestinationsVerified() {
  if (mongoose.connection.readyState !== 1) return 0;

  const ops = Object.entries(FEATURED_PROVINCE_LINKS).map(([slug, meta]) => ({
    updateOne: {
      filter: { slug },
      update: {
        $set: {
          provinceSlug: meta.provinceSlug,
          provinceName: meta.provinceName,
          provinceCode: meta.provinceCode,
          isFeatured: true,
          imageStatus: 'verified',
          imageSourceNote: 'Bộ ảnh gốc 18 tư liệu chuẩn Trạm Du Hành',
        },
      },
    },
  }));

  if (!ops.length) return 0;
  const res = await Destination.bulkWrite(ops, { ordered: false });
  return res.matchedCount ?? 0;
}

/**
 * Synchronizes a province's coverImage, coverDestinationSlug, images, and imageStatus.
 * PROTECTION RULE:
 * - If the province already has coverDestinationSlug === 'ai-generated' and the local cover file exists,
 *   DO NOT overwrite it automatically.
 * - If the province already has a manually chosen coverDestinationSlug whose destination still exists
 *   and still has a valid heroImage, DO NOT overwrite it automatically.
 * - Otherwise, inherit exclusively from child destinations with imageStatus === 'verified' (isFeatured first).
 * - If none exist, set coverImage: '', coverDestinationSlug: '', images: [], imageStatus: 'missing'.
 */
export async function syncProvinceCoverBySlug(provinceSlug, { force = false } = {}) {
  const cleanSlug = String(provinceSlug || '')
    .trim()
    .toLowerCase();
  if (!cleanSlug || mongoose.connection.readyState !== 1) return null;

  const existingProvince = await Province.findOne({ slug: cleanSlug }).lean();
  if (!existingProvince) return null;

  if (!force) {
    // 1. Protect AI-generated province cover when file exists on disk
    if (
      existingProvince.coverDestinationSlug === 'ai-generated' &&
      hasUsableImageUrl(existingProvince.coverImage)
    ) {
      const nextImages =
        Array.isArray(existingProvince.images) && existingProvince.images.length > 0
          ? existingProvince.images
          : [
              {
                url: existingProvince.coverImage,
                caption: `${existingProvince.name} — Không gian Di sản Noir Heritage`,
                credit: 'AI Editorial Cover · Trạm Du Hành',
              },
            ];
      if (existingProvince.imageStatus !== 'verified' || nextImages !== existingProvince.images) {
        return Province.findOneAndUpdate(
          { slug: cleanSlug },
          { $set: { imageStatus: 'verified', images: nextImages } },
          { new: true }
        ).lean();
      }
      return existingProvince;
    }

    // 2. Protect manually pinned destination cover if that destination still belongs to this province & still has a valid photo
    if (
      existingProvince.coverDestinationSlug &&
      existingProvince.coverDestinationSlug !== 'ai-generated'
    ) {
      const pinnedDest = await Destination.findOne({
        slug: existingProvince.coverDestinationSlug,
        provinceSlug: cleanSlug,
      }).lean();

      if (pinnedDest && hasUsableImageUrl(pinnedDest.heroImage)) {
        const pinnedUrl = String(pinnedDest.heroImage).trim();
        const pinnedImages = [
          {
            url: pinnedUrl,
            caption: `${pinnedDest.name} — ${existingProvince.name}`,
            credit: pinnedDest.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành',
          },
          ...(Array.isArray(pinnedDest.gallery)
            ? pinnedDest.gallery
                .filter((g) => g?.url && g.url !== pinnedUrl && hasUsableImageUrl(g.url))
                .slice(0, 2)
                .map((g) => ({
                  url: g.url,
                  caption: g.caption || `${pinnedDest.name} — ${existingProvince.name}`,
                  credit: g.credit || pinnedDest.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành',
                }))
            : []),
        ];
        return Province.findOneAndUpdate(
          { slug: cleanSlug },
          {
            $set: {
              coverImage: pinnedUrl,
              coverDestinationSlug: pinnedDest.slug,
              imageStatus: 'verified',
              images: pinnedImages,
            },
          },
          { new: true }
        ).lean();
      }
    }
  }

  // 3. Default Verified-Only inheritance (isFeatured: true prioritized first)
  const verifiedChildren = await Destination.find({
    provinceSlug: cleanSlug,
    imageStatus: 'verified',
    heroImage: { $exists: true, $ne: '' },
  })
    .sort({ isFeatured: -1, createdAt: 1 })
    .lean();

  const usableVerified = verifiedChildren.filter((c) => hasUsableImageUrl(c.heroImage));

  if (usableVerified.length === 0) {
    return Province.findOneAndUpdate(
      { slug: cleanSlug },
      {
        $set: {
          coverImage: '',
          coverDestinationSlug: '',
          imageStatus: 'missing',
          images: [],
        },
      },
      { new: true }
    ).lean();
  }

  const lead = usableVerified[0];
  const coverImage = String(lead.heroImage || '').trim();

  const images = [];
  const seenUrls = new Set();
  const pushImg = (url, caption, credit) => {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl || seenUrls.has(cleanUrl) || images.length >= 3 || !hasUsableImageUrl(cleanUrl)) {
      return;
    }
    seenUrls.add(cleanUrl);
    images.push({
      url: cleanUrl,
      caption: caption || lead.name,
      credit: credit || 'Lưu trữ chuẩn Trạm Du Hành',
    });
  };

  for (const child of usableVerified) {
    pushImg(
      child.heroImage,
      `${child.name} — ${child.provinceName || existingProvince.name}`.trim(),
      child.imageSourceNote
    );
    if (Array.isArray(child.gallery)) {
      for (const g of child.gallery) {
        pushImg(g?.url, g?.caption || child.name, g?.credit || child.imageSourceNote);
      }
    }
    if (images.length >= 3) break;
  }

  return Province.findOneAndUpdate(
    { slug: cleanSlug },
    {
      $set: {
        coverImage,
        coverDestinationSlug: lead.slug,
        imageStatus: 'verified',
        images,
      },
    },
    { new: true }
  ).lean();
}

// Clean alias matching spec naming
export const syncProvinceCover = syncProvinceCoverBySlug;

/**
 * Synchronizes coverImage / coverDestinationSlug / images / imageStatus for all 64 provinces.
 */
export async function syncAllProvinceCovers({ force = false } = {}) {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('MongoDB chưa kết nối — không thể đồng bộ Province.coverImage.');
  }

  await ensureFeaturedDestinationsVerified();

  const provinces = await Province.find({}).sort({ code: 1 }).lean();
  const verifiedList = [];
  const missingList = [];

  for (const prov of provinces) {
    const updated = await syncProvinceCoverBySlug(prov.slug, { force });
    if (updated?.imageStatus === 'verified' && updated?.coverImage) {
      verifiedList.push({
        code: updated.code,
        slug: updated.slug,
        name: updated.name,
        coverImage: updated.coverImage,
        coverDestinationSlug: updated.coverDestinationSlug || '',
      });
    } else {
      missingList.push({
        code: prov.code,
        slug: prov.slug,
        name: prov.name,
      });
    }
  }

  return {
    totalProvinces: provinces.length,
    verifiedCount: verifiedList.length,
    missingCount: missingList.length,
    verifiedProvinces: verifiedList,
    missingProvinces: missingList,
  };
}
