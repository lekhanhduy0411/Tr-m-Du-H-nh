import { useEffect, useRef, useState } from 'react';

function HoiVanMiniCorner({ className = '', flipX = false, flipY = false, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`pointer-events-none absolute ${className}`}
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
      }}
    >
      <path
        d="M1 23 V1 H23 M1 8 H10 V14 H6 V11 M8 1 V5 H15"
        stroke="#C9A66B"
        strokeWidth="0.85"
        strokeOpacity="0.44"
        strokeLinecap="square"
      />
    </svg>
  );
}

// Noir Heritage photograph frame with HARD Verified-Only Lock:
// - Public UI ONLY renders <img> when imageStatus === 'verified' (unless allowUnverified={true},
//   which is reserved exclusively for /admin -> Kiểm duyệt ảnh preview).
// - Every rendered <img> receives unified Noir Heritage warm-obsidian color grading:
//   brightness(0.84) contrast(1.08) saturate(0.86) sepia(0.08) -> hover brightness(0.95) saturate(0.95)
//   plus pointer-events-none 4-corner obsidian vignette & bottom melt gradient into #0B0A09.
// - Any missing, pending_review (on public pages), or failed image renders the minimalist
//   Noir Heritage exhibition plate (#161412, muted antique-brass Hồi văn corners, landmark name,
//   coordinates, and "Tư liệu hình ảnh đang được biên tập").
export default function SmartImage({
  src,
  alt = '',
  imageStatus,
  allowUnverified = false,
  coordinates = '',
  fallbackTitle = 'Việt Nam',
  fallbackSubtitle = '',
  fallbackNotice = 'Tư liệu hình ảnh đang được biên tập',
  aspectClass = 'aspect-[16/9]',
  className = '',
  imgClassName = '',
  hoverZoom = false,
  instantReveal = false,
  priority = false,
  compact = false,
  crossOrigin,
}) {
  const imgRef = useRef(null);
  const cleanSrc = typeof src === 'string' ? src.trim() : '';

  // HARD LOCK: never render unverified photos on public pages (pending_review / missing / undefined)
  const isVerifiedToRender =
    Boolean(cleanSrc) &&
    imageStatus !== 'missing' &&
    (imageStatus === 'verified' || Boolean(allowUnverified));

  const [status, setStatus] = useState(() => {
    if (!isVerifiedToRender) return 'missing';
    return instantReveal ? 'loaded' : 'loading';
  });

  useEffect(() => {
    if (!isVerifiedToRender) {
      setStatus('missing');
      return undefined;
    }
    if (instantReveal) {
      setStatus('loaded');
      return undefined;
    }

    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      const raf = requestAnimationFrame(() => setStatus('loaded'));
      return () => cancelAnimationFrame(raf);
    }

    setStatus('loading');
    return undefined;
  }, [cleanSrc, isVerifiedToRender, instantReveal]);

  const showPlaceholder = !isVerifiedToRender || status === 'missing' || status === 'error';
  const isLoaded = status === 'loaded';
  const metaCoordinate = coordinates || fallbackSubtitle;

  return (
    <div
      className={`noir-photo-frame relative overflow-hidden bg-[#161412] select-none ${aspectClass} ${className}`}
    >
      {/* Lacquer skeleton surface (#161412) */}
      {!showPlaceholder && !instantReveal && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[1] bg-[#161412] transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isLoaded ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="h-full w-full animate-pulse opacity-55"
            style={{
              background:
                'radial-gradient(ellipse at 50% 40%, rgba(201,166,107,0.08), transparent 70%)',
            }}
          />
        </div>
      )}

      {/* Minimalist Noir Heritage Exhibition Frame when image is missing or not yet verified */}
      {showPlaceholder ? (
        <div
          role="img"
          aria-label={`${alt || fallbackTitle} — ${fallbackNotice}`}
          className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#161412] text-center text-[#EDE8DF] ${
            compact ? 'p-4' : 'p-6 sm:p-8'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 35%, rgba(201,166,107,0.07), transparent 64%)',
          }}
        >
          {/* Subtle inner brass hairline */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute border border-[rgba(201,166,107,0.16)] ${
              compact ? 'inset-2.5' : 'inset-3.5 sm:inset-4'
            }`}
          />

          {/* 4 antique-brass Hồi văn corners */}
          <HoiVanMiniCorner
            className={compact ? 'top-2 left-2' : 'top-3 left-3 sm:top-3.5 sm:left-3.5'}
            size={compact ? 15 : 20}
          />
          <HoiVanMiniCorner
            className={compact ? 'top-2 right-2' : 'top-3 right-3 sm:top-3.5 sm:right-3.5'}
            flipX
            size={compact ? 15 : 20}
          />
          <HoiVanMiniCorner
            className={compact ? 'bottom-2 left-2' : 'bottom-3 left-3 sm:bottom-3.5 sm:left-3.5'}
            flipY
            size={compact ? 15 : 20}
          />
          <HoiVanMiniCorner
            className={
              compact ? 'right-2 bottom-2' : 'right-3 bottom-3 sm:right-3.5 sm:bottom-3.5'
            }
            flipX
            flipY
            size={compact ? 15 : 20}
          />

          <div className="relative z-10 flex max-w-[88%] flex-col items-center">
            <p
              className={`font-editorial leading-snug font-normal text-[#EDE8DF] ${
                compact
                  ? 'line-clamp-2 text-base sm:text-lg'
                  : 'line-clamp-2 text-xl sm:text-2xl md:text-3xl'
              }`}
            >
              {fallbackTitle}
            </p>

            {metaCoordinate && (
              <p
                className={`tabular-meta mt-1.5 max-w-full truncate tracking-[0.16em] text-[#C9A66B]/80 ${
                  compact ? 'text-[9.5px]' : 'text-[10.5px] sm:text-xs'
                }`}
              >
                {metaCoordinate}
              </p>
            )}

            <span
              aria-hidden="true"
              className={`block h-px bg-[#C9A66B]/30 ${compact ? 'my-2 w-7' : 'my-3 w-10'}`}
            />

            <p
              className={`font-light tracking-[0.06em] text-[#968E82] italic ${
                compact ? 'text-[10px]' : 'text-[11px] sm:text-xs'
              }`}
            >
              {fallbackNotice}
            </p>
          </div>
        </div>
      ) : (
        <div
          className={`h-full w-full ${
            hoverZoom
              ? 'transition-transform duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.05]'
              : ''
          }`}
        >
          <img
            ref={imgRef}
            src={cleanSrc}
            alt={alt}
            crossOrigin={crossOrigin}
            draggable={false}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`noir-heritage-img h-full w-full object-cover will-change-[opacity,transform,filter] ${
              instantReveal
                ? 'opacity-100'
                : isLoaded
                  ? 'scale-100 opacity-100'
                  : 'scale-[1.03] opacity-0'
            } ${imgClassName}`}
          />
        </div>
      )}

      {/* Unified Noir Heritage 4-corner vignette + bottom melt into #0B0A09 obsidian lacquer */}
      {!showPlaceholder && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'linear-gradient(to top, rgba(11,10,9,0.85) 0%, transparent 45%), radial-gradient(circle at center, transparent 45%, rgba(11,10,9,0.72) 100%)',
          }}
        />
      )}
    </div>
  );
}
