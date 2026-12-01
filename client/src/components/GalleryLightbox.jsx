import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import SmartImage from './SmartImage';

export default function GalleryLightbox({
  items = [],
  destinationName = '',
  accentColor = '#2D6A4F',
}) {
  const [activeIndex, setActiveIndex] = useState(null);
  const touchStartXRef = useRef(null);

  const isOpen = activeIndex !== null && items[activeIndex];

  const close = useCallback(() => setActiveIndex(null), []);

  const showPrev = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev - 1 + items.length) % items.length));
  }, [items.length]);

  const showNext = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % items.length));
  }, [items.length]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, close, showPrev, showNext]);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 48) {
      if (delta > 0) showPrev();
      else showNext();
    }
  };

  if (!items.length) return null;

  return (
    <>
      {/* Editorial Asymmetric Gallery Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
        {items.map((item, idx) => {
          const isLead = idx === 0;
          return (
            <figure
              key={`${item.url}-${idx}`}
              className={`group ${
                isLead ? 'sm:col-span-12' : 'sm:col-span-6'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                data-cursor="PHÓNG TO"
                className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <SmartImage
                  src={item.url}
                  alt={item.caption}
                  fallbackTitle={destinationName}
                  fallbackSubtitle={item.caption}
                  accentColor={accentColor}
                  aspectClass={isLead ? 'aspect-[16/9]' : 'aspect-[4/3]'}
                  hoverZoom
                  className="border border-[var(--border-hairline)]"
                />
              </button>
              <figcaption className="mt-3 flex flex-col justify-between gap-1.5 border-b border-[var(--border-hairline)] pb-3 sm:flex-row sm:items-baseline">
                <p className="text-sm text-[var(--text-primary)]">{item.caption}</p>
                {item.cameraSpec && (
                  <span className="tabular-meta shrink-0 text-[11px] text-[var(--text-muted)]">
                    {item.cameraSpec}
                  </span>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Fullscreen Darkroom Lightbox */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="editorial-lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={close}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            role="dialog"
            aria-modal="true"
            aria-label={`Thư viện ảnh ${destinationName}`}
            data-lenis-prevent
            className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#0E1012]/96 p-4 text-[#F2F4F8] backdrop-blur-md sm:p-8"
          >
            {/* Top bar */}
            <div
              className="flex items-center justify-between"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="tabular-meta text-xs text-white/70">
                {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} ·{' '}
                {destinationName}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Đóng trình xem ảnh"
                className="flex h-11 w-11 items-center justify-center border border-white/15 text-white/80 transition-colors hover:border-white/40 hover:text-white"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            {/* Center image stage */}
            <div
              className="relative my-4 flex flex-1 items-center justify-center overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={showPrev}
                  aria-label="Ảnh trước"
                  className="absolute left-0 z-10 flex h-11 w-11 items-center justify-center border border-white/15 bg-[#111315]/70 text-white transition-colors hover:border-white/45 sm:left-2"
                >
                  <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                </button>
              )}

              <motion.img
                key={items[activeIndex].url}
                src={items[activeIndex].url}
                alt={items[activeIndex].caption}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28 }}
                className="max-h-[72vh] max-w-[90vw] object-contain sm:max-w-[80vw]"
              />

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Ảnh tiếp theo"
                  className="absolute right-0 z-10 flex h-11 w-11 items-center justify-center border border-white/15 bg-[#111315]/70 text-white transition-colors hover:border-white/45 sm:right-2"
                >
                  <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                </button>
              )}
            </div>

            {/* Bottom EXIF & caption bar */}
            <div
              className="mx-auto flex w-full max-w-4xl flex-col justify-between gap-3 border-t border-white/12 pt-4 sm:flex-row sm:items-end"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm text-[#F2F4F8] sm:text-base">
                {items[activeIndex].caption}
              </p>
              {items[activeIndex].cameraSpec && (
                <div className="tabular-meta flex shrink-0 items-center gap-2 text-xs text-white/65">
                  <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>{items[activeIndex].cameraSpec}</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
