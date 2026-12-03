import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useAnimationFrame, useMotionValue } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSound } from '../../context/SoundContext';
import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference';
import { EASE_NOIR } from '../../utils/motion';
import { toRoman } from '../../utils/format';
import { useIntroPhase } from '../../utils/intro';
import SmartImage from '../SmartImage';
import SplitTextReveal from '../motion/SplitTextReveal';

const AUTO_INTERVAL_MS = 8000;
const MAX_VISIBLE_ROMAN_PILLS = 6;

// Section 1: The Threshold (100svh)
// Dynamically scales to any destination count from API without overflowing or colliding on mobile/desktop.
export default function NoirHero({ destinations = [] }) {
  const { t } = useLanguage();
  const { playMicroSfx } = useSound();
  const reduced = useReducedMotionPreference();
  const introPhase = useIntroPhase();

  const [activeIdx, setActiveIdx] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  const progress = useMotionValue(0);
  const introReady = introPhase !== 'loading';

  // Clamp activeIdx safely if destinations list shrinks
  useEffect(() => {
    if (destinations.length > 0 && activeIdx >= destinations.length) {
      setActiveIdx(0);
    }
  }, [destinations.length, activeIdx]);

  useEffect(() => {
    destinations.forEach((dest) => {
      if (dest.imageStatus === 'verified' && dest.heroImage) {
        const img = new Image();
        img.decoding = 'async';
        img.src = dest.heroImage;
      }
    });
  }, [destinations]);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const selectSlide = useCallback(
    (idx) => {
      if (!destinations.length) return;
      const wrapped = ((idx % destinations.length) + destinations.length) % destinations.length;
      if (wrapped === activeIdx) return;
      playMicroSfx('paper');
      setActiveIdx(wrapped);
      progress.set(0);
    },
    [activeIdx, destinations.length, playMicroSfx, progress]
  );

  const paused = reduced || hovered || tabHidden || !introReady || destinations.length <= 1;
  useAnimationFrame((_, delta) => {
    if (paused) return;
    const next = progress.get() + Math.min(delta, 50) / AUTO_INTERVAL_MS;
    if (next >= 1) {
      progress.set(0);
      setActiveIdx((prev) => (prev + 1) % destinations.length);
    } else {
      progress.set(next);
    }
  });

  // Compute compact visible Roman window when total destinations exceed MAX_VISIBLE_ROMAN_PILLS
  const visibleIndices = useMemo(() => {
    const total = destinations.length;
    if (total <= MAX_VISIBLE_ROMAN_PILLS) {
      return Array.from({ length: total }, (_, i) => i);
    }
    const half = Math.floor(MAX_VISIBLE_ROMAN_PILLS / 2);
    let start = Math.max(0, activeIdx - half);
    if (start + MAX_VISIBLE_ROMAN_PILLS > total) {
      start = Math.max(0, total - MAX_VISIBLE_ROMAN_PILLS);
    }
    return Array.from({ length: MAX_VISIBLE_ROMAN_PILLS }, (_, i) => start + i);
  }, [destinations.length, activeIdx]);

  const active = destinations[activeIdx] || destinations[0] || null;
  if (!active) return null;

  const codeBadge = active.provinceCode || `${String(activeIdx + 1).padStart(2, '0')}/64`;
  const hasMany = destinations.length > MAX_VISIBLE_ROMAN_PILLS;

  return (
    <section
      id="cong-mo"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="relative flex min-h-[100svh] w-full flex-col items-center justify-center overflow-hidden bg-[#0B0A09] px-6 text-[#EDE8DF] md:px-12"
    >
      {/* Stacked full-bleed photographs (NO mode="wait", zero black flash) */}
      <div className="absolute inset-0">
        <AnimatePresence initial={false}>
          <motion.div
            key={active.slug}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.08 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 1.0, ease: EASE_NOIR } }}
            transition={{ duration: reduced ? 0.3 : 1.2, ease: EASE_NOIR }}
            className="absolute inset-0 will-change-[transform,opacity]"
          >
            <motion.div
              initial={{ scale: 1 }}
              animate={reduced ? { scale: 1 } : { scale: 1.05 }}
              transition={{ duration: 8.5, ease: 'linear' }}
              className="h-full w-full will-change-transform"
            >
              <SmartImage
                src={active.imageStatus === 'verified' ? active.heroImage : ''}
                imageStatus={active.imageStatus === 'verified' ? 'verified' : active.imageStatus || 'missing'}
                coordinates={active.coordinates}
                alt={active.name}
                fallbackTitle={active.name}
                fallbackSubtitle={active.location}
                aspectClass="h-full w-full"
                priority
                instantReveal
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 4-corner Vignette focusing gaze to center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            'radial-gradient(circle at center, rgba(11,10,9,0.22) 0%, rgba(11,10,9,0.9) 100%)',
        }}
      />

      {/* Centered Solemn Composition */}
      <div className="relative z-10 mx-auto max-w-4xl pt-12 pb-24 text-center">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active.slug}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.85, ease: EASE_NOIR } }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.2 } }
                : { opacity: 0, y: -16, transition: { duration: 0.4, ease: EASE_NOIR } }
            }
          >
            <p className="label-mono mb-6 text-[#C9A66B]">
              {t.chapter} {toRoman(activeIdx + 1)} // {codeBadge}
            </p>

            <SplitTextReveal
              as="h1"
              immediate
              active={introReady}
              delay={introPhase === 'revealing' ? 0.45 : 0.05}
              stagger={0.06}
              text={active.name}
              className="font-editorial block font-normal text-[#EDE8DF]"
              style={{
                fontSize: 'clamp(2.8rem, 7.5vw, 6.2rem)',
                lineHeight: 1.08,
                letterSpacing: '-0.02em',
              }}
            />

            <p className="tabular-meta mt-6 text-[11px] tracking-[0.2em] text-[#EDE8DF]/75 uppercase sm:text-xs">
              <span>{active.coordinates}</span>
              <span aria-hidden="true" className="mx-3 text-[#C9A66B]">
                •
              </span>
              <span>{active.location}</span>
            </p>

            <div className="mt-10 flex justify-center">
              <Link
                to={`/dia-danh/${active.slug}`}
                onClick={() => playMicroSfx('paper')}
                className="group inline-flex min-h-[46px] items-center gap-3 border border-[var(--border-brass-strong)] bg-[#0B0A09]/45 px-7 py-3 text-xs tracking-[0.16em] text-[#EDE8DF] uppercase backdrop-blur-sm transition-colors duration-500 hover:border-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09]"
              >
                <span>{t.heroExplore}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </Link>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom-center: 1px x 60px Antique Brass Scroll Guide Line (hidden on narrow mobile to avoid overlap) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-3 md:flex"
      >
        <span className="label-mono !text-[9.5px] text-[#968E82]">{t.heroScrollHint}</span>
        <div className="relative h-[60px] w-px overflow-hidden bg-[rgba(201,166,107,0.22)]">
          <span
            className="anim-noir-pulse absolute inset-x-0 top-0 h-1/2 w-full"
            style={{
              background: 'linear-gradient(to bottom, transparent, #C9A66B, transparent)',
            }}
          />
        </div>
      </div>

      {/* Dynamic Roman Switcher — auto-windows cleanly when API count exceeds 6 */}
      <div className="absolute inset-x-0 bottom-6 z-10 flex items-center justify-center gap-0.5 px-4 md:inset-x-auto md:right-12 md:bottom-8 md:justify-end md:px-0">
        {hasMany && (
          <button
            type="button"
            onClick={() => selectSlide(activeIdx - 1)}
            aria-label={t.heroPrevAria}
            className="flex h-11 w-9 items-center justify-center text-[#968E82] transition-colors hover:text-[#C9A66B]"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
        )}

        {visibleIndices.map((idx) => {
          const dest = destinations[idx];
          if (!dest) return null;
          const isCurrent = idx === activeIdx;
          return (
            <button
              key={dest.slug}
              type="button"
              onClick={() => selectSlide(idx)}
              aria-label={`${toRoman(idx + 1)} — ${dest.name}`}
              aria-pressed={isCurrent}
              className={`relative flex min-h-[44px] min-w-[32px] flex-col items-center justify-center px-1.5 font-editorial text-sm transition-colors duration-500 sm:min-w-[36px] ${
                isCurrent ? 'text-[#EDE8DF] italic' : 'text-[#968E82]/70 hover:text-[#EDE8DF]'
              }`}
            >
              <span>{toRoman(idx + 1)}</span>
              <span
                aria-hidden="true"
                className={`mt-1.5 h-1.5 w-1.5 rounded-full transition-all duration-500 ${
                  isCurrent ? 'scale-100 bg-[#8C3B2B]' : 'scale-0 bg-transparent'
                }`}
              />
            </button>
          );
        })}

        {hasMany && (
          <>
            <button
              type="button"
              onClick={() => selectSlide(activeIdx + 1)}
              aria-label={t.heroNextAria}
              className="flex h-11 w-9 items-center justify-center text-[#968E82] transition-colors hover:text-[#C9A66B]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <span className="tabular-meta ml-1 hidden text-[10px] tracking-[0.16em] text-[#968E82] sm:inline">
              {String(activeIdx + 1).padStart(2, '0')}/{String(destinations.length).padStart(2, '0')}
            </span>
          </>
        )}
      </div>
    </section>
  );
}
