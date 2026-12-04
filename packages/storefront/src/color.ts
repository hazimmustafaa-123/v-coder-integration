// Colour maths for the store themes: WCAG 2.x relative luminance and contrast, and the two functions that turn an owner's colour into
// safe tokens. Taken from the concept's `brand(hex, bg, dark)` (store-themes/system/common.js) and made strict: the concept stopped
// after 20/30 steps; here the loop always ends on a colour that passes, because the last step is pure black/white ink.
//
// Rules the functions guarantee (tested for 12 hard colours x 8 themes x light/dark in test/contrast.test.ts):
//   text on a fill (on-primary on primary, on-accent on accent) ............ >= 4.5:1
//   brand used as text (primary-ink) on every surface of the theme ......... >= 4.5:1
//   brand used as a mark without text (primary-mark: radio dot, progress) .. >= 3:1 against every surface
// The fill itself keeps the owner's colour whenever text on it can reach 4.5:1 (a light yellow stays yellow with dark text on it);
// a button is identified by its text label, so the fill does not need 3:1 against the page (WCAG 2.2, 1.4.11 note).

export type Rgb = readonly [number, number, number];

export const WHITE: Rgb = [255, 255, 255];
/** The dark ink used on light fills (#111111, as in the concept): softer than pure black, still 18.9:1 on white. */
export const INK: Rgb = [17, 17, 17];

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHex(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value.trim());
}

export function parseHex(hex: string): Rgb {
  const m = HEX.exec(hex.trim());
  if (!m || !m[1]) throw new Error(`not a hex colour: ${hex}`);
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(c: Rgb): string {
  return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

const channel = (v: number) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};

/** WCAG relative luminance of an sRGB colour (0 = black, 1 = white). */
export function luminance(c: Rgb): number {
  return 0.2126 * channel(c[0]) + 0.7152 * channel(c[1]) + 0.0722 * channel(c[2]);
}

/** WCAG contrast ratio, 1 … 21. Accepts hex strings or RGB triples. */
export function contrast(a: Rgb | string, b: Rgb | string): number {
  const x = luminance(typeof a === 'string' ? parseHex(a) : a);
  const y = luminance(typeof b === 'string' ? parseHex(b) : b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Linear mix in sRGB space: t = 0 gives a, t = 1 gives b. */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

const round = (c: Rgb): Rgb => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];

/**
 * Moves `from` toward `to` in small steps until `ok` holds; returns the first colour that passes (rounded to 8 bits, then re-checked so
 * rounding can never break the rule). Ends at `to` itself, which the callers choose so that it always passes.
 */
function walk(from: Rgb, to: Rgb, ok: (c: Rgb) => boolean): Rgb {
  for (let i = 0; i <= 50; i++) {
    const c = round(mix(from, to, i / 50));
    if (ok(c)) return c;
  }
  return round(to);
}

/** The surfaces a theme paints text on, for one mode. */
export interface Surfaces {
  bg: string;
  surface: string;
  surface2: string;
  /** Extra backgrounds the ink must also read on (tint, soft fills). */
  extra?: string[];
}

export interface BrandSet {
  /** The fill for buttons, cart bar, stepper (the owner's colour, unchanged when possible). */
  primary: string;
  /** Text and icons on `primary` (white or #111111), >= 4.5:1. */
  onPrimary: string;
  /** A pressed/hover fill, still >= 4.5:1 with `onPrimary`. */
  primaryStrong: string;
  /** The brand as text or a link on any surface, >= 4.5:1; also the focus ring. */
  primaryInk: string;
  /** The brand as a mark without text (selected radio, progress, timeline), >= 3:1 on every surface. */
  primaryMark: string;
  /** A quiet brand-tinted background (selected chip, banner); `primaryInk` and the theme ink are >= 4.5:1 on it. */
  primarySoft: string;
}

/**
 * Turns an owner's colour into the primary token set for one theme mode.
 * `dark` = the mode is dark (surfaces are dark), so corrections move toward white instead of toward ink.
 */
export function brandSet(hex: string, surfaces: Surfaces, dark: boolean): BrandSet {
  const b = parseHex(hex);
  const bg = parseHex(surfaces.bg);
  const all = [surfaces.bg, surfaces.surface, surfaces.surface2, ...(surfaces.extra ?? [])].map(parseHex);
  const away = dark ? WHITE : INK;

  // 1. Fill: keep the colour if white or ink text reaches 4.5:1 on it; otherwise move it toward the mode's far end.
  const textOk = (c: Rgb) => Math.max(contrast(c, WHITE), contrast(c, INK)) >= 4.5;
  const fill = walk(b, away, textOk);
  const on = contrast(fill, WHITE) >= contrast(fill, INK) ? WHITE : INK;

  // 2. Pressed fill: a little further from the text colour, so its contrast only grows.
  const awayFromOn = on === WHITE ? INK : WHITE;
  let strong = round(mix(fill, awayFromOn, 0.14));
  if (contrast(strong, on) < 4.5) strong = fill;

  // 3. Soft tint for selected states: 14 % of the fill over the page.
  const soft = round(mix(bg, fill, 0.14));
  const textSurfaces = [...all, soft];

  // 4. Ink: the brand as text, >= 4.5:1 on every surface including the soft tint.
  const ink = walk(b, away, (c) => textSurfaces.every((s) => contrast(c, s) >= 4.5));

  // 5. Mark: the brand as a non-text indicator, >= 3:1 on every surface.
  const mark = walk(b, away, (c) => all.every((s) => contrast(c, s) >= 3));

  return {
    primary: toHex(fill),
    onPrimary: toHex(on),
    primaryStrong: toHex(strong),
    primaryInk: toHex(ink),
    primaryMark: toHex(mark),
    primarySoft: toHex(soft),
  };
}

export type AccentMode = 'fill' | 'text';

export interface AccentSet {
  /** Fill for badges/offer labels (mode `fill`); in mode `text` it equals `accentInk`. */
  accent: string;
  /** Text on `accent`, >= 4.5:1. */
  onAccent: string;
  /** The accent as text on any surface, >= 4.5:1. */
  accentInk: string;
}

/**
 * The optional second colour of a theme (decision in the plan: a theme may offer a fixed list of accents).
 * `fill`: used as a background with text on it (الكاونتر offer badges). `text`: used only as text/lines (الأتيليه, السهرة).
 */
export function accentSet(hex: string, surfaces: Surfaces, dark: boolean, mode: AccentMode): AccentSet {
  const s = brandSet(hex, surfaces, dark);
  if (mode === 'fill') return { accent: s.primary, onAccent: s.onPrimary, accentInk: s.primaryInk };
  const ink = parseHex(s.primaryInk);
  const on = contrast(ink, WHITE) >= contrast(ink, INK) ? WHITE : INK;
  return { accent: s.primaryInk, onAccent: toHex(on), accentInk: s.primaryInk };
}

/**
 * Darkens (light mode) or lightens (dark mode) `hex` until it reaches `min` contrast on every one of `surfaces`.
 * Used to derive `line-strong` (form borders, >= 3:1) from a theme's hairline colour.
 */
export function ensureContrast(hex: string, surfaces: string[], dark: boolean, min: number): string {
  const all = surfaces.map(parseHex);
  return toHex(walk(parseHex(hex), dark ? WHITE : INK, (c) => all.every((s) => contrast(c, s) >= min)));
}
