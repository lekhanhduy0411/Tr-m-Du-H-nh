import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';

// Cartographic projection:
// lon [100.5°E .. 116.5°E] -> x [0 .. 100]
// lat [24.0°N .. 7.5°N]   -> y [0 .. 100]
const MAINLAND_PATH =
  'M 30.1 3.9 L 34.8 5.2 L 38.8 6.4 L 40.4 10.1 L 41.3 13.3 L 46.9 15.0 L 43.2 17.6 L 40.0 19.4 L 37.5 23.0 L 33.8 25.5 L 32.5 31.5 L 36.9 35.8 L 38.1 40.0 L 41.3 43.0 L 45.6 45.5 L 48.8 47.9 L 50.0 50.3 L 52.5 53.9 L 54.0 58.0 L 54.7 61.8 L 55.9 67.3 L 54.4 71.5 L 53.1 75.8 L 47.5 79.4 L 41.3 82.7 L 39.2 84.8 L 38.1 86.1 L 33.1 89.4 L 29.0 92.2 L 26.9 93.5 L 26.2 90.4 L 28.4 84.8 L 25.0 82.4 L 29.8 80.5 L 34.4 77.0 L 38.2 74.6 L 40.6 72.1 L 44.4 63.6 L 44.1 56.4 L 42.5 50.9 L 38.1 44.2 L 32.5 38.8 L 26.9 32.1 L 21.9 27.3 L 19.6 21.5 L 15.6 15.8 L 10.3 9.7 L 15.2 8.2 L 20.6 7.6 L 25.4 6.1 Z';

const HOANG_SA_ISLANDS = [
  { x: 70.6, y: 44.2, r: 0.65 },
  { x: 72.5, y: 43.6, r: 0.55 },
  { x: 74.2, y: 45.1, r: 0.7 },
  { x: 71.4, y: 46.5, r: 0.5 },
  { x: 73.1, y: 47.2, r: 0.45 },
];

const TRUONG_SA_ISLANDS = [
  { x: 73.2, y: 78.2, r: 0.6 },
  { x: 76.4, y: 76.9, r: 0.55 },
  { x: 79.8, y: 79.6, r: 0.65 },
  { x: 74.9, y: 82.4, r: 0.55 },
  { x: 78.5, y: 83.8, r: 0.6 },
  { x: 83.2, y: 81.2, r: 0.65 },
  { x: 86.4, y: 84.5, r: 0.5 },
  { x: 81.6, y: 87.3, r: 0.55 },
  { x: 71.8, y: 86.8, r: 0.45 },
];

export default function VietnamAtlas({
  destinations = [],
  hoveredSlug = null,
  activeSlug = null,
  onHoverSlug,
  onSelectDestination,
  pickerMode = false,
  pickedPosition = null,
  onPickPosition,
  className = '',
}) {
  const reduced = useReducedMotionPreference();
  const activeDest = useMemo(() => {
    const targetSlug = hoveredSlug || activeSlug;
    return destinations.find((d) => d.slug === targetSlug) || null;
  }, [destinations, hoveredSlug, activeSlug]);

  const handleSvgClick = (event) => {
    if (!pickerMode || !onPickPosition) return;
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = Number((((event.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((event.clientY - rect.top) / rect.height) * 100).toFixed(1));
    onPickPosition({
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    });
  };

  return (
    <div className={`relative flex flex-col ${className}`}>
      <div className="relative mx-auto w-full max-w-[440px]">
        <svg
          viewBox="0 0 100 100"
          role="img"
          aria-label="Bản đồ tọa độ Việt Nam bao gồm đất liền, quần đảo Hoàng Sa và quần đảo Trường Sa"
          onClick={handleSvgClick}
          className={`h-auto w-full select-none ${pickerMode ? 'cursor-crosshair' : ''}`}
        >
          {/* Cartographic hairline graticule */}
          <g stroke="var(--border-hairline)" strokeWidth="0.22" strokeDasharray="1.2 1.6">
            <line x1="0" y1="25" x2="100" y2="25" />
            <line x1="0" y1="50" x2="100" y2="50" />
            <line x1="0" y1="75" x2="100" y2="75" />
            <line x1="25" y1="0" x2="25" y2="100" />
            <line x1="50" y1="0" x2="50" y2="100" />
            <line x1="75" y1="0" x2="75" y2="100" />
          </g>

          {/* Latitude markers */}
          <g fill="var(--text-muted)" fontSize="2.2" className="tabular-meta">
            <text x="1.5" y="23.8">20°N</text>
            <text x="1.5" y="48.8">16°N</text>
            <text x="1.5" y="73.8">12°N</text>
            <text x="64" y="61" opacity="0.55" fontStyle="italic" fontSize="2.5">
              Biển Đông
            </text>
          </g>

          {/* Mainland Vietnam silhouette */}
          <path
            d={MAINLAND_PATH}
            fill="rgba(var(--accent-rgb), 0.06)"
            stroke="var(--text-secondary)"
            strokeWidth="0.55"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Coastal islands: Cat Ba, Phu Quoc, Con Dao */}
          <g fill="rgba(var(--accent-rgb), 0.14)" stroke="var(--text-secondary)" strokeWidth="0.4">
            <ellipse cx="43.0" cy="20.4" rx="0.9" ry="0.65" />
            <ellipse cx="20.8" cy="83.2" rx="1.1" ry="1.8" transform="rotate(-18 20.8 83.2)" />
            <circle cx="38.8" cy="92.4" r="0.65" />
          </g>

          {/* Quần đảo Hoàng Sa (Việt Nam) */}
          <g>
            <circle
              cx="72.5"
              cy="45.3"
              r="5.6"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="0.28"
              strokeDasharray="1.1 1.1"
            />
            {HOANG_SA_ISLANDS.map((isl, idx) => (
              <circle
                key={`hs-${idx}`}
                cx={isl.x}
                cy={isl.y}
                r={isl.r}
                fill="var(--text-secondary)"
                opacity="0.72"
              />
            ))}
            <text
              x="72.5"
              y="53.6"
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="2.25"
            >
              Quần đảo Hoàng Sa
            </text>
          </g>

          {/* Quần đảo Trường Sa (Việt Nam) */}
          <g>
            <ellipse
              cx="79.2"
              cy="82.4"
              rx="11.2"
              ry="7.8"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="0.28"
              strokeDasharray="1.1 1.1"
            />
            {TRUONG_SA_ISLANDS.map((isl, idx) => (
              <circle
                key={`ts-${idx}`}
                cx={isl.x}
                cy={isl.y}
                r={isl.r}
                fill="var(--text-secondary)"
                opacity="0.72"
              />
            ))}
            <text
              x="79.2"
              y="93.2"
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="2.25"
            >
              Quần đảo Trường Sa
            </text>
          </g>

          {/* Destination interactive pins */}
          {destinations.map((dest) => {
            const x = dest.mapPosition?.x ?? 50;
            const y = dest.mapPosition?.y ?? 50;
            const isHighlighted = hoveredSlug === dest.slug || activeSlug === dest.slug;
            const pinColor = dest.accentColor || 'var(--accent)';

            return (
              <g
                key={dest.slug}
                transform={`translate(${x}, ${y})`}
                onMouseEnter={() => onHoverSlug?.(dest.slug)}
                onMouseLeave={() => onHoverSlug?.(null)}
                onClick={(e) => {
                  if (pickerMode) return;
                  e.stopPropagation();
                  onSelectDestination?.(dest);
                }}
                data-cursor={pickerMode ? undefined : 'KHÁM PHÁ'}
                className={pickerMode ? '' : 'cursor-pointer'}
                role={pickerMode ? undefined : 'button'}
                tabIndex={pickerMode ? -1 : 0}
                aria-label={`Đi tới ${dest.name} (${dest.coordinates})`}
                onKeyDown={(e) => {
                  if (!pickerMode && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectDestination?.(dest);
                  }
                }}
              >
                {/* Invisible generous hit target */}
                <circle r="4.6" fill="transparent" />

                {/* Outer glowing ring when hovered/active */}
                <motion.circle
                  r={isHighlighted ? 4.4 : 2.5}
                  fill={pinColor}
                  initial={false}
                  animate={{
                    opacity: isHighlighted ? 0.24 : 0.12,
                    scale: isHighlighted ? 1.18 : 1,
                  }}
                  transition={{ duration: 0.28 }}
                />

                {/* Soft expanding ring on the active pin (skipped for reduced motion) */}
                {isHighlighted && !reduced && (
                  <motion.circle
                    r="2"
                    fill="none"
                    stroke={pinColor}
                    strokeWidth="0.35"
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    initial={{ scale: 1, opacity: 0.7 }}
                    animate={{ scale: 3.2, opacity: 0 }}
                    transition={{
                      duration: 1.8,
                      ease: [0.22, 1, 0.36, 1],
                      repeat: Infinity,
                      repeatDelay: 0.2,
                    }}
                  />
                )}

                {/* Crisp hairline orbit on active */}
                {isHighlighted && (
                  <circle
                    r="3.2"
                    fill="none"
                    stroke={pinColor}
                    strokeWidth="0.38"
                    opacity="0.85"
                  />
                )}

                {/* Pin core dot */}
                <circle
                  r={isHighlighted ? 1.55 : 1.1}
                  fill={pinColor}
                  stroke="var(--bg-canvas)"
                  strokeWidth="0.45"
                />

                {/* Label pill for highlighted destination */}
                {isHighlighted && (
                  <g transform={x > 55 ? 'translate(-3.5, -2.5)' : 'translate(3.5, -2.5)'}>
                    <text
                      textAnchor={x > 55 ? 'end' : 'start'}
                      fill="var(--text-primary)"
                      fontSize="3.1"
                      fontWeight="500"
                    >
                      {dest.name}
                    </text>
                    <text
                      y="3.1"
                      textAnchor={x > 55 ? 'end' : 'start'}
                      fill="var(--text-muted)"
                      fontSize="2.0"
                      className="tabular-meta"
                    >
                      {dest.region} · {dest.coordinates.split(' ')[0]}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Admin map picker crosshair */}
          {pickerMode && pickedPosition && (
            <g transform={`translate(${pickedPosition.x}, ${pickedPosition.y})`}>
              <line x1="-4" y1="0" x2="4" y2="0" stroke="var(--accent)" strokeWidth="0.45" />
              <line x1="0" y1="-4" x2="0" y2="4" stroke="var(--accent)" strokeWidth="0.45" />
              <circle r="1.6" fill="var(--accent)" stroke="var(--bg-canvas)" strokeWidth="0.5" />
            </g>
          )}
        </svg>
      </div>

      {/* Active coordinate readout bar */}
      {!pickerMode && (
        <div className="mt-4 flex min-h-[54px] items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs">
          {activeDest ? (
            <>
              <div>
                <p className="font-medium text-[var(--text-primary)]">{activeDest.name}</p>
                <p className="mt-0.5 text-[var(--text-muted)]">{activeDest.location}</p>
              </div>
              <div className="text-right">
                <p className="tabular-meta text-[var(--text-secondary)]">{activeDest.coordinates}</p>
                <p
                  className="mt-0.5 text-[11px]"
                  style={{
                    color: `color-mix(in srgb, ${activeDest.accentColor} 68%, var(--text-primary))`,
                  }}
                >
                  Miền {activeDest.region}
                </p>
              </div>
            </>
          ) : (
            <p className="text-[var(--text-muted)]">
              Rê chuột vào địa danh hoặc bấm trực tiếp vào chấm tọa độ trên bản đồ để khám phá
            </p>
          )}
        </div>
      )}
    </div>
  );
}
