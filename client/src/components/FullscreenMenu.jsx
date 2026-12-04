import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Search, SlidersHorizontal, X } from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useJournal } from '../context/JournalContext';
import { useLanguage } from '../context/LanguageContext';
import { useSound } from '../context/SoundContext';
import { EASE_NOIR } from '../utils/motion';
import { toRoman } from '../utils/format';
import { lockScroll, scrollToTarget, unlockScroll } from '../utils/scroll';
import SmartImage from './SmartImage';
import HoiVanCornerFrame from './motifs/HoiVanCornerFrame';

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

// Fullscreen Noir Heritage Exhibition Menu (z-[60])
// Golden-ratio 2-column layout (7:5):
// - Left: Dynamic "Danh lục Di sản — {count}", conditional quick filter (>6 items),
//   independently scrollable Roman-numbered list (max-h-[64vh], ultra-thin brass scrollbar).
// - Right: Large 3:4 portrait preview wrapped in HoiVanCornerFrame, section links, Journal & Admin.
export default function FullscreenMenu({ open, onClose }) {
  const { destinations, featuredDestinations } = useDestinations();
  const { savedCount, setDrawerOpen } = useJournal();
  const { t } = useLanguage();
  const { playMicroSfx } = useSound();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuScope, setMenuScope] = useState('all'); // 'all' | 'featured'
  const [query, setQuery] = useState('');
  const [previewSlug, setPreviewSlug] = useState(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    lockScroll();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const hasExtendedCatalog = destinations.length > featuredDestinations.length;
  const activeSourceList =
    menuScope === 'featured' && hasExtendedCatalog ? featuredDestinations : destinations;

  const indexedDestinations = useMemo(
    () => activeSourceList.map((dest, idx) => ({ dest, romanNum: toRoman(idx + 1) })),
    [activeSourceList]
  );

  const filteredDestinations = useMemo(() => {
    const q = normalizeSearch(query);
    if (!q) return indexedDestinations;
    return indexedDestinations.filter(({ dest }) => {
      return (
        normalizeSearch(dest.name).includes(q) ||
        normalizeSearch(dest.location).includes(q) ||
        normalizeSearch(dest.provinceCode).includes(q)
      );
    });
  }, [indexedDestinations, query]);

  const previewDest = useMemo(() => {
    if (previewSlug) {
      const exact = destinations.find((d) => d.slug === previewSlug);
      if (exact) return exact;
    }
    return filteredDestinations[0]?.dest || destinations[0] || null;
  }, [previewSlug, destinations, filteredDestinations]);

  const handleJumpSection = (selector) => {
    playMicroSfx('paper');
    onClose();
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => scrollToTarget(selector, { offset: 0, duration: 1.2 }), 550);
    } else {
      setTimeout(() => scrollToTarget(selector, { offset: 0, duration: 1.2 }), 280);
    }
  };

  const handleOpenJournal = () => {
    playMicroSfx('paper');
    onClose();
    setTimeout(() => setDrawerOpen(true), 220);
  };

  const rooms = [
    { id: '#cong-mo', num: '00', label: t.menuSectionHero },
    { id: '#loi-tu-su', num: '01', label: t.menuSectionIntro },
    { id: '#hanh-trinh-3d', num: '02', label: t.menuSectionCinema },
    { id: '#ban-do-64', num: '03', label: t.menuSectionMap },
    { id: '#tuyen-tap', num: '04', label: t.menuSectionChapters },
  ];

  const showQuickFilter = destinations.length > 6;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="noir-fullscreen-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t.menuOpen}
          initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
          animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.85, ease: EASE_NOIR }}
          data-lenis-prevent
          className="fixed inset-0 z-[60] flex flex-col bg-[#0B0A09] text-[#EDE8DF]"
        >
          {/* Top Bar */}
          <div className="h-20 shrink-0 border-b border-[var(--border-brass)]">
            <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-6 md:px-12">
              <span className="label-mono truncate text-[#C9A66B]">{t.brandSub}</span>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.menuClose}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2.5 px-2 text-[#EDE8DF] transition-colors hover:text-[#C9A66B]"
              >
                <span className="label-mono">{t.menuClose}</span>
                <X className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* 2-Column Golden-Ratio Museum Index (7 : 5) */}
          <div data-lenis-prevent className="noir-thin-scroll flex-1 overflow-y-auto">
            <div className="mx-auto grid min-h-full max-w-7xl grid-cols-1 gap-10 px-6 py-8 md:px-12 lg:grid-cols-12 lg:gap-12 lg:py-10">
              {/* LEFT COLUMN (7 cols): Dynamic Heritage Archive + Conditional Filter + Independent Scroll */}
              <div className="flex min-w-0 flex-col lg:col-span-7 lg:border-r lg:border-[var(--border-brass)] lg:pr-10">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <p className="label-mono text-[#C9A66B]">
                    {t.menuHeritageHeading} — {String(activeSourceList.length).padStart(2, '0')}
                  </p>
                  <div className="flex items-center gap-2">
                    {hasExtendedCatalog && (
                      <div className="inline-flex border border-[var(--border-brass)] bg-[#161412]/80 p-0.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setMenuScope('all')}
                          className={`px-2.5 py-1 tracking-[0.12em] uppercase transition-colors ${
                            menuScope === 'all'
                              ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                              : 'text-[#968E82] hover:text-[#EDE8DF]'
                          }`}
                        >
                          {t.filterAll} ({destinations.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setMenuScope('featured')}
                          className={`px-2.5 py-1 tracking-[0.12em] uppercase transition-colors ${
                            menuScope === 'featured'
                              ? 'bg-[#C9A66B] font-medium text-[#0B0A09]'
                              : 'text-[#968E82] hover:text-[#EDE8DF]'
                          }`}
                        >
                          {t.galleryScopeFeatured} ({String(featuredDestinations.length).padStart(2, '0')})
                        </button>
                      </div>
                    )}
                    {query.trim() && (
                      <span className="tabular-meta text-[11px] tracking-[0.16em] text-[#968E82]">
                        {filteredDestinations.length} / {activeSourceList.length}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quick Filter Input (auto-appears when > 6 destinations exist) */}
                {showQuickFilter && (
                  <div className="relative mb-5">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#C9A66B]/75"
                      strokeWidth={1.5}
                    />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.menuSearchPlaceholder}
                      aria-label={t.menuSearchPlaceholder}
                      className="min-h-[44px] w-full border border-[var(--border-brass)] bg-[#161412]/80 pr-9 pl-10 text-xs text-[#EDE8DF] placeholder:text-[#968E82]/75 focus:border-[#C9A66B] focus:outline-none"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear filter"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[#968E82] hover:text-[#EDE8DF]"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                )}

                {/* Independently scrollable dynamic Roman list */}
                <div
                  data-lenis-prevent
                  className="noir-thin-scroll max-h-[64vh] overflow-y-auto border-y border-[var(--border-brass)] pr-4"
                >
                  {filteredDestinations.length === 0 ? (
                    <p className="py-10 text-center text-sm text-[#968E82]">{t.menuNoMatch}</p>
                  ) : (
                    <ul className="divide-y divide-[var(--border-brass)]">
                      {filteredDestinations.map(({ dest, romanNum }) => {
                        const active = previewDest?.slug === dest.slug;
                        return (
                          <li key={dest.slug}>
                            <Link
                              to={`/dia-danh/${dest.slug}`}
                              onMouseEnter={() => setPreviewSlug(dest.slug)}
                              onFocus={() => setPreviewSlug(dest.slug)}
                              onClick={() => {
                                playMicroSfx('paper');
                                onClose();
                              }}
                              className="group flex min-h-[64px] items-center justify-between gap-4 py-3.5 transition-colors"
                            >
                              <div className="flex min-w-0 items-baseline gap-4 sm:gap-5">
                                <span
                                  className={`font-editorial min-w-[2.4rem] shrink-0 text-base italic transition-colors duration-500 ${
                                    active ? 'text-[#C9A66B]' : 'text-[#968E82]'
                                  }`}
                                >
                                  {romanNum}
                                </span>
                                <div className="min-w-0">
                                  <span
                                    className={`font-editorial block truncate text-2xl font-normal transition-colors duration-500 sm:text-3xl ${
                                      active
                                        ? 'text-[#EDE8DF]'
                                        : 'text-[#EDE8DF]/75 group-hover:text-[#EDE8DF]'
                                    }`}
                                  >
                                    {dest.name}
                                  </span>
                                  <span className="tabular-meta mt-0.5 block truncate text-[10px] tracking-[0.16em] text-[#968E82] uppercase">
                                    {dest.provinceCode ? `${dest.provinceCode} · ` : ''}
                                    {dest.location}
                                  </span>
                                </div>
                              </div>

                              <ArrowUpRight
                                className={`h-4 w-4 shrink-0 transition-all duration-500 ${
                                  active
                                    ? 'translate-x-0.5 -translate-y-0.5 text-[#C9A66B] opacity-100'
                                    : 'text-[#968E82] opacity-40 group-hover:opacity-100'
                                }`}
                                strokeWidth={1.5}
                              />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN (5 cols): Large 3:4 Portrait Preview in Hồi Văn Frame + Quick Nav, Journal & Admin */}
              <div className="flex min-w-0 flex-col justify-between gap-8 lg:col-span-5">
                {/* 3:4 Atmospheric Preview framed by Hồi Văn corners */}
                <div className="hidden lg:block">
                  <div className="mx-auto w-full max-w-[260px] xl:max-w-[295px]">
                    <HoiVanCornerFrame>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#161412]">
                        <AnimatePresence initial={false}>
                          {previewDest && (
                            <motion.div
                              key={previewDest.slug}
                              initial={{ opacity: 0, scale: 1.06 }}
                              animate={{ opacity: 0.88, scale: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.85, ease: EASE_NOIR }}
                              className="absolute inset-0"
                            >
                              <SmartImage
                                src={
                                  previewDest.imageStatus === 'verified'
                                    ? previewDest.nightImage || previewDest.heroImage
                                    : ''
                                }
                                imageStatus={
                                  previewDest.imageStatus === 'verified'
                                    ? 'verified'
                                    : previewDest.imageStatus || 'missing'
                                }
                                coordinates={previewDest.coordinates}
                                alt={previewDest.name}
                                fallbackTitle={previewDest.name}
                                aspectClass="h-full w-full"
                                compact
                                instantReveal
                              />
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(to top, rgba(11,10,9,0.92) 0%, rgba(11,10,9,0.2) 55%, rgba(11,10,9,0.38) 100%)',
                          }}
                        />

                        {previewDest && (
                          <div className="pointer-events-none absolute right-4 bottom-4 left-4">
                            <p className="tabular-meta text-[10px] tracking-[0.18em] text-[#C9A66B] uppercase">
                              {previewDest.provinceCode ? `${previewDest.provinceCode} · ` : ''}
                              {previewDest.coordinates}
                            </p>
                            <p className="font-editorial mt-1 truncate text-xl text-[#EDE8DF]">
                              {previewDest.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-[#968E82]">
                              {previewDest.bestSeason}
                            </p>
                          </div>
                        )}
                      </div>
                    </HoiVanCornerFrame>
                  </div>
                </div>

                {/* Quick Section Links, Journal & Editorial Studio */}
                <div className="space-y-6">
                  <div>
                    <p className="label-mono mb-3 text-[#C9A66B]">{t.menuNavigateHeading}</p>
                    <ul className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2">
                      {rooms.map((room) => (
                        <li key={room.id}>
                          <button
                            type="button"
                            onClick={() => handleJumpSection(room.id)}
                            className="group flex min-h-[42px] w-full items-center gap-3 text-left text-sm text-[#EDE8DF]/80 transition-colors hover:text-[#EDE8DF]"
                          >
                            <span className="tabular-meta text-[10px] tracking-[0.18em] text-[#C9A66B]/70 group-hover:text-[#C9A66B]">
                              {room.num}
                            </span>
                            <span className="font-editorial truncate text-lg">{room.label}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--border-brass)] pt-5 sm:grid-cols-2 lg:grid-cols-1">
                    <button
                      type="button"
                      onClick={handleOpenJournal}
                      className="flex min-h-[48px] w-full items-center justify-between border border-[var(--border-brass)] bg-[#161412] px-4 py-2.5 text-left transition-colors duration-500 hover:border-[var(--border-brass-strong)]"
                    >
                      <span className="flex items-center gap-2.5 text-xs text-[#EDE8DF] sm:text-sm">
                        <Bookmark className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                        <span>{t.menuJournal}</span>
                      </span>
                      <span className="tabular-meta text-xs text-[#C9A66B]">
                        {String(savedCount).padStart(2, '0')} {t.menuSavedUnit}
                      </span>
                    </button>

                    <Link
                      to="/admin"
                      onClick={onClose}
                      className="flex min-h-[48px] w-full items-center justify-between border border-[var(--border-brass)] bg-transparent px-4 py-2.5 text-xs text-[#968E82] transition-colors duration-500 hover:border-[var(--border-brass-strong)] hover:text-[#EDE8DF] sm:text-sm"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                        <span>{t.menuAdmin}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
                    </Link>
                  </div>

                  <div className="border-t border-[var(--border-brass)] pt-4">
                    <p className="tabular-meta text-[10px] tracking-[0.2em] text-[#968E82]">
                      {t.menuCoordinatesFooter}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
