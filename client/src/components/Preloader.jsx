import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useDestinations } from '../context/DestinationsContext';
import { useLanguage } from '../context/LanguageContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_NOIR } from '../utils/motion';
import { SESSION_KEY, setIntroPhase } from '../utils/intro';
import DongSonAstrolabe from './motifs/DongSonAstrolabe';

const MIN_DURATION_MS = 1350;
const HARD_TIMEOUT_MS = 7200; // Cold-start safety net (API aborts at 6s -> fallbackDestinations)

// Opening Ritual Preloader (runs 1x per session):
// Slow-spinning Đông Sơn astrolabe, antique brass % counter, italic Vietnamese epigraph,
// and a soft nocturnal mist dissolve (opacity 1 -> 0, scale 1 -> 1.04 over 1.0s).
export default function Preloader() {
  const { initialFetchDone } = useDestinations();
  const { t } = useLanguage();
  const reducedMotion = useReducedMotionPreference();

  const [visible, setVisible] = useState(() => {
    try {
      return !sessionStorage.getItem(SESSION_KEY);
    } catch {
      return true;
    }
  });

  const [progress, setProgress] = useState(0);
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [hardTimeout, setHardTimeout] = useState(false);

  const startedAtRef = useRef(Date.now());
  const fetchDoneRef = useRef(initialFetchDone);
  fetchDoneRef.current = initialFetchDone;

  useEffect(() => {
    if (!visible) return undefined;

    const minTimer = setTimeout(
      () => setMinTimePassed(true),
      reducedMotion ? 220 : MIN_DURATION_MS
    );
    const hardTimer = setTimeout(() => setHardTimeout(true), HARD_TIMEOUT_MS);

    let rafId = 0;
    const tick = () => {
      const elapsed = Date.now() - startedAtRef.current;
      const ceiling = fetchDoneRef.current ? 99 : 92;
      const computed = Math.min(ceiling, Math.round((1 - Math.exp(-elapsed / 540)) * 99));
      setProgress((prev) => (computed > prev ? computed : prev));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      clearTimeout(minTimer);
      clearTimeout(hardTimer);
      cancelAnimationFrame(rafId);
    };
  }, [visible, reducedMotion]);

  useEffect(() => {
    if (!visible) return undefined;
    if ((initialFetchDone && minTimePassed) || hardTimeout) {
      setProgress(100);
      const exitTimer = setTimeout(
        () => {
          try {
            sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            // ignore storage errors
          }
          setIntroPhase('revealing');
          setVisible(false);
        },
        reducedMotion ? 100 : 420
      );
      return () => clearTimeout(exitTimer);
    }
    return undefined;
  }, [visible, initialFetchDone, minTimePassed, hardTimeout, reducedMotion]);

  return (
    <AnimatePresence onExitComplete={() => setIntroPhase('done')}>
      {visible && (
        <motion.div
          key="noir-preloader"
          role="status"
          aria-label={t.preloaderStatus}
          initial={{ opacity: 1, scale: 1 }}
          exit={
            reducedMotion
              ? { opacity: 0, transition: { duration: 0.25 } }
              : {
                  opacity: 0,
                  scale: 1.04,
                  transition: { duration: 1.0, ease: EASE_NOIR },
                }
          }
          className="fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden bg-[#0B0A09] px-6 py-10 text-[#EDE8DF] sm:px-12 sm:py-12"
        >
          {/* Top header */}
          <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-brass)] pb-4">
            <span className="label-mono text-[#968E82]">{t.preloaderTag}</span>
            <span className="tabular-meta hidden text-[11px] tracking-[0.2em] text-[#C9A66B] sm:inline">
              01/64 — 64/64
            </span>
          </div>

          {/* Center Đông Sơn Astrolabe + Percentage + Italic Epigraph */}
          <div className="relative my-auto flex flex-col items-center justify-center text-center">
            <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
              <DongSonAstrolabe size={390} opacity={0.14} />
            </div>

            <div className="relative z-10 flex flex-col items-center">
              <h1
                className="font-editorial font-normal tracking-[0.22em] text-[#EDE8DF] uppercase"
                style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4.2rem)', lineHeight: 1.1 }}
              >
                {t.brand}
              </h1>

              <p className="font-editorial tabular-meta mt-5 text-4xl text-[#C9A66B] italic sm:text-5xl">
                {String(progress).padStart(2, '0')}
                <span className="ml-0.5 text-base opacity-70">%</span>
              </p>

              <p className="font-editorial mt-6 max-w-md text-base text-[#EDE8DF]/80 italic sm:text-xl">
                {t.preloaderQuote}
              </p>
            </div>
          </div>

          {/* Bottom antique brass progress rail */}
          <div className="relative z-10 space-y-3">
            <div className="h-px w-full overflow-hidden bg-[var(--border-brass)]">
              <div
                className="h-full origin-left bg-[#C9A66B] transition-transform duration-300 ease-out"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#968E82]">
              <span className="label-mono">{t.preloaderStatus}</span>
              <span className="tabular-meta tracking-[0.18em]">8°30′N — 23°23′N</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
