// A product's token source: its own base colours for light and dark (its identity), optional scale values, optional identity tokens under
// its own names. The status family is added here with its shared values; a product cannot change it.

import type { BaseColors, ScaleName, ShadowName } from './names.js';
import { BASE_COLOR_NAMES, isScaleName, isStandardColorName, SHADOW_NAMES } from './names.js';
import { STATUS_TOKENS } from './status.js';

/**
 * Neutral default scales. They copy the values `@v-coder/storefront` already uses where it has an equivalent (font sizes, durations,
 * layers); spacing is a 4px step. A product overrides any of them in `scales` (a product with its own scale keeps it: zero change).
 */
export const DEFAULT_SCALES: Readonly<Record<string, string>> = Object.freeze({
  'space-1': '4px',
  'space-2': '8px',
  'space-3': '12px',
  'space-4': '16px',
  'space-5': '20px',
  'space-6': '24px',
  'space-7': '28px',
  'space-8': '32px',
  'space-9': '40px',
  'space-10': '48px',
  'space-11': '56px',
  'space-12': '64px',
  'fs-xs': '12px',
  'fs-sm': '14px',
  'fs-md': '15px',
  'fs-lg': '17px',
  'fs-xl': '20px',
  'fs-2xl': '24px',
  'fs-3xl': '30px',
  'radius-control': '10px',
  'radius-card': '14px',
  'shadow-card': '0 1px 2px rgba(0, 0, 0, 0.08), 0 1px 3px rgba(0, 0, 0, 0.06)',
  'shadow-pop': '0 8px 24px rgba(0, 0, 0, 0.16)',
  'z-sticky': '20',
  'z-dropdown': '30',
  'z-sheet': '40',
  'z-dialog': '45',
  'z-toast': '50',
  'duration-fast': '120ms',
  'duration-base': '200ms',
  'duration-slow': '280ms',
});

/** Default shadows for the dark theme (stronger: a light shadow disappears on a dark page). */
export const DEFAULT_DARK_SHADOWS: Readonly<Record<ShadowName, string>> = Object.freeze({
  'shadow-card': '0 1px 2px rgba(0, 0, 0, 0.4)',
  'shadow-pop': '0 8px 24px rgba(0, 0, 0, 0.5)',
});

/** What a product writes (one TypeScript source per product, VC-STD-13). */
export interface TokenSource {
  /** The product's own base colours, light theme. */
  light: BaseColors;
  /** The product's own base colours, dark theme. */
  dark: BaseColors;
  /** Scale values that differ from DEFAULT_SCALES (and any extra `z-*` / `duration-*`). */
  scales?: Partial<Record<ScaleName, string>>;
  /** Dark-theme shadows that differ from DEFAULT_DARK_SHADOWS. */
  darkShadows?: Partial<Record<ShadowName, string>>;
  /** The product's identity tokens under its OWN names (never a standard name); the same names in light and dark. */
  identity?: { light: Record<string, string>; dark: Record<string, string> };
}

export type Theme = 'light' | 'dark';

/** A source with everything filled in: the colour tokens per theme (base, then status, then identity), scales, dark shadows. */
export interface ResolvedTokens {
  colors: Record<Theme, Record<string, string>>;
  scales: Record<string, string>;
  darkShadows: Record<ShadowName, string>;
  identityNames: string[];
}

const IDENT = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Problems with the shape of a source (missing names, unknown scale names, identity names that clash). Empty = usable. */
export function sourceProblems(src: TokenSource): string[] {
  const e: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    const c = src[theme] as Record<string, unknown> | undefined;
    if (!c || typeof c !== 'object') {
      e.push(`${theme}: missing`);
      continue;
    }
    for (const n of BASE_COLOR_NAMES) if (typeof c[n] !== 'string') e.push(`${theme}.${n}: missing`);
    for (const k of Object.keys(c)) if (!(BASE_COLOR_NAMES as readonly string[]).includes(k)) e.push(`${theme}.${k}: not a base colour name (put product colours in identity)`);
  }
  for (const [k, v] of Object.entries(src.scales ?? {})) {
    if (!isScaleName(k)) e.push(`scales.${k}: not a VC-STD-13 scale name`);
    if (typeof v !== 'string' || !v.trim()) e.push(`scales.${k}: must be a non-empty string`);
  }
  for (const k of Object.keys(src.darkShadows ?? {})) if (!(SHADOW_NAMES as readonly string[]).includes(k)) e.push(`darkShadows.${k}: not a shadow name`);
  if (src.identity) {
    const l = Object.keys(src.identity.light ?? {});
    const d = Object.keys(src.identity.dark ?? {});
    for (const k of new Set([...l, ...d])) {
      if (!IDENT.test(k)) e.push(`identity.${k}: use lower-case words joined by "-"`);
      else if (isStandardColorName(k) || isScaleName(k)) e.push(`identity.${k}: is a standard name; identity tokens use the product's own names`);
      if (!l.includes(k)) e.push(`identity.light.${k}: missing (the same names in light and dark)`);
      if (!d.includes(k)) e.push(`identity.dark.${k}: missing (the same names in light and dark)`);
    }
  }
  return e;
}

/** Fills a source in. Throws when the shape is wrong (see `sourceProblems`); colour VALUES are checked by `checkHex` / `checkContrast`. */
export function resolveTokens(src: TokenSource): ResolvedTokens {
  const problems = sourceProblems(src);
  if (problems.length) throw new Error(`design tokens: ${problems.join('; ')}`);
  const colors = { light: {}, dark: {} } as Record<Theme, Record<string, string>>;
  for (const theme of ['light', 'dark'] as const) {
    for (const n of BASE_COLOR_NAMES) colors[theme][n] = src[theme][n];
    Object.assign(colors[theme], STATUS_TOKENS[theme]);
    Object.assign(colors[theme], src.identity?.[theme] ?? {});
  }
  const scales: Record<string, string> = { ...DEFAULT_SCALES };
  for (const [k, v] of Object.entries(src.scales ?? {})) if (v !== undefined) scales[k] = v;
  const darkShadows: Record<ShadowName, string> = { ...DEFAULT_DARK_SHADOWS };
  for (const [k, v] of Object.entries(src.darkShadows ?? {})) if (v !== undefined) darkShadows[k as ShadowName] = v;
  return { colors, scales, darkShadows, identityNames: Object.keys(src.identity?.light ?? {}) };
}
