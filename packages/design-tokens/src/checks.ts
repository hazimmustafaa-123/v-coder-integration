// The checks a product runs in its own tests (VCS-12 R2, R7; VC-STD-13). Each returns { ok, errors } and never throws on bad input,
// so a test can print every problem at once: `expect(checkContrast(tokens).errors).toEqual([])`.

import { contrast, isOverlayColor, isPlainHex } from './color.js';
import { normaliseText } from './internal.js';
import { STATUS_NAMES } from './names.js';
import type { CheckResult } from './result.js';
import { resolveTokens, sourceProblems, type Theme, type TokenSource } from './tokens.js';
import { toCss, type CssOptions } from './css.js';


/** WCAG 2.x AA for normal text. */
export const AA = 4.5;

export interface ContrastPair {
  theme: Theme;
  /** The text (or icon) token. */
  fg: string;
  /** The background token. */
  bg: string;
  ratio: number;
}

export interface ContrastResult extends CheckResult {
  /** Every pair measured, with its ratio (rounded to 2 decimals), for reports. */
  pairs: ContrastPair[];
}

export interface ContrastOptions {
  /** Minimum ratio. Default 4.5 (AA). */
  min?: number;
  /** More `[text, background]` token pairs the product wants held to the same minimum (e.g. `['muted', 'surface']`). */
  extraPairs?: Array<[fg: string, bg: string]>;
}

/** The pairs every product must pass: ink on surface and bg, on-primary on primary, and each status pair. */
export function standardPairs(): Array<[string, string]> {
  const pairs: Array<[string, string]> = [
    ['ink', 'surface'],
    ['ink', 'bg'],
    ['on-primary', 'primary'],
  ];
  for (const s of STATUS_NAMES) pairs.push([`on-${s}`, s], [s, `${s}-soft`], [s, 'surface']);
  return pairs;
}

/** Contrast of the standard pairs (plus `extraPairs`) in light and dark against AA 4.5:1. */
export function checkContrast(src: TokenSource, opts: ContrastOptions = {}): ContrastResult {
  const problems = sourceProblems(src);
  if (problems.length) return { ok: false, errors: problems, pairs: [] };
  const r = resolveTokens(src);
  const min = opts.min ?? AA;
  const errors: string[] = [];
  const pairs: ContrastPair[] = [];
  for (const theme of ['light', 'dark'] as const) {
    const c = r.colors[theme];
    for (const [fg, bg] of [...standardPairs(), ...(opts.extraPairs ?? [])]) {
      const a = c[fg];
      const b = c[bg];
      if (a === undefined || b === undefined) {
        errors.push(`${theme}: ${a === undefined ? fg : bg} is not a colour token`);
        continue;
      }
      if (!isPlainHex(a) || !isPlainHex(b)) {
        errors.push(`${theme}: ${fg} on ${bg} cannot be measured (${!isPlainHex(a) ? `${fg}=${a}` : `${bg}=${b}`} is not #rrggbb)`);
        continue;
      }
      const ratio = Math.round(contrast(a, b) * 100) / 100;
      pairs.push({ theme, fg, bg, ratio });
      if (contrast(a, b) < min) errors.push(`${theme}: ${fg} ${a} on ${bg} ${b} is ${ratio}:1, needs ${min}:1`);
    }
  }
  return { ok: errors.length === 0, errors, pairs };
}

/**
 * Every colour token (base, status, identity; light and dark) is a plain `#rrggbb`: no names, no short hex, no alpha, no functions.
 * The one exception is `overlay`, which may also be `rgba(r, g, b, a)` (see `isOverlayColor`).
 */
export function checkHex(src: TokenSource): CheckResult {
  const problems = sourceProblems(src);
  if (problems.length) return { ok: false, errors: problems };
  const r = resolveTokens(src);
  const errors: string[] = [];
  for (const theme of ['light', 'dark'] as const)
    for (const [k, v] of Object.entries(r.colors[theme])) {
      if (k === 'overlay') {
        if (!isOverlayColor(v)) errors.push(`${theme}.${k}: ${JSON.stringify(v)} is not a plain #rrggbb or rgba(r, g, b, a)`);
      } else if (!isPlainHex(v)) errors.push(`${theme}.${k}: ${JSON.stringify(v)} is not a plain #rrggbb`);
    }
  return { ok: errors.length === 0, errors };
}

/**
 * The CSS file stored in the product equals what the source generates now (with the same options). Line endings and trailing spaces
 * are ignored; anything else is drift. The error names the first line that differs.
 */
export function checkDrift(cssText: string, src: TokenSource, opts: CssOptions = {}): CheckResult {
  let expected: string;
  try {
    expected = normaliseText(toCss(src, opts));
  } catch (e) {
    return { ok: false, errors: [(e as Error).message] };
  }
  const actual = normaliseText(cssText);
  if (actual === expected) return { ok: true, errors: [] };
  const a = actual.split('\n');
  const b = expected.split('\n');
  let i = 0;
  while (i < Math.max(a.length, b.length) && a[i] === b[i]) i++;
  return {
    ok: false,
    errors: [`the stored CSS differs from the token source at line ${i + 1}: stored ${JSON.stringify(a[i] ?? '(end of file)')}, generated ${JSON.stringify(b[i] ?? '(end of file)')} — regenerate it`],
  };
}

const CHROMIUM_108_REFUSED: Array<[RegExp, string]> = [
  [/\boklch\(/i, 'oklch() (Chromium 111)'],
  [/\boklab\(/i, 'oklab() (Chromium 111)'],
  [/\blch\(/i, 'lch() (Chromium 111)'],
  [/\blab\(/i, 'lab() (Chromium 111)'],
  [/\bcolor-mix\(/i, 'color-mix() (Chromium 111)'],
  [/\blight-dark\(/i, 'light-dark() (Chromium 123)'],
  [/\bcolor\(\s*(display-p3|srgb|srgb-linear|a98-rgb|prophoto-rgb|rec2020|xyz)/i, 'color() with a colour space (Chromium 111)'],
  [/\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*from\s/i, 'relative colour syntax "from" (Chromium 119)'],
  [/@container\s+style\(/i, '@container style() (Chromium 111)'],
];

/**
 * Refuses the colour and theming CSS an installed program cannot render (VCS-12 R7: Electron 22 = Chromium 108): newer colour
 * functions, relative colours, light-dark(), style queries. It is not a full CSS compatibility check (nesting, for one, is not
 * detected). Comments are ignored. Run it on the generated
 * tokens file and on every renderer bundle of an installed program.
 */
export function checkChromium108Css(cssText: string): CheckResult {
  const text = cssText.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const lines = text.split(/\r\n?|\n/);
  const errors: string[] = [];
  lines.forEach((line, i) => {
    for (const [re, what] of CHROMIUM_108_REFUSED) if (re.test(line)) errors.push(`line ${i + 1}: ${what} is not supported by Chromium 108`);
  });
  return { ok: errors.length === 0, errors };
}

export interface CustomerPrimaryResult extends CheckResult {
  /** The ratio against the surface, rounded to 2 decimals (0 when it could not be measured). */
  ratio: number;
}

/**
 * A shop's own colour replaces only the `primary` family and is refused below 4.5:1 against the surface it is used on (VC-STD-13).
 * Both values must be plain `#rrggbb`.
 */
export function checkCustomerPrimary(hex: string, surfaceHex: string, min = AA): CustomerPrimaryResult {
  if (!isPlainHex(hex)) return { ok: false, ratio: 0, errors: [`shop colour ${JSON.stringify(hex)} is not a plain #rrggbb`] };
  if (!isPlainHex(surfaceHex)) return { ok: false, ratio: 0, errors: [`surface ${JSON.stringify(surfaceHex)} is not a plain #rrggbb`] };
  const exact = contrast(hex, surfaceHex);
  const ratio = Math.round(exact * 100) / 100;
  if (exact < min) return { ok: false, ratio, errors: [`shop colour ${hex} on ${surfaceHex} is ${ratio}:1, needs ${min}:1 — choose a darker (light theme) or lighter (dark theme) colour`] };
  return { ok: true, ratio, errors: [] };
}
