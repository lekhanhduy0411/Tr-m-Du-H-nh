import { motion, useScroll } from 'framer-motion';

// Bound directly to scrollYProgress (no spring) so it matches the page length 1:1 under Lenis.
export default function ReadingProgressBar() {
  const { scrollYProgress } = useScroll();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-[90] h-[2px] bg-transparent"
    >
      <motion.div
        className="h-full w-full origin-left"
        style={{ scaleX: scrollYProgress, backgroundColor: 'var(--accent)' }}
      />
    </div>
  );
}
