import { useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { useReducedMotionPreference } from './useReducedMotionPreference';

// Returns a ref to the active Lenis instance (null when reduced-motion is on).
// Scroll-to-top on route change is triggered by the router shell AFTER the exit curtain finishes.
export function useSmoothScroll() {
  const reducedMotion = useReducedMotionPreference();
  const lenisRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      lenisRef.current = null;
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;
    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  return lenisRef;
}
