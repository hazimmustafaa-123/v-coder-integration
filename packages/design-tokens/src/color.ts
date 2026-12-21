// WCAG 2.x colour maths, kept here (not imported from @v-coder/storefront) so this package has no dependency at all.

export type Rgb = readonly [number, number, number];

const PLAIN_HEX = /^#[0-9a-fA-F]{6}$/;

/** True only for a plain `#rrggbb` value (the one colour form VC-STD-13 allows: safe in Chromium 108, easy to diff and test). */
export function isPlainHex(value: unknown): value is string {
  return typeof value === 'string' && PLAIN_HEX.test(value);
}

/** Parses `#rrggbb` (leading `#` required, no short form, no alpha). Throws on anything else. */
export function parseHex(hex: string): Rgb {
  if (!isPlainHex(hex)) throw new Error(`not a plain #rrggbb colour: ${String(hex)}`);
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const channel = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

/** WCAG relative luminance (0 = black, 1 = white). */
export function luminance(c: Rgb | string): number {
  const [r, g, b] = typeof c === 'string' ? parseHex(c) : c;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio of two colours, 1 … 21 (order does not matter). Accepts `#rrggbb` strings or RGB triples. */
export function contrast(a: Rgb | string, b: Rgb | string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const OVERLAY_RGBA = /^rgba\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(0|1|0?\.\d+)\s*\)$/;

/**
 * The one token that may be translucent: `overlay` (the dimming layer behind a dialog or sheet) is a plain `#rrggbb` or a legacy
 * `rgba(r, g, b, a)` with comma syntax (Chromium 108 safe). An opaque overlay would hide the page instead of dimming it.
 */
export function isOverlayColor(value: unknown): value is string {
  if (isPlainHex(value)) return true;
  if (typeof value !== 'string') return false;
  const m = OVERLAY_RGBA.exec(value.trim());
  return !!m && [m[1], m[2], m[3]].every((x) => Number(x) <= 255);
}
