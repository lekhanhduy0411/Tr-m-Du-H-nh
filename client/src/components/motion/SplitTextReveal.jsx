import { motion } from 'framer-motion';
import { EASE_NOIR } from '../../utils/motion';
import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference';

// Splits "Plain text with *italic emphasis*, and punctuation" into masked words without
// ever detaching punctuation into a spaced token. Timed to calm Noir Heritage pacing.
function parseSegments(text) {
  const raw = String(text || '')
    .split('*')
    .flatMap((segment, segIndex) =>
      segment
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => ({ word, italic: segIndex % 2 === 1, suffix: '' }))
    );

  const merged = [];
  for (const token of raw) {
    const match = token.word.match(/^([,.;:!?…)]+)(.*)$/);
    if (match && merged.length > 0) {
      merged[merged.length - 1].suffix += match[1];
      if (match[2]) {
        merged.push({ word: match[2], italic: token.italic, suffix: '' });
      }
    } else {
      merged.push(token);
    }
  }
  return merged;
}

const wordVariants = {
  hidden: { y: '112%', opacity: 0.05 },
  visible: (delay) => ({
    y: '0%',
    opacity: 1,
    transition: { duration: 0.95, ease: EASE_NOIR, delay },
  }),
};

export default function SplitTextReveal({
  text,
  as = 'span',
  className = '',
  style,
  delay = 0,
  stagger = 0.055,
  immediate = false,
  active = true,
}) {
  const reduced = useReducedMotionPreference();
  const words = parseSegments(text);
  const plain = words.map((w) => `${w.word}${w.suffix}`).join(' ');
  const MotionTag = motion[as] || motion.span;

  if (reduced) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {words.map((w, i) => (
          <span key={i}>
            <span className={w.italic ? 'italic' : undefined}>{w.word}</span>
            {w.suffix}
            {i < words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </Tag>
    );
  }

  const trigger = immediate
    ? { initial: 'hidden', animate: active ? 'visible' : 'hidden' }
    : {
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true, amount: 'some' },
      };

  return (
    <MotionTag className={className} style={style} aria-label={plain} {...trigger}>
      {words.map((w, i) => (
        <span
          key={`${w.word}-${i}`}
          aria-hidden="true"
          className="inline-block overflow-hidden py-[0.22em] -my-[0.22em] align-top"
          style={{ marginRight: i < words.length - 1 ? '0.26em' : 0 }}
        >
          <motion.span
            custom={delay + i * stagger}
            variants={wordVariants}
            className="inline-block will-change-transform"
          >
            <span className={w.italic ? 'italic' : undefined}>{w.word}</span>
            {w.suffix}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}
