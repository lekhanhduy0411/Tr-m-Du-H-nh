import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import SmartImage from './SmartImage';
import { EASE_NOIR } from '../utils/motion';
import { lockScroll, unlockScroll } from '../utils/scroll';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';

// Splits cameraSpec strings (e.g. "28mm f/4.0 · 1/250s · ISO 100 — Bờ Bắc Ao Bà Om")
// into compact, wrappable EXIF tokens without breaking "ISO 100" or Vietnamese angle notes.
function parseCameraSpecTokens(cameraSpec) {
  if (!cameraSpec) return [];
  return String(cameraSpec)
    .split(/\s*(?:·|•|\||—|–|,)\s*/)
    .flatMap((segment) => {
      const trimmed = segment.trim();
      if (!trimmed) return [];
      const lensPair = trimmed.match(/^(\d+(?:\.\d+)?mm)\s+(f\/[\d.]+)$/i);
      if (lensPair) return [lensPair[1], lensPair[2]];
      return [trimmed];
    });
}

function ExifTokenRow({ cameraSpec, showIcon = false }) {
  const tokens = parseCameraSpecTokens(cameraSpec);
  if (!tokens.length) return null;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tracking-[0.12em] text-[#C9A66B]/90 uppercase">
      {showIcon && <Camera className="h-3.5 w-3.5 text-[#C9A66B]" strokeWidth={1.5} />}
      {tokens.map((token, idx) => (
        <span key={`${token}-${idx}`} className="inline-flex items-center gap-2.5 break-words">
          <span>{token}</span>
          {idx < tokens.length - 1 && (
            <span aria-hidden="true" className="text-[#C9A66B]/35">
              /
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

const lightboxSlideVariants = {
  enter: (dir) => ({
    x: dir === 0 ? 0 : 60 * dir,
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.65, ease: EASE_NOIR },
  },
  exit: (dir) => ({
    x: dir === 0 ? 0 : -60 * dir,
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.45, ease: EASE_NOIR },
  }),
};

const lightboxReducedVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.16 } },
};

// Fullscreen Noir darkroom lightbox with directional transitions, neighbor preloading,
// keyboard navigation, mobile swipe, and automatic Lenis scroll lock.
export function LightboxViewer({ items = [], activeIndex, onChange, destinationName = '' }) {
  const reducedMotion = useReducedMotionPreference();
  const touchStartXRef = useRef(null);
  const [direction, setDirection] = useState(0);

  const isOpen = activeIndex !== null && activeIndex !== undefined && Boolean(items[activeIndex]);

  const close = useCallback(() => {
    setDirection(0);
    onChange(null);
  }, [onChange]);

  const showPrev = useCallback(() => {
    if (items.length <= 1) return;
    setDirection(-1);
    onChange((activeIndex - 1 + items.length) % items.length);
  }, [activeIndex, items.length, onChange]);

  const showNext = useCallback(() => {
    if (items.length <= 1) return;
    setDirection(1);
    onChange((activeIndex + 1) % items.length);
  }, [activeIndex, items.length, onChange]);

  // Preload adjacent frames
  useEffect(() => {
    if (!isOpen || items.length <= 1) return;
    const nextUrl = items[(activeIndex + 1) % items.length]?.url;
    const prevUrl = items[(activeIndex - 1 + items.length) % items.length]?.url;
    [nextUrl, prevUrl].forEach((url) => {
      if (url) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      }
    });
  }, [isOpen, activeIndex, items]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') showPrev();
      if (e.key === 'ArrowRight') showNext();
    };

    lockScroll();
    window.addEventListener('keydown', handleKey);
    return () => {
      unlockScroll();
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
    if (Math.abs(delta) > 44) {
      if (delta > 0) showPrev();
      else showNext();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="noir-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.2 : 0.45, ease: EASE_NOIR }}
          onClick={close}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          role="dialog"
          aria-modal="true"
          aria-label={`Gallery — ${destinationName}`}
          data-lenis-prevent
          className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#0B0A09]/96 p-5 text-[#EDE8DF] backdrop-blur-md sm:p-8"
        >
          {/* Top bar */}
          <div
            className="flex items-center justify-between gap-4 border-b border-[var(--border-brass)] pb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="tabular-meta min-w-0 truncate text-xs tracking-[0.18em] text-[#C9A66B] uppercase">
              {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} ·{' '}
              <span className="text-[#EDE8DF]">{destinationName}</span>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Đóng trình xem ảnh"
              className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border-brass)] text-[#EDE8DF] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
            >
              <X className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>

          {/* Center stacked directional image stage */}
          <div
            className="relative my-4 flex flex-1 items-center justify-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {items.length > 1 && (
              <button
                type="button"
                onClick={showPrev}
                aria-label="Ảnh trước"
                className="absolute left-0 z-20 flex h-11 w-11 items-center justify-center border border-[var(--border-brass)] bg-[#0B0A09]/80 text-[#EDE8DF] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B] sm:left-2"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
              </button>
            )}

            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={`${activeIndex}-${items[activeIndex].url}`}
                custom={direction}
                variants={reducedMotion ? lightboxReducedVariants : lightboxSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-[transform,opacity]"
              >
                <img
                  src={items[activeIndex].url}
                  alt={items[activeIndex].caption}
                  draggable={false}
                  decoding="async"
                  className="pointer-events-auto max-h-[68vh] max-w-[90vw] border border-[var(--border-brass)] object-contain select-none sm:max-w-[78vw]"
                />
              </motion.div>
            </AnimatePresence>

            {items.length > 1 && (
              <button
                type="button"
                onClick={showNext}
                aria-label="Ảnh tiếp theo"
                className="absolute right-0 z-20 flex h-11 w-11 items-center justify-center border border-[var(--border-brass)] bg-[#0B0A09]/80 text-[#EDE8DF] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B] sm:right-2"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
              </button>
            )}
          </div>

          {/* Stacked EXIF & full-width Caption footer */}
          <div
            className="mx-auto w-full max-w-4xl min-w-0 border-t border-[var(--border-brass)] pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: EASE_NOIR }}
                className="flex min-w-0 flex-col gap-2"
              >
                <ExifTokenRow cameraSpec={items[activeIndex].cameraSpec} showIcon />
                <p className="w-full min-w-0 break-words text-sm leading-relaxed text-[#EDE8DF]/90 sm:text-base">
                  {items[activeIndex].caption}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Noir Heritage Editorial Gallery Grid + Fullscreen Darkroom Lightbox
// Each card locks bounds (`min-w-0 overflow-hidden`) and stacks wrappable EXIF metadata above full-width captions.
export default function GalleryLightbox({
  items = [],
  imageStatus,
  destinationName = '',
  coordinates = '',
}) {
  const [activeIndex, setActiveIndex] = useState(null);

  if (imageStatus !== 'verified' || !items.length) {
    return (
      <div className="border border-[var(--border-brass)] bg-[#161412]">
        <SmartImage
          src=""
          imageStatus="missing"
          alt={destinationName}
          fallbackTitle={destinationName}
          coordinates={coordinates}
          aspectClass="aspect-[16/9]"
        />
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-12">
        {items.map((item, idx) => {
          const isLead = idx === 0;
          return (
            <figure
              key={`${item.url}-${idx}`}
              className={`group min-w-0 overflow-hidden ${isLead ? 'sm:col-span-12' : 'sm:col-span-6'}`}
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="block w-full cursor-zoom-in text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B]"
              >
                <SmartImage
                  src={item.url}
                  imageStatus="verified"
                  coordinates={coordinates}
                  alt={item.caption}
                  fallbackTitle={destinationName}
                  fallbackSubtitle={item.caption}
                  aspectClass={isLead ? 'aspect-[16/9]' : 'aspect-[4/3]'}
                  hoverZoom
                  className="border border-[var(--border-brass)] transition-colors duration-500 group-hover:border-[var(--border-brass-strong)]"
                />
              </button>
              <figcaption className="flex min-w-0 flex-col gap-2 border-b border-[var(--border-brass)] pt-3 pb-3.5">
                <ExifTokenRow cameraSpec={item.cameraSpec} />
                <p className="w-full min-w-0 break-words text-sm leading-relaxed text-[#EDE8DF]/85">
                  {item.caption}
                </p>
              </figcaption>
            </figure>
          );
        })}
      </div>

      <LightboxViewer
        items={items}
        activeIndex={activeIndex}
        onChange={setActiveIndex}
        destinationName={destinationName}
      />
    </>
  );
}
