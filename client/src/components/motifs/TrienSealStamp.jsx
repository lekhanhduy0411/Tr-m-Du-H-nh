// 1. Triện Seal Stamp — Square double-framed vermilion (#8C3B2B) 2x2 antique seal for "TRẠM DU HÀNH"
export default function TrienSealStamp({ size = 56, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Con dấu Triện Trạm Du Hành"
      className={`shrink-0 select-none ${className}`}
    >
      {/* Double vermilion outer seal frame */}
      <rect x="2" y="2" width="60" height="60" stroke="#8C3B2B" strokeWidth="1.8" />
      <rect x="6" y="6" width="52" height="52" stroke="#8C3B2B" strokeWidth="0.8" />

      {/* 2x2 internal seal grid hairlines */}
      <line x1="32" y1="8.5" x2="32" y2="55.5" stroke="#8C3B2B" strokeWidth="0.65" strokeOpacity="0.55" />
      <line x1="8.5" y1="32" x2="55.5" y2="32" stroke="#8C3B2B" strokeWidth="0.65" strokeOpacity="0.55" />

      {/* Decorative Triện corner strokes */}
      <path d="M12 11.5 H26 M38 11.5 H52 M12 52.5 H26" stroke="#8C3B2B" strokeWidth="0.8" strokeOpacity="0.7" />

      {/* 2x2 Balanced Seal Typography: TRẠM | DU / HÀNH | ẤN (âm văn) */}
      <text
        x="19"
        y="24"
        textAnchor="middle"
        fill="#8C3B2B"
        fontSize="7.2"
        fontWeight="700"
        letterSpacing="0.03em"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        TRẠM
      </text>

      <text
        x="45"
        y="24.5"
        textAnchor="middle"
        fill="#8C3B2B"
        fontSize="10"
        fontWeight="700"
        letterSpacing="0.06em"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        DU
      </text>

      <text
        x="19"
        y="46.2"
        textAnchor="middle"
        fill="#8C3B2B"
        fontSize="7.2"
        fontWeight="700"
        letterSpacing="0.03em"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        HÀNH
      </text>

      {/* Bottom-right carved vermilion quadrant (âm văn "ẤN") */}
      <rect x="35" y="35" width="20.5" height="20.5" fill="#8C3B2B" />
      <text
        x="45.25"
        y="48.8"
        textAnchor="middle"
        fill="#0B0A09"
        fontSize="9.4"
        fontWeight="700"
        letterSpacing="0.04em"
        style={{ fontFamily: 'var(--font-serif)' }}
      >
        ẤN
      </text>
    </svg>
  );
}
