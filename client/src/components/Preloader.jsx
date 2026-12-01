import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useDestinations } from '../context/DestinationsContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE } from '../lib/motion';

const SESSION_KEY = 'editorial-preloader-shown';
const MIN_DURATION_MS = 900;
const HARD_TIMEOUT_MS = 7500; // API aborts at 6s -> fallback data; this is a last safety net

const COORDINATE_TICKS = [
  '21°51\'04"N · 104°05\'18"E — Tây Bắc',
  '20°54\'36"N · 107°11\'02"E — Vịnh Bắc Bộ',
  '16°28\'10"N · 107°34\'40"E — Cố Đô Huế',
  '15°52\'48"N · 108°19\'41"E — Phố Hội',
  '9°55\'27"N · 106°18\'12"E — Trà Vinh',
];

export default function Preloader() {
  const { initialFetchDone } = useDestinations();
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
  const [coordIndex, setCoordIndex] = useState(0);

  const startedAtRef = useRef(Date.now());
  const fetchDoneRef = useRef(initialFetchDone);
  fetchDoneRef.current = initialFetchDone;

  // Timers + progress loop run ONCE per mount (not re-created when the fetch resolves)
  useEffect(() => {
    if (!visible) return undefined;

    const minTimer = setTimeout(
      () => setMinTimePassed(true),
      reducedMotion ? 250 : MIN_DURATION_MS
    );
    const hardTimer = setTimeout(() => setHardTimeout(true), HARD_TIMEOUT_MS);
    const coordInterval = setInterval(() => {
      setCoordIndex((prev) => (prev + 1) % COORDINATE_TICKS.length);
    }, 320);

    let rafId = 0;
    const tick = () => {
      const elapsed = Date.now() - startedAtRef.current;
      const ceiling = fetchDoneRef.current ? 99 : 92;
      const computed = Math.min(ceiling, Math.round((1 - Math.exp(-elapsed / 420)) * 99));
      setProgress((prev) => (computed > prev ? computed : prev));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      clearTimeout(minTimer);
      clearTimeout(hardTimer);
      clearInterval(coordInterval);
      cancelAnimationFrame(rafId);
    };
  }, [visible, reducedMotion]);

  // Exit when data (or fallback) is ready AND the minimum display time has passed
  useEffect(() => {
    if (!visible) return undefined;
    if ((initialFetchDone && minTimePassed) || hardTimeout) {
      setProgress(100);
      const exitTimer = setTimeout(
        () => {
          try {
            sessionStorage.setItem(SESSION_KEY, '1');
          } catch {
            // ignore storage error
          }
          setVisible(false);
        },
        reducedMotion ? 120 : 340
      );
      return () => clearTimeout(exitTimer);
    }
    return undefined;
  }, [visible, initialFetchDone, minTimePassed, hardTimeout, reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="editorial-preloader"
          initial={{ y: '0%' }}
          exit={
            reducedMotion
              ? { opacity: 0 }
              : { y: '-100%', transition: { duration: 0.85, ease: EASE } }
          }
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#111315] px-6 py-8 text-[#F2F4F8] sm:px-12 sm:py-12"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4 text-xs text-white/60">
            <span className="tracking-[0.18em] uppercase">Ấn bản Điện ảnh · Việt Nam</span>
            <span className="tabular-meta hidden sm:inline">{COORDINATE_TICKS[coordIndex]}</span>
          </div>

          <div className="my-auto flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-end">
            <div>
              <p className="mb-3 text-xs text-white/55">
                Khám phá di sản, kiến trúc & cảnh quan bản địa
              </p>
              <h1
                className="font-editorial font-normal tracking-[-0.02em] text-[#F7F5F0]"
                style={{ fontSize: 'clamp(3rem, 8vw, 6.5rem)', lineHeight: 0.95 }}
              >
                Dải Đất
              </h1>
            </div>

            <div className="flex flex-col items-start sm:items-end">
              <span
                className="font-editorial tabular-meta font-normal text-[#F7F5F0]"
                style={{ fontSize: 'clamp(3rem, 7vw, 5.5rem)', lineHeight: 0.9 }}
              >
                {String(progress).padStart(2, '0')}%
              </span>
              <span className="mt-2 text-xs text-white/50 sm:hidden">
                {COORDINATE_TICKS[coordIndex]}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="h-[1px] w-full overflow-hidden bg-white/15">
              <motion.div
                className="h-full origin-left bg-[#F7F5F0]"
                animate={{ scaleX: progress / 100 }}
                transition={{ duration: 0.25, ease: EASE }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/50">
              <span>Đang đồng bộ hồ sơ địa danh</span>
              <span className="tabular-meta">8°30&apos;N — 23°23&apos;N</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
