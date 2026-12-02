import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Trash2, X } from 'lucide-react';
import { useJournal } from '../context/JournalContext';
import { useDestinations } from '../context/DestinationsContext';
import { useLanguage } from '../context/LanguageContext';
import { CULTURAL_REGION_LIST, inferCulturalRegion } from '../data/vietnam64Regions';
import { EASE_NOIR } from '../utils/motion';
import { lockScroll, unlockScroll } from '../utils/scroll';
import RegionalMotifBadge from './motifs/RegionalMotifBadge';

// Noir Heritage Travel Journal Slide-Over Drawer (#161412, antique-brass borders, groups saved items by 7 cultural regions)
export default function JournalDrawer() {
  const { savedSlugs, toggleSaved, clearJournal, drawerOpen, setDrawerOpen } = useJournal();
  const { destinations } = useDestinations();
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    lockScroll();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen, setDrawerOpen]);

  const groupedByCulturalRegion = useMemo(() => {
    const savedItems = savedSlugs
      .map((slug) => destinations.find((d) => d.slug === slug))
      .filter(Boolean);

    return CULTURAL_REGION_LIST.map((region) => ({
      region,
      items: savedItems.filter((item) => inferCulturalRegion(item) === region.id),
    })).filter((group) => group.items.length > 0);
  }, [savedSlugs, destinations]);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            key="journal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[65] bg-[#0B0A09]/75 backdrop-blur-sm"
          />

          <motion.aside
            key="journal-panel"
            role="dialog"
            aria-modal="true"
            aria-label={t.journalTitle}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.75, ease: EASE_NOIR }}
            data-lenis-prevent
            className="fixed top-0 right-0 bottom-0 z-[70] flex w-full max-w-md flex-col border-l border-[var(--border-brass)] bg-[#161412] text-[#EDE8DF]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-brass)] px-6 py-5">
              <div>
                <h2 className="font-editorial text-2xl font-normal text-[#EDE8DF]">
                  {t.journalTitle}
                </h2>
                <p className="mt-1 text-xs text-[#968E82]">{t.journalSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t.menuClose}
                className="flex h-11 w-11 items-center justify-center border border-[var(--border-brass)] text-[#968E82] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {groupedByCulturalRegion.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center border border-[var(--border-brass)] text-[#C9A66B]">
                    <Bookmark className="h-5 w-5" strokeWidth={1.5} />
                  </div>
                  <p className="font-editorial text-2xl text-[#EDE8DF]">{t.journalEmptyTitle}</p>
                  <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#968E82]">
                    {t.journalEmptyBody}
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {groupedByCulturalRegion.map(({ region, items }) => (
                    <section key={region.id}>
                      <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-brass)] pb-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <RegionalMotifBadge culturalRegion={region.id} size={18} />
                          <h3 className="label-mono truncate text-[#C9A66B]">
                            {lang === 'en' ? region.labelEn : region.labelVi}
                          </h3>
                        </div>
                        <span className="tabular-meta shrink-0 text-xs text-[#968E82]">
                          {items.length} {t.menuSavedUnit}
                        </span>
                      </div>

                      <ul className="space-y-3">
                        {items.map((dest) => (
                          <li
                            key={dest.slug}
                            className="flex items-start justify-between gap-3 border border-[var(--border-brass)] bg-[#0B0A09]/70 p-4 transition-colors hover:border-[var(--border-brass-strong)]"
                          >
                            <Link
                              to={`/dia-danh/${dest.slug}`}
                              onClick={() => setDrawerOpen(false)}
                              className="group min-w-0 flex-1"
                            >
                              <div className="flex items-center gap-2">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8C3B2B]" />
                                <p className="font-editorial truncate text-xl font-normal text-[#EDE8DF] transition-colors group-hover:text-[#C9A66B]">
                                  {dest.name}
                                </p>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 shrink-0 text-[#C9A66B] opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                  strokeWidth={1.5}
                                />
                              </div>
                              <p className="mt-1 text-xs text-[#968E82]">
                                {dest.provinceCode ? `${dest.provinceCode} · ` : ''}
                                {dest.location}
                              </p>
                              <p className="mt-1.5 text-[11px] text-[#968E82]/80">
                                {dest.bestSeason}
                              </p>
                            </Link>

                            <button
                              type="button"
                              onClick={() => toggleSaved(dest.slug)}
                              aria-label={`${t.bookmarkSaved}: ${dest.name}`}
                              className="flex h-11 w-11 shrink-0 items-center justify-center text-[#968E82] transition-colors hover:text-[#EDE8DF]"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {groupedByCulturalRegion.length > 0 && (
              <div className="flex items-center justify-between border-t border-[var(--border-brass)] px-6 py-4 text-xs">
                <span className="tabular-meta text-[#968E82]">
                  {t.journalStored} ({savedSlugs.length})
                </span>
                <button
                  type="button"
                  onClick={clearJournal}
                  className="min-h-[44px] px-3 text-[#C9A66B] underline-offset-4 transition-colors hover:text-[#EDE8DF] hover:underline"
                >
                  {t.journalClearAll}
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
