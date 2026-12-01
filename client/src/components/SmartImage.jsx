import { useEffect, useState } from 'react';

export default function SmartImage({
  src,
  alt = '',
  fallbackTitle = 'Việt Nam',
  fallbackSubtitle = '',
  accentColor = '#2D6A4F',
  aspectClass = 'aspect-[16/10]',
  className = '',
  imgClassName = '',
  hoverZoom = false,
  priority = false,
  crossOrigin,
}) {
  const [status, setStatus] = useState(src ? 'loading' : 'error');

  useEffect(() => {
    setStatus(src ? 'loading' : 'error');
  }, [src]);

  return (
    <div
      className={`relative overflow-hidden bg-[var(--bg-surface)] select-none ${aspectClass} ${className}`}
    >
      {/* Skeleton loading placeholder */}
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--bg-surface)]"
        >
          <div
            className="h-full w-full opacity-40"
            style={{
              background:
                'linear-gradient(110deg, transparent 20%, rgba(128,128,128,0.14) 50%, transparent 80%)',
            }}
          />
        </div>
      )}

      {/* Artistic Editorial Fallback if image fails to load */}
      {status === 'error' ? (
        <div
          role="img"
          aria-label={alt || fallbackTitle}
          className="relative flex h-full w-full flex-col justify-between p-6 text-[#F7F5F0]"
          style={{
            background: `linear-gradient(145deg, ${accentColor} 0%, #15181C 100%)`,
          }}
        >
          <div className="flex items-center justify-between text-[11px] tracking-[0.16em] text-[#F7F5F0]/70 uppercase">
            <span>Dải Đất Archive</span>
            <span className="h-[1px] w-10 bg-[#F7F5F0]/40" />
          </div>
          <div>
            <p className="font-editorial text-2xl leading-tight font-medium sm:text-3xl">
              {fallbackTitle}
            </p>
            {fallbackSubtitle && (
              <p className="mt-1.5 text-xs text-[#F7F5F0]/75">{fallbackSubtitle}</p>
            )}
          </div>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          crossOrigin={crossOrigin}
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`h-full w-full object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          } ${hoverZoom ? 'lg:group-hover:scale-[1.04]' : ''} ${imgClassName}`}
        />
      )}
    </div>
  );
}
