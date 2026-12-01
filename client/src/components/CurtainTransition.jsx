import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE } from '../lib/motion';

export default function CurtainTransition({ children }) {
  const { curtainColor } = useTheme();
  const reducedMotion = useReducedMotionPreference();

  if (reducedMotion) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.5, delay: 0.18, ease: EASE } }}
      exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
      className="relative"
    >
      {/* Curtain: sweeps up on enter, drops back down on exit, tinted with the destination hue */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[65]"
        style={{ backgroundColor: curtainColor, originY: 0 }}
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0, transition: { duration: 0.75, ease: EASE } }}
        exit={{ scaleY: 1, originY: 1, transition: { duration: 0.5, ease: EASE } }}
      />
      {children}
    </motion.div>
  );
}
