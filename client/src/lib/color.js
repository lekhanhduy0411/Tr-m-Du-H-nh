function parseHex(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [45, 106, 79];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance([r, g, b]) {
  const lin = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrast(l1, l2) {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

// Returns the more legible of ivory / ink text when placed on the given accent background.
export function readableTextOn(hex) {
  const bgL = luminance(parseHex(hex));
  const light = luminance(parseHex('#FAF9F5'));
  const dark = luminance(parseHex('#1C1B18'));
  return contrast(bgL, light) >= contrast(bgL, dark) ? '#FAF9F5' : '#1C1B18';
}
