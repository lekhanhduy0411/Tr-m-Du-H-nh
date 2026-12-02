// Ultra-fine SVG fractal noise overlay (opacity 0.03) to give obsidian surfaces tactile lacquer grain.
export default function FilmGrain() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full overflow-hidden opacity-[0.03]"
    >
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <filter id="noir-heritage-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noir-heritage-grain)" />
      </svg>
    </div>
  );
}
