import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchDestinations, fetchProvinces } from '../services/api';
import { FALLBACK_DESTINATIONS } from '../data/fallbackDestinations';
import { ATLAS_VIEWBOX, VIETNAM_64_REGIONS } from '../data/vietnam64Regions';

const DestinationsContext = createContext(null);

const FALLBACK_SLUG_OVERRIDES = {
  '31/64': 'hue',
  '50/64': 'tp-ho-chi-minh',
  '64/64': 'hoang-sa-truong-sa',
};

function slugifyFallback(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function buildFallbackProvinces(destList = FALLBACK_DESTINATIONS) {
  return VIETNAM_64_REGIONS.map((reg) => {
    const slug = FALLBACK_SLUG_OVERRIDES[reg.code] || slugifyFallback(reg.name);
    const children = destList.filter(
      (d) =>
        d.provinceSlug === slug ||
        d.provinceCode === reg.code ||
        (reg.linkedSlugs || []).includes(d.slug)
    );
    return {
      slug,
      code: reg.code,
      name: reg.name,
      region:
        reg.culturalRegion === 'nam-bo'
          ? 'Nam'
          : ['tay-bac', 'dong-bac', 'dbsh'].includes(reg.culturalRegion)
            ? 'Bắc'
            : 'Trung',
      culturalRegion: reg.culturalRegion,
      coordinates: reg.coordinates,
      mapPosition: {
        x: Number(((reg.mapPos.x / ATLAS_VIEWBOX.width) * 100).toFixed(1)),
        y: Number(((reg.mapPos.y / ATLAS_VIEWBOX.height) * 100).toFixed(1)),
      },
      mapPos: reg.mapPos,
      soundscapeType: reg.soundType,
      overview: reg.signatureLandmark,
      bestSeason: reg.bestSeason,
      signatureCuisine: '',
      signatureExperience: reg.signatureExperience,
      goldenMoment: reg.goldenMoment,
      coverImage: reg.images?.[0]?.url || `/images/regions/${slug}-cover.jpg`,
      coverDestinationSlug: reg.images?.[0]?.url ? '' : 'ai-generated',
      imageStatus: 'verified',
      images:
        reg.images?.length > 0
          ? reg.images
          : [
              {
                url: `/images/regions/${slug}-cover.jpg`,
                caption: `${reg.name} — Không gian Di sản Noir Heritage`,
                credit: 'AI Editorial Cover · Trạm Du Hành',
              },
            ],
      destinationCount: children.length,
      featuredCount: children.filter((c) => c.isFeatured).length,
      destinations: children,
    };
  });
}

export function DestinationsProvider({ children }) {
  const [provinces, setProvinces] = useState(() => buildFallbackProvinces(FALLBACK_DESTINATIONS));
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFallback, setIsFallback] = useState(false);
  const [notice, setNotice] = useState('');
  const [initialFetchDone, setInitialFetchDone] = useState(false);

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [provResult, destResult] = await Promise.allSettled([
        fetchProvinces(6000),
        fetchDestinations(6000),
      ]);

      const apiDestinations =
        destResult.status === 'fulfilled' && Array.isArray(destResult.value)
          ? destResult.value
          : null;
      const apiProvinces =
        provResult.status === 'fulfilled' && Array.isArray(provResult.value)
          ? provResult.value
          : null;

      if (apiDestinations && apiDestinations.length > 0) {
        setDestinations(apiDestinations);
        setIsFallback(false);
        setNotice('');

        if (apiProvinces && apiProvinces.length > 0) {
          // Attach exact 360x460 chart coordinates from VIETNAM_64_REGIONS for crisp SVG rendering
          const chartPosByCode = new Map(VIETNAM_64_REGIONS.map((r) => [r.code, r.mapPos]));
          setProvinces(
            apiProvinces.map((p) => ({
              ...p,
              mapPos: chartPosByCode.get(p.code) || {
                x: ((p.mapPosition?.x ?? 50) / 100) * ATLAS_VIEWBOX.width,
                y: ((p.mapPosition?.y ?? 50) / 100) * ATLAS_VIEWBOX.height,
              },
            }))
          );
        } else {
          setProvinces(buildFallbackProvinces(apiDestinations));
        }
      } else {
        setDestinations(FALLBACK_DESTINATIONS);
        setProvinces(buildFallbackProvinces(FALLBACK_DESTINATIONS));
        setIsFallback(true);
        setNotice('Chưa có dữ liệu từ máy chủ — đang hiển thị bộ sưu tập biên tập mẫu.');
      }
    } catch {
      setDestinations((prev) => (prev.length > 0 ? prev : FALLBACK_DESTINATIONS));
      setProvinces((prev) =>
        prev.length > 0 ? prev : buildFallbackProvinces(FALLBACK_DESTINATIONS)
      );
      setIsFallback(true);
      setNotice(
        'Máy chủ đang khởi động hoặc ngoại tuyến — tự động hiển thị lưu trữ biên tập cục bộ.'
      );
    } finally {
      setLoading(false);
      setInitialFetchDone(true);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Curated deep-dive dossiers (isFeatured: true) for uncluttered Hero & default Homepage Gallery
  const featuredDestinations = useMemo(() => {
    const featured = destinations.filter((item) => item.isFeatured === true);
    return featured.length > 0 ? featured : destinations;
  }, [destinations]);

  const getBySlug = useCallback(
    (slug) => destinations.find((item) => item.slug === slug) || null,
    [destinations]
  );

  return (
    <DestinationsContext.Provider
      value={{
        provinces,
        destinations,
        featuredDestinations,
        loading,
        initialFetchDone,
        isFallback,
        notice,
        dismissNotice: () => setNotice(''),
        refreshDestinations: () => loadData({ silent: true }),
        getBySlug,
      }}
    >
      {children}
    </DestinationsContext.Provider>
  );
}

export function useDestinations() {
  const ctx = useContext(DestinationsContext);
  if (!ctx) throw new Error('useDestinations phải được sử dụng bên trong DestinationsProvider');
  return ctx;
}
