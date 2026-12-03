import { useCallback, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from 'framer-motion';
import { MoveHorizontal, Moon, Sun } from 'lucide-react';
import SmartImage from './SmartImage';
import { useLanguage } from '../context/LanguageContext';
import { SPRING_HANDLE } from '../utils/motion';

const MIN = 2;
const MAX = 98;

// Interactive Day & Night comparison slider (strict 16:9 desktop / 4:3 mobile cinematic ratio).
// Uses Pointer Events, touch-action: pan-y, select-none, and auto-fading corner labels.
export default function DayNightSlider({
  dayImage,
  nightImage,
  imageStatus,
  coordinates = '',
  name,
  compact = false,
}) {
  const { t } = useLanguage();
  const containerRef = useRef(null);
  const draggingRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [ariaValue, setAriaValue] = useState(50);

  const target = useMotionValue(50);
  const pos = useSpring(target, SPRING_HANDLE);

  useMotionValueEvent(target, 'change', (v) => setAriaValue(Math.round(v)));

  const clip = useTransform(pos, (v) => `inset(0 ${100 - v}% 0 0)`);
  const handleLeft = useTransform(pos, (v) => `${v}%`);
  const dayLabelOpacity = useTransform(pos, [10, 26], [0, 1]);
  const nightLabelOpacity = useTransform(pos, [74, 90], [1, 0]);

  const setFromClientX = useCallback(
    (clientX) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const percent = ((clientX - rect.left) / rect.width) * 100;
      target.set(Math.min(MAX, Math.max(MIN, percent)));
    },
    [target]
  );

  const handlePointerDown = (event) => {
    draggingRef.current = true;
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setFromClientX(event.clientX);
  };

  const handlePointerMove = (event) => {
    if (!draggingRef.current) return;
    setFromClientX(event.clientX);
  };

  const handlePointerUp = (event) => {
    draggingRef.current = false;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      target.set(Math.max(MIN, target.get() - 5));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      target.set(Math.min(MAX, target.get() + 5));
    }
  };

  const isVerifiedBoth =
    imageStatus === 'verified' &&
    (Boolean(String(dayImage || '').trim()) || Boolean(String(nightImage || '').trim()));

  if (!isVerifiedBoth) {
    return (
      <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
        <div
          className={`relative w-full overflow-hidden border border-[var(--border-brass)] bg-[#161412] ${
            compact ? 'aspect-[16/9]' : 'aspect-[4/3] md:aspect-[16/9]'
          }`}
        >
          <SmartImage
            src=""
            imageStatus="missing"
            alt={name}
            fallbackTitle={name}
            coordinates={coordinates}
            aspectClass="h-full w-full"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-4'}>
      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label={`${t.dayLabel} / ${t.nightLabel} — ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={ariaValue}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onDragStart={(e) => e.preventDefault()}
        style={{ touchAction: 'pan-y' }}
        className={`relative w-full cursor-ew-resize overflow-hidden border border-[var(--border-brass)] bg-[#161412] select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A66B] ${
          compact ? 'aspect-[16/9]' : 'aspect-[4/3] md:aspect-[16/9]'
        }`}
      >
        {/* Night layer (base) */}
        <div className="pointer-events-none absolute inset-0">
          <SmartImage
            src={nightImage}
            imageStatus="verified"
            coordinates={coordinates}
            alt={`${name} — ${t.nightLabel}`}
            fallbackTitle={`${name} — ${t.nightLabel}`}
            aspectClass="h-full w-full"
          />
        </div>

        {/* Day layer (dynamic clipPath) */}
        <motion.div className="pointer-events-none absolute inset-0" style={{ clipPath: clip }}>
          <SmartImage
            src={dayImage}
            imageStatus="verified"
            coordinates={coordinates}
            alt={`${name} — ${t.dayLabel}`}
            fallbackTitle={`${name} — ${t.dayLabel}`}
            aspectClass="h-full w-full"
          />
        </motion.div>

        {/* Auto-fading corner labels */}
        <motion.div
          style={{ opacity: dayLabelOpacity }}
          className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 border border-[var(--border-brass)] bg-[#0B0A09]/78 px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#EDE8DF] uppercase backdrop-blur-sm"
        >
          <Sun className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
          <span className="tabular-meta">{t.dayLabel}</span>
        </motion.div>

        <motion.div
          style={{ opacity: nightLabelOpacity }}
          className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 border border-[var(--border-brass)] bg-[#0B0A09]/78 px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#EDE8DF] uppercase backdrop-blur-sm"
        >
          <Moon className="h-3 w-3 text-[#C9A66B]" strokeWidth={1.5} />
          <span className="tabular-meta">{t.nightLabel}</span>
        </motion.div>

        {/* Fine brass divider & drag handle */}
        <motion.div
          className="pointer-events-none absolute top-0 bottom-0 z-10 w-px bg-[#C9A66B]"
          style={{
            left: handleLeft,
            boxShadow: '0 0 12px rgba(201, 166, 107, 0.55)',
          }}
        >
          <div
            className={`absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[#C9A66B] bg-[#0B0A09]/92 text-[#EDE8DF] backdrop-blur-sm transition-transform duration-300 ${
              compact ? 'h-9 w-9' : 'h-11 w-11'
            } ${dragging ? 'scale-110 shadow-[0_0_24px_rgba(201,166,107,0.45)]' : ''}`}
          >
            <MoveHorizontal className="h-4 w-4 text-[#C9A66B]" strokeWidth={1.5} />
          </div>
        </motion.div>
      </div>

      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#968E82]">
          <span>{t.sliderHint}</span>
          <div className="flex items-center gap-1.5">
            {[
              { label: t.sliderPresetDay, val: 92 },
              { label: t.sliderPresetMid, val: 50 },
              { label: t.sliderPresetNight, val: 8 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => target.set(preset.val)}
                className="min-h-[38px] border border-[var(--border-brass)] px-3 py-1 text-[11px] text-[#EDE8DF]/80 transition-colors hover:border-[#C9A66B] hover:text-[#EDE8DF]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
