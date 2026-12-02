import express from 'express';
import mongoose from 'mongoose';
import Destination, {
  CULTURAL_REGIONS,
  DESTINATION_CATEGORIES,
  MOODS,
  REGIONS,
  SOUNDSCAPE_TYPES,
} from '../models/Destination.js';
import Province from '../models/Province.js';
import adminAuth from '../middleware/adminAuth.js';
import { SEED_DESTINATIONS, SEED_PROVINCES } from '../seed.js';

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
    heroImage: String(body.heroImage || parentProvince?.coverImage || '').trim(),
    dayImage: String(body.dayImage || body.heroImage || parentProvince?.coverImage || '').trim(),
    nightImage: String(body.nightImage || body.heroImage || parentProvince?.coverImage || '').trim(),
    quote: String(body.quote || '').trim(),
    summary: String(body.summary || '').trim(),
    story,
    gallery,
    localTips,
    landmarks,
    signatureExperience: String(body.signatureExperience || '').trim(),
    goldenMoment,
    threeExperiences,
    nearbyDestinations,
  };
}

// Public: GET /api/destinations
// Supports ?provinceSlug=..., ?featured=true|false, ?region=..., ?mood=..., ?month=..., ?category=..., ?search=...
router.get('/', async (req, res, next) => {
  try {
    const { region, mood, month, featured, provinceSlug, category, search } = req.query;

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
    const updated = await Destination.findOneAndUpdate(
      query,
      { $set: payload },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy địa danh cần cập nhật.' });
    }
    return res.json(updated);
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Slug địa danh này đã tồn tại.' });
    }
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
    return res.json({ deleted: true, slug: deleted.slug });
  } catch (err) {
    return next(err);
  }
});

export default router;
