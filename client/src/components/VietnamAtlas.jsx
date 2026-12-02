import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotionPreference } from '../hooks/useReducedMotionPreference';
import { EASE_NOIR } from '../utils/motion';
import { ATLAS_VIEWBOX } from '../data/vietnam64Regions';

const { width: VB_W, height: VB_H } = ATLAS_VIEWBOX;

// Smooth Cubic Bézier antique nautical chart silhouette of Mainland Vietnam (viewBox="0 0 360 460")
const MAINLAND_PATH =
  'M 101.9 33.4 C 108.1 33.2 107.5 40.1 113.6 42.7 C 119.7 45.3 125.2 42.3 129.8 45.3 C 134.3 48.3 132.5 51.4 134.2 56.4 C 136 61.4 134.9 63.9 137.8 68 C 140.8 72.1 142.3 72.3 147.7 75 C 153.1 77.8 161.7 77.7 162.5 80.6 C 163.3 83.5 156 85.1 151.3 88.2 C 146.5 91.3 144.4 91.9 141 94.7 C 137.5 97.5 137.7 97.4 135.6 100.8 C 133.5 104.1 133.9 106.3 131.5 109.9 C 129.2 113.4 127.8 114.3 124.8 116.9 C 121.9 119.6 120.5 118.3 118.1 122 C 115.7 125.6 115.5 127.7 114 133.6 C 112.6 139.5 109.9 142.4 111.4 148.7 C 112.8 155.1 117.1 157.1 120.8 162.4 C 124.4 167.6 125.2 167.7 128 172.5 C 130.7 177.2 129.7 178.7 133.3 184.1 C 137 189.4 139.4 191.6 144.6 196.7 C 149.7 201.8 151.4 203 156.7 207.3 C 161.9 211.6 164.3 211.7 168.3 216.4 C 172.4 221 171.7 223 175.1 228.5 C 178.4 233.9 180.7 234.6 183.6 241.1 C 186.5 247.7 186.4 250.6 188.1 258.3 C 189.8 265.9 189.8 268 191.2 275.9 C 192.6 283.8 194.3 286.2 194.6 294.1 C 194.9 302 194 303.8 192.6 311.8 C 191.1 319.8 191.5 323.6 188.1 330.4 C 184.6 337.3 182.3 338.4 176.9 343.1 C 171.4 347.7 169.2 348.3 163.4 351.6 C 157.6 355 155.2 355.8 150.4 358.2 C 145.6 360.7 144.9 361.1 141.4 362.8 C 138 364.4 136.7 363.6 134.7 365.8 C 132.7 368 133.9 369.6 132.4 372.8 C 131 376.1 130.6 377 128 380.4 C 125.3 383.9 124.3 385.1 120.3 388.5 C 116.4 391.9 115 392.6 110 396.1 C 105 399.5 102 401.7 97.4 404.1 C 92.9 406.6 91 409.5 89.4 407.2 C 87.8 404.8 89.1 400.8 90.3 393.5 C 91.5 386.3 96.4 381.4 94.8 374.4 C 93.1 367.4 83 366.4 82.6 361.7 C 82.2 357.1 87.6 356.2 93 353.2 C 98.3 350.2 102.2 352.8 106.9 348.1 C 111.5 343.5 108.4 337.8 114 332 C 119.7 326.1 125 327.4 132.4 321.4 C 139.8 315.4 143.6 314.1 147.7 304.7 C 151.8 295.3 150.5 290 151.3 278.5 C 152.1 266.9 152.7 263.8 151.3 252.2 C 149.9 240.7 149.3 236.3 145 226 C 140.7 215.6 138.6 215 131.5 205.3 C 124.5 195.5 120.4 191.8 113.2 181.5 C 105.9 171.3 107.1 168.9 98.8 158.8 C 90.5 148.7 78.1 146.7 75.5 135.6 C 72.8 124.5 89.4 116.9 86.7 108.4 C 83.9 99.8 72.1 101 62.9 96.7 C 53.7 92.5 51.9 97.4 45 89.2 C 38 81 30.5 68.1 31.5 59.4 C 32.5 50.7 41 51.9 49.4 49.8 C 57.9 47.7 62.1 51.1 70.1 49.8 C 78.1 48.5 78.8 47.4 85.8 43.7 C 92.8 40.1 95.8 33.6 101.9 33.4 Z';

// Smooth Bézier outlines of major coastal islands positioned strictly offshore
const MAJOR_ISLANDS = [
  {
    id: 'cat-ba',
    name: 'Cát Bà',
    regionCode: '24/64',
    d: 'M 145.4 101.5 C 146.6 99.4 150.4 99.7 151.2 101.9 C 151.9 103.8 148.6 105.1 146.2 104.2 C 144.8 103.6 144.6 102.6 145.4 101.5 Z',
    labelX: 155,
    labelY: 104,
    anchor: 'start',
  },
  {
    id: 'ly-son',
    name: 'Lý Sơn',
    regionCode: '34/64',
    d: 'M 194.2 235.6 C 195.0 234.1 197.8 234.2 198.4 235.9 C 198.9 237.2 196.4 238.1 194.8 237.4 C 193.8 237.0 193.7 236.3 194.2 235.6 Z',
    labelX: 202,
    labelY: 238,
    anchor: 'start',
  },
  {
    id: 'phu-quoc',
    name: 'Phú Quốc',
    regionCode: '58/64',
    d: 'M 71.8 361.4 C 74.5 361.2 76.2 364.8 75.4 369.6 C 74.9 372.6 73.1 374.0 71.7 372.8 C 70.1 371.3 69.3 366.8 70.2 363.2 C 70.6 362.0 71.1 361.5 71.8 361.4 Z',
    labelX: 66,
    labelY: 370,
    anchor: 'end',
  },
  {
    id: 'con-dao',
    name: 'Côn Đảo',
    regionCode: '49/64',
    d: 'M 134.1 403.3 C 135.5 401.6 138.4 401.9 138.9 404.1 C 139.3 405.8 136.6 407.1 134.6 406.0 C 133.4 405.3 133.2 404.2 134.1 403.3 Z',
    labelX: 143,
    labelY: 407,
    anchor: 'start',
  },
];

const HOANG_SA_ISLANDS = [
  { x: 248.5, y: 204.0, r: 2.1 },
  { x: 256.8, y: 201.2, r: 1.7 },
  { x: 264.4, y: 207.8, r: 2.3 },
  { x: 252.2, y: 214.6, r: 1.6 },
  { x: 261.0, y: 217.5, r: 1.4 },
  { x: 269.2, y: 212.4, r: 1.3 },
];

const TRUONG_SA_ISLANDS = [
  { x: 264.0, y: 363.5, r: 1.9 },
  { x: 277.5, y: 358.2, r: 1.7 },
  { x: 292.4, y: 367.4, r: 2.2 },
  { x: 271.2, y: 378.8, r: 1.7 },
  { x: 286.6, y: 384.2, r: 2.0 },
  { x: 304.8, y: 374.0, r: 2.1 },
  { x: 316.2, y: 386.6, r: 1.6 },
  { x: 298.4, y: 396.8, r: 1.8 },
  { x: 260.4, y: 394.0, r: 1.4 },
  { x: 279.0, y: 398.5, r: 1.5 },
];

// Noir Heritage Antique Nautical Chart SVG (viewBox="0 0 360 460"):
// - Smooth Cubic Bézier mainland silhouette (stroke="#C9A66B", strokeWidth={0.9})
// - Crisp offshore islands (Cát Bà, Lý Sơn, Phú Quốc, Côn Đảo) + Hoàng Sa & Trường Sa (64/64)
// - Calm anti-clutter pin hierarchy: r=1.3 muted brass dots, r=2 brighter dots for detailed dossiers,
//   vermilion #8C3B2B ember + brass halo + floating label ONLY on the single active or hovered point.
// - Fully preserves Admin `pickerMode` (0–100 normalized coordinates).
export default function VietnamAtlas({
  destinations = [],
  regions64 = [],
  detailedCodes = null,
  selectedRegionCode = null,
  highlightedCodes = null,
  onSelectRegion,
  pickerMode = false,
  pickedPosition = null,
  onPickPosition,
  className = '',
}) {
  const reduced = useReducedMotionPreference();
  const [hoveredCode, setHoveredCode] = useState(null);

  const effectiveDetailedCodes = useMemo(() => {
    if (detailedCodes) return detailedCodes;
    const set = new Set();
    destinations.forEach((d) => {
      if (d.provinceCode) set.add(d.provinceCode);
    });
    regions64.forEach((r) => {
      const slugs = Array.isArray(r.linkedSlugs) && r.linkedSlugs.length
        ? r.linkedSlugs
        : r.linkedSlug
          ? [r.linkedSlug]
          : [];
      if (slugs.some((s) => destinations.some((d) => d.slug === s))) {
        set.add(r.code);
      }
    });
    return set;
  }, [detailedCodes, destinations, regions64]);

  const activeFocalCode = hoveredCode || selectedRegionCode;
  const activeFocalRegion = useMemo(
    () => regions64.find((r) => r.code === activeFocalCode) || null,
    [regions64, activeFocalCode]
  );

  const isIslandFocal = activeFocalCode === '64/64';

  const selectRegionByCode = (code) => {
    if (pickerMode || !onSelectRegion) return;
    const match = regions64.find((r) => r.code === code);
    if (match) onSelectRegion(match);
  };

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

  // Label placement for the single active focal point so it never clips outside viewBox
  const getLabelLayout = (reg) => {
    const { x, y } = reg.mapPos;
    const flipLeft = x > 215;
    const shiftDown = y < 38;
    const dx = flipLeft ? -11 : 11;
    const dy = shiftDown ? 10 : -7;
    return { dx, dy, anchor: flipLeft ? 'end' : 'start' };
  };

  return (
    <div className={`relative flex flex-col ${className}`}>
      <div className="relative mx-auto w-full max-w-[460px]">
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          role="img"
          aria-label="Hải đồ cổ 64 vùng miền Việt Nam bao gồm đất liền, Cát Bà, Lý Sơn, Phú Quốc, Côn Đảo, quần đảo Hoàng Sa và quần đảo Trường Sa"
          onClick={handleSvgClick}
          className={`h-auto w-full select-none ${pickerMode ? 'cursor-crosshair' : ''}`}
        >
          <defs>
            <radialGradient id="noir-ember-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#8C3B2B" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#C9A66B" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#C9A66B" stopOpacity="0" />
            </radialGradient>
            <filter id="noir-label-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#0B0A09" floodOpacity="0.95" />
            </filter>
          </defs>

          {/* Subtle antique-brass nautical graticule */}
          <g stroke="rgba(201, 166, 107, 0.09)" strokeWidth="0.55" strokeDasharray="2.5 4.5">
            <line x1="0" y1="119" x2={VB_W} y2="119" />
            <line x1="0" y1="220" x2={VB_W} y2="220" />
            <line x1="0" y1="321" x2={VB_W} y2="321" />
            <line x1="0" y1="422" x2={VB_W} y2="422" />
            <line x1="72" y1="0" x2="72" y2={VB_H} />
            <line x1="162" y1="0" x2="162" y2={VB_H} />
            <line x1="252" y1="0" x2="252" y2={VB_H} />
          </g>

          {/* Subtle antique maritime compass rose watermark in lower-left open sea */}
          <g
            transform="translate(44, 286)"
            stroke="#C9A66B"
            strokeWidth="0.55"
            fill="none"
            opacity="0.22"
          >
            <circle r="18" strokeDasharray="1.8 2.4" />
            <circle r="11" />
            <path d="M 0 -22 L 2.8 -3 L 22 0 L 2.8 3 L 0 22 L -2.8 3 L -22 0 L -2.8 -3 Z" />
            <line x1="-13" y1="-13" x2="13" y2="13" opacity="0.55" />
            <line x1="13" y1="-13" x2="-13" y2="13" opacity="0.55" />
            <text
              y="-25"
              textAnchor="middle"
              fill="#C9A66B"
              stroke="none"
              fontSize="6"
              className="tabular-meta"
            >
              N
            </text>
          </g>

          {/* Latitude, Longitude & Biển Đông maritime annotations */}
          <g fill="#968E82" fontSize="6.8" className="tabular-meta" opacity="0.62">
            <text x="6" y="115">20°N</text>
            <text x="6" y="216">16°N</text>
            <text x="6" y="317">12°N</text>
            <text x="6" y="418">8°N</text>
            <text x="255" y="14" fontSize="6.4">112°E</text>
            <text
              x="234"
              y="296"
              opacity="0.52"
              fontStyle="italic"
              fontSize="9.5"
              letterSpacing="1.6"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Biển Đông
            </text>
          </g>

          {/* Mainland Vietnam Smooth Cubic Bézier Silhouette */}
          <motion.path
            d={MAINLAND_PATH}
            fill="rgba(201, 166, 107, 0.045)"
            stroke="#C9A66B"
            strokeWidth={0.9}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeOpacity="0.82"
            initial={reduced ? false : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 2.0, ease: EASE_NOIR }}
          />

          {/* Major Coastal Islands: Cát Bà, Lý Sơn, Phú Quốc, Côn Đảo */}
          <g>
            {MAJOR_ISLANDS.map((isl) => {
              const isRelated = activeFocalCode === isl.regionCode;
              return (
                <g
                  key={isl.id}
                  onClick={(e) => {
                    if (pickerMode || !onSelectRegion) return;
                    e.stopPropagation();
                    selectRegionByCode(isl.regionCode);
                  }}
                  onMouseEnter={() => !pickerMode && setHoveredCode(isl.regionCode)}
                  onMouseLeave={() => !pickerMode && setHoveredCode(null)}
                  className={!pickerMode && onSelectRegion ? 'cursor-pointer' : ''}
                >
                  <path
                    d={isl.d}
                    fill={isRelated ? 'rgba(140, 59, 43, 0.45)' : 'rgba(201, 166, 107, 0.14)'}
                    stroke="#C9A66B"
                    strokeWidth={0.85}
                    strokeOpacity={isRelated ? 1 : 0.78}
                  />
                  <text
                    x={isl.labelX}
                    y={isl.labelY}
                    textAnchor={isl.anchor}
                    fill={isRelated ? '#EDE8DF' : '#968E82'}
                    fontSize="6.4"
                    fontStyle="italic"
                    opacity={isRelated ? 0.96 : 0.72}
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {isl.name}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Quần đảo Hoàng Sa (clickable as 64/64) */}
          <g
            onClick={(e) => {
              if (pickerMode || !onSelectRegion) return;
              e.stopPropagation();
              selectRegionByCode('64/64');
            }}
            onMouseEnter={() => !pickerMode && setHoveredCode('64/64')}
            onMouseLeave={() => !pickerMode && setHoveredCode(null)}
            className={!pickerMode && onSelectRegion ? 'cursor-pointer' : ''}
          >
            <circle
              cx="258"
              cy="210"
              r="25"
              fill={isIslandFocal ? 'rgba(201, 166, 107, 0.08)' : 'rgba(201, 166, 107, 0.018)'}
              stroke={isIslandFocal ? '#C9A66B' : 'rgba(201, 166, 107, 0.36)'}
              strokeWidth={isIslandFocal ? 0.95 : 0.7}
              strokeDasharray="2.5 2.5"
            />
            {HOANG_SA_ISLANDS.map((isl, idx) => (
              <circle
                key={`hs-${idx}`}
                cx={isl.x}
                cy={isl.y}
                r={isl.r}
                fill={isIslandFocal ? '#EDE8DF' : '#C9A66B'}
                opacity={isIslandFocal ? 0.95 : 0.78}
              />
            ))}
            <text
              x="258"
              y="246"
              textAnchor="middle"
              fill={isIslandFocal ? '#C9A66B' : '#968E82'}
              fontSize="7.4"
              fontStyle="italic"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Quần đảo Hoàng Sa
            </text>
          </g>

          {/* Quần đảo Trường Sa (clickable as 64/64) */}
          <g
            onClick={(e) => {
              if (pickerMode || !onSelectRegion) return;
              e.stopPropagation();
              selectRegionByCode('64/64');
            }}
            onMouseEnter={() => !pickerMode && setHoveredCode('64/64')}
            onMouseLeave={() => !pickerMode && setHoveredCode(null)}
            className={!pickerMode && onSelectRegion ? 'cursor-pointer' : ''}
          >
            <ellipse
              cx="288"
              cy="378"
              rx="40"
              ry="30"
              fill={isIslandFocal ? 'rgba(201, 166, 107, 0.08)' : 'rgba(201, 166, 107, 0.018)'}
              stroke={isIslandFocal ? '#C9A66B' : 'rgba(201, 166, 107, 0.36)'}
              strokeWidth={isIslandFocal ? 0.95 : 0.7}
              strokeDasharray="2.5 2.5"
            />
            {TRUONG_SA_ISLANDS.map((isl, idx) => (
              <circle
                key={`ts-${idx}`}
                cx={isl.x}
                cy={isl.y}
                r={isl.r}
                fill={isIslandFocal ? '#EDE8DF' : '#C9A66B'}
                opacity={isIslandFocal ? 0.95 : 0.78}
              />
            ))}
            <text
              x="288"
              y="420"
              textAnchor="middle"
              fill={isIslandFocal ? '#C9A66B' : '#968E82'}
              fontSize="7.4"
              fontStyle="italic"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Quần đảo Trường Sa
            </text>
          </g>

          {/* BASE LAYER: All 64 Crystalline Region Dots (r=1.3 muted brass, r=2 brighter for detailed dossiers) */}
          {!pickerMode &&
            regions64.map((region) => {
              const isFocal = activeFocalCode === region.code;
              const hasDetail = effectiveDetailedCodes.has(region.code);
              const isHighlighted = !highlightedCodes || highlightedCodes.has(region.code);

              return (
                <g
                  key={region.code}
                  transform={`translate(${region.mapPos.x}, ${region.mapPos.y})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRegion?.(region);
                  }}
                  onMouseEnter={() => setHoveredCode(region.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onFocus={() => setHoveredCode(region.code)}
                  onBlur={() => setHoveredCode(null)}
                  className="cursor-pointer focus:outline-none"
                  role="button"
                  tabIndex={0}
                  aria-label={`${region.code} ${region.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRegion?.(region);
                    }
                  }}
                >
                  {/* Generous invisible hit area for accurate touch/mouse selection */}
                  <circle r="5.5" fill="transparent" />

                  {/* Quiet base crystalline dot (hidden under focal ember when active) */}
                  {!isFocal && (
                    <circle
                      r={hasDetail ? 2 : 1.3}
                      fill={hasDetail ? '#EDE8DF' : '#C9A66B'}
                      stroke={hasDetail ? '#C9A66B' : 'none'}
                      strokeWidth={hasDetail ? 0.75 : 0}
                      opacity={
                        hasDetail
                          ? isHighlighted
                            ? 0.94
                            : 0.25
                          : isHighlighted
                            ? 0.52
                            : 0.14
                      }
                    />
                  )}
                </g>
              );
            })}

          {/* FOREGROUND LAYER: Single Active/Hovered Vermilion Ember + Brass Halo + Floating Label */}
          {!pickerMode && activeFocalRegion && (() => {
            const { dx, dy, anchor } = getLabelLayout(activeFocalRegion);
            return (
              <g
                key={`focal-${activeFocalRegion.code}`}
                transform={`translate(${activeFocalRegion.mapPos.x}, ${activeFocalRegion.mapPos.y})`}
                className="pointer-events-none"
              >
                {/* Radial vermilion & brass glow */}
                <circle r="15" fill="url(#noir-ember-halo)" />

                {/* Subtle breathing brass ring */}
                {!reduced && (
                  <motion.circle
                    r="4.5"
                    fill="none"
                    stroke="#C9A66B"
                    strokeWidth="0.85"
                    style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                    initial={{ scale: 1, opacity: 0.85 }}
                    animate={{ scale: 2.8, opacity: 0 }}
                    transition={{
                      duration: 2.3,
                      ease: EASE_NOIR,
                      repeat: Infinity,
                      repeatDelay: 0.35,
                    }}
                  />
                )}

                {/* Crisp outer brass ring + vermilion core */}
                <circle r="6.2" fill="none" stroke="#C9A66B" strokeWidth="0.75" opacity="0.92" />
                <circle r="3.0" fill="#8C3B2B" stroke="#C9A66B" strokeWidth="0.95" />

                {/* Floating Name & Code label */}
                <g transform={`translate(${dx}, ${dy})`} filter="url(#noir-label-shadow)">
                  <text
                    textAnchor={anchor}
                    fill="#EDE8DF"
                    fontSize="10.5"
                    fontWeight="500"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {activeFocalRegion.name}
                  </text>
                  <text
                    y="9.5"
                    textAnchor={anchor}
                    fill="#C9A66B"
                    fontSize="6.6"
                    className="tabular-meta"
                  >
                    {activeFocalRegion.code}
                  </text>
                </g>
              </g>
            );
          })()}

          {/* ADMIN PICKER MODE: Existing destination markers & normalized (0–100) crosshair */}
          {pickerMode &&
            destinations.map((dest) => {
              const px = ((dest.mapPosition?.x ?? 50) / 100) * VB_W;
              const py = ((dest.mapPosition?.y ?? 50) / 100) * VB_H;
              return (
                <circle
                  key={dest.slug}
                  cx={px}
                  cy={py}
                  r="2.4"
                  fill="#C9A66B"
                  opacity="0.55"
                />
              );
            })}

          {pickerMode && pickedPosition && (
            <g
              transform={`translate(${(pickedPosition.x / 100) * VB_W}, ${(pickedPosition.y / 100) * VB_H})`}
            >
              <line x1="-14" y1="0" x2="14" y2="0" stroke="#C9A66B" strokeWidth="0.9" />
              <line x1="0" y1="-14" x2="0" y2="14" stroke="#C9A66B" strokeWidth="0.9" />
              <circle r="4.5" fill="#8C3B2B" stroke="#EDE8DF" strokeWidth="1.0" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
