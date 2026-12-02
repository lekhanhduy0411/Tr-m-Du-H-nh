import { motion, useScroll } from 'framer-motion';

// 2px hairline progress rule pinned to top of viewport; reflects --accent-dynamic harmoniously.
export default function ReadingProgressBar() {
  const { scrollYProgress } = useScroll();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-50 h-[2px] bg-transparent"
    >
      <motion.div
        className="h-full w-full origin-left"
        style={{
          scaleX: scrollYProgress,
          backgroundColor: 'var(--accent-dynamic-ink)',
        }}
      />
    </div>
  );
}
