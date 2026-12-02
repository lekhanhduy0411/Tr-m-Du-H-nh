import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { cancelFrame, frame } from 'framer-motion';
import { useReducedMotionPreference } from './useReducedMotionPreference';
import { setLenis } from '../utils/scroll';

// Heavy, deliberate Lenis smooth scroll tailored for Noir Heritage (lerp: 0.075, wheelMultiplier: 0.85).
// Driven by Framer Motion's frame loop so useScroll reads exact Lenis positions with zero drift.
export function useSmoothScroll() {
  const reducedMotion = useReducedMotionPreference();
  const lenisRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current = null;
      setLenis(null);
      return undefined;
    }

    const lenis = new Lenis({
      lerp: 0.075,
      wheelMultiplier: 0.85,
      smoothWheel: true,
      touchMultiplier: 1.25,
      autoRaf: false,
    });

    lenisRef.current = lenis;
    setLenis(lenis);

    const update = ({ timestamp }) => lenis.raf(timestamp);
    frame.update(update, true);

    return () => {
      cancelFrame(update);
      lenis.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, [reducedMotion]);

  return lenisRef;
}
