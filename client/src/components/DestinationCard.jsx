import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, BookmarkCheck, MapPin } from 'lucide-react';
import SmartImage from './SmartImage';
import { useJournal } from '../context/JournalContext';
import { useTheme } from '../context/ThemeContext';
import { readableTextOn } from '../lib/color';

export default function DestinationCard({
  destination,
  variant = 'standard',
  isAtlasHighlighted = false,
  onHoverChange,
  previewOnly = false,
  index = 0,
}) {
  const { isSaved, toggleSaved } = useJournal();
  const { setCurtainColor } = useTheme();
  const saved = !previewOnly && isSaved(destination.slug);

  const aspectMap = {
    featured: 'aspect-[16/10] lg:aspect-[16/9]',
    tall: 'aspect-[4/5]',
    wide: 'aspect-[16/9]',
    standard: 'aspect-[4/3]',
  };

  const aspectClass = aspectMap[variant] || aspectMap.standard;
  const accent = destination.accentColor || '#2D6A4F';

  const cardInner = (
    <div
      onMouseEnter={() => onHoverChange?.(destination.slug)}
      onMouseLeave={() => onHoverChange?.(null)}
      className={`group relative flex h-full flex-col border bg-[var(--bg-elevated)] transition-colors duration-300 ${
        isAtlasHighlighted
          ? 'border-[var(--accent)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
      style={isAtlasHighlighted ? { borderColor: accent } : undefined}
    >
      {/* Top 2px editorial accent bar */}
      <div
        className="h-[2px] w-full transition-opacity duration-300"
        style={{
          backgroundColor: accent,
          opacity: isAtlasHighlighted ? 1 : 0.72,
        }}
      />

      {/* Image Frame */}
      <div className="relative">
        {previewOnly ? (
          <SmartImage
            src={destination.heroImage}
            alt={destination.name}
            fallbackTitle={destination.name || 'Tên địa danh'}
            fallbackSubtitle={destination.location}
            accentColor={accent}
            aspectClass={aspectClass}
          />
        ) : (
          <Link
            to={`/dia-danh/${destination.slug}`}
            onClick={() => setCurtainColor(accent)}
            data-cursor="KHÁM PHÁ"
            className="block focus:outline-none"
          >
            <SmartImage
              src={destination.heroImage}
              alt={destination.name}
              fallbackTitle={destination.name}
              fallbackSubtitle={destination.location}
              accentColor={accent}
              aspectClass={aspectClass}
              hoverZoom
            />
          </Link>
        )}

        {/* Quiet region + index tag at top-left */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 bg-[#111315]/75 px-2.5 py-1 text-[11px] text-[#F7F5F0] backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
          <span>Miền {destination.region}</span>
          <span className="tabular-meta text-white/55">
            · {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        {/* Bookmark action (>= 44x44 touch target) */}
        {!previewOnly && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleSaved(destination.slug);
            }}
            aria-label={
              saved
                ? `Bỏ lưu ${destination.name} khỏi sổ tay`
                : `Lưu ${destination.name} vào sổ tay`
            }
            aria-pressed={saved}
            className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center bg-[#111315]/72 text-[#F7F5F0] backdrop-blur-sm transition-colors hover:bg-[#111315]"
            style={saved ? { backgroundColor: accent, color: readableTextOn(accent) } : undefined}
          >
            {saved ? (
              <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Bookmark className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        )}
      </div>

      {/* Editorial Metadata Body */}
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} />
              {destination.location || 'Vị trí địa lý'}
            </span>
            <span className="tabular-meta">{destination.coordinates || '00°00\'N'}</span>
          </div>

          {previewOnly ? (
            <h3 className="font-editorial text-2xl leading-tight font-medium text-[var(--text-primary)] sm:text-3xl">
              {destination.name || 'Tiêu đề địa danh'}
            </h3>
          ) : (
            <Link
              to={`/dia-danh/${destination.slug}`}
              onClick={() => setCurtainColor(accent)}
              className="group/title inline-flex items-baseline gap-2"
            >
              <h3 className="font-editorial text-2xl leading-tight font-medium text-[var(--text-primary)] transition-colors group-hover/title:text-[var(--accent)] sm:text-3xl">
                {destination.name}
              </h3>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-300 group-hover/title:translate-x-0.5 group-hover/title:-translate-y-0.5"
                strokeWidth={1.5}
              />
            </Link>
          )}

          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {destination.summary || 'Đoạn giới thiệu súc tích về chiều sâu văn hóa và thiên nhiên.'}
          </p>
        </div>

        {/* Footer: Moods + Best season */}
        <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <div className="flex flex-wrap gap-1.5">
            {(destination.moods || []).map((mood) => (
              <span
                key={mood}
                className="border border-[var(--border-hairline)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
              >
                {mood}
              </span>
            ))}
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            <span className="text-[var(--text-secondary)]">Mùa đẹp:</span>{' '}
            {destination.bestSeason || 'Quanh năm'}
          </p>
        </div>
      </div>
    </div>
  );

  return cardInner;
}
