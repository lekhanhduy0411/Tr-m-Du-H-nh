import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Feather, Search, X } from 'lucide-react';
import {
  CULTURAL_REGION_LIST,
  CULTURAL_REGION_MAP,
  VIETNAM_64_REGIONS,
} from '../../data/vietnam64Regions';
import { useLanguage } from '../../context/LanguageContext';
import { useSound } from '../../context/SoundContext';
import { EASE_NOIR } from '../../utils/motion';
import { lockScroll, scrollToTarget, unlockScroll } from '../../utils/scroll';
import SplitTextReveal from '../motion/SplitTextReveal';
import VietnamAtlas from '../VietnamAtlas';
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

// Section 3: Interactive 64-Region Exploration Atlas (63 Provinces + 64/64 Hoàng Sa & Trường Sa)
// Organized into 3 clear zones: 7-Region Filter + Search | Brass SVG + 01/64–64/64 Index | Hồi Văn Inspection Panel
export default function Vietnam64AtlasSection({ destinations = [] }) {
  const { lang, t } = useLanguage();
  const { playMicroSfx } = useSound();
  const [searchParams] = useSearchParams();

  const [activeCulturalRegion, setActiveCulturalRegion] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('31/64'); // Default to Thừa Thiên Huế (Cố đô Huế)
  const [selectedSlugOverride, setSelectedSlugOverride] = useState(null);

  // Local contribution modal state
  const [contribOpen, setContribOpen] = useState(false);
  const [contribAuthor, setContribAuthor] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [contribSaved, setContribSaved] = useState(false);

  // Support deep links from DestinationDetail Journey Compass (`/?regionCode=25/64#ban-do-64`)
  useEffect(() => {
    const codeParam = searchParams.get('regionCode');
    if (codeParam && VIETNAM_64_REGIONS.some((r) => r.code === codeParam)) {
      setActiveCulturalRegion('all');
      setSearchQuery('');
      setSelectedCode(codeParam);
      setSelectedSlugOverride(null);
      setTimeout(() => scrollToTarget('#ban-do-64', { offset: -40, duration: 1.1 }), 350);
    }
  }, [searchParams]);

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

  // Dynamically map database/fallback destinations to each of the 64 region codes
  const destinationsByCode = useMemo(() => {
    const map = new Map();
    VIETNAM_64_REGIONS.forEach((r) => map.set(r.code, []));

    destinations.forEach((dest) => {
      let targetCode = dest.provinceCode;
      if (!targetCode) {
        const bySlug = VIETNAM_64_REGIONS.find((r) => r.linkedSlug === dest.slug);
        if (bySlug) {
          targetCode = bySlug.code;
        } else {
          const locNorm = normalizeSearch(dest.location);
          const byLoc = VIETNAM_64_REGIONS.find((r) => locNorm.includes(normalizeSearch(r.name)));
          targetCode = byLoc?.code;
        }
      }
      if (targetCode && map.has(targetCode)) {
        map.get(targetCode).push(dest);
      }
    });
    return map;
  }, [destinations]);

  // Filter 64 regions by 7 cultural regions + quick search
  const visibleRegions = useMemo(() => {
    const q = normalizeSearch(searchQuery);
    return VIETNAM_64_REGIONS.filter((r) => {
      const matchRegion =
        activeCulturalRegion === 'all' || r.culturalRegion === activeCulturalRegion;
      if (!matchRegion) return false;
      if (!q) return true;
      return (
        normalizeSearch(r.name).includes(q) ||
        normalizeSearch(r.code).includes(q) ||
        normalizeSearch(r.signatureLandmark).includes(q)
      );
    });
  }, [activeCulturalRegion, searchQuery]);

  const highlightedCodes = useMemo(
    () => new Set(visibleRegions.map((r) => r.code)),
    [visibleRegions]
  );

  const selectedRegion = useMemo(
    () => VIETNAM_64_REGIONS.find((r) => r.code === selectedCode) || VIETNAM_64_REGIONS[0],
    [selectedCode]
  );

  const linkedDestinations = destinationsByCode.get(selectedRegion.code) || [];
  const activeDetailedDest =
    linkedDestinations.find((d) => d.slug === selectedSlugOverride) ||
    linkedDestinations[0] ||
    null;

  const regionMeta = CULTURAL_REGION_MAP[selectedRegion.culturalRegion];
  const regionDisplayName =
    lang === 'en' ? regionMeta?.labelEn : regionMeta?.labelVi;

  const detailedCodes = useMemo(() => {
    const set = new Set();
    destinationsByCode.forEach((list, code) => {
      if (list.length > 0) set.add(code);
    });
    return set;
  }, [destinationsByCode]);

  const handleSelectRegion = (region) => {
    playMicroSfx('ceramic');
    setSelectedCode(region.code);
    setSelectedSlugOverride(null);
  };

  const handleSubmitContribution = (e) => {
    e.preventDefault();
    if (!contribNote.trim()) return;
    try {
      const existing = JSON.parse(localStorage.getItem(CONTRIBUTION_KEY) || '[]');
      existing.push({
        code: selectedRegion.code,
        regionName: selectedRegion.name,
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

        {/* ZONE 1: 7 Cultural Regions Filter + Quick Province Search */}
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

          <div className="relative w-full lg:w-72 shrink-0">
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

        {/* ZONE 2 & ZONE 3: Brass 64-Region Map + Hồi Văn Inspection Panel */}
        <div className="mt-12 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Column (6 cols): Brass SVG Map + Scrollable 01/64–64/64 Selector */}
          <div className="space-y-5 lg:col-span-6">
            <div className="border border-[var(--border-brass)] bg-[#0B0A09]/75 p-5 sm:p-7">
              <VietnamAtlas
                destinations={destinations}
                regions64={VIETNAM_64_REGIONS}
                detailedCodes={detailedCodes}
                selectedRegionCode={selectedRegion.code}
                highlightedCodes={highlightedCodes}
                onSelectRegion={handleSelectRegion}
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
                    <span>64 vùng miền</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Compact Scrollable 01/64–64/64 Index for exact tapping on Mobile & Desktop */}
            <div className="border border-[var(--border-brass)] bg-[#161412]/70 p-4">
              <div className="mb-3 flex items-center justify-between text-[11px] text-[#968E82]">
                <span className="label-mono !text-[10px] text-[#C9A66B]">
                  01/64 — 64/64 ({visibleRegions.length})
                </span>
                <span className="tabular-meta text-[10px]">{selectedRegion.code}</span>
              </div>

              {visibleRegions.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#968E82]">{t.mapNoMatch}</p>
              ) : (
                <div
                  data-lenis-prevent
                  className="grid max-h-[192px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3"
                >
                  {visibleRegions.map((reg) => {
                    const isSelected = reg.code === selectedRegion.code;
                    const hasDetail = (destinationsByCode.get(reg.code) || []).length > 0;
                    return (
                      <button
                        key={reg.code}
                        type="button"
                        onClick={() => handleSelectRegion(reg)}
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
                          <span className="truncate">{reg.name}</span>
                        </span>
                        <span className="tabular-meta shrink-0 text-[10px] text-[#C9A66B]/80">
                          {reg.code.split('/')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (6 cols): Inspection Panel wrapped in Hồi Văn Corner Frame */}
          <div className="lg:col-span-6">
            <HoiVanCornerFrame>
              <div className="border border-[var(--border-brass)] bg-[#161412] p-6 sm:p-8 lg:p-9">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${selectedRegion.code}-${activeDetailedDest?.slug || 'region'}`}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.7, ease: EASE_NOIR }}
                    className="space-y-6"
                  >
                    {/* Panel Header with Dynamic RegionalMotifBadge */}
                    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-brass)] pb-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="tabular-meta text-xs tracking-[0.2em] text-[#C9A66B]">
                            {selectedRegion.code}
                          </span>
                          <span className="h-px w-5 bg-[#C9A66B]/40" />
                          <span className="label-mono !text-[10px] text-[#968E82]">
                            {regionDisplayName}
                          </span>
                        </div>

                        <h3
                          className="font-editorial mt-3 font-normal leading-[1.15] text-[#EDE8DF]"
                          style={{ fontSize: 'clamp(1.9rem, 3.4vw, 2.8rem)' }}
                        >
                          {activeDetailedDest ? activeDetailedDest.name : selectedRegion.name}
                        </h3>

                        <p className="tabular-meta mt-1.5 text-[11px] tracking-[0.16em] text-[#968E82]">
                          {activeDetailedDest
                            ? `${activeDetailedDest.coordinates} · ${activeDetailedDest.location}`
                            : selectedRegion.coordinates}
                        </p>
                      </div>

                      <RegionalMotifBadge
                        culturalRegion={selectedRegion.culturalRegion}
                        size={34}
                        className="mt-1 opacity-80"
                      />
                    </div>

                    {/* Multi-landmark switcher when a province has >1 detailed dossier (e.g. Trà Vinh 54/64) */}
                    {linkedDestinations.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2">
                        {linkedDestinations.map((item) => {
                          const active = item.slug === activeDetailedDest?.slug;
                          return (
                            <button
                              key={item.slug}
                              type="button"
                              onClick={() => {
                                playMicroSfx('ceramic');
                                setSelectedSlugOverride(item.slug);
                              }}
                              className={`min-h-[38px] border px-3.5 text-xs transition-colors ${
                                active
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

                    {/* CASE 1: Province has a full editorial dossier */}
                    {activeDetailedDest ? (
                      <>
                        <div>
                          <p className="label-mono mb-2.5 !text-[10px] text-[#C9A66B]">
                            {t.mapDayNightLabel}
                          </p>
                          <DayNightSlider
                            dayImage={activeDetailedDest.dayImage}
                            nightImage={activeDetailedDest.nightImage}
                            name={activeDetailedDest.name}
                            compact
                          />
                        </div>

                        <p className="line-clamp-3 text-sm leading-[1.85] font-light text-[#968E82] sm:text-[15px]">
                          {activeDetailedDest.story?.[0] || activeDetailedDest.summary}
                        </p>

                        <div>
                          <p className="label-mono mb-2.5 !text-[10px] text-[#C9A66B]">
                            {t.mapSoundLabel}
                          </p>
                          <SoundscapePlayer type={activeDetailedDest.soundscapeType} />
                        </div>

                        <div className="pt-1">
                          <Link
                            to={`/dia-danh/${activeDetailedDest.slug}`}
                            onClick={() => playMicroSfx('paper')}
                            className="group inline-flex min-h-[48px] w-full items-center justify-between border border-[#C9A66B] px-6 py-3 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors duration-500 hover:bg-[#C9A66B] hover:text-[#0B0A09] sm:w-auto sm:gap-6"
                          >
                            <span>{t.mapOpenDetail}</span>
                            <ArrowRight
                              className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-1"
                              strokeWidth={1.5}
                            />
                          </Link>
                        </div>
                      </>
                    ) : (
                      /* CASE 2: Any of the other provinces / Hoàng Sa & Trường Sa in 64 regions */
                      <>
                        <div className="border-l border-[#C9A66B]/60 bg-[#0B0A09]/60 p-5">
                          <p className="label-mono !text-[10px] text-[#C9A66B]">
                            {t.mapSignatureLabel}
                          </p>
                          <p className="font-editorial mt-3 text-xl leading-[1.45] text-[#EDE8DF] italic sm:text-2xl">
                            {selectedRegion.signatureLandmark}
                          </p>
                        </div>

                        <div>
                          <p className="label-mono mb-2.5 !text-[10px] text-[#C9A66B]">
                            {t.mapSoundLabel}
                          </p>
                          <SoundscapePlayer type={selectedRegion.soundType} />
                        </div>

                        <div className="border-t border-[var(--border-brass)] pt-5">
                          <button
                            type="button"
                            onClick={() => {
                              playMicroSfx('paper');
                              setContribOpen(true);
                            }}
                            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 border border-[var(--border-brass-strong)] px-6 py-3 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors duration-500 hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09] sm:w-auto"
                          >
                            <Feather className="h-4 w-4" strokeWidth={1.5} />
                            <span>{t.mapContributeBtn}</span>
                          </button>
                        </div>
                      </>
                    )}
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
                        {selectedRegion.code} // {selectedRegion.name.toUpperCase()}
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
                          className="inline-flex min-h-[46px] items-center gap-2 border border-[#C9A66B] bg-[#C9A66B] px-6 text-xs font-medium tracking-[0.16em] text-[#0B0A09] uppercase transition-colors hover:bg-[#EDE8DF] hover:border-[#EDE8DF]"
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
