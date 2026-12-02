import { useEffect, useRef, useState } from 'react';

// Noir Heritage photograph frame:
// - Strictly calibrated for 16:9, 3:4, and 4:3 museum aspect ratios.
// - Smoothly resolves from #161412 lacquer skeleton (opacity 0 -> 1 in 850ms).
// - Optional `blendEdges` softens borders seamlessly into #0B0A09 obsidian.
// - Archival lacquer + Hồi văn geometric fallback if an external image fails to load.
export default function SmartImage({
  src,
  alt = '',
  fallbackTitle = 'Việt Nam',
  fallbackSubtitle = '',
  aspectClass = 'aspect-[16/9]',
  className = '',
  imgClassName = '',
  hoverZoom = false,
  blendEdges = false,
  instantReveal = false,
  priority = false,
  crossOrigin,
}) {
  const imgRef = useRef(null);
  const [status, setStatus] = useState(() => {
    if (!src) return 'error';
    return instantReveal ? 'loaded' : 'loading';
  });

  useEffect(() => {
    if (!src) {
      setStatus('error');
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
  }, [src, instantReveal]);

  const isLoaded = status === 'loaded';

  return (
    <div
      className={`relative overflow-hidden bg-[#161412] select-none ${aspectClass} ${className}`}
    >
      {/* Lacquer skeleton surface (#161412) */}
      {status !== 'error' && !instantReveal && (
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

      {/* Archival Noir Lacquer + Hồi văn fallback */}
      {status === 'error' ? (
        <div
          role="img"
          aria-label={alt || fallbackTitle}
          className="relative flex h-full w-full flex-col justify-between p-6 text-[#EDE8DF]"
          style={{
            background:
              'radial-gradient(circle at 75% 25%, rgba(201,166,107,0.12), transparent 58%), linear-gradient(155deg, #161412 0%, #0B0A09 100%)',
          }}
        >
          {/* Hồi văn inner corner strokes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 border border-[rgba(212,175,118,0.2)]"
          />
          <div className="relative flex items-center justify-between text-[10px] tracking-[0.2em] text-[#C9A66B] uppercase">
            <span className="tabular-meta">TRẠM DU HÀNH // NOIR ARCHIVE</span>
            <span className="h-px w-8 bg-[#C9A66B]/40" />
          </div>
          <div className="relative">
            <p className="font-editorial text-2xl leading-tight font-normal text-[#EDE8DF] sm:text-3xl">
              {fallbackTitle}
            </p>
            {fallbackSubtitle && (
              <p className="mt-1.5 text-xs text-[#968E82]">{fallbackSubtitle}</p>
            )}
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
            src={src}
            alt={alt}
            crossOrigin={crossOrigin}
            draggable={false}
            loading={priority ? 'eager' : 'lazy'}
            decoding={priority ? 'sync' : 'async'}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('error')}
            className={`h-full w-full object-cover will-change-[opacity,transform] ${
              instantReveal
                ? 'opacity-100'
                : `transition-[opacity,transform] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isLoaded ? 'scale-100 opacity-100' : 'scale-[1.03] opacity-0'
                  }`
            } ${imgClassName}`}
          />
        </div>
      )}

      {/* Optional soft edge blend into #0B0A09 obsidian */}
      {blendEdges && status !== 'error' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 52%, rgba(11,10,9,0.52) 100%)',
          }}
        />
      )}
    </div>
  );
}
