import express from 'express';
import mongoose from 'mongoose';
import Province from '../models/Province.js';
import Destination from '../models/Destination.js';
import { SEED_PROVINCES } from '../seed.js';
import { getMemoryDestinations } from './destinations.js';

const router = express.Router();
const isDbConnected = () => mongoose.connection.readyState === 1;

function summarizeChildDestination(d) {
  return {
    _id: d._id,
    slug: d.slug,
    name: d.name,
    category: d.category || 'Di sản',
    isFeatured: Boolean(d.isFeatured),
    heroImage: d.heroImage,
    dayImage: d.dayImage,
    nightImage: d.nightImage,
    bestSeason: d.bestSeason,
    quote: d.quote,
    coordinates: d.coordinates,
    location: d.location,
  };
}

// Public: GET /api/provinces
// Returns all 64 provinces sorted by code (01/64..64/64) with destinationCount & compact child list.
router.get('/', async (_req, res, next) => {
  try {
    if (!isDbConnected()) {
      const memDestinations = getMemoryDestinations();
      const grouped = new Map();
      for (const dest of memDestinations) {
        const key = dest.provinceSlug;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(dest);
      }

      const payload = SEED_PROVINCES.map((prov) => {
        const children = (grouped.get(prov.slug) || []).sort(
          (a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))
        );
        return {
          ...prov,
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
        {},
        {
          slug: 1,
          name: 1,
          provinceSlug: 1,
          category: 1,
          isFeatured: 1,
          heroImage: 1,
          dayImage: 1,
          nightImage: 1,
          bestSeason: 1,
          quote: 1,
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
      return {
        ...prov,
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

// Public: GET /api/provinces/:slug
// Returns full province details + complete array of child destinations where provinceSlug === slug.
router.get('/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '')
      .trim()
      .toLowerCase();

    if (!isDbConnected()) {
      const province = SEED_PROVINCES.find((p) => p.slug === slug || p.code === req.params.slug);
      if (!province) {
        return res.status(404).json({ error: 'Không tìm thấy tỉnh/thành.' });
      }
      const children = getMemoryDestinations()
        .filter((d) => d.provinceSlug === province.slug)
        .sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));

      return res.json({
        ...province,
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

    return res.json({
      ...province,
      destinationCount: children.length,
      featuredCount: children.filter((c) => c.isFeatured).length,
      destinations: children,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
