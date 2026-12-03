import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Check,
  Compass,
  Feather,
  Images,
  Search,
  Sparkles,
  Sun,
  Utensils,
  X,
} from 'lucide-react';
import {
  CULTURAL_REGION_LIST,
  CULTURAL_REGION_MAP,
  VIETNAM_64_REGIONS,
} from '../../data/vietnam64Regions';
import { useLanguage } from '../../context/LanguageContext';
import { useSound } from '../../context/SoundContext';
import { EASE_NOIR } from '../../utils/motion';
import { lockScroll, scrollToTarget, unlockScroll } from '../../utils/scroll';
import {
  REGION_IMAGES_EVENT,
  REGION_IMAGES_OVERRIDE_KEY,
} from '../../utils/regionImageStore';
import SplitTextReveal from '../motion/SplitTextReveal';
import VietnamAtlas from '../VietnamAtlas';
import SmartImage from '../SmartImage';
import DayNightSlider from '../DayNightSlider';
import SoundscapePlayer from '../SoundscapePlayer';
import DongSonAstrolabe from '../motifs/DongSonAstrolabe';
import HoiVanCornerFrame from '../motifs/HoiVanCornerFrame';
import RegionalMotifBadge from '../motifs/RegionalMotifBadge';

const CONTRIBUTION_KEY = 'noir-heritage-local-contributions';

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function slugifyFallback(str) {
  return normalizeSearch(str)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function RegionPhotoGallery({ region, images, activeIdx, onSelectIdx, t }) {
  const isProvinceVerified = region?.imageStatus === 'verified';
  const safeImages = isProvinceVerified && Array.isArray(images) ? images.filter((i) => i?.url) : [];
  const activePhoto = safeImages[activeIdx] || safeImages[0] || null;

  if (!isProvinceVerified || !activePhoto || !activePhoto.url) {
    return (
      <div className="border border-[var(--border-brass)] bg-[#161412]">
        <SmartImage
          src=""
          imageStatus="missing"
          alt={region.name}
          fallbackTitle={region.name}
          coordinates={region.coordinates}
          fallbackSubtitle={region.overview || region.signatureLandmark}
          aspectClass="aspect-[16/9]"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Primary 16:9 Showcase Frame blending seamlessly into #0B0A09 */}
      <div className="relative aspect-[16/9] w-full overflow-hidden border border-[var(--border-brass)] bg-[#0B0A09]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activePhoto.url}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE_NOIR }}
            className="absolute inset-0"
          >
            <SmartImage
              src={activePhoto.url}
              imageStatus="verified"
              coordinates={region.coordinates}
              alt={activePhoto.caption || region.name}
              fallbackTitle={region.name}
              fallbackSubtitle={activePhoto.caption || region.overview}
              aspectClass="h-full w-full"
              hoverZoom
              instantReveal
            />
          </motion.div>
        </AnimatePresence>

        {/* Bottom dissolve gradient into #0B0A09 */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background: 'linear-gradient(to top, rgba(11,10,9,0.92) 0%, rgba(11,10,9,0) 100%)',
          }}
        />

        <span className="tabular-meta pointer-events-none absolute right-3 bottom-2.5 z-10 text-[10px] tracking-[0.18em] text-[#C9A66B]">
          {String(activeIdx + 1).padStart(2, '0')} / {String(safeImages.length).padStart(2, '0')}
        </span>
      </div>

      {/* Caption & Credit */}
      <div className="space-y-1 border-b border-[var(--border-brass)] pb-3">
        <p className="text-xs leading-relaxed text-[#EDE8DF]/90 sm:text-[13px]">
          {activePhoto.caption || `${region.name} — ${region.overview || region.signatureLandmark}`}
        </p>
        {activePhoto.credit && (
          <p className="tabular-meta truncate text-[10px] tracking-[0.1em] text-[#968E82]">
            {t.mapPhotoCreditPrefix}: {activePhoto.credit}
          </p>
        )}
      </div>

      {/* 2–3 Interactive Thumbnails Strip */}
      {safeImages.length > 1 && (
        <div className="grid grid-cols-3 gap-2.5">
          {safeImages.slice(0, 3).map((img, idx) => {
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={`${img.url}-${idx}`}
                type="button"
                onClick={() => onSelectIdx(idx)}
                aria-pressed={isCurrent}
                aria-label={img.caption || `${region.name} ${idx + 1}`}
                className={`group relative aspect-[16/9] overflow-hidden border transition-all duration-400 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B] ${
                  isCurrent
                    ? 'border-[#C9A66B] opacity-100 ring-1 ring-[#C9A66B]/60'
                    : 'border-[var(--border-brass)] opacity-55 hover:border-[var(--border-brass-strong)] hover:opacity-95'
                }`}
              >
                <SmartImage
                  src={img.url}
                  imageStatus="verified"
                  alt={img.caption || region.name}
                  fallbackTitle={region.name}
                  aspectClass="h-full w-full"
                  compact
                  instantReveal
                />
                <span className="tabular-meta pointer-events-none absolute right-1.5 bottom-1 bg-[#0B0A09]/75 px-1 text-[9px] text-[#C9A66B]">
                  0{idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Section 3: Interactive 2-Tier 64 Heritage Lands & Sea Islands Atlas (01/64 – 64/64 -> 3–4 Landmarks/Province)
export default function Vietnam64AtlasSection({ provinces = [], destinations = [] }) {
  const { lang, t } = useLanguage();
  const { playMicroSfx } = useSound();
  const [searchParams] = useSearchParams();

  const [activeCulturalRegion, setActiveCulturalRegion] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('31/64'); // Default: Thành phố Huế
  const [selectedFeaturedSlug, setSelectedFeaturedSlug] = useState(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [detailViewMode, setDetailViewMode] = useState('daynight'); // 'daynight' | 'gallery'
  const [imageRevision, setImageRevision] = useState(0);

  // Local contribution modal state
  const [contribOpen, setContribOpen] = useState(false);
  const [contribAuthor, setContribAuthor] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [contribSaved, setContribSaved] = useState(false);

  // Listen for live image overrides saved inside /admin
  useEffect(() => {
    const onUpdated = () => setImageRevision((n) => n + 1);
    const onStorage = (e) => {
      if (e.key === REGION_IMAGES_OVERRIDE_KEY) onUpdated();
    };
    window.addEventListener(REGION_IMAGES_EVENT, onUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(REGION_IMAGES_EVENT, onUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Merge API provinces with calibrated chart coordinates & static cultural notes
  const staticByCode = useMemo(
    () => new Map(VIETNAM_64_REGIONS.map((r) => [r.code, r])),
    []
  );

  const provincesSource = useMemo(() => {
    if (Array.isArray(provinces) && provinces.length > 0) {
      return provinces.map((p) => {
        const staticReg = staticByCode.get(p.code);
        return {
          ...staticReg,
          ...p,
          mapPos: p.mapPos || staticReg?.mapPos || { x: 180, y: 230 },
          soundscapeType: p.soundscapeType || staticReg?.soundType || 'heritage',
          overview: p.overview || staticReg?.signatureLandmark || '',
          bestSeason: p.bestSeason || staticReg?.bestSeason || '',
          signatureExperience: p.signatureExperience || staticReg?.signatureExperience || '',
          goldenMoment: p.goldenMoment?.time ? p.goldenMoment : staticReg?.goldenMoment || null,
          images:
            Array.isArray(p.images) && p.images.length > 0
              ? p.images.filter((img) => String(img?.url || '').trim() !== '')
              : [],
          imageStatus:
            Boolean(String(p.coverImage || '').trim()) &&
            (p.imageStatus === 'verified' || Boolean(p.coverDestinationSlug))
              ? 'verified'
              : 'missing',
        };
      });
    }

    return VIETNAM_64_REGIONS.map((r) => {
      const slug =
        r.code === '31/64'
          ? 'hue'
          : r.code === '50/64'
            ? 'tp-ho-chi-minh'
            : r.code === '64/64'
              ? 'hoang-sa-truong-sa'
              : slugifyFallback(r.name);
      const verifiedImgs = Array.isArray(r.images) ? r.images.filter((i) => i?.url) : [];
      const fallbackCover = verifiedImgs[0]?.url || `/images/regions/${slug}-cover.jpg`;
      return {
        ...r,
        slug,
        soundscapeType: r.soundType,
        overview: r.signatureLandmark,
        signatureCuisine: '',
        coverImage: fallbackCover,
        coverDestinationSlug: verifiedImgs.length > 0 ? '' : 'ai-generated',
        imageStatus: 'verified',
        images:
          verifiedImgs.length > 0
            ? verifiedImgs
            : [
                {
                  url: fallbackCover,
                  caption: `${r.name} — Không gian Di sản Noir Heritage`,
                  credit: 'AI Editorial Cover · Trạm Du Hành',
                },
              ],
      };
    });
  }, [provinces, staticByCode]);

  // Support deep links from DestinationDetail Journey Compass (`/?regionCode=25/64#ban-do-64`)
  useEffect(() => {
    const codeParam = searchParams.get('regionCode');
    if (codeParam && provincesSource.some((r) => r.code === codeParam)) {
      setActiveCulturalRegion('all');
      setSearchQuery('');
      setSelectedCode(codeParam);
      setSelectedFeaturedSlug(null);
      setActivePhotoIdx(0);
      const timer = setTimeout(
        () => scrollToTarget('#ban-do-64', { offset: -40, duration: 1.1 }),
        350
      );
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [searchParams, provincesSource]);

  // Lock Lenis while contribution modal is open
  useEffect(() => {
    if (!contribOpen) return undefined;
    lockScroll();
    const onKey = (e) => {
      if (e.key === 'Escape') setContribOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKey);
    };
  }, [contribOpen]);

  // Map 2-tier child destinations to each of the 64 provinces (featured dossiers prioritized first)
  const childrenByCode = useMemo(() => {
    const map = new Map();
    const slugToCode = new Map();

    provincesSource.forEach((p) => {
      map.set(p.code, []);
      if (p.slug) slugToCode.set(p.slug, p.code);
    });

    const addChild = (code, dest) => {
      if (!code || !map.has(code) || !dest?.slug) return;
      const bucket = map.get(code);
      if (!bucket.some((item) => item.slug === dest.slug)) {
        bucket.push(dest);
      }
    };

    destinations.forEach((dest) => {
      let targetCode = null;
      if (dest.provinceSlug && slugToCode.has(dest.provinceSlug)) {
        targetCode = slugToCode.get(dest.provinceSlug);
      } else if (dest.provinceCode && map.has(dest.provinceCode)) {
        targetCode = dest.provinceCode;
      } else {
        const bySlug = provincesSource.find(
          (p) => (p.linkedSlugs || []).includes(dest.slug) || p.linkedSlug === dest.slug
        );
        if (bySlug) {
          targetCode = bySlug.code;
        }
      }
      if (targetCode) addChild(targetCode, dest);
    });

    // Also ensure any embedded child destinations returned by GET /api/provinces are included
    provincesSource.forEach((p) => {
      if (Array.isArray(p.destinations)) {
        p.destinations.forEach((embedded) => addChild(p.code, embedded));
      }
    });

    // Sort children inside each province: isFeatured first
    map.forEach((list) => {
      list.sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
    });

    return map;
  }, [provincesSource, destinations]);

  // Filter 64 provinces by 7 cultural regions + quick search (matches province AND child landmarks)
  const visibleProvinces = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return provincesSource.filter((p) => {
      const matchRegion =
        activeCulturalRegion === 'all' || p.culturalRegion === activeCulturalRegion;
      if (!matchRegion) return false;
      if (!q) return true;
      const children = childrenByCode.get(p.code) || [];
      const childMatch = children.some(
        (c) => normalizeSearch(c.name).includes(q) || normalizeSearch(c.category).includes(q)
      );
      return (
        normalizeSearch(p.name).includes(q) ||
        normalizeSearch(p.code).includes(q) ||
        normalizeSearch(p.overview).includes(q) ||
        normalizeSearch(p.signatureCuisine).includes(q) ||
        normalizeSearch(p.signatureExperience).includes(q) ||
        childMatch
      );
    });
  }, [provincesSource, activeCulturalRegion, searchQuery, childrenByCode]);

  const highlightedCodes = useMemo(
    () => new Set(visibleProvinces.map((r) => r.code)),
    [visibleProvinces]
  );

  const selectedProvince = useMemo(
    () => provincesSource.find((p) => p.code === selectedCode) || provincesSource[0],
    [provincesSource, selectedCode]
  );

  const provinceChildren = useMemo(
    () => childrenByCode.get(selectedProvince?.code) || [],
    [childrenByCode, selectedProvince?.code]
  );

  const featuredChildren = useMemo(
    () => provinceChildren.filter((d) => d.isFeatured === true),
    [provinceChildren]
  );

  const activeFeaturedDest =
    featuredChildren.find((d) => d.slug === selectedFeaturedSlug) ||
    featuredChildren[0] ||
    null;

  // Province cover showcase: always prioritizes province.coverImage (real verified or AI editorial cover)
  const provinceImages = useMemo(() => {
    void imageRevision;
    if (!selectedProvince || selectedProvince.imageStatus !== 'verified') return [];
    const list = [];
    const seen = new Set();
    const pushPhoto = (url, caption, credit) => {
      const clean = String(url || '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      list.push({
        url: clean,
        caption: caption || selectedProvince.name,
        credit:
          credit ||
          (selectedProvince.coverDestinationSlug === 'ai-generated'
            ? 'AI Editorial Cover · Trạm Du Hành'
            : 'Lưu trữ chuẩn Trạm Du Hành'),
      });
    };

    if (selectedProvince.coverImage) {
      const matchingExisting = (selectedProvince.images || []).find(
        (img) => img?.url === selectedProvince.coverImage
      );
      pushPhoto(
        selectedProvince.coverImage,
        matchingExisting?.caption || `${selectedProvince.name} — Không gian Di sản Noir Heritage`,
        matchingExisting?.credit
      );
    }

    if (Array.isArray(selectedProvince.images)) {
      selectedProvince.images.forEach((img) => pushPhoto(img?.url, img?.caption, img?.credit));
    }

    return list.slice(0, 3);
  }, [selectedProvince, imageRevision]);

  useEffect(() => {
    setActivePhotoIdx(0);
  }, [selectedProvince?.code, activeFeaturedDest?.slug]);

  const regionMeta = CULTURAL_REGION_MAP[selectedProvince?.culturalRegion];
  const regionDisplayName = lang === 'en' ? regionMeta?.labelEn : regionMeta?.labelVi;

  // Highlight provinces containing at least one isFeatured: true dossier as r=2 luminous pins
  const detailedCodes = useMemo(() => {
    const set = new Set();
    childrenByCode.forEach((list, code) => {
      if (list.some((d) => d.isFeatured === true)) set.add(code);
    });
    if (set.size === 0) {
      provincesSource.forEach((p) => {
        if (p.featuredCount > 0 || (p.linkedSlugs || []).length > 0) set.add(p.code);
      });
    }
    return set;
  }, [childrenByCode, provincesSource]);

  const handleSelectProvince = (province) => {
    playMicroSfx('ceramic');
    setSelectedCode(province.code);
    setSelectedFeaturedSlug(null);
    setActivePhotoIdx(0);
  };

  const handleSubmitContribution = (e) => {
    e.preventDefault();
    if (!contribNote.trim() || !selectedProvince) return;
    try {
      const existing = JSON.parse(localStorage.getItem(CONTRIBUTION_KEY) || '[]');
      existing.push({
        code: selectedProvince.code,
        regionName: selectedProvince.name,
        author: contribAuthor.trim() || 'Lữ khách ẩn danh',
        note: contribNote.trim(),
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem(CONTRIBUTION_KEY, JSON.stringify(existing));
    } catch {
      // ignore storage errors
    }
    setContribSaved(true);
    setContribAuthor('');
    setContribNote('');
    setTimeout(() => {
      setContribSaved(false);
      setContribOpen(false);
    }, 1800);
  };

  if (!selectedProvince) return null;

  return (
    <section
      id="ban-do-64"
      className="relative overflow-x-clip border-t border-[var(--border-brass)] bg-gradient-to-b from-[#0E1110] to-[#0B0A09] py-24 text-[#EDE8DF] md:py-36"
    >
      {/* Slow-rotating Đông Sơn Bronze Drum astrolabe subtly behind the 64-Region Atlas */}
      <div className="pointer-events-none absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2">
        <DongSonAstrolabe size={620} opacity={0.07} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-6 md:px-12">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="label-mono mb-5 text-[#C9A66B]">{t.mapEyebrow}</p>
          <SplitTextReveal
            as="h2"
            text={t.mapTitle}
            className="font-editorial block font-normal leading-[1.15] tracking-[-0.02em] text-[#EDE8DF]"
            style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
          />
          <p className="mt-5 max-w-2xl text-base leading-[1.85] font-light text-[#968E82]">
            {t.mapSubtitle}
          </p>
        </div>

        {/* ZONE 1: 7 Cultural Regions Filter + Quick Province/Landmark Search */}
        <div className="mt-10 flex flex-col justify-between gap-4 border-y border-[var(--border-brass)] py-5 lg:flex-row lg:items-center">
          <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1">
            <button
              type="button"
              onClick={() => setActiveCulturalRegion('all')}
              className={`min-h-[40px] shrink-0 border px-3.5 text-xs transition-colors duration-300 ${
                activeCulturalRegion === 'all'
                  ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                  : 'border-[var(--border-brass)] text-[#968E82] hover:border-[var(--border-brass-strong)] hover:text-[#EDE8DF]'
              }`}
            >
              {t.mapAllRegions}
            </button>

            {CULTURAL_REGION_LIST.map((reg) => {
              const active = activeCulturalRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setActiveCulturalRegion(reg.id)}
                  className={`min-h-[40px] shrink-0 border px-3.5 text-xs transition-colors duration-300 ${
                    active
                      ? 'border-[#C9A66B] bg-[#161412] text-[#C9A66B]'
                      : 'border-[var(--border-brass)] text-[#968E82] hover:border-[var(--border-brass-strong)] hover:text-[#EDE8DF]'
                  }`}
                >
                  {lang === 'en' ? reg.labelEn : reg.labelVi}
                </button>
              );
            })}
          </div>

          <div className="relative w-full shrink-0 lg:w-72">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#C9A66B]/70"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.mapSearchPlaceholder}
              aria-label={t.mapSearchPlaceholder}
              className="min-h-[42px] w-full border border-[var(--border-brass)] bg-[#161412]/90 pr-8 pl-9 text-xs text-[#EDE8DF] placeholder:text-[#968E82]/70 focus:border-[#C9A66B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#968E82] hover:text-[#EDE8DF]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {/* ZONE 2 & ZONE 3: Antique Nautical Chart + 2-Tier Province & Landmarks Panel */}
        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Column (5 cols on lg / 6 cols balanced): Brass SVG Map + Scrollable 01/64–64/64 Index */}
          <div className="space-y-5 lg:col-span-5">
            <div className="border border-[var(--border-brass)] bg-[#0B0A09]/75 p-5 sm:p-7">
              <VietnamAtlas
                destinations={destinations}
                regions64={provincesSource}
                detailedCodes={detailedCodes}
                selectedRegionCode={selectedProvince.code}
                highlightedCodes={highlightedCodes}
                onSelectRegion={handleSelectProvince}
              />

              {/* Compact Legend */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-brass)] pt-4 text-[10px] text-[#968E82]">
                <span className="label-mono !text-[10px]">{t.mapSovereignty}</span>
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full border border-[#C9A66B] bg-[#EDE8DF]" />
                    <span>{t.mapDetailedBadge}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C9A66B]/60" />
                    <span>64 vùng đất</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Scrollable 01/64–64/64 Index */}
            <div className="border border-[var(--border-brass)] bg-[#161412]/70 p-4">
              <div className="mb-3 flex items-center justify-between text-[11px] text-[#968E82]">
                <span className="label-mono !text-[10px] text-[#C9A66B]">
                  01/64 — 64/64 ({visibleProvinces.length})
                </span>
                <span className="tabular-meta text-[10px]">{selectedProvince.code}</span>
              </div>

              {visibleProvinces.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#968E82]">{t.mapNoMatch}</p>
              ) : (
                <div
                  data-lenis-prevent
                  className="noir-thin-scroll grid max-h-[232px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-2"
                >
                  {visibleProvinces.map((prov) => {
                    const isSelected = prov.code === selectedProvince.code;
                    const hasDetail = detailedCodes.has(prov.code);
                    const childCount = (childrenByCode.get(prov.code) || []).length;
                    return (
                      <button
                        key={prov.code}
                        type="button"
                        onClick={() => handleSelectProvince(prov)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[40px] items-center justify-between gap-2 border px-2.5 py-1.5 text-left text-xs transition-colors ${
                          isSelected
                            ? 'border-[#C9A66B] bg-[#0B0A09] text-[#EDE8DF]'
                            : 'border-[var(--border-brass)] bg-transparent text-[#968E82] hover:border-[var(--border-brass-strong)] hover:text-[#EDE8DF]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5 truncate">
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              hasDetail
                                ? 'bg-[#8C3B2B] ring-1 ring-[#C9A66B]'
                                : isSelected
                                  ? 'bg-[#C9A66B]'
                                  : 'bg-[#C9A66B]/30'
                            }`}
                          />
                          <span className="truncate">{prov.name}</span>
                        </span>
                        <span className="tabular-meta shrink-0 text-[10px] text-[#C9A66B]/80">
                          {childCount > 0 ? `${prov.code.split('/')[0]}·${childCount}` : prov.code.split('/')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (7 cols): 2-Tier Province Dossier + 3–4 Curated Child Landmarks */}
          <div className="lg:col-span-7">
            <HoiVanCornerFrame>
              <div className="border border-[var(--border-brass)] bg-[#161412] p-5 sm:p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedProvince.code}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.55, ease: EASE_NOIR }}
                    className="space-y-6"
                  >
                    {/* Tier 1 Header: Province Identity */}
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-brass)] pb-5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="tabular-meta text-xs tracking-[0.2em] text-[#C9A66B]">
                            {selectedProvince.code}
                          </span>
                          <span className="h-px w-4 bg-[#C9A66B]/40" />
                          <span className="label-mono !text-[10px] text-[#968E82]">
                            {regionDisplayName}
                          </span>
                          {provinceChildren.length > 0 && (
                            <span className="tabular-meta border border-[var(--border-brass)] bg-[#0B0A09]/70 px-2 py-0.5 text-[10px] text-[#C9A66B]">
                              {provinceChildren.length} {t.menuSavedUnit}
                            </span>
                          )}
                        </div>

                        <h3
                          className="font-editorial mt-3 font-normal leading-[1.15] text-[#EDE8DF]"
                          style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)' }}
                        >
                          {selectedProvince.name}
                        </h3>

                        <p className="tabular-meta mt-1.5 text-[11px] tracking-[0.15em] text-[#968E82]">
                          {selectedProvince.coordinates}
                        </p>
                      </div>

                      <RegionalMotifBadge
                        culturalRegion={selectedProvince.culturalRegion}
                        size={36}
                        className="mt-1 shrink-0 opacity-85"
                      />
                    </div>

                    {/* Visual Showcase: Day/Night Slider (for provinces with featured dossier) or 3 Local Province Photos */}
                    {activeFeaturedDest ? (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div
                            role="tablist"
                            aria-label="Chế độ xem hình ảnh"
                            className="inline-flex border border-[var(--border-brass)] bg-[#0B0A09]/70 p-0.5"
                          >
                            <button
                              type="button"
                              role="tab"
                              aria-selected={detailViewMode === 'daynight'}
                              onClick={() => {
                                playMicroSfx('paper');
                                setDetailViewMode('daynight');
                              }}
                              className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 text-[11px] tracking-[0.1em] uppercase transition-colors ${
                                detailViewMode === 'daynight'
                                  ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                                  : 'text-[#968E82] hover:text-[#EDE8DF]'
                              }`}
                            >
                              <Sun className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>{t.mapDayNightLabel}</span>
                            </button>
                            <button
                              type="button"
                              role="tab"
                              aria-selected={detailViewMode === 'gallery'}
                              onClick={() => {
                                playMicroSfx('paper');
                                setDetailViewMode('gallery');
                              }}
                              className={`inline-flex min-h-[36px] items-center gap-1.5 px-3 text-[11px] tracking-[0.1em] uppercase transition-colors ${
                                detailViewMode === 'gallery'
                                  ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                                  : 'text-[#968E82] hover:text-[#EDE8DF]'
                              }`}
                            >
                              <Images className="h-3.5 w-3.5" strokeWidth={1.5} />
                              <span>{t.mapGalleryTabLabel}</span>
                            </button>
                          </div>

                          {/* Featured dossier switcher when a province has >1 featured item (e.g. Trà Vinh) */}
                          {detailViewMode === 'daynight' && featuredChildren.length > 1 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {featuredChildren.map((item) => {
                                const isCurrent = item.slug === activeFeaturedDest.slug;
                                return (
                                  <button
                                    key={item.slug}
                                    type="button"
                                    onClick={() => {
                                      playMicroSfx('ceramic');
                                      setSelectedFeaturedSlug(item.slug);
                                    }}
                                    className={`min-h-[34px] border px-2.5 text-[11px] transition-colors ${
                                      isCurrent
                                        ? 'border-[#C9A66B] bg-[#8C3B2B] text-[#EDE8DF]'
                                        : 'border-[var(--border-brass)] text-[#968E82] hover:border-[#C9A66B] hover:text-[#EDE8DF]'
                                    }`}
                                  >
                                    {item.name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {detailViewMode === 'daynight' ? (
                          <DayNightSlider
                            dayImage={
                              activeFeaturedDest.imageStatus === 'verified'
                                ? activeFeaturedDest.dayImage
                                : ''
                            }
                            nightImage={
                              activeFeaturedDest.imageStatus === 'verified'
                                ? activeFeaturedDest.nightImage
                                : ''
                            }
                            imageStatus={activeFeaturedDest.imageStatus}
                            coordinates={activeFeaturedDest.coordinates}
                            name={activeFeaturedDest.name}
                            compact
                          />
                        ) : (
                          <RegionPhotoGallery
                            region={selectedProvince}
                            images={provinceImages}
                            activeIdx={activePhotoIdx}
                            onSelectIdx={(idx) => {
                              playMicroSfx('paper');
                              setActivePhotoIdx(idx);
                            }}
                            t={t}
                          />
                        )}
                      </div>
                    ) : (
                      <RegionPhotoGallery
                        region={selectedProvince}
                        images={provinceImages}
                        activeIdx={activePhotoIdx}
                        onSelectIdx={(idx) => {
                          playMicroSfx('paper');
                          setActivePhotoIdx(idx);
                        }}
                        t={t}
                      />
                    )}

                    {/* Tier 1 Overview & Cultural Notes */}
                    {selectedProvince.overview && (
                      <p className="text-sm leading-[1.85] font-light text-[#EDE8DF]/88 sm:text-[15px]">
                        {selectedProvince.overview}
                      </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 border-l border-[#C9A66B]/60 bg-[#0B0A09]/55 p-4 sm:p-5">
                      {selectedProvince.goldenMoment?.time && (
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="label-mono inline-flex items-center gap-1.5 !text-[10px] text-[#C9A66B]">
                              <Sun className="h-3 w-3" strokeWidth={1.5} />
                              <span>{t.mapGoldenMomentLabel}</span>
                            </span>
                            <span className="tabular-meta text-[11px] tracking-[0.14em] text-[#C9A66B]">
                              {selectedProvince.goldenMoment.time}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs leading-[1.8] text-[#EDE8DF]/85 sm:text-[13px]">
                            {selectedProvince.goldenMoment.description ||
                              selectedProvince.goldenMoment.title}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-brass)] pt-3 sm:grid-cols-2">
                        <div>
                          <p className="label-mono inline-flex items-center gap-1.5 !text-[9.5px] text-[#968E82]">
                            <Calendar className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
                            <span>{t.mapBestSeasonLabel}</span>
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-[#EDE8DF]/85">
                            {selectedProvince.bestSeason}
                          </p>
                        </div>

                        {selectedProvince.signatureCuisine ? (
                          <div>
                            <p className="label-mono inline-flex items-center gap-1.5 !text-[9.5px] text-[#968E82]">
                              <Utensils className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
                              <span>{t.mapCuisineLabel}</span>
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#EDE8DF]/85">
                              {selectedProvince.signatureCuisine}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="label-mono inline-flex items-center gap-1.5 !text-[9.5px] text-[#968E82]">
                              <Sparkles className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
                              <span>{t.mapExperienceLabel}</span>
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#968E82]">
                              {selectedProvince.signatureExperience}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tier 2: 3–4 Curated Child Destinations belonging to this Province */}
                    <div className="space-y-3.5 border-t border-[var(--border-brass)] pt-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="label-mono inline-flex items-center gap-2 !text-[10.5px] text-[#C9A66B]">
                          <Compass className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>{t.mapProvinceChildrenTitle}</span>
                        </p>
                        <span className="tabular-meta text-[11px] tracking-[0.16em] text-[#968E82]">
                          {String(
                            provinceChildren.length || (selectedProvince.landmarks || []).length
                          ).padStart(2, '0')}
                        </span>
                      </div>

                      {provinceChildren.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {provinceChildren.map((child) => {
                            const isChildVerified =
                              child.imageStatus === 'verified' &&
                              Boolean(String(child.heroImage || '').trim());
                            return (
                              <Link
                                key={child.slug}
                                to={`/destination/${child.slug}`}
                                onClick={() => playMicroSfx('paper')}
                                className={`group flex min-w-0 flex-col overflow-hidden border bg-[#0B0A09] transition-colors duration-500 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B] ${
                                  child.isFeatured
                                    ? 'border-[#C9A66B]/65 hover:border-[#C9A66B]'
                                    : 'border-[var(--border-brass)] hover:border-[#C9A66B]'
                                }`}
                              >
                                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#161412]">
                                  <SmartImage
                                    src={isChildVerified ? child.heroImage : ''}
                                    imageStatus={isChildVerified ? 'verified' : child.imageStatus || 'missing'}
                                    alt={child.name}
                                    fallbackTitle={child.name}
                                    coordinates={child.coordinates || selectedProvince.coordinates}
                                    fallbackSubtitle={selectedProvince.name}
                                    aspectClass="h-full w-full"
                                    hoverZoom={isChildVerified}
                                    instantReveal
                                    compact
                                  />
                                  {isChildVerified && (
                                    <div
                                      aria-hidden="true"
                                      className="pointer-events-none absolute inset-0"
                                      style={{
                                        background:
                                          'linear-gradient(to top, rgba(11,10,9,0.78) 0%, rgba(11,10,9,0.08) 55%, rgba(11,10,9,0.45) 100%)',
                                      }}
                                    />
                                  )}

                                  <span className="tabular-meta pointer-events-none absolute top-2.5 left-2.5 z-20 border border-[var(--border-brass)] bg-[#0B0A09]/85 px-2 py-0.5 text-[9.5px] tracking-[0.12em] text-[#EDE8DF]/90 uppercase">
                                    {child.category || 'Di sản'}
                                  </span>

                                  {child.isFeatured && (
                                    <span className="pointer-events-none absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 bg-[#C9A66B] px-2 py-0.5 text-[9.5px] font-medium tracking-[0.1em] text-[#0B0A09] uppercase">
                                      <Sparkles className="h-2.5 w-2.5" strokeWidth={2} />
                                      <span>{t.mapFeaturedBadge}</span>
                                    </span>
                                  )}
                                </div>

                                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5">
                                  <div className="min-w-0">
                                    <h4 className="font-editorial truncate text-lg leading-snug font-normal text-[#EDE8DF] transition-colors duration-300 group-hover:text-[#C9A66B]">
                                      {child.name}
                                    </h4>
                                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#968E82]">
                                      {child.summary || child.location}
                                    </p>
                                  </div>

                                  <div className="flex items-center justify-between border-t border-[var(--border-brass)]/60 pt-2 text-[10px] tracking-[0.14em] text-[#C9A66B] uppercase">
                                    <span>{t.detailOpenDossier}</span>
                                    <ArrowRight
                                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                                      strokeWidth={1.5}
                                    />
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          {(selectedProvince.landmarks || []).map((lm, idx) => (
                            <div
                              key={`${selectedProvince.code}-lm-${idx}`}
                              className="border border-[var(--border-brass)] bg-[#0B0A09]/60 p-3"
                            >
                              <p className="font-editorial text-sm text-[#EDE8DF]">{lm.name}</p>
                              <p className="mt-1 text-[11px] leading-relaxed text-[#968E82]">
                                {lm.note}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Regional Soundscape */}
                    <div>
                      <p className="label-mono mb-2.5 !text-[10px] text-[#C9A66B]">
                        {t.mapSoundLabel}
                      </p>
                      <SoundscapePlayer type={selectedProvince.soundscapeType} />
                    </div>

                    {/* Contribute Local Perspective CTA */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-brass)] pt-5">
                      <button
                        type="button"
                        onClick={() => {
                          playMicroSfx('paper');
                          setContribOpen(true);
                        }}
                        className="inline-flex min-h-[46px] items-center justify-center gap-2.5 border border-[var(--border-brass-strong)] px-5 py-2.5 text-xs tracking-[0.16em] text-[#968E82] uppercase transition-colors duration-500 hover:border-[#C9A66B] hover:text-[#EDE8DF]"
                      >
                        <Feather className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                        <span>{t.mapContributeBtn}</span>
                      </button>

                      {activeFeaturedDest && (
                        <Link
                          to={`/destination/${activeFeaturedDest.slug}`}
                          onClick={() => playMicroSfx('paper')}
                          className="group inline-flex min-h-[46px] items-center gap-3 border border-[#C9A66B] px-5 py-2.5 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors duration-500 hover:bg-[#C9A66B] hover:text-[#0B0A09]"
                        >
                          <span>{activeFeaturedDest.name}</span>
                          <ArrowRight
                            className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1"
                            strokeWidth={1.5}
                          />
                        </Link>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </HoiVanCornerFrame>
          </div>
        </div>
      </div>

      {/* Modal: Contribute Local Perspective (saved gracefully to localStorage) */}
      <AnimatePresence>
        {contribOpen && (
          <motion.div
            key="contrib-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE_NOIR }}
            onClick={() => setContribOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={t.mapContributeTitle}
            data-lenis-prevent
            className="fixed inset-0 z-[75] flex items-center justify-center bg-[#0B0A09]/85 p-5 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.5, ease: EASE_NOIR }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg"
            >
              <HoiVanCornerFrame>
                <div className="border border-[var(--border-brass-strong)] bg-[#161412] p-6 sm:p-8">
                  <div className="flex items-start justify-between gap-4 border-b border-[var(--border-brass)] pb-4">
                    <div>
                      <p className="tabular-meta text-[11px] tracking-[0.2em] text-[#C9A66B]">
                        {selectedProvince.code} // {selectedProvince.name.toUpperCase()}
                      </p>
                      <h3 className="font-editorial mt-2 text-2xl font-normal text-[#EDE8DF]">
                        {t.mapContributeTitle}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setContribOpen(false)}
                      aria-label={t.menuClose}
                      className="flex h-10 w-10 items-center justify-center border border-[var(--border-brass)] text-[#968E82] hover:border-[#C9A66B] hover:text-[#EDE8DF]"
                    >
                      <X className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  {contribSaved ? (
                    <div className="py-10 text-center">
                      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center border border-[#C9A66B] text-[#C9A66B]">
                        <Check className="h-5 w-5" strokeWidth={1.5} />
                      </div>
                      <p className="font-editorial text-xl text-[#EDE8DF]">{t.mapContributeThanks}</p>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitContribution} className="mt-5 space-y-4">
                      <p className="text-xs leading-relaxed text-[#968E82]">
                        {t.mapContributeSubtitle}
                      </p>

                      <input
                        type="text"
                        value={contribAuthor}
                        onChange={(e) => setContribAuthor(e.target.value)}
                        placeholder={t.mapContributeNamePlaceholder}
                        className="min-h-[44px] w-full border border-[var(--border-brass)] bg-[#0B0A09] px-3.5 text-sm text-[#EDE8DF] placeholder:text-[#968E82]/60 focus:border-[#C9A66B] focus:outline-none"
                      />

                      <textarea
                        rows={4}
                        required
                        value={contribNote}
                        onChange={(e) => setContribNote(e.target.value)}
                        placeholder={t.mapContributeNotePlaceholder}
                        className="w-full border border-[var(--border-brass)] bg-[#0B0A09] p-3.5 text-sm leading-relaxed text-[#EDE8DF] placeholder:text-[#968E82]/60 focus:border-[#C9A66B] focus:outline-none"
                      />

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          className="inline-flex min-h-[46px] items-center gap-2 border border-[#C9A66B] bg-[#C9A66B] px-6 text-xs font-medium tracking-[0.16em] text-[#0B0A09] uppercase transition-colors hover:border-[#EDE8DF] hover:bg-[#EDE8DF]"
                        >
                          <span>{t.mapContributeSubmit}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </HoiVanCornerFrame>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
