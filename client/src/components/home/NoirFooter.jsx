import { Link } from 'react-router-dom';
import { ArrowUp, Bookmark, SlidersHorizontal } from 'lucide-react';
import { useJournal } from '../../context/JournalContext';
import { useLanguage } from '../../context/LanguageContext';
import { toRoman } from '../../utils/format';
import { scrollToTop } from '../../utils/scroll';
import TrienSealStamp from '../motifs/TrienSealStamp';

// Section 5: Resonance & Epilogue with Vermilion Triện Seal Stamp
// Adapts grid density and smooth bounded scroll when destination count grows beyond 6.
export default function NoirFooter({ destinations = [] }) {
  const { savedCount, setDrawerOpen } = useJournal();
  const { t } = useLanguage();
  const isLargeArchive = destinations.length > 10;

  return (
    <footer className="border-t border-[var(--border-brass)] bg-[#0B0A09] py-24 text-[#EDE8DF]">
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        {/* Solemn Cultural Quote + Vermilion Triện Stamp */}
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-4xl">
            <p className="label-mono mb-6 text-[#C9A66B]">EPILOGUE // {t.brand}</p>
            <blockquote
              className="font-editorial font-normal leading-[1.3] text-[#EDE8DF] italic"
              style={{ fontSize: 'clamp(1.75rem, 3.6vw, 3.1rem)' }}
            >
              {t.footerQuote}
            </blockquote>
          </div>

          <TrienSealStamp size={64} className="opacity-90" />
        </div>

        {/* 2-Column Heritage Index & Quiet Links */}
        <div className="mt-16 grid grid-cols-1 gap-12 border-t border-[var(--border-brass)] pt-12 md:grid-cols-12">
          <div className="min-w-0 md:col-span-7">
            <p className="label-mono mb-5 text-[#968E82]">
              {t.footerIndexTitle} — {String(destinations.length).padStart(2, '0')}
            </p>
            <div
              data-lenis-prevent={isLargeArchive ? true : undefined}
              className={`grid grid-cols-1 gap-x-8 gap-y-1.5 sm:grid-cols-2 ${
                isLargeArchive ? 'noir-thin-scroll max-h-[300px] overflow-y-auto pr-3' : ''
              }`}
            >
              {destinations.map((dest, idx) => (
                <Link
                  key={dest.slug}
                  to={`/dia-danh/${dest.slug}`}
                  className="group flex min-h-[44px] min-w-0 items-center gap-3 text-sm text-[#EDE8DF]/80 transition-colors hover:text-[#EDE8DF]"
                >
                  <span className="font-editorial min-w-[2.2rem] shrink-0 text-base text-[#C9A66B] italic">
                    {toRoman(idx + 1)}
                  </span>
                  <span className="font-editorial truncate text-lg">{dest.name}</span>
                  {dest.provinceCode && (
                    <span className="tabular-meta ml-auto shrink-0 text-[10px] text-[#968E82]">
                      {dest.provinceCode}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-8 md:col-span-5 md:items-end">
            <div className="w-full space-y-2 md:max-w-xs">
              <p className="label-mono mb-5 text-[#968E82] md:text-right">{t.footerLinksTitle}</p>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="flex min-h-[44px] w-full items-center justify-between border-b border-[var(--border-brass)] py-2 text-xs text-[#EDE8DF]/85 transition-colors hover:text-[#C9A66B]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Bookmark className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.5} />
                  <span>{t.menuJournal}</span>
                </span>
                <span className="tabular-meta text-[#C9A66B]">({savedCount})</span>
              </button>

              <Link
                to="/admin"
                className="flex min-h-[44px] w-full items-center justify-between border-b border-[var(--border-brass)] py-2 text-xs text-[#968E82] transition-colors hover:text-[#EDE8DF]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.5} />
                  <span>{t.menuAdmin}</span>
                </span>
                <span className="tabular-meta text-[10px] tracking-[0.14em]">/admin</span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => scrollToTop(false)}
              className="group inline-flex min-h-[44px] items-center gap-2.5 border border-[var(--border-brass)] px-5 py-2.5 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase transition-colors duration-500 hover:border-[#C9A66B] hover:text-[#C9A66B]"
            >
              <span>{t.footerBackTop}</span>
              <ArrowUp
                className="h-3.5 w-3.5 text-[#C9A66B] transition-transform duration-500 group-hover:-translate-y-0.5"
                strokeWidth={1.5}
              />
            </button>
          </div>
        </div>

        <div className="mt-14 flex flex-col justify-between gap-3 border-t border-[var(--border-brass)] pt-6 text-[11px] text-[#968E82] sm:flex-row sm:items-center">
          <span>{t.footerRights}</span>
          <span className="tabular-meta tracking-[0.18em]">{t.menuCoordinatesFooter}</span>
        </div>
      </div>
    </footer>
  );
}
