// Tokens (VC-STD-43 layer 1). Names follow VC-STD-13 (`bg`, `surface`, `surface-2`, `line`, `line-strong`, `ink`, `muted`, `primary`,
// `primary-strong`, `primary-soft`, `on-primary`, `ok`, `warn`, `bad` …) with the `--sf-` prefix so a store page can sit inside a product
// page without clashing. A theme gives a palette; everything else is derived here so every theme gets the same guarantees.

import { accentSet, brandSet, ensureContrast, type Surfaces } from './color.js';
import type { DensityName, Palette, RadiusName, ThemeManifest } from './manifest.js';
import { BODY_FONT, DISPLAY_FONTS } from './fonts.js';

/** Corner radius per name, px: [cards/sheets, controls (inputs, chips' container), buttons]. */
export const RADIUS_SCALE: Record<RadiusName, { card: number; control: number }> = {
  sharp: { card: 2, control: 2 },
  fine: { card: 4, control: 3 },
  soft: { card: 8, control: 6 },
  medium: { card: 14, control: 10 },
  round: { card: 16, control: 12 },
  rounder: { card: 18, control: 14 },
  pill: { card: 24, control: 18 },
};

/** Spacing per density, px. Touch targets never change with density (always >= 44). */
export const DENSITY_SCALE: Record<DensityName, { pad: number; gap: number; sectionGap: number; cardPad: number }> = {
  compact: { pad: 12, gap: 8, sectionGap: 16, cardPad: 10 },
  regular: { pad: 14, gap: 10, sectionGap: 20, cardPad: 12 },
  airy: { pad: 18, gap: 14, sectionGap: 28, cardPad: 16 },
};

/** Tokens identical in every theme. Font sizes: nothing below 14px except `fs-tab` (12px, tab-bar labels only). */
export const BASE_TOKENS: Record<string, string> = {
  touch: '44px',
  'fs-tab': '12px',
  'fs-sm': '14px',
  'fs-md': '15px',
  'fs-lg': '17px',
  'fs-xl': '20px',
  'fs-2xl': '24px',
  'fs-3xl': '30px',
  'lh-tight': '1.3',
  'lh-body': '1.55',
  'duration-fast': '120ms',
  duration: '200ms',
  'duration-slow': '280ms',
  ease: 'cubic-bezier(.2,.8,.2,1)',
  'z-sticky': '20',
  'z-sheet': '40',
  'z-toast': '50',
  'sticky-h': '0px',
  'font-body': `"${BODY_FONT.family}", ${BODY_FONT.fallback}`,
};

/** Status colours before they are fitted to a theme's surfaces. */
const STATUS = {
  light: { ok: '#1C7346', warn: '#8A6100', bad: '#A23A2A', okSoft: '#E2F1E8', warnSoft: '#FBF0D6', badSoft: '#F7E3DF' },
  dark: { ok: '#6FD19B', warn: '#E8C164', bad: '#F08A78', okSoft: '#183026', warnSoft: '#33290F', badSoft: '#3A201B' },
};

export type Mode = 'light' | 'dark';

/** Every colour token for one theme, one mode, one brand and accent. Keys are the CSS names without `--sf-`. */
export type ColorTokens = Record<
  | 'bg' | 'surface' | 'surface-2' | 'tint' | 'media' | 'line' | 'line-strong' | 'ink' | 'muted'
  | 'primary' | 'on-primary' | 'primary-strong' | 'primary-ink' | 'primary-mark' | 'primary-soft'
  | 'accent' | 'on-accent' | 'accent-ink'
  | 'ok' | 'ok-soft' | 'warn' | 'warn-soft' | 'bad' | 'bad-soft' | 'overlay',
  string
>;

export interface ResolveOptions {
  /** The owner's brand colour; the theme default when absent or invalid. */
  brand?: string | null;
  /** The owner's accent choice (an option's hex); the theme default when absent. */
  accent?: string | null;
}

/** Resolves the colour tokens of a theme for one mode. Pure; the same input always gives the same output. */
export function resolveColors(theme: ThemeManifest, mode: Mode, opts: ResolveOptions = {}): ColorTokens {
  const p: Palette = theme.tokens[mode];
  const dark = mode === 'dark';
  const surfaces: Surfaces = { bg: p.bg, surface: p.surface, surface2: p.surface2, extra: [p.tint] };
  const b = brandSet(opts.brand && /^#?[0-9a-f]{3,6}$/i.test(opts.brand) ? opts.brand : theme.brand.default, surfaces, dark);
  const a = accentSet(opts.accent && /^#?[0-9a-f]{3,6}$/i.test(opts.accent) ? opts.accent : theme.accent.default[mode], surfaces, dark, theme.accent.mode);
  const s = STATUS[mode];
  const st = (fg: string, soft: string) => ensureContrast(fg, [p.bg, p.surface, p.surface2, soft], dark, 4.5);
  return {
    bg: p.bg,
    surface: p.surface,
    'surface-2': p.surface2,
    tint: p.tint,
    media: p.media,
    line: p.line,
    'line-strong': ensureContrast(p.line, [p.bg, p.surface, p.surface2], dark, 3),
    ink: p.ink,
    muted: p.muted,
    primary: b.primary,
    'on-primary': b.onPrimary,
    'primary-strong': b.primaryStrong,
    'primary-ink': b.primaryInk,
    'primary-mark': b.primaryMark,
    'primary-soft': b.primarySoft,
    accent: a.accent,
    'on-accent': a.onAccent,
    'accent-ink': a.accentInk,
    ok: st(s.ok, s.okSoft),
    'ok-soft': s.okSoft,
    warn: st(s.warn, s.warnSoft),
    'warn-soft': s.warnSoft,
    bad: st(s.bad, s.badSoft),
    'bad-soft': s.badSoft,
    overlay: dark ? 'rgba(0,0,0,.62)' : 'rgba(16,18,17,.48)',
  };
}

/** The non-colour tokens a theme sets (radius, density, display font). */
export function shapeTokens(theme: ThemeManifest): Record<string, string> {
  const r = RADIUS_SCALE[theme.radius];
  const d = DENSITY_SCALE[theme.density];
  const f = DISPLAY_FONTS[theme.displayFont];
  return {
    'radius-card': `${r.card}px`,
    'radius-control': `${r.control}px`,
    'radius-button': theme.buttonShape === 'pill' ? '999px' : `${Math.max(r.control, 2)}px`,
    'radius-pill': '999px',
    pad: `${d.pad}px`,
    gap: `${d.gap}px`,
    'section-gap': `${d.sectionGap}px`,
    'card-pad': `${d.cardPad}px`,
    'font-display': `"${f.family}", ${f.fallback}`,
    'display-weight': String(theme.displayWeight),
    'shadow-card': '0 1px 2px rgba(0,0,0,.06), 0 0 0 1px var(--sf-line)',
    'shadow-pop': '0 10px 30px rgba(0,0,0,.18), 0 0 0 1px var(--sf-line)',
  };
}
