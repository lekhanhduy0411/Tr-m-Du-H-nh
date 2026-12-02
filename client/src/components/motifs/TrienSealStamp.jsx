// 1. Triện Seal Stamp — Square double-framed vermilion (#8C3B2B) antique geometric seal for "DẢI ĐẤT"
export default function TrienSealStamp({ size = 56, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Con dấu Triện Dải Đất"
      className={`shrink-0 select-none ${className}`}
    >
      {/* Double vermilion outer seal frame */}
      <rect x="2.5" y="2.5" width="59" height="59" stroke="#8C3B2B" strokeWidth="1.6" />
      <rect x="6.5" y="6.5" width="51" height="51" stroke="#8C3B2B" strokeWidth="0.8" />

      {/* Center vertical seal bar */}
      <line x1="32" y1="10" x2="32" y2="54" stroke="#8C3B2B" strokeWidth="0.8" strokeOpacity="0.65" />

      {/* Stylized geometric Triện strokes — Right column: DẢI */}
      <g stroke="#8C3B2B" strokeWidth="1.35" strokeLinecap="square">
        <path d="M38 14 H50 V28 H38 V14 Z" />
        <path d="M44 14 V28" />
        <path d="M37 35 H51 M44 35 V50 M38 43 H50 M38 50 H50" />
      </g>

      {/* Stylized geometric Triện strokes — Left column: ĐẤT */}
      <g stroke="#8C3B2B" strokeWidth="1.35" strokeLinecap="square">
        <path d="M14 14 H26 V26 H14 V14 Z" />
        <path d="M12 20 H28" />
        <path d="M14 35 H26 M20 35 V49 M13 49 H27 M16 42 H24" />
      </g>
    </svg>
  );
}
