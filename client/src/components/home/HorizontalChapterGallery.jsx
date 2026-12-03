import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
  ChevronDown,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { MOOD_OPTIONS, MONTH_LABELS } from '../../data/fallbackDestinations';
import { inferCulturalRegion } from '../../data/vietnam64Regions';
import { useJournal } from '../../context/JournalContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSound } from '../../context/SoundContext';
import { EASE_NOIR } from '../../utils/motion';
import { toRoman } from '../../utils/format';
import SmartImage from '../SmartImage';
import SplitTextReveal from '../motion/SplitTextReveal';
import ThuyBaDivider from '../motifs/ThuyBaDivider';
import RegionalMotifBadge from '../motifs/RegionalMotifBadge';

const ALL_MOOD = '__ALL__';
const DRAG_CLICK_THRESHOLD_PX = 6;

function ChapterMuseumCard({ dest, originalIndex }) {
  const { isSaved, toggleSaved } = useJournal();
  const { t } = useLanguage();
  const { playMicroSfx } = useSound();
  const saved = isSaved(dest.slug);
  const roman = toRoman(originalIndex + 1);
  const culturalRegion = inferCulturalRegion(dest);

  const isImageVerified =
    dest.imageStatus === 'verified' && Boolean(String(dest.heroImage || '').trim());

  return (
    <article
      data-chapter-card
      className="lacquer-sheen group relative aspect-[3/4] w-[80vw] max-w-[430px] shrink-0 overflow-hidden bg-[#161412] select-none sm:w-[48vw] md:w-[39vw] lg:w-[31vw] xl:w-[28vw]"
    >
      <Link
        to={`/destination/${dest.slug}`}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onClick={() => playMicroSfx('paper')}
        className="relative block h-full w-full focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B]"
      >
        <SmartImage
          src={isImageVerified ? dest.heroImage : ''}
          imageStatus={isImageVerified ? 'verified' : dest.imageStatus || 'missing'}
          coordinates={dest.coordinates}
          alt={dest.name}
          fallbackTitle={dest.name}
          fallbackSubtitle={dest.location}
          aspectClass="h-full w-full"
          hoverZoom={isImageVerified}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border border-[var(--border-brass)] transition-colors duration-700 group-hover:border-[var(--border-brass-strong)]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(11,10,9,0.94) 0%, rgba(11,10,9,0.34) 46%, rgba(11,10,9,0.12) 100%)',
          }}
        />

        {/* Subtle regional emblem, province code & category badge at top-left */}
        <div className="pointer-events-none absolute top-5 left-5 flex flex-wrap items-center gap-2 opacity-85">
          <RegionalMotifBadge culturalRegion={culturalRegion} size={22} />
          {dest.provinceCode && (
            <span className="tabular-meta text-[10px] tracking-[0.18em] text-[#C9A66B]">
              {dest.provinceCode}
            </span>
          )}
          {dest.category && (
            <span className="border border-[var(--border-brass)] bg-[#0B0A09]/75 px-2 py-0.5 text-[9.5px] tracking-[0.12em] text-[#EDE8DF]/85 uppercase">
              {dest.category}
            </span>
          )}
        </div>

        {/* Bottom-left solemn typography */}
        <div className="pointer-events-none absolute right-6 bottom-6 left-6 sm:right-7 sm:bottom-7 sm:left-7">
          <span className="font-editorial block text-4xl text-[#C9A66B] italic sm:text-5xl">
            {roman}
          </span>
          <p className="tabular-meta mt-3 truncate text-[11px] tracking-[0.16em] text-[#968E82] uppercase">
            <span>{dest.location}</span>
            <span aria-hidden="true" className="mx-2 text-[#C9A66B]/60">
              •
            </span>
            <span>{dest.bestSeason}</span>
          </p>
          <h3 className="font-editorial mt-2 text-2xl leading-[1.15] font-normal text-[#EDE8DF] sm:text-3xl lg:text-4xl">
            {dest.name}
          </h3>
        </div>
      </Link>

      {/* Top-right Bookmark button (>= 44x44px) */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          playMicroSfx('ceramic');
          toggleSaved(dest.slug);
        }}
        aria-label={saved ? `${t.bookmarkSaved}: ${dest.name}` : `${t.bookmarkSave}: ${dest.name}`}
        aria-pressed={saved}
        className={`absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center border backdrop-blur-md transition-colors duration-500 ${
          saved
            ? 'border-[#C9A66B] bg-[#8C3B2B] text-[#EDE8DF]'
            : 'border-[var(--border-brass)] bg-[#0B0A09]/60 text-[#EDE8DF]/80 hover:border-[#C9A66B] hover:text-[#C9A66B]'
        }`}
      >
        {saved ? (
          <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} />
        ) : (
          <Bookmark className="h-4 w-4" strokeWidth={1.5} />
        )}
      </button>
    </article>
  );
}

// Section 4: Free Horizontal Drag & Swipe Heritage Collection (zero vertical scroll-lock)
// Prioritizes isFeatured dossiers by default, with Province filter and full-catalog toggle.
export default function HorizontalChapterGallery({
  provinces = [],
  destinations = [],
  featuredDestinations = null,
}) {
  const { t } = useLanguage();
  const { playMicroSfx } = useSound();

  const [scope, setScope] = useState('featured'); // 'featured' | 'all'
  const [selectedProvinceSlug, setSelectedProvinceSlug] = useState('');
  const [selectedMood, setSelectedMood] = useState(ALL_MOOD);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [monthOpen, setMonthOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [scrollState, setScrollState] = useState({
    progress: 0,
    hasOverflow: false,
    canPrev: false,
    canNext: false,
  });

  const popoverRef = useRef(null);
  const scrollerRef = useRef(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    velocity: 0,
    didDrag: false,
    inertiaRaf: 0,
  });

  const currentMonth = useMemo(() => new Date().getMonth() + 1, []);

  const featuredPool = useMemo(() => {
    if (Array.isArray(featuredDestinations) && featuredDestinations.length > 0) {
      return featuredDestinations;
    }
    const explicit = destinations.filter((d) => d.isFeatured === true);
    return explicit.length > 0 ? explicit : destinations;
  }, [destinations, featuredDestinations]);

  const hasExtendedCatalog = destinations.length > featuredPool.length;
  const activePool = useMemo(() => {
    if (selectedProvinceSlug) {
      return destinations.filter((d) => d.provinceSlug === selectedProvinceSlug);
    }
    return scope === 'all' && hasExtendedCatalog ? destinations : featuredPool;
  }, [selectedProvinceSlug, scope, hasExtendedCatalog, destinations, featuredPool]);

  const provinceCountMap = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => {
      if (d.provinceSlug) {
        map.set(d.provinceSlug, (map.get(d.provinceSlug) || 0) + 1);
      }
    });
    return map;
  }, [destinations]);

  const indexMap = useMemo(() => {
    const map = new Map();
    activePool.forEach((d, idx) => map.set(d.slug, idx));
    return map;
  }, [activePool]);

  const filtered = useMemo(() => {
    return activePool.filter((item) => {
      const matchMood = selectedMood === ALL_MOOD || (item.moods || []).includes(selectedMood);
      const matchMonth = selectedMonth === null || (item.bestMonths || []).includes(selectedMonth);
      return matchMood && matchMonth;
    });
  }, [activePool, selectedMood, selectedMonth]);

  const syncScrollMetrics = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const hasOverflow = maxScroll > 2;
    const progress = hasOverflow ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 0;
    const canPrev = hasOverflow && el.scrollLeft > 2;
    const canNext = hasOverflow && el.scrollLeft < maxScroll - 2;

    setScrollState((prev) => {
      if (
        Math.abs(prev.progress - progress) < 0.002 &&
        prev.hasOverflow === hasOverflow &&
        prev.canPrev === canPrev &&
        prev.canNext === canNext
      ) {
        return prev;
      }
      return { progress, hasOverflow, canPrev, canNext };
    });
  }, []);

  const cancelInertia = useCallback(() => {
    if (dragRef.current.inertiaRaf) {
      cancelAnimationFrame(dragRef.current.inertiaRaf);
      dragRef.current.inertiaRaf = 0;
    }
  }, []);

  const startInertia = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    cancelInertia();

    const step = () => {
      const v = dragRef.current.velocity;
      if (Math.abs(v) < 0.35) {
        dragRef.current.velocity = 0;
        dragRef.current.inertiaRaf = 0;
        syncScrollMetrics();
        return;
      }
      const prevLeft = el.scrollLeft;
      el.scrollLeft += v;
      if (el.scrollLeft === prevLeft) {
        dragRef.current.velocity = 0;
        dragRef.current.inertiaRaf = 0;
        syncScrollMetrics();
        return;
      }
      dragRef.current.velocity = v * 0.92;
      syncScrollMetrics();
      dragRef.current.inertiaRaf = requestAnimationFrame(step);
    };

    if (Math.abs(dragRef.current.velocity) > 0.6) {
      dragRef.current.inertiaRaf = requestAnimationFrame(step);
    }
  }, [cancelInertia, syncScrollMetrics]);

  // Cleanup inertia rAF on unmount
  useEffect(() => () => cancelInertia(), [cancelInertia]);

  // Reset horizontal position & re-measure when filters or dataset change
  useEffect(() => {
    cancelInertia();
    const el = scrollerRef.current;
    if (el) {
      el.scrollLeft = 0;
    }
    const raf = requestAnimationFrame(syncScrollMetrics);
    return () => cancelAnimationFrame(raf);
  }, [
    filtered.length,
    scope,
    selectedProvinceSlug,
    selectedMood,
    selectedMonth,
    cancelInertia,
    syncScrollMetrics,
  ]);

  // Observe track & viewport resize for responsive overflow detection
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    syncScrollMetrics();
    const ro = new ResizeObserver(syncScrollMetrics);
    ro.observe(el);
    window.addEventListener('resize', syncScrollMetrics);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncScrollMetrics);
    };
  }, [syncScrollMetrics, filtered.length]);

  // Month popover outside click / Escape
  useEffect(() => {
    if (!monthOpen) return undefined;
    const onPointerDown = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) setMonthOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMonthOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [monthOpen]);

  // Mouse drag with inertia (Desktop)
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button')) return;
    const el = scrollerRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 2) return;

    cancelInertia();
    dragRef.current.active = true;
    dragRef.current.startX = e.clientX;
    dragRef.current.lastX = e.clientX;
    dragRef.current.startScrollLeft = el.scrollLeft;
    dragRef.current.velocity = 0;
    dragRef.current.didDrag = false;
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;

    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > DRAG_CLICK_THRESHOLD_PX) {
      dragRef.current.didDrag = true;
    }

    const delta = dragRef.current.lastX - e.clientX;
    dragRef.current.velocity = dragRef.current.velocity * 0.65 + delta * 0.35;
    dragRef.current.lastX = e.clientX;

    el.scrollLeft = dragRef.current.startScrollLeft - dx;
    syncScrollMetrics();
  };

  const finishDrag = useCallback(() => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    startInertia();
  }, [startInertia]);

  // Safety listener if mouse button is released outside container
  useEffect(() => {
    if (!isDragging) return undefined;
    window.addEventListener('mouseup', finishDrag);
    return () => window.removeEventListener('mouseup', finishDrag);
  }, [isDragging, finishDrag]);

  // Prevent accidental Link clicks after dragging beyond 6px
  const handleClickCapture = (e) => {
    if (dragRef.current.didDrag) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.didDrag = false;
    }
  };

  // Smooth step scroll via Prev / Next circular buttons
  const handleStep = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    cancelInertia();
    playMicroSfx('paper');
    const firstCard = el.querySelector('[data-chapter-card]');
    const stepDistance = firstCard ? firstCard.getBoundingClientRect().width + 28 : el.clientWidth * 0.72;
    el.scrollBy({
      left: direction * stepDistance,
      behavior: 'smooth',
    });
  };

  const resetFilters = () => {
    setSelectedProvinceSlug('');
    setSelectedMood(ALL_MOOD);
    setSelectedMonth(null);
    setMonthOpen(false);
  };

  const hasFilter =
    Boolean(selectedProvinceSlug) || selectedMood !== ALL_MOOD || selectedMonth !== null;

  return (
    <section
      id="tuyen-tap"
      className="relative bg-[#0B0A09] pt-10 pb-20 text-[#EDE8DF] md:pt-14 md:pb-28"
    >
      <ThuyBaDivider className="mb-16 md:mb-24" />

      {/* Header, Dynamic Count, Navigation Arrows & Single-Row Filter Bar */}
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-3xl">
            <p className="label-mono mb-5 text-[#C9A66B]">
              {t.galleryEyebrow} — {String(filtered.length).padStart(2, '0')}
            </p>
            <SplitTextReveal
              as="h2"
              text={t.galleryTitle}
              className="font-editorial block font-normal leading-[1.15] tracking-[-0.02em] text-[#EDE8DF]"
              style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)' }}
            />

            {/* Scope Toggle + Quick Filter by Province (64 Provinces) */}
            {(hasExtendedCatalog || provinces.length > 0) && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {hasExtendedCatalog && (
                  <div
                    role="tablist"
                    aria-label="Phạm vi tuyển tập"
                    className="inline-flex border border-[var(--border-brass)] bg-[#161412]/80 p-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={scope === 'featured' && !selectedProvinceSlug}
                      onClick={() => {
                        playMicroSfx('paper');
                        setSelectedProvinceSlug('');
                        setScope('featured');
                      }}
                      className={`min-h-[38px] px-4 text-xs tracking-[0.1em] uppercase transition-colors ${
                        scope === 'featured' && !selectedProvinceSlug
                          ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                          : 'text-[#968E82] hover:text-[#EDE8DF]'
                      }`}
                    >
                      {t.galleryScopeFeatured} ({String(featuredPool.length).padStart(2, '0')})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={scope === 'all' && !selectedProvinceSlug}
                      onClick={() => {
                        playMicroSfx('paper');
                        setSelectedProvinceSlug('');
                        setScope('all');
                      }}
                      className={`min-h-[38px] px-4 text-xs tracking-[0.1em] uppercase transition-colors ${
                        scope === 'all' && !selectedProvinceSlug
                          ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                          : 'text-[#968E82] hover:text-[#EDE8DF]'
                      }`}
                    >
                      {t.galleryScopeAll} ({destinations.length})
                    </button>
                  </div>
                )}

                {provinces.length > 0 && (
                  <select
                    value={selectedProvinceSlug}
                    onChange={(e) => {
                      playMicroSfx('paper');
                      setSelectedProvinceSlug(e.target.value);
                    }}
                    aria-label={t.galleryAllProvinces}
                    className={`min-h-[42px] max-w-[260px] border px-3 text-xs transition-colors focus:border-[#C9A66B] focus:outline-none ${
                      selectedProvinceSlug
                        ? 'border-[#C9A66B] bg-[#161412] text-[#C9A66B]'
                        : 'border-[var(--border-brass)] bg-[#161412]/80 text-[#EDE8DF]/85 hover:border-[#C9A66B]'
                    }`}
                  >
                    <option value="">{t.galleryAllProvinces}</option>
                    {provinces.map((prov) => {
                      const count = provinceCountMap.get(prov.slug) || prov.destinationCount || 0;
                      return (
                        <option key={prov.slug} value={prov.slug}>
                          {prov.code} — {prov.name} ({count})
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Top-right 44x44px circular brass arrows (auto-hidden when list fits viewport) */}
          {scrollState.hasOverflow && (
            <div className="flex shrink-0 items-center gap-3 self-end">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={!scrollState.canPrev}
                aria-label={t.galleryPrevAria}
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-brass-strong)] bg-[#161412]/80 text-[#EDE8DF] transition-all duration-500 ${
                  scrollState.canPrev
                    ? 'hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09]'
                    : 'cursor-not-allowed opacity-30'
                }`}
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={!scrollState.canNext}
                aria-label={t.galleryNextAria}
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-brass-strong)] bg-[#161412]/80 text-[#EDE8DF] transition-all duration-500 ${
                  scrollState.canNext
                    ? 'hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09]'
                    : 'cursor-not-allowed opacity-30'
                }`}
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>

        <div className="mt-12 flex flex-col justify-between gap-4 border-b border-[var(--border-brass)] pb-3 lg:flex-row lg:items-center">
          {/* Mood Tabs */}
          <div
            role="tablist"
            aria-label={t.galleryEyebrow}
            className="no-scrollbar -mx-1 flex items-center gap-5 overflow-x-auto px-1 sm:gap-7"
          >
            {[ALL_MOOD, ...MOOD_OPTIONS].map((moodKey) => {
              const active = selectedMood === moodKey;
              const label = moodKey === ALL_MOOD ? t.filterAll : t.moods[moodKey] || moodKey;
              return (
                <button
                  key={moodKey}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedMood(moodKey)}
                  className={`relative min-h-[44px] shrink-0 py-2.5 text-xs transition-colors duration-300 sm:text-sm ${
                    active ? 'font-normal text-[#EDE8DF]' : 'text-[#968E82] hover:text-[#EDE8DF]'
                  }`}
                >
                  <span>{label}</span>
                  {active && (
                    <motion.span
                      layoutId="noir-mood-underline"
                      transition={{ duration: 0.5, ease: EASE_NOIR }}
                      className="absolute right-0 -bottom-[1px] left-0 h-[1.5px] bg-[#C9A66B]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* 12-Month Popover */}
          <div className="flex items-center gap-3">
            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2.5 text-xs text-[#968E82] transition-colors hover:text-[#EDE8DF]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{t.filterReset}</span>
              </button>
            )}

            <div ref={popoverRef} className="relative">
              <button
                type="button"
                onClick={() => setMonthOpen((v) => !v)}
                aria-expanded={monthOpen}
                aria-haspopup="dialog"
                className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs transition-colors duration-300 sm:text-sm ${
                  selectedMonth !== null
                    ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                    : 'border-[var(--border-brass)] bg-[#161412] text-[#EDE8DF]/85 hover:border-[#C9A66B]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>
                  {selectedMonth ? `${t.filterMonthPrefix} ${selectedMonth}` : t.filterByMonth}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    monthOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.5}
                />
              </button>

              <AnimatePresence>
                {monthOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.25, ease: EASE_NOIR }}
                    role="dialog"
                    aria-label={t.filterByMonth}
                    className="absolute top-full left-0 z-30 mt-2 w-[286px] border border-[var(--border-brass-strong)] bg-[#161412] p-4 shadow-2xl lg:right-0 lg:left-auto"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[var(--border-brass)] pb-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMonth((prev) => (prev === currentMonth ? null : currentMonth));
                          setMonthOpen(false);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs text-[#C9A66B] transition-colors hover:text-[#EDE8DF]"
                      >
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>
                          {t.filterThisMonth} ({t.monthsShort[currentMonth - 1]})
                        </span>
                      </button>

                      {selectedMonth !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMonth(null);
                            setMonthOpen(false);
                          }}
                          className="text-[11px] text-[#968E82] hover:text-[#EDE8DF]"
                        >
                          {t.filterClearMonth}
                        </button>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1.5">
                      {MONTH_LABELS.map((m) => {
                        const active = selectedMonth === m.num;
                        const isNow = m.num === currentMonth;
                        return (
                          <button
                            key={m.num}
                            type="button"
                            onClick={() => {
                              setSelectedMonth((prev) => (prev === m.num ? null : m.num));
                              setMonthOpen(false);
                            }}
                            aria-pressed={active}
                            className={`tabular-meta relative flex h-10 items-center justify-center border text-xs transition-colors ${
                              active
                                ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                                : 'border-[var(--border-brass)] text-[#EDE8DF]/80 hover:border-[#C9A66B] hover:text-[#EDE8DF]'
                            }`}
                          >
                            {t.monthsShort[m.num - 1]}
                            {isNow && !active && (
                              <span
                                aria-hidden="true"
                                className="absolute bottom-1 h-1 w-1 rounded-full bg-[#8C3B2B]"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Exhibition Track */}
      {filtered.length === 0 ? (
        <div className="mx-auto max-w-2xl px-6 py-24 text-center">
          <p className="font-editorial text-3xl text-[#EDE8DF]">{t.filterEmptyTitle}</p>
          <p className="mt-3 text-sm leading-relaxed text-[#968E82]">{t.filterEmptyBody}</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-8 inline-flex min-h-[46px] items-center gap-2 border border-[#C9A66B] px-6 py-2.5 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors hover:bg-[#C9A66B] hover:text-[#0B0A09]"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{t.filterViewAll}</span>
          </button>
        </div>
      ) : (
        <div className="mt-12">
          {/* Free horizontal scrollable track: mouse drag + inertia, mobile touch swipe, trackpad 2-finger */}
          <div
            ref={scrollerRef}
            onScroll={syncScrollMetrics}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={finishDrag}
            onMouseLeave={finishDrag}
            onClickCapture={handleClickCapture}
            onDragStart={(e) => e.preventDefault()}
            className={`no-scrollbar flex gap-6 overflow-x-auto px-6 pb-2 select-none md:gap-7 md:px-12 xl:px-[max(3rem,calc((100vw-80rem)/2+3rem))] ${
              scrollState.hasOverflow
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
          >
            {filtered.map((dest) => (
              <ChapterMuseumCard
                key={dest.slug}
                dest={dest}
                originalIndex={indexMap.get(dest.slug) ?? 0}
              />
            ))}
          </div>

          {/* Thin antique-brass progress bar synced to scrollLeft / (scrollWidth - clientWidth) */}
          {scrollState.hasOverflow && (
            <div className="mx-auto mt-10 w-full max-w-7xl px-6 md:px-12">
              <div className="mb-3 flex items-center justify-between gap-4 text-[10px] text-[#968E82]">
                <span className="label-mono">{t.galleryScrollCue}</span>
                <span className="tabular-meta shrink-0 tracking-[0.2em] text-[#C9A66B]">
                  I — {toRoman(filtered.length)}
                </span>
              </div>
              <div className="h-[1.5px] w-full overflow-hidden bg-[var(--border-brass)]">
                <div
                  className="h-full w-full origin-left bg-[#C9A66B] will-change-transform"
                  style={{ transform: `scaleX(${scrollState.progress})` }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
