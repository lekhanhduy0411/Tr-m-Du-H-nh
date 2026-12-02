import { useEffect, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import { SPRING_SPOTLIGHT } from '../utils/motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';

// GPU-only antique-brass ambient spotlight that softly follows fine mouse pointers.
// Zero React state updates on pointer movement (driven purely via MotionValues).
export default function AmbientSpotlight() {
  const reducedMotion = useReducedMotionPreference();
  const [enabled, setEnabled] = useState(false);

  const rawX = useMotionValue(-600);
  const rawY = useMotionValue(-600);
  const opacity = useMotionValue(0);

  const x = useSpring(rawX, SPRING_SPOTLIGHT);
  const y = useSpring(rawY, SPRING_SPOTLIGHT);
  const smoothOpacity = useSpring(opacity, { stiffness: 100, damping: 24 });

  const background = useMotionTemplate`radial-gradient(400px circle at ${x}px ${y}px, rgba(201, 166, 107, 0.065), transparent 70%)`;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(pointer: fine)');
    const check = () => setEnabled(mq.matches && !reducedMotion);
    check();
    mq.addEventListener('change', check);
    return () => mq.removeEventListener('change', check);
  }, [reducedMotion]);

  useEffect(() => {
    if (!enabled) return undefined;

    const onMove = (e) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      opacity.set(1);
    };
    const onLeave = () => opacity.set(0);

    window.addEventListener('mousemove', onMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [enabled, rawX, rawY, opacity]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 will-change-[opacity]"
      style={{ background, opacity: smoothOpacity }}
    />
  );
}
