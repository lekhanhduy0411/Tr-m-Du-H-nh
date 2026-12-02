// Shared Lenis bridge with reference-counted scroll locking for overlays (Menu, Journal, Lightbox).
let lenisInstance = null;
let lockCount = 0;

export function setLenis(instance) {
  lenisInstance = instance;
  if (lenisInstance && lockCount > 0) {
    lenisInstance.stop();
  }
}

export function getLenis() {
  return lenisInstance;
}

export function lockScroll() {
  lockCount += 1;
  if (lockCount === 1) {
    lenisInstance?.stop();
    if (typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden';
    }
  }
}

export function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    lenisInstance?.start();
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }
}

export function scrollToTarget(target, { offset = -96, duration = 1.4 } = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  if (lenisInstance) {
    lenisInstance.scrollTo(el, { offset, duration });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: 'smooth' });
  }
}

export function scrollToTop(immediate = false) {
  if (lenisInstance) {
    lenisInstance.scrollTo(0, { immediate, force: true, duration: immediate ? 0 : 1.4 });
  } else {
    window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
  }
}
