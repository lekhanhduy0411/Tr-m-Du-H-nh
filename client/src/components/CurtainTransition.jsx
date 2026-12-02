import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_NOIR, navState } from '../utils/motion';

// Restrained Noir Heritage page transition: quiet obsidian dissolve with a fine brass hairline veil.
// Animates opacity ONLY on the page root so position: sticky descendants never break.
export default function CurtainTransition({ children }) {
  const reducedMotion = useReducedMotionPreference();

  if (reducedMotion) {
    return <div>{children}</div>;
  }

  return (
    <motion.div
      initial={navState.navigated ? { opacity: 0 } : false}
      animate={{ opacity: 1, transition: { duration: 0.72, ease: EASE_NOIR } }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: EASE_NOIR } }}
      className="relative"
    >
      {children}
    </motion.div>
  );
}
