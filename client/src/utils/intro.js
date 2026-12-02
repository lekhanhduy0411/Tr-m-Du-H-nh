import { useSyncExternalStore } from 'react';

// Shared "intro" phase so the Preloader and the Hero can choreograph together:
//  loading   -> preloader visible, hero image held at scale(1.22)
//  revealing -> curtain splitting, hero image settles to scale(1)
//  done      -> everything idle
export const SESSION_KEY = 'editorial-preloader-shown';

function initialPhase() {
  try {
    return sessionStorage.getItem(SESSION_KEY) ? 'done' : 'loading';
  } catch {
    return 'loading';
  }
}

let phase = typeof window === 'undefined' ? 'done' : initialPhase();
const listeners = new Set();

export function setIntroPhase(next) {
  if (phase === next) return;
  phase = next;
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useIntroPhase() {
  return useSyncExternalStore(
    subscribe,
    () => phase,
    () => 'done'
  );
}
