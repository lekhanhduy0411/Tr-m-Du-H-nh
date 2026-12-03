import express from 'express';
import mongoose from 'mongoose';
import Province from '../models/Province.js';
import Destination from '../models/Destination.js';
import adminAuth from '../middleware/adminAuth.js';
import { SEED_PROVINCES } from '../seed.js';
import { getMemoryDestinations } from './destinations.js';
import { generateProvinceCoverImage, isValidLocalPublicFile } from '../utils/aiCoverGenerator.js';

const router = express.Router();
const isDbConnected = () => mongoose.connection.readyState === 1;

// In-memory province cover overrides used ONLY when MONGODB_URI is not connected
const memoryProvinceCoverMap = new Map();

function hasUsableUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) return false;
  if (clean.startsWith('/images/')) return isValidLocalPublicFile(clean);
  return /^https?:\/\//i.test(clean);
}

function summarizeChildDestination(d) {
  const heroImage = String(d.heroImage || '').trim();
  const imageStatus =
    d.imageStatus ||
    (d.isFeatured && heroImage ? 'verified' : heroImage ? 'pending_review' : 'missing');
  return {
    _id: d._id,
    slug: d.slug,
    name: d.name,
    category: d.category || 'Di sản',
    isFeatured: Boolean(d.isFeatured),
    heroImage: imageStatus === 'missing' ? '' : heroImage,
    dayImage: imageStatus === 'missing' ? '' : d.dayImage || '',
    nightImage: imageStatus === 'missing' ? '' : d.nightImage || '',
    imageStatus,
    imageSourceNote: d.imageSourceNote || '',
    bestSeason: d.bestSeason,
    quote: d.quote,
    summary: d.summary || '',
    coordinates: d.coordinates,
    location: d.location,
  };
}

/**
 * Resolves a province's public coverImage, coverDestinationSlug, imageStatus, and showcase images:
 * 1. Protected AI-generated cover (coverDestinationSlug === 'ai-generated' & valid local file)
 * 2. Protected manual destination cover (coverDestinationSlug matches a child with usable heroImage)
 * 3. Verified child destination inheritance (isFeatured: true prioritized first)
 * 4. Otherwise coverImage: '', coverDestinationSlug: '', images: [], imageStatus: 'missing'
 */
function buildResolvedProvinceMedia(prov, children) {
  const cleanChildren = Array.isArray(children) ? children : [];
  const verifiedChildren = cleanChildren
    .filter((c) => c.imageStatus === 'verified' && hasUsableUrl(c.heroImage))
    .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));

  const buildGalleryWithLead = (leadUrl, leadCaption, leadCredit) => {
    const imgs = [];
    const seen = new Set();
    const pushImg = (url, caption, credit) => {
      const clean = String(url || '').trim();
      if (!clean || seen.has(clean) || imgs.length >= 3 || !hasUsableUrl(clean)) return;
      seen.add(clean);
      imgs.push({
        url: clean,
        caption: caption || prov.name,
        credit: credit || 'Lưu trữ chuẩn Trạm Du Hành',
      });
    };

    pushImg(leadUrl, leadCaption, leadCredit);
    for (const child of verifiedChildren) {
      pushImg(child.heroImage, `${child.name} — ${prov.name}`, child.imageSourceNote);
      if (Array.isArray(child.gallery)) {
        child.gallery.forEach((g) => pushImg(g?.url, g?.caption || child.name, g?.credit));
      }
      if (imgs.length >= 3) break;
    }
    return imgs;
  };

  // Priority 1: AI-generated province cover
  if (prov.coverDestinationSlug === 'ai-generated' && hasUsableUrl(prov.coverImage)) {
    return {
      coverImage: String(prov.coverImage).trim(),
      coverDestinationSlug: 'ai-generated',
      imageStatus: 'verified',
      images: buildGalleryWithLead(
        prov.coverImage,
        `${prov.name} — Không gian Di sản Noir Heritage`,
        'AI Editorial Cover · Trạm Du Hành'
      ),
    };
  }

  // Priority 2: Manually pinned child destination cover
  if (prov.coverDestinationSlug && prov.coverDestinationSlug !== 'ai-generated') {
    const manual = cleanChildren.find(
      (c) => c.slug === prov.coverDestinationSlug && hasUsableUrl(c.heroImage)
    );
    if (manual) {
      const imgs = buildGalleryWithLead(
        manual.heroImage,
        `${manual.name} — ${prov.name}`,
        manual.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành'
      );
      if (Array.isArray(manual.gallery)) {
        for (const g of manual.gallery) {
          if (imgs.length >= 3) break;
          if (g?.url && !imgs.some((x) => x.url === g.url) && hasUsableUrl(g.url)) {
            imgs.push({
              url: g.url,
              caption: g.caption || `${manual.name} — ${prov.name}`,
              credit: g.credit || manual.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành',
            });
          }
        }
      }
      return {
        coverImage: String(manual.heroImage).trim(),
        coverDestinationSlug: manual.slug,
        imageStatus: 'verified',
        images: imgs,
      };
    }
  }

  // Priority 3: Inherit from verified child destinations (isFeatured first)
  if (verifiedChildren.length > 0) {
    const lead = verifiedChildren[0];
    return {
      coverImage: String(lead.heroImage).trim(),
      coverDestinationSlug: lead.slug,
      imageStatus: 'verified',
      images: buildGalleryWithLead(
        lead.heroImage,
        `${lead.name} — ${prov.name}`,
        lead.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành'
      ),
    };
  }

  // Priority 4: Missing cover (strictly never fake or fallback to another province)
  return {
    coverImage: '',
    coverDestinationSlug: '',
    imageStatus: 'missing',
    images: [],
  };
}

// Public: GET /api/provinces
router.get('/', async (_req, res, next) => {
  try {
    if (!isDbConnected()) {
      const memDestinations = getMemoryDestinations();
      const grouped = new Map();
      for (const dest of memDestinations) {
        const key = dest.provinceSlug;
        if (!key) continue;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(dest);
      }

      const payload = SEED_PROVINCES.map((baseProv) => {
        const prov = { ...baseProv, ...(memoryProvinceCoverMap.get(baseProv.slug) || {}) };
        const children = (grouped.get(prov.slug) || []).sort(
          (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))
        );
        const media = buildResolvedProvinceMedia(prov, children);
        return {
          ...prov,
          ...media,
          destinationCount: children.length,
          featuredCount: children.filter((c) => c.isFeatured).length,
          destinations: children.map(summarizeChildDestination),
        };
      });
      return res.json(payload);
    }

    const [provinces, destinations] = await Promise.all([
      Province.find({}).sort({ code: 1 }).lean(),
      Destination.find(
        { provinceSlug: { $exists: true, $ne: '' } },
        {
          slug: 1,
          name: 1,
          provinceSlug: 1,
          category: 1,
          isFeatured: 1,
          heroImage: 1,
          dayImage: 1,
          nightImage: 1,
          gallery: 1,
          imageStatus: 1,
          imageSourceNote: 1,
          bestSeason: 1,
          quote: 1,
          summary: 1,
          coordinates: 1,
          location: 1,
        }
      )
        .sort({ isFeatured: -1, createdAt: 1 })
        .lean(),
    ]);

    const byProvince = new Map();
    for (const dest of destinations) {
      if (!byProvince.has(dest.provinceSlug)) byProvince.set(dest.provinceSlug, []);
      byProvince.get(dest.provinceSlug).push(dest);
    }

    const payload = provinces.map((prov) => {
      const children = byProvince.get(prov.slug) || [];
      const media = buildResolvedProvinceMedia(prov, children);
      return {
        ...prov,
        ...media,
        destinationCount: children.length,
        featuredCount: children.filter((c) => c.isFeatured).length,
        destinations: children.map(summarizeChildDestination),
      };
    });

    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

// Protected: PUT /api/provinces/:slug/cover
// Manually pin a destination belonging to this province as the province's cover image.
router.put('/:slug/cover', adminAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '')
      .trim()
      .toLowerCase();
    const destinationSlug = String(req.body?.destinationSlug || '')
      .trim()
      .toLowerCase();
    const destinationId = String(req.body?.destinationId || req.body?.id || '').trim();

    if (!destinationSlug && !destinationId) {
      return res.status(400).json({
        error: 'Vui lòng cung cấp destinationSlug hoặc destinationId để đặt làm ảnh bìa tỉnh.',
      });
    }

    if (!isDbConnected()) {
      const baseProv = SEED_PROVINCES.find((p) => p.slug === slug);
      if (!baseProv) {
        return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
      }
      const memDests = getMemoryDestinations();
      const targetDest = memDests.find(
        (d) =>
          (destinationSlug && d.slug === destinationSlug) ||
          (destinationId && (d._id === destinationId || d.slug === destinationId))
      );
      if (!targetDest) {
        return res.status(404).json({ error: 'Không tìm thấy địa danh được chọn.' });
      }
      if (targetDest.provinceSlug !== baseProv.slug) {
        return res.status(400).json({
          error: `Địa danh "${targetDest.name}" không trực thuộc ${baseProv.name}.`,
        });
      }
      const heroUrl = String(targetDest.heroImage || '').trim();
      if (!heroUrl || !hasUsableUrl(heroUrl)) {
        return res.status(400).json({
          error: `Địa danh "${targetDest.name}" chưa có ảnh hợp lệ để đặt làm ảnh bìa tỉnh.`,
        });
      }

      const override = {
        coverImage: heroUrl,
        coverDestinationSlug: targetDest.slug,
        imageStatus: 'verified',
        images: [
          {
            url: heroUrl,
            caption: `${targetDest.name} — ${baseProv.name}`,
            credit: targetDest.imageSourceNote || 'Lưu trữ Trạm Du Hành',
          },
        ],
      };
      memoryProvinceCoverMap.set(baseProv.slug, override);
      return res.json({
        message: `Đã đặt "${targetDest.name}" làm ảnh bìa chính thức cho ${baseProv.name}.`,
        province: { ...baseProv, ...override },
      });
    }

    const province = await Province.findOne({ slug }).lean();
    if (!province) {
      return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
    }

    let targetDest = null;
    if (destinationSlug) {
      targetDest = await Destination.findOne({ slug: destinationSlug }).lean();
    } else if (mongoose.Types.ObjectId.isValid(destinationId)) {
      targetDest = await Destination.findById(destinationId).lean();
    } else {
      targetDest = await Destination.findOne({ slug: destinationId.toLowerCase() }).lean();
    }

    if (!targetDest) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh được chọn.' });
    }
    if (targetDest.provinceSlug !== province.slug) {
      return res.status(400).json({
        error: `Địa danh "${targetDest.name}" không trực thuộc ${province.name}.`,
      });
    }

    const heroUrl = String(targetDest.heroImage || '').trim();
    if (!heroUrl || !hasUsableUrl(heroUrl)) {
      return res.status(400).json({
        error: `Địa danh "${targetDest.name}" chưa có ảnh hợp lệ để đặt làm ảnh bìa tỉnh.`,
      });
    }

    const coverGallery = [
      {
        url: heroUrl,
        caption: `${targetDest.name} — ${province.name}`,
        credit: targetDest.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành',
      },
      ...(Array.isArray(targetDest.gallery)
        ? targetDest.gallery
          .filter((g) => g?.url && g.url !== heroUrl && hasUsableUrl(g.url))
          .slice(0, 2)
          .map((g) => ({
            url: g.url,
            caption: g.caption || `${targetDest.name} — ${province.name}`,
            credit: g.credit || targetDest.imageSourceNote || 'Lưu trữ chuẩn Trạm Du Hành',
          }))
        : []),
    ];

    const updated = await Province.findByIdAndUpdate(
      province._id,
      {
        $set: {
          coverImage: heroUrl,
          coverDestinationSlug: targetDest.slug,
          imageStatus: 'verified',
          images: coverGallery,
        },
      },
      { new: true, runValidators: true }
    ).lean();

    return res.json({
      message: `Đã đặt "${targetDest.name}" làm ảnh bìa chính thức cho ${province.name}.`,
      province: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// Protected: POST /api/provinces/:slug/generate-cover
// Generates a Noir Heritage AI cover image for a province and saves it locally to client/public/images/regions/{slug}-cover.jpg.
router.post('/:slug/generate-cover', adminAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '')
      .trim()
      .toLowerCase();
    const customPrompt = String(req.body?.customPrompt || '').trim();

    let province = null;
    let children = [];

    if (!isDbConnected()) {
      province = SEED_PROVINCES.find((p) => p.slug === slug);
      if (!province) {
        return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
      }
      children = getMemoryDestinations().filter((d) => d.provinceSlug === province.slug);
    } else {
      province = await Province.findOne({ slug }).lean();
      if (!province) {
        return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
      }
      children = await Destination.find({ provinceSlug: province.slug }, { name: 1, slug: 1 })
        .sort({ isFeatured: -1, createdAt: 1 })
        .lean();
    }

    const generated = await generateProvinceCoverImage({
      province,
      destinations: children,
      customPrompt,
    });

    const coverEntry = {
      url: generated.publicUrl,
      caption: `${province.name} — Không gian Di sản Noir Heritage`,
      credit: `AI Editorial Cover (${generated.provider}) · Trạm Du Hành`,
    };

    if (!isDbConnected()) {
      const override = {
        coverImage: generated.publicUrl,
        coverDestinationSlug: 'ai-generated',
        imageStatus: 'verified',
        images: [coverEntry],
      };
      memoryProvinceCoverMap.set(province.slug, override);
      return res.json({
        message: `Đã tạo ảnh bìa AI Noir Heritage cho ${province.name} (${generated.fileName}).`,
        coverImage: generated.publicUrl,
        coverDestinationSlug: 'ai-generated',
        prompt: generated.prompt,
        provider: generated.provider,
        province: { ...province, ...override },
      });
    }

    const updated = await Province.findByIdAndUpdate(
      province._id,
      {
        $set: {
          coverImage: generated.publicUrl,
          coverDestinationSlug: 'ai-generated',
          imageStatus: 'verified',
          images: [coverEntry],
        },
      },
      { new: true, runValidators: true }
    ).lean();

    return res.json({
      message: `Đã tạo ảnh bìa AI Noir Heritage cho ${province.name} (${generated.fileName}).`,
      coverImage: generated.publicUrl,
      coverDestinationSlug: 'ai-generated',
      prompt: generated.prompt,
      provider: generated.provider,
      province: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// Public: GET /api/provinces/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '')
      .trim()
      .toLowerCase();

    if (!isDbConnected()) {
      const baseProv = SEED_PROVINCES.find((p) => p.slug === slug || p.code === req.params.slug);
      if (!baseProv) {
        return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
      }
      const province = { ...baseProv, ...(memoryProvinceCoverMap.get(baseProv.slug) || {}) };
      const children = getMemoryDestinations()
        .filter((d) => d.provinceSlug === province.slug)
        .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      const media = buildResolvedProvinceMedia(province, children);

      return res.json({
        ...province,
        ...media,
        destinationCount: children.length,
        featuredCount: children.filter((c) => c.isFeatured).length,
        destinations: children,
      });
    }

    const province = await Province.findOne({ slug }).lean();
    if (!province) {
      return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
    }

    const children = await Destination.find({ provinceSlug: province.slug })
      .sort({ isFeatured: -1, createdAt: 1 })
      .lean();
    const media = buildResolvedProvinceMedia(province, children);

    return res.json({
      ...province,
      ...media,
      destinationCount: children.length,
      featuredCount: children.filter((c) => c.isFeatured).length,
      destinations: children,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
