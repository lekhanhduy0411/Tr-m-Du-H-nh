// Central Noir Heritage motion choreography: slow, calm, museum-grade easing (0.85s–1.2s).
export const EASE_NOIR = [0.22, 1, 0.36, 1];
export const EASE_NOIR_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const DURATION_REVEAL = 0.9;
export const DURATION_SLOW = 1.15;

export const SPRING_SPOTLIGHT = { stiffness: 120, damping: 28, mass: 0.65 };
export const SPRING_HANDLE = { stiffness: 360, damping: 32, mass: 0.55 };

// Flips to true after the first client-side route navigation (first load belongs to Preloader).
export const navState = { navigated: false };

export function hexToRgb(hex) {
  const clean = String(hex || '#C9A66B').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [201, 166, 107];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Ensures any destination accentColor stays warm and readable on #0B0A09 obsidian.
// Never lets dark blues/greens sink into the obsidian background.
export function luminousOnObsidian(hex) {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum >= 0.42) return hex;
  // Blend gently toward warm ivory #EDE8DF so hue identity remains while luminance lifts cleanly
  const target = [237, 232, 223];
  const mix = Math.min(0.55, (0.48 - lum) * 1.45);
  const lifted = [r, g, b].map((v, i) => Math.round(v + (target[i] - v) * mix));
  return `rgb(${lifted[0]}, ${lifted[1]}, ${lifted[2]})`;
}
