import { useEffect, useRef, useState } from 'react';
import { useCursor } from '../context/CursorContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_CSS } from '../lib/motion';

const LERP = 0.22;

export default function EditorialCursor() {
  const { cursorLabel, setCursor, clearCursor } = useCursor();
  const reducedMotion = useReducedMotionPreference();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);

  const rootRef = useRef(null);
  const pos = useRef({ x: -200, y: -200, tx: -200, ty: -200 });

  // Desktop + fine pointer only (hidden on touch devices and < 1024px)
  useEffect(() => {
    const check = () => {
      const fine = window.matchMedia?.('(pointer: fine)').matches;
      const hover = window.matchMedia?.('(hover: hover)').matches;
      setEnabled(Boolean(fine && hover && window.innerWidth >= 1024 && !reducedMotion));
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [reducedMotion]);

  useEffect(() => {
    if (!enabled) {
      document.body.classList.remove('has-editorial-cursor');
      return undefined;
    }
    document.body.classList.add('has-editorial-cursor');

    const onMove = (event) => {
      pos.current.tx = event.clientX;
      pos.current.ty = event.clientY;
      setVisible(true);
      const target = event.target?.closest?.('[data-cursor]');
      if (target) setCursor(target.getAttribute('data-cursor') || '');
      else clearCursor();
    };
    const onLeave = () => {
      setVisible(false);
      clearCursor();
    };

    let rafId = 0;
    const loop = () => {
      const p = pos.current;
      p.x += (p.tx - p.x) * LERP;
      p.y += (p.ty - p.y) * LERP;
      if (rootRef.current) {
        rootRef.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.classList.remove('has-editorial-cursor');
      window.removeEventListener('mousemove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, setCursor, clearCursor]);

  if (!enabled) return null;

  const hasLabel = Boolean(cursorLabel);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[95] will-change-transform"
      style={{ opacity: visible ? 1 : 0, transition: `opacity 200ms ${EASE_CSS}` }}
    >
      <div className="relative -translate-x-1/2 -translate-y-1/2">
        {/* Idle ring */}
        <div
          className="h-[18px] w-[18px] rounded-full border border-[var(--text-primary)]"
          style={{
            opacity: hasLabel ? 0 : 1,
            transform: hasLabel ? 'scale(0.4)' : 'scale(1)',
            transition: `opacity 220ms ${EASE_CSS}, transform 320ms ${EASE_CSS}`,
          }}
        />
        {/* Contextual label disc */}
        <div
          className="absolute top-1/2 left-1/2 flex h-[84px] w-[84px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--on-accent)',
            opacity: hasLabel ? 0.94 : 0,
            transform: `translate(-50%, -50%) scale(${hasLabel ? 1 : 0.2})`,
            transition: `opacity 220ms ${EASE_CSS}, transform 360ms ${EASE_CSS}`,
          }}
        >
          <span className="px-2 text-center text-[10px] leading-tight font-medium tracking-[0.14em]">
            {cursorLabel}
          </span>
        </div>
      </div>
    </div>
  );
}
