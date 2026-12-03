import express from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Destination, {
  CULTURAL_REGIONS,
  DESTINATION_CATEGORIES,
  IMAGE_STATUSES,
  MOODS,
  REGIONS,
  SOUNDSCAPE_TYPES,
} from '../models/Destination.js';
import Province from '../models/Province.js';
import adminAuth from '../middleware/adminAuth.js';
import { SEED_DESTINATIONS, SEED_PROVINCES } from '../seed.js';
import { syncProvinceCoverBySlug } from '../utils/provinceCoverSync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REGIONS_IMAGES_DIR = path.resolve(__dirname, '../../client/public/images/regions');

/**
 * Safely deletes local image files strictly inside client/public/images/regions/
 * (NEVER touches the 18 original featured files in client/public/images/ or any path outside regions/).
 */
async function deleteUnreferencedRegionFiles(urls, excludeId = null) {
  const uniqueUrls = [...new Set((urls || []).map((u) => String(u || '').trim()).filter(Boolean))];
  const deleted = [];

  for (const url of uniqueUrls) {
    if (!url.startsWith('/images/regions/')) continue;
    const relName = url.slice('/images/regions/'.length);
    if (!relName || relName.includes('/') || relName.includes('\\') || relName.includes('..')) {
      continue;
    }

    const absPath = path.resolve(REGIONS_IMAGES_DIR, relName);
    if (!absPath.startsWith(`${REGIONS_IMAGES_DIR}${path.sep}`)) continue;

    // Never unlink if another destination in MongoDB still references this exact URL
    if (mongoose.connection.readyState === 1) {
      const refFilter = {
        $or: [{ heroImage: url }, { dayImage: url }, { nightImage: url }, { 'gallery.url': url }],
      };
      if (excludeId && mongoose.Types.ObjectId.isValid(excludeId)) {
        refFilter._id = { $ne: excludeId };
      }
      const otherCount = await Destination.countDocuments(refFilter);
      if (otherCount > 0) continue;
    }

    try {
      await fsp.unlink(absPath);
      deleted.push(relName);
    } catch (err) {
      if (err?.code !== 'ENOENT') {
        console.warn(`[ImageCleanup] Không thể xóa ${relName}:`, err.message);
      }
    }
  }

  return deleted;
}

const ALLOWED_UPLOAD_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/webp']);
const ALLOWED_UPLOAD_EXTS = new Set(['.jpg', '.jpeg', '.webp']);

function detectAllowedImageExt(buffer) {
  if (!buffer || buffer.length < 16) return null;
  // JPEG magic: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WebP magic: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = String(file.mimetype || '').toLowerCase();
    if (!ALLOWED_UPLOAD_MIMES.has(mime) && !ALLOWED_UPLOAD_EXTS.has(ext)) {
      const err = new Error('Chỉ chấp nhận tệp ảnh chuẩn định dạng .jpg, .jpeg hoặc .webp.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const router = express.Router();

// Local in-memory store used ONLY when MONGODB_URI is not connected
let memoryStore = SEED_DESTINATIONS.map((item, idx) => ({
  ...item,
  _id: `local-${idx + 1}`,
  createdAt: new Date(Date.now() - (SEED_DESTINATIONS.length - idx) * 60000).toISOString(),
  updatedAt: new Date().toISOString(),
}));

export function getMemoryDestinations() {
  return memoryStore;
}

const isDbConnected = () => mongoose.connection.readyState === 1;

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function escapeRegex(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function resolveParentProvince(provinceSlug) {
  const cleanSlug = String(provinceSlug || '')
    .trim()
    .toLowerCase();
  if (!cleanSlug) return null;

  if (!isDbConnected()) {
    return SEED_PROVINCES.find((p) => p.slug === cleanSlug) || null;
  }
  const dbMatch = await Province.findOne({ slug: cleanSlug }).lean();
  if (dbMatch) return dbMatch;
  return SEED_PROVINCES.find((p) => p.slug === cleanSlug) || null;
}

function sanitizeDestinationPayload(body, parentProvince = null) {
  const slug = String(body.slug || '')
    .trim()
    .toLowerCase();
  const mapX = Number(body.mapPosition?.x ?? parentProvince?.mapPosition?.x ?? 50);
  const mapY = Number(body.mapPosition?.y ?? parentProvince?.mapPosition?.y ?? 50);

  const bestMonths = Array.isArray(body.bestMonths)
    ? body.bestMonths
      .map((m) => Number(m))
      .filter((m) => Number.isInteger(m) && m >= 1 && m <= 12)
    : [];

  const moods = Array.isArray(body.moods)
    ? body.moods.filter((m) => MOODS.includes(m))
    : [];

  const story = Array.isArray(body.story)
    ? body.story.map((p) => String(p).trim()).filter(Boolean)
    : [];

  const gallery = Array.isArray(body.gallery)
    ? body.gallery
      .map((g) => ({
        url: String(g?.url || '').trim(),
        caption: String(g?.caption || '').trim(),
        cameraSpec: String(g?.cameraSpec || '').trim(),
        credit: String(g?.credit || '').trim(),
      }))
      .filter((g) => g.url && g.caption)
    : [];

  const localTips = Array.isArray(body.localTips)
    ? body.localTips
      .map((t) => ({
        title: String(t?.title || '').trim(),
        detail: String(t?.detail || '').trim(),
      }))
      .filter((t) => t.title && t.detail)
    : [];

  const landmarks = Array.isArray(body.landmarks)
    ? body.landmarks
      .map((lm) => ({
        name: String(lm?.name || '').trim(),
        searchQuery: String(lm?.searchQuery || '').trim(),
      }))
      .filter((lm) => lm.name)
    : [];

  const goldenMoment = {
    time: String(body.goldenMoment?.time || '').trim(),
    title: String(body.goldenMoment?.title || body.goldenMoment?.description || '').trim(),
    description: String(body.goldenMoment?.description || body.goldenMoment?.title || '').trim(),
    climateNote: String(body.goldenMoment?.climateNote || '').trim(),
  };

  const threeExperiences = {
    scenery: String(body.threeExperiences?.scenery || '').trim(),
    culture: String(body.threeExperiences?.culture || '').trim(),
    cuisine: String(body.threeExperiences?.cuisine || '').trim(),
  };

  const nearbyDestinations = Array.isArray(body.nearbyDestinations)
    ? body.nearbyDestinations
      .map((n) => ({
        name: String(n?.name || '').trim(),
        slug: String(n?.slug || '')
          .trim()
          .toLowerCase(),
        provinceCode: String(n?.provinceCode || '').trim(),
        distanceKm: Math.max(0, Number(n?.distanceKm) || 0),
        travelNote: String(n?.travelNote || '').trim(),
      }))
      .filter((n) => n.name)
    : [];

  const provinceSlug = parentProvince?.slug || String(body.provinceSlug || '').trim().toLowerCase();
  const provinceName = parentProvince?.name || String(body.provinceName || '').trim();
  const provinceCode = String(body.provinceCode || parentProvince?.code || '').trim();
  const region = REGIONS.includes(body.region)
    ? body.region
    : parentProvince?.region || 'Trung';
  const culturalRegion = CULTURAL_REGIONS.includes(body.culturalRegion)
    ? body.culturalRegion
    : parentProvince?.culturalRegion || '';
  const category = DESTINATION_CATEGORIES.includes(body.category) ? body.category : 'Di sản';

  const heroImage = String(body.heroImage || '').trim();
  const dayImage = String(body.dayImage || heroImage || '').trim();
  const nightImage = String(body.nightImage || heroImage || '').trim();
  let imageStatus = IMAGE_STATUSES.includes(body.imageStatus)
    ? body.imageStatus
    : body.isFeatured && heroImage
      ? 'verified'
      : heroImage
        ? 'pending_review'
        : 'missing';
  if (!heroImage) {
    imageStatus = 'missing';
  }
  const imageSourceNote = String(body.imageSourceNote || '').trim();

  return {
    slug,
    name: String(body.name || '').trim(),
    provinceSlug,
    provinceName,
    provinceCode,
    category,
    isFeatured: Boolean(body.isFeatured),
    location: String(body.location || provinceName || '').trim(),
    region,
    culturalRegion,
    coordinates: String(body.coordinates || parentProvince?.coordinates || '').trim(),
    mapPosition: {
      x: Math.min(100, Math.max(0, Number.isFinite(mapX) ? mapX : 50)),
      y: Math.min(100, Math.max(0, Number.isFinite(mapY) ? mapY : 50)),
    },
    accentColor: /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(String(body.accentColor || ''))
      ? String(body.accentColor)
      : '#C9A66B',
    bestSeason: String(body.bestSeason || parentProvince?.bestSeason || '').trim(),
    bestMonths: [...new Set(bestMonths)].sort((a, b) => a - b),
    moods: [...new Set(moods)],
    soundscapeType: SOUNDSCAPE_TYPES.includes(body.soundscapeType)
      ? body.soundscapeType
      : parentProvince?.soundscapeType || 'heritage',
    heroImage: imageStatus === 'missing' ? '' : heroImage,
    dayImage: imageStatus === 'missing' ? '' : dayImage,
    nightImage: imageStatus === 'missing' ? '' : nightImage,
    imageStatus,
    imageSourceNote,
    quote: String(body.quote || '').trim(),
    summary: String(body.summary || '').trim(),
    story,
    gallery: imageStatus === 'missing' ? [] : gallery,
    localTips,
    landmarks,
    signatureExperience: String(body.signatureExperience || '').trim(),
    goldenMoment,
    threeExperiences,
    nearbyDestinations,
  };
}

// Public: GET /api/destinations
// Supports ?provinceSlug=..., ?featured=true|false, ?region=..., ?mood=..., ?month=..., ?category=..., ?imageStatus=..., ?search=...
router.get('/', async (req, res, next) => {
  try {
    const { region, mood, month, featured, provinceSlug, category, imageStatus, search } = req.query;

    if (!isDbConnected()) {
      let list = [...memoryStore];
      if (provinceSlug) {
        const cleanProv = String(provinceSlug).trim().toLowerCase();
        list = list.filter((d) => d.provinceSlug === cleanProv);
      }
      if (featured === 'true') list = list.filter((d) => Boolean(d.isFeatured));
      if (featured === 'false') list = list.filter((d) => !d.isFeatured);
      if (region && REGIONS.includes(region)) {
        list = list.filter((d) => d.region === region);
      }
      if (category && DESTINATION_CATEGORIES.includes(category)) {
        list = list.filter((d) => d.category === category);
      }
      if (imageStatus && IMAGE_STATUSES.includes(imageStatus)) {
        list = list.filter((d) => (d.imageStatus || 'missing') === imageStatus);
      }
      if (mood && MOODS.includes(mood)) {
        list = list.filter((d) => d.moods.includes(mood));
      }
      if (month) {
        const mNum = Number(month);
        if (mNum >= 1 && mNum <= 12) {
          list = list.filter((d) => d.bestMonths.includes(mNum));
        }
      }
      if (search && String(search).trim()) {
        const q = normalizeText(search);
        list = list.filter((d) =>
          normalizeText(`${d.name} ${d.provinceName} ${d.location} ${d.category} ${d.summary}`).includes(q)
        );
      }
      list.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
      return res.json(list);
    }

    const filter = {};
    if (provinceSlug) filter.provinceSlug = String(provinceSlug).trim().toLowerCase();
    if (featured === 'true') filter.isFeatured = true;
    if (featured === 'false') filter.isFeatured = false;
    if (region && REGIONS.includes(region)) filter.region = region;
    if (category && DESTINATION_CATEGORIES.includes(category)) filter.category = category;
    if (imageStatus && IMAGE_STATUSES.includes(imageStatus)) filter.imageStatus = imageStatus;
    if (mood && MOODS.includes(mood)) filter.moods = mood;
    if (month) {
      const mNum = Number(month);
      if (Number.isInteger(mNum) && mNum >= 1 && mNum <= 12) {
        filter.bestMonths = mNum;
      }
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [
        { name: rx },
        { provinceName: rx },
        { provinceCode: rx },
        { location: rx },
        { category: rx },
        { summary: rx },
      ];
    }

    const destinations = await Destination.find(filter)
      .sort({ isFeatured: -1, provinceCode: 1, createdAt: 1 })
      .lean();
    return res.json(destinations);
  } catch (err) {
    return next(err);
  }
});

// Protected: POST /api/destinations/verify-pin
router.post('/verify-pin', adminAuth, (_req, res) => {
  return res.json({ valid: true, message: 'Xác thực mã PIN thành công.' });
});

// Protected: POST /api/destinations/import (Bulk Backup / Restore JSON)
router.post('/import', adminAuth, async (req, res, next) => {
  try {
    const items = Array.isArray(req.body) ? req.body : req.body?.destinations;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Dữ liệu JSON nhập vào phải là một mảng địa danh hợp lệ.' });
    }

    const mode = req.query.mode === 'replace' ? 'replace' : 'upsert';
    const sanitized = [];
    for (const raw of items) {
      const parent = await resolveParentProvince(raw?.provinceSlug);
      const doc = sanitizeDestinationPayload(raw, parent);
      if (doc.slug && doc.name && doc.provinceSlug) {
        sanitized.push(doc);
      }
    }

    if (sanitized.length === 0) {
      return res
        .status(400)
        .json({ error: 'Không có bản ghi hợp lệ (thiếu slug, name hoặc provinceSlug).' });
    }

    if (!isDbConnected()) {
      if (mode === 'replace') {
        memoryStore = sanitized.map((item, idx) => ({
          ...item,
          _id: `local-imp-${Date.now()}-${idx}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }));
      } else {
        for (const item of sanitized) {
          const existingIdx = memoryStore.findIndex((d) => d.slug === item.slug);
          if (existingIdx >= 0) {
            memoryStore[existingIdx] = {
              ...memoryStore[existingIdx],
              ...item,
              updatedAt: new Date().toISOString(),
            };
          } else {
            memoryStore.push({
              ...item,
              _id: `local-imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }
      return res.json({
        message: `Đã nhập ${sanitized.length} địa danh thành công.`,
        count: sanitized.length,
        total: memoryStore.length,
      });
    }

    if (mode === 'replace') {
      await Destination.deleteMany({});
      await Destination.insertMany(sanitized);
    } else {
      await Destination.bulkWrite(
        sanitized.map((item) => ({
          updateOne: {
            filter: { slug: item.slug },
            update: { $set: item },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    }

    const total = await Destination.countDocuments();
    return res.json({
      message: `Đã đồng bộ ${sanitized.length} địa danh vào cơ sở dữ liệu.`,
      count: sanitized.length,
      total,
    });
  } catch (err) {
    return next(err);
  }
});

// Public: GET /api/destinations/:slug
router.get('/:slug', async (req, res, next) => {
  try {
    const { slug } = req.params;

    if (!isDbConnected()) {
      const found = memoryStore.find((d) => d.slug === slug || d._id === slug);
      if (!found) {
        return res.status(404).json({ error: 'Không tìm thấy địa danh.' });
      }
      return res.json(found);
    }

    let destination = await Destination.findOne({ slug }).lean();
    if (!destination && mongoose.Types.ObjectId.isValid(slug)) {
      destination = await Destination.findById(slug).lean();
    }

    if (!destination) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh.' });
    }
    return res.json(destination);
  } catch (err) {
    return next(err);
  }
});

// Protected: POST /api/destinations (Requires valid provinceSlug belonging to 1 of 64 provinces)
router.post('/', adminAuth, async (req, res, next) => {
  try {
    const parentProvince = await resolveParentProvince(req.body?.provinceSlug);
    if (!parentProvince) {
      return res.status(400).json({
        error: 'Vui lòng chọn Tỉnh/Thành trực thuộc (provinceSlug) hợp lệ trong 64 vùng miền.',
      });
    }

    const payload = sanitizeDestinationPayload(req.body, parentProvince);
    if (!payload.slug || !payload.name || !payload.location) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ slug, tên địa danh và vị trí.' });
    }

    if (!isDbConnected()) {
      if (memoryStore.some((d) => d.slug === payload.slug)) {
        return res.status(409).json({ error: `Slug "${payload.slug}" đã tồn tại.` });
      }
      const created = {
        ...payload,
        _id: `local-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      memoryStore.push(created);
      return res.status(201).json(created);
    }

    const created = await Destination.create(payload);
    if (created.provinceSlug) {
      await syncProvinceCoverBySlug(created.provinceSlug);
    }
    return res.status(201).json(created);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Slug địa danh này đã tồn tại.' });
    }
    return next(err);
  }
});

// Protected: PUT /api/destinations/:id (Requires valid provinceSlug)
router.put('/:id', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const parentProvince = await resolveParentProvince(req.body?.provinceSlug);
    if (!parentProvince) {
      return res.status(400).json({
        error: 'Vui lòng chọn Tỉnh/Thành trực thuộc (provinceSlug) hợp lệ trong 64 vùng miền.',
      });
    }

    const payload = sanitizeDestinationPayload(req.body, parentProvince);

    if (!isDbConnected()) {
      const idx = memoryStore.findIndex((d) => d._id === id || d.slug === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'Không tìm thấy địa danh cần cập nhật.' });
      }
      const duplicate = memoryStore.find((d, i) => i !== idx && d.slug === payload.slug);
      if (duplicate) {
        return res.status(409).json({ error: `Slug "${payload.slug}" đã được sử dụng.` });
      }
      memoryStore[idx] = {
        ...memoryStore[idx],
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      return res.json(memoryStore[idx]);
    }

    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    const beforeUpdate = await Destination.findOne(query, { provinceSlug: 1 }).lean();
    const updated = await Destination.findOneAndUpdate(
      query,
      { $set: payload },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh cần cập nhật.' });
    }
    if (beforeUpdate?.provinceSlug && beforeUpdate.provinceSlug !== updated.provinceSlug) {
      await syncProvinceCoverBySlug(beforeUpdate.provinceSlug);
    }
    if (updated.provinceSlug) {
      await syncProvinceCoverBySlug(updated.provinceSlug);
    }
    return res.json(updated);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Slug địa danh này đã tồn tại.' });
    }
    return next(err);
  }
});

// Protected: POST /api/destinations/:id/upload-image
// Uploads a verified .jpg/.webp image directly to client/public/images/regions/,
// updates MongoDB paths, and transitions imageStatus -> 'verified'.
router.post('/:id/upload-image', adminAuth, uploadImage.single('image'), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Vui lòng chọn một tệp ảnh (.jpg hoặc .webp) để tải lên.' });
    }

    const detectedExt = detectAllowedImageExt(req.file.buffer);
    if (!detectedExt) {
      return res.status(400).json({
        error: 'Nội dung tệp không phải ảnh JPEG (.jpg) hoặc WebP (.webp) hợp lệ.',
      });
    }

    let existing = null;
    let memIdx = -1;
    if (!isDbConnected()) {
      memIdx = memoryStore.findIndex((d) => d._id === id || d.slug === id);
      existing = memIdx >= 0 ? memoryStore[memIdx] : null;
    } else {
      const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
      existing = await Destination.findOne(query).lean();
    }

    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh cần cập nhật ảnh.' });
    }

    if (!fs.existsSync(REGIONS_IMAGES_DIR)) {
      await fsp.mkdir(REGIONS_IMAGES_DIR, { recursive: true });
    }

    const safeSlug = String(existing.slug || 'dia-danh')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const fileName = `${safeSlug}.${detectedExt}`;
    const absTarget = path.join(REGIONS_IMAGES_DIR, fileName);
    const tmpTarget = `${absTarget}.tmp`;
    await fsp.writeFile(tmpTarget, req.file.buffer);
    await fsp.rename(tmpTarget, absTarget);

    const publicUrl = `/images/regions/${fileName}`;

    // Remove stale unverified region files previously linked to this destination (except the newly saved file)
    const oldUrls = [
      existing.heroImage,
      existing.dayImage,
      existing.nightImage,
      ...(Array.isArray(existing.gallery) ? existing.gallery.map((g) => g?.url) : []),
    ].filter((u) => u && u !== publicUrl);

    const sourceNote =
      String(req.body?.imageSourceNote || '').trim() ||
      `Ảnh chuẩn tải lên trực tiếp (${req.file.originalname || fileName})`;
    const caption =
      String(req.body?.caption || '').trim() ||
      `${existing.name}${existing.provinceName ? ` — ${existing.provinceName}` : ''}`;

    const newGalleryEntry = {
      url: publicUrl,
      caption,
      cameraSpec: 'Tư liệu kiểm duyệt chuẩn xác · Trạm Du Hành',
      credit: 'Lưu trữ biên tập Trạm Du Hành',
    };

    const appendMode = req.body?.mode === 'append';
    const nextGallery =
      appendMode && existing.imageStatus === 'verified' && Array.isArray(existing.gallery)
        ? [newGalleryEntry, ...existing.gallery.filter((g) => g?.url && g.url !== publicUrl)].slice(0, 6)
        : [newGalleryEntry];

    const updateFields = {
      heroImage: publicUrl,
      dayImage: publicUrl,
      nightImage: publicUrl,
      gallery: nextGallery,
      imageStatus: 'verified',
      imageSourceNote: sourceNote,
    };

    if (!isDbConnected()) {
      memoryStore[memIdx] = {
        ...memoryStore[memIdx],
        ...updateFields,
        updatedAt: new Date().toISOString(),
      };
      if (!appendMode && oldUrls.length > 0) {
        await deleteUnreferencedRegionFiles(oldUrls, existing._id);
      }
      return res.json({
        message: `Đã tải ảnh chuẩn cho "${existing.name}" (${fileName}) và đánh dấu Đã chuẩn xác.`,
        imageUrl: publicUrl,
        destination: memoryStore[memIdx],
      });
    }

    const updated = await Destination.findByIdAndUpdate(
      existing._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    if (!appendMode && oldUrls.length > 0) {
      await deleteUnreferencedRegionFiles(oldUrls, existing._id);
    }
    if (existing.provinceSlug) {
      await syncProvinceCoverBySlug(existing.provinceSlug);
    }

    return res.json({
      message: `Đã tải ảnh chuẩn cho "${existing.name}" (${fileName}) và đánh dấu Đã chuẩn xác.`,
      imageUrl: publicUrl,
      destination: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// Protected: PATCH /api/destinations/:id/image-review
// Quick moderation actions: { action: 'verify' | 'reject', imageSourceNote?: string }
router.patch('/:id/image-review', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const action = String(req.body?.action || '').trim().toLowerCase();
    if (action !== 'verify' && action !== 'reject') {
      return res.status(400).json({
        error: 'Hành động kiểm duyệt không hợp lệ (chỉ chấp nhận "verify" hoặc "reject").',
      });
    }

    let existing = null;
    let memIdx = -1;
    if (!isDbConnected()) {
      memIdx = memoryStore.findIndex((d) => d._id === id || d.slug === id);
      existing = memIdx >= 0 ? memoryStore[memIdx] : null;
    } else {
      const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
      existing = await Destination.findOne(query).lean();
    }

    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh cần kiểm duyệt ảnh.' });
    }

    let updateFields;
    let urlsToDelete = [];
    if (action === 'verify') {
      if (!String(existing.heroImage || '').trim()) {
        return res.status(400).json({
          error: 'Không thể duyệt chuẩn địa danh đang thiếu ảnh. Hãy tải ảnh chuẩn từ máy lên trước.',
        });
      }
      updateFields = {
        imageStatus: 'verified',
        ...(req.body?.imageSourceNote !== undefined
          ? { imageSourceNote: String(req.body.imageSourceNote || '').trim() }
          : {}),
      };
    } else {
      urlsToDelete = [
        existing.heroImage,
        existing.dayImage,
        existing.nightImage,
        ...(Array.isArray(existing.gallery) ? existing.gallery.map((g) => g?.url) : []),
      ];
      updateFields = {
        heroImage: '',
        dayImage: '',
        nightImage: '',
        gallery: [],
        imageStatus: 'missing',
        imageSourceNote:
          String(req.body?.imageSourceNote || '').trim() ||
          'Đã xóa ảnh chưa chuẩn — chờ bổ sung tư liệu thực tế',
      };
    }

    if (!isDbConnected()) {
      const deletedFiles =
        action === 'reject' ? await deleteUnreferencedRegionFiles(urlsToDelete, existing._id) : [];
      memoryStore[memIdx] = {
        ...memoryStore[memIdx],
        ...updateFields,
        updatedAt: new Date().toISOString(),
      };
      return res.json({
        message:
          action === 'verify'
            ? `Đã xác nhận ảnh chuẩn cho "${existing.name}".`
            : `Đã xóa ảnh sai${deletedFiles.length ? ` (${deletedFiles.length} tệp)` : ''} và đưa "${existing.name}" về trạng thái Thiếu ảnh.`,
        deletedFiles,
        destination: memoryStore[memIdx],
      });
    }

    const updated = await Destination.findByIdAndUpdate(
      existing._id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).lean();

    const deletedFiles =
      action === 'reject' ? await deleteUnreferencedRegionFiles(urlsToDelete, existing._id) : [];

    if (existing.provinceSlug) {
      await syncProvinceCoverBySlug(existing.provinceSlug);
    }

    return res.json({
      message:
        action === 'verify'
          ? `Đã xác nhận ảnh chuẩn cho "${existing.name}".`
          : `Đã xóa ảnh sai${deletedFiles.length ? ` (${deletedFiles.length} tệp)` : ''} và đưa "${existing.name}" về trạng thái Thiếu ảnh.`,
      deletedFiles,
      destination: updated,
    });
  } catch (err) {
    return next(err);
  }
});

// Protected: DELETE /api/destinations/:id
router.delete('/:id', adminAuth, async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const idx = memoryStore.findIndex((d) => d._id === id || d.slug === id);
      if (idx === -1) {
        return res.status(404).json({ error: 'Không tìm thấy địa danh cần xóa.' });
      }
      const [removed] = memoryStore.splice(idx, 1);
      return res.json({ deleted: true, slug: removed.slug });
    }

    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    const deleted = await Destination.findOneAndDelete(query);
    if (!deleted) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh cần xóa.' });
    }
    if (deleted.provinceSlug) {
      await syncProvinceCoverBySlug(deleted.provinceSlug);
    }
    return res.json({ deleted: true, slug: deleted.slug });
  } catch (err) {
    return next(err);
  }
});

export default router;
