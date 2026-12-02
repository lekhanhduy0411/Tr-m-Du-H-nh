import { motion } from 'framer-motion';
import { EASE_NOIR } from '../../utils/motion';

// 7. Lotus Bud TOC Indicator — SVG lotus petals smoothly bloom open when active in DestinationDetail TOC
export default function LotusTocIndicator({ active = false }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      {/* Left petal blooms outward */}
      <motion.path
        d="M10 16 C7 13.5, 5.5 10, 7 6.5 C9 8, 10 11, 10 16 Z"
        stroke={active ? '#C9A66B' : '#968E82'}
        strokeWidth="0.85"
        fill={active ? 'rgba(201,166,107,0.18)' : 'transparent'}
        animate={{
          rotate: active ? -18 : 0,
          opacity: active ? 1 : 0.4,
        }}
        transition={{ duration: 0.6, ease: EASE_NOIR }}
        style={{ transformOrigin: '10px 16px' }}
      />
      {/* Right petal blooms outward */}
      <motion.path
        d="M10 16 C13 13.5, 14.5 10, 13 6.5 C11 8, 10 11, 10 16 Z"
        stroke={active ? '#C9A66B' : '#968E82'}
        strokeWidth="0.85"
        fill={active ? 'rgba(201,166,107,0.18)' : 'transparent'}
        animate={{
          rotate: active ? 18 : 0,
          opacity: active ? 1 : 0.4,
        }}
        transition={{ duration: 0.6, ease: EASE_NOIR }}
        style={{ transformOrigin: '10px 16px' }}
      />
      {/* Center upright lotus bud */}
      <motion.path
        d="M10 3.5 C12.4 7, 12.4 12, 10 16 C7.6 12, 7.6 7, 10 3.5 Z"
        stroke={active ? '#C9A66B' : '#968E82'}
        strokeWidth="0.85"
        fill={active ? 'rgba(140,59,43,0.45)' : 'transparent'}
        animate={{ scale: active ? 1.06 : 0.9 }}
        transition={{ duration: 0.6, ease: EASE_NOIR }}
        style={{ transformOrigin: '10px 16px' }}
      />
    </svg>
  );
}
