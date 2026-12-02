// 4. Thủy Ba & Mây Cuộn Divider — Fine horizontal antique-brass wave & cloud motif between sections
export default function ThuyBaDivider({ className = '' }) {
  return (
    <div aria-hidden="true" className={`mx-auto w-full max-w-7xl px-6 md:px-12 ${className}`}>
      <div className="flex items-center gap-4">
        <span className="h-px flex-1 bg-[rgba(212,175,118,0.16)]" />
        <svg
          width="144"
          height="18"
          viewBox="0 0 144 18"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 opacity-65"
        >
          {/* Left scrolling cloud curl */}
          <path
            d="M 2 9 C 10 9, 12 3, 20 3 C 26 3, 28 9, 36 9 C 42 9, 44 14, 50 14 C 55 14, 57 9, 64 9"
            stroke="#C9A66B"
            strokeWidth="0.8"
          />
          {/* Center Thủy Ba wave crest */}
          <path
            d="M 64 9 C 68 4, 76 4, 80 9 C 76 14, 68 14, 64 9 Z"
            stroke="#C9A66B"
            strokeWidth="0.8"
          />
          <circle cx="72" cy="9" r="1.4" fill="#C9A66B" />
          {/* Right mirrored scrolling cloud curl */}
          <path
            d="M 80 9 C 87 9, 89 14, 94 14 C 100 14, 102 9, 108 9 C 116 9, 118 3, 124 3 C 132 3, 134 9, 142 9"
            stroke="#C9A66B"
            strokeWidth="0.8"
          />
        </svg>
        <span className="h-px flex-1 bg-[rgba(212,175,118,0.16)]" />
      </div>
    </div>
  );
}
