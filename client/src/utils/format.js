const ROMAN_NUMERALS = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

/**
 * Converts any positive integer (1 -> 100+ / 3999+) to Roman numerals.
 * Replaces hardcoded arrays so the archive scales dynamically with any API count.
 */
export function toRoman(num) {
  let n = Math.max(1, Math.floor(Number(num) || 1));
  let out = '';
  for (const [val, sym] of ROMAN_NUMERALS) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}
