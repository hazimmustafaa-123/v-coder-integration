// The contrast promise of VC-STD-43: whatever colour an owner picks, in any theme and either mode, every text/background pair the
// components use is >= 4.5:1 and every non-text mark is >= 3:1. 12 hard colours x 8 themes x light/dark, plus every accent option and the
// same 12 colours tried as accents.
import { describe, expect, it } from 'vitest';
import { contrast, resolveColors, THEMES, type ColorTokens, type Mode } from '@v-coder/storefront';

const HARD = {
  'very light yellow': '#FFF9C4',
  'very dark navy': '#0A1A3F',
  'pure red': '#FF0000',
  'pure white': '#FFFFFF',
  'pure black': '#000000',
  'mid grey': '#777777',
  lime: '#B5E61D',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  orange: '#FF8A1F',
  'sky blue': '#3FC1F0',
  burgundy: '#8E2B3A',
};

type K = keyof ColorTokens;
/** [foreground, backgrounds] pairs that carry text in the components (README «what uses what»). */
const TEXT: [K, K[]][] = [
  ['on-primary', ['primary', 'primary-strong']],
  ['primary', ['on-primary']], // cart-bar count bubble
  ['primary-ink', ['bg', 'surface', 'surface-2', 'tint', 'primary-soft']],
  ['ink', ['bg', 'surface', 'surface-2', 'tint', 'primary-soft']],
  ['bg', ['ink']], // selected chip, toast
  ['muted', ['bg', 'surface', 'surface-2', 'tint']],
  ['on-accent', ['accent']],
  ['accent-ink', ['bg', 'surface', 'surface-2', 'tint']],
  ['ok', ['bg', 'surface', 'surface-2', 'ok-soft']],
  ['warn', ['bg', 'surface', 'surface-2', 'warn-soft']],
  ['bad', ['bg', 'surface', 'surface-2', 'bad-soft']],
];
/** Non-text marks: selected radio, timeline, progress, form borders, focus ring. */
const MARK: [K, K[]][] = [
  ['primary-mark', ['bg', 'surface', 'surface-2']],
  ['line-strong', ['bg', 'surface', 'surface-2']],
  ['primary-ink', ['bg', 'surface', 'surface-2']],
];

function failures(c: ColorTokens): string[] {
  const out: string[] = [];
  for (const [fg, bgs] of TEXT) for (const bg of bgs) { const r = contrast(c[fg], c[bg]); if (r < 4.5) out.push(`${fg} ${c[fg]} on ${bg} ${c[bg]} = ${r.toFixed(2)}`); }
  for (const [fg, bgs] of MARK) for (const bg of bgs) { const r = contrast(c[fg], c[bg]); if (r < 3) out.push(`mark ${fg} ${c[fg]} on ${bg} ${c[bg]} = ${r.toFixed(2)}`); }
  return out;
}

const MODES: Mode[] = ['light', 'dark'];

describe('every brand colour in every theme and mode', () => {
  for (const theme of THEMES)
    for (const mode of MODES)
      it(`${theme.id} / ${mode}: 12 hard brand colours + the theme default`, () => {
        const bad: string[] = [];
        for (const [name, hex] of [...Object.entries(HARD), ['default', theme.brand.default] as [string, string]]) {
          for (const f of failures(resolveColors(theme, mode, { brand: hex }))) bad.push(`${name} ${hex}: ${f}`);
        }
        expect(bad).toEqual([]);
      });
});

describe('every accent (the theme options and the 12 hard colours) in every theme and mode', () => {
  for (const theme of THEMES)
    for (const mode of MODES)
      it(`${theme.id} / ${mode}`, () => {
        const accents = [...theme.accent.options.map((o) => o.hex), ...Object.values(HARD)];
        const bad: string[] = [];
        for (const a of accents) for (const f of failures(resolveColors(theme, mode, { accent: a }))) bad.push(`accent ${a}: ${f}`);
        expect(bad).toEqual([]);
      });
});

describe('the fill keeps the owner colour when it can', () => {
  it('a light yellow stays yellow, with dark text on it', () => {
    const c = resolveColors(THEMES[0]!, 'light', { brand: '#FFF9C4' });
    expect(c.primary).toBe('#FFF9C4');
    expect(c['on-primary']).toBe('#111111');
    // …but as text and as a mark it is darkened until it reads
    expect(contrast(c['primary-ink'], c.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c['primary-mark'], c.surface)).toBeGreaterThanOrEqual(3);
  });
  it('a dark navy in dark mode keeps its fill (white text) but its ink is lightened', () => {
    const c = resolveColors(THEMES[0]!, 'dark', { brand: '#0A1A3F' });
    expect(c.primary).toBe('#0A1A3F');
    expect(c['on-primary']).toBe('#FFFFFF');
    expect(c['primary-ink']).not.toBe('#0A1A3F');
  });
  it('an invalid brand falls back to the theme default', () => {
    expect(resolveColors(THEMES[0]!, 'light', { brand: 'red' }).primary).toBe(resolveColors(THEMES[0]!, 'light').primary);
  });
});
