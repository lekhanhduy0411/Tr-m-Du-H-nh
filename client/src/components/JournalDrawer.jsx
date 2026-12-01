import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Trash2, X } from 'lucide-react';
import { useJournal } from '../context/JournalContext';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import { REGION_OPTIONS } from '../data/fallbackDestinations';

export default function JournalDrawer() {
  const { savedSlugs, toggleSaved, clearJournal, drawerOpen, setDrawerOpen } = useJournal();
  const { destinations } = useDestinations();
  const { setCurtainColor } = useTheme();

  const groupedByRegion = useMemo(() => {
    const savedItems = savedSlugs
      .map((slug) => destinations.find((d) => d.slug === slug))
      .filter(Boolean);

    return REGION_OPTIONS.map((region) => ({
      region,
      items: savedItems.filter((item) => item.region === region),
    })).filter((group) => group.items.length > 0);
  }, [savedSlugs, destinations]);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          {/* Scrim backdrop */}
          <motion.div
            key="journal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[60] bg-[#111315]/55 backdrop-blur-[2px]"
          />

          {/* Slide-over panel */}
          <motion.aside
            key="journal-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Sổ tay hành trình"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            data-lenis-prevent
            className="fixed top-0 right-0 bottom-0 z-[65] flex w-full max-w-md flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-5">
              <div>
                <h2 className="font-editorial text-2xl font-medium">Sổ tay hành trình</h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Gom gọn địa danh đã lưu theo vùng miền và mùa đẹp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng sổ tay hành trình"
                className="flex h-11 w-11 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {groupedByRegion.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <Bookmark className="h-5 w-5" strokeWidth={1.5} />
                  </div>
                  <p className="font-editorial text-2xl text-[var(--text-primary)]">
                    Sổ tay còn bỏ ngỏ
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-[var(--text-muted)]">
                    Bấm nút Lưu vào sổ tay ở bất kỳ địa danh nào để tạo danh sách khám phá riêng của
                    bạn theo từng vùng miền.
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  {groupedByRegion.map(({ region, items }) => (
                    <section key={region}>
                      <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                        <h3 className="text-xs font-medium text-[var(--text-primary)]">
                          Miền {region}
                        </h3>
                        <span className="tabular-meta text-xs text-[var(--text-muted)]">
                          {items.length} địa danh
                        </span>
                      </div>

                      <ul className="space-y-3">
                        {items.map((dest) => (
                          <li
                            key={dest.slug}
                            className="flex items-start justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5"
                          >
                            <Link
                              to={`/dia-danh/${dest.slug}`}
                              onClick={() => {
                                setCurtainColor(dest.accentColor);
                                setDrawerOpen(false);
                              }}
                              className="group min-w-0 flex-1"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: dest.accentColor }}
                                />
                                <p className="font-editorial truncate text-xl font-medium text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent)]">
                                  {dest.name}
                                </p>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                  strokeWidth={1.5}
                                />
                              </div>
                              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                                {dest.location}
                              </p>
                              <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                                {dest.bestSeason}
                              </p>
                            </Link>

                            <button
                              type="button"
                              onClick={() => toggleSaved(dest.slug)}
                              aria-label={`Bỏ lưu ${dest.name}`}
                              className="flex h-11 w-11 shrink-0 items-center justify-center text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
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
            {groupedByRegion.length > 0 && (
              <div className="flex items-center justify-between border-t border-[var(--border-hairline)] px-6 py-4 text-xs">
                <span className="tabular-meta text-[var(--text-muted)]">
                  Đã lưu trên trình duyệt ({savedSlugs.length})
                </span>
                <button
                  type="button"
                  onClick={clearJournal}
                  className="min-h-[44px] px-3 text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
                >
                  Xóa toàn bộ
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
