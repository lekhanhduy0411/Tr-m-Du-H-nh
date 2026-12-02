import { useSyncExternalStore } from 'react';

function makeMediaHook(query) {
  const subscribe = (cb) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mq = window.matchMedia(query);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  };
  const getSnapshot = () =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false;
  return () => useSyncExternalStore(subscribe, getSnapshot, () => false);
}

const useDesktopWidth = makeMediaHook('(min-width: 1024px)');
const useFinePointer = makeMediaHook('(pointer: fine) and (hover: hover)');
const useReducedQuery = makeMediaHook('(prefers-reduced-motion: reduce)');

// Single source of truth for "should we run the heavy desktop-only choreography?"
//  - isDesktop : viewport >= 1024px
//  - reduced   : prefers-reduced-motion
//  - fancy     : desktop + fine pointer + motion allowed (3D tilt, magnet, parallax columns, pinned gallery)
export function useMotionCapability() {
  const isDesktop = useDesktopWidth();
  const finePointer = useFinePointer();
  const reduced = useReducedQuery();
  return {
    isDesktop,
    reduced,
    finePointer,
    fancy: isDesktop && finePointer && !reduced,
    pinned: isDesktop && !reduced,
  };
}
