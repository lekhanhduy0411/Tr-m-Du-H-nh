import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import SmartImage from './SmartImage';
import RegionalMotifBadge from './motifs/RegionalMotifBadge';
import { useJournal } from '../context/JournalContext';
import { useLanguage } from '../context/LanguageContext';
import { inferCulturalRegion } from '../data/vietnam64Regions';
import { toRoman } from '../utils/format';

// Borderless Noir Heritage Museum Frame (strict 3:4 architectural ratio) with Lacquer Sheen hover.
// Shared by HorizontalChapterGallery (1–2 item fallback) and Admin Live Preview.
export default function DestinationCard({
  destination,
  index = 0,
  previewOnly = false,
  className = '',
}) {
  const { isSaved, toggleSaved } = useJournal();
  const { t } = useLanguage();
  const saved = !previewOnly && isSaved(destination.slug);
  const roman = toRoman(index + 1);
  const culturalRegion = inferCulturalRegion(destination);

  const isImageVerified =
    destination.imageStatus === 'verified' && Boolean(String(destination.heroImage || '').trim());

  const frameContent = (
    <div className="lacquer-sheen relative aspect-[3/4] w-full overflow-hidden border border-[var(--border-brass)] bg-[#161412] transition-colors duration-700 group-hover:border-[var(--border-brass-strong)]">
      <SmartImage
        src={isImageVerified ? destination.heroImage : ''}
        imageStatus={isImageVerified ? 'verified' : destination.imageStatus || 'missing'}
        coordinates={destination.coordinates}
        alt={destination.name}
        fallbackTitle={destination.name || 'Tên địa danh'}
        fallbackSubtitle={destination.location}
        aspectClass="h-full w-full"
        hoverZoom={!previewOnly && isImageVerified}
      />

      {/* Nocturnal bottom gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to top, rgba(11,10,9,0.94) 0%, rgba(11,10,9,0.34) 45%, rgba(11,10,9,0.12) 100%)',
        }}
      />

      {/* Subtle regional SVG badge at top-left */}
      <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 opacity-65">
        <RegionalMotifBadge culturalRegion={culturalRegion} size={22} />
        {destination.provinceCode && (
          <span className="tabular-meta text-[10px] tracking-[0.18em] text-[#C9A66B]">
            {destination.provinceCode}
          </span>
        )}
      </div>

      {/* Bottom-left solemn typography */}
      <div className="pointer-events-none absolute right-6 bottom-6 left-6">
        <span className="font-editorial block text-3xl text-[#C9A66B] italic sm:text-4xl">
          {roman}
        </span>
        <p className="tabular-meta mt-2 truncate text-[11px] tracking-[0.16em] text-[#968E82] uppercase">
          <span>{destination.location || 'Việt Nam'}</span>
          {destination.bestSeason && (
            <>
              <span className="mx-2 opacity-50">•</span>
              <span>{destination.bestSeason}</span>
            </>
          )}
        </p>
        <h3 className="font-editorial mt-2 text-3xl leading-[1.15] font-normal text-[#EDE8DF] sm:text-4xl">
          {destination.name || 'Tiêu đề địa danh'}
        </h3>
      </div>
    </div>
  );

  return (
    <article className={`group relative ${className}`}>
      {previewOnly ? (
        frameContent
      ) : (
        <Link
          to={`/dia-danh/${destination.slug}`}
          className="block focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B]"
        >
          {frameContent}
        </Link>
      )}

      {!previewOnly && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleSaved(destination.slug);
          }}
          aria-label={
            saved ? `${t.bookmarkSaved}: ${destination.name}` : `${t.bookmarkSave}: ${destination.name}`
          }
          aria-pressed={saved}
          className={`absolute top-4 right-4 z-20 flex h-11 w-11 items-center justify-center border backdrop-blur-md transition-colors duration-500 ${
            saved
              ? 'border-[#C9A66B] bg-[#8C3B2B] text-[#EDE8DF]'
              : 'border-[var(--border-brass)] bg-[#0B0A09]/65 text-[#EDE8DF]/80 hover:border-[#C9A66B] hover:text-[#C9A66B]'
          }`}
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Bookmark className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
      )}
    </article>
  );
}
