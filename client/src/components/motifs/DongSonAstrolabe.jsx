// 3. Đông Sơn Bronze Drum Astrolabe — 14-ray solar star & stylized Lạc birds ring rotating over 90s
export default function DongSonAstrolabe({ size = 420, opacity = 0.11, className = '' }) {
  const rays = Array.from({ length: 14 }, (_, i) => i * (360 / 14));
  const birds = Array.from({ length: 8 }, (_, i) => i * 45);
  const ticks = Array.from({ length: 56 }, (_, i) => i * (360 / 56));

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity }}
      className={`pointer-events-none select-none animate-[spin_90s_linear_infinite] ${className}`}
    >
      {/* Concentric antique-brass drum rings */}
      <circle cx="200" cy="200" r="192" stroke="#C9A66B" strokeWidth="0.8" />
      <circle cx="200" cy="200" r="176" stroke="#C9A66B" strokeWidth="0.8" strokeDasharray="3 5" />
      <circle cx="200" cy="200" r="144" stroke="#C9A66B" strokeWidth="0.8" />
      <circle cx="200" cy="200" r="110" stroke="#C9A66B" strokeWidth="0.8" />
      <circle cx="200" cy="200" r="76" stroke="#C9A66B" strokeWidth="0.8" />
      <circle cx="200" cy="200" r="22" stroke="#C9A66B" strokeWidth="0.8" />

      {/* Fine sawtooth / geometric ticks */}
      {ticks.map((deg) => (
        <line
          key={`t-${deg}`}
          x1="200"
          y1="12"
          x2="200"
          y2="20"
          stroke="#C9A66B"
          strokeWidth="0.8"
          transform={`rotate(${deg} 200 200)`}
        />
      ))}

      {/* 14-ray Đông Sơn central sun star */}
      {rays.map((deg) => (
        <path
          key={`r-${deg}`}
          d="M 193 178 L 200 124 L 207 178"
          stroke="#C9A66B"
          strokeWidth="0.8"
          transform={`rotate(${deg} 200 200)`}
        />
      ))}

      {/* 8 stylized flying Lạc birds orbiting counter-clockwise */}
      {birds.map((deg) => (
        <g key={`b-${deg}`} transform={`rotate(${deg} 200 200)`}>
          <path
            d="M 184 72 C 194 64, 206 64, 218 68 C 210 73, 202 74, 195 79 M 201 66 L 208 55 L 214 66 M 196 74 L 188 83"
            stroke="#C9A66B"
            strokeWidth="0.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </svg>
  );
}
