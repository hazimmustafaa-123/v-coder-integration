// The fonts of the store themes. Body text is always IBM Plex Sans Arabic (the V CODER UI font, decision of 2026-11-14); each theme
// picks one display font for headlines only. All are SIL Open Font License 1.1, taken from the Fontsource npm packages (which repackage
// the Google Fonts releases unchanged), and subset by scripts/subset-fonts.mjs to Arabic + basic Latin + digits + the punctuation a store
// uses, so one headline file stays near 40 KB. The licence text ships next to the subsets (dist/fonts/OFL-*.txt).

export const DISPLAY_FONT_IDS = ['rubik', 'cairo', 'baloo-bhaijaan-2', 'amiri', 'readex-pro', 'lemonada', 'noto-kufi-arabic', 'el-messiri'] as const;
export type DisplayFontId = (typeof DISPLAY_FONT_IDS)[number];

export interface FontInfo {
  id: string;
  /** CSS family name used in @font-face and var(--sf-font-display). */
  family: string;
  /** Fallbacks after the family. */
  fallback: string;
  /** Weights shipped as subsets. */
  weights: number[];
  /** npm package the source files come from (exact version pinned in the kit's package.json). */
  source: string;
  /** Upstream project. */
  upstream: string;
  licence: 'OFL-1.1';
  /** Themes that use it as display font (for the docs and the gate). */
  themes: string[];
}

export const BODY_FONT: FontInfo = {
  id: 'ibm-plex-sans-arabic',
  family: 'IBM Plex Sans Arabic',
  fallback: '"Segoe UI", Tahoma, system-ui, sans-serif',
  weights: [400, 500, 700],
  source: '@fontsource/ibm-plex-sans-arabic',
  upstream: 'https://github.com/IBM/plex',
  licence: 'OFL-1.1',
  themes: ['*'],
};

export const DISPLAY_FONTS: Record<DisplayFontId, FontInfo> = {
  rubik: { id: 'rubik', family: 'Rubik', fallback: 'var(--sf-font-body)', weights: [700], source: '@fontsource/rubik', upstream: 'https://github.com/googlefonts/rubik', licence: 'OFL-1.1', themes: ['menu'] },
  cairo: { id: 'cairo', family: 'Cairo', fallback: 'var(--sf-font-body)', weights: [800], source: '@fontsource/cairo', upstream: 'https://github.com/Gue3bara/Cairo', licence: 'OFL-1.1', themes: ['counter'] },
  'baloo-bhaijaan-2': { id: 'baloo-bhaijaan-2', family: 'Baloo Bhaijaan 2', fallback: 'var(--sf-font-body)', weights: [700], source: '@fontsource/baloo-bhaijaan-2', upstream: 'https://github.com/EkType/Baloo2', licence: 'OFL-1.1', themes: ['cafe'] },
  amiri: { id: 'amiri', family: 'Amiri', fallback: 'serif', weights: [700], source: '@fontsource/amiri', upstream: 'https://github.com/aliftype/amiri', licence: 'OFL-1.1', themes: ['soiree'] },
  'readex-pro': { id: 'readex-pro', family: 'Readex Pro', fallback: 'var(--sf-font-body)', weights: [600], source: '@fontsource/readex-pro', upstream: 'https://github.com/ThomasJockin/readexpro', licence: 'OFL-1.1', themes: ['market'] },
  lemonada: { id: 'lemonada', family: 'Lemonada', fallback: 'var(--sf-font-body)', weights: [700], source: '@fontsource/lemonada', upstream: 'https://github.com/Gue3bara/Lemonada', licence: 'OFL-1.1', themes: ['hayy'] },
  'noto-kufi-arabic': { id: 'noto-kufi-arabic', family: 'Noto Kufi Arabic', fallback: 'var(--sf-font-body)', weights: [700], source: '@fontsource/noto-kufi-arabic', upstream: 'https://github.com/notofonts/arabic', licence: 'OFL-1.1', themes: ['show'] },
  'el-messiri': { id: 'el-messiri', family: 'El Messiri', fallback: 'var(--sf-font-body)', weights: [600], source: '@fontsource/el-messiri', upstream: 'https://github.com/Gue3bara/El-Messiri', licence: 'OFL-1.1', themes: ['atelier'] },
};

export type FontSubset = 'arabic' | 'latin';

/**
 * The characters each subset keeps. Two files per weight (like Google Fonts): the browser downloads the Latin file only when the page
 * shows Latin letters (English UI, codes), so an Arabic store usually loads the Arabic file alone. The ranges do not overlap.
 */
export const SUBSET_RANGES: Record<FontSubset, [number, number][]> = {
  arabic: [
    [0x0600, 0x06ff], // Arabic letters, harakat, Arabic-Indic digits, ، ؛ ؟
    [0x00a0, 0x00a0], [0x00ab, 0x00ab], [0x00bb, 0x00bb], [0x00d7, 0x00d7], // nbsp « » ×
    [0x200c, 0x200f], // ZWNJ, ZWJ, LRM, RLM
    [0x2066, 0x2069], // bidi isolates
  ],
  latin: [
    [0x0020, 0x007e], // basic Latin: English UI, Latin digits, prices, codes
    [0x00b7, 0x00b7], [0x2013, 0x2014], [0x2018, 0x201d], [0x2022, 0x2022], [0x2026, 0x2026], // · – — ‘ ’ “ ” • …
  ],
};

/**
 * Display (headline) fonts keep a narrower Arabic set so one file stays near 40 KB: the 28 letters and hamza forms, tatweel, the basic
 * harakat, Arabic-Indic digits, Arabic punctuation and the five extra letters Egyptian shop names use (پ چ ڤ گ ی). Any other Arabic
 * character in a headline falls back to the body font, which keeps the full block.
 */
export const DISPLAY_ARABIC_RANGES: [number, number][] = [
  [0x060c, 0x060c], [0x061b, 0x061b], [0x061f, 0x061f], [0x0621, 0x063a], [0x0640, 0x0652], [0x0660, 0x066d],
  [0x067e, 0x067e], [0x0686, 0x0686], [0x06a4, 0x06a4], [0x06af, 0x06af], [0x06cc, 0x06cc],
  [0x00a0, 0x00a0], [0x00ab, 0x00ab], [0x00bb, 0x00bb], [0x200c, 0x200f],
];

/** The ranges of one file: body fonts keep the full Arabic block, display fonts the narrower headline set. */
export function rangesFor(role: 'body' | 'display', s: FontSubset): [number, number][] {
  return role === 'display' && s === 'arabic' ? DISPLAY_ARABIC_RANGES : SUBSET_RANGES[s];
}

const fmtRange = (r: [number, number][]) =>
  r.map(([a, b]) => (a === b ? `U+${a.toString(16).toUpperCase()}` : `U+${a.toString(16).toUpperCase()}-${b.toString(16).toUpperCase()}`)).join(',');

export const unicodeRange = (s: FontSubset, role: 'body' | 'display' = 'body') => fmtRange(rangesFor(role, s));

/** File name of a subset in dist/fonts/. */
export function fontFile(id: string, weight: number, subset: FontSubset): string {
  return `${id}-${weight}-${subset}.woff2`;
}

/** `@font-face` rules for the body font and one display font, pointing at `baseUrl` (where dist/fonts/ is served). */
export function fontFaceCss(baseUrl: string, display?: DisplayFontId): string {
  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const faces: string[] = [];
  const list: FontInfo[] = [BODY_FONT];
  if (display) list.push(DISPLAY_FONTS[display]);
  for (const f of list)
    for (const w of f.weights)
      for (const s of ['arabic', 'latin'] as const)
        faces.push(`@font-face{font-family:"${f.family}";font-style:normal;font-weight:${w};font-display:swap;src:url("${base}${fontFile(f.id, w, s)}") format("woff2");unicode-range:${unicodeRange(s, f === BODY_FONT ? 'body' : 'display')};}`);
  return faces.join('\n');
}
