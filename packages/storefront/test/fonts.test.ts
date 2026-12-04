import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BODY_FONT, DISPLAY_FONT_IDS, DISPLAY_FONTS, fontFaceCss, fontFile, THEMES, unicodeRange } from '@v-coder/storefront';

describe('font list', () => {
  it('the 8 display fonts of the plan, all OFL, plus Plex for body text', () => {
    expect([...DISPLAY_FONT_IDS]).toEqual(['rubik', 'cairo', 'baloo-bhaijaan-2', 'amiri', 'readex-pro', 'lemonada', 'noto-kufi-arabic', 'el-messiri']);
    expect(BODY_FONT.family).toBe('IBM Plex Sans Arabic');
    for (const f of [BODY_FONT, ...Object.values(DISPLAY_FONTS)]) expect(f.licence).toBe('OFL-1.1');
  });
  it('each theme display weight is shipped', () => {
    for (const t of THEMES) expect(DISPLAY_FONTS[t.displayFont].weights, t.id).toContain(t.displayWeight);
  });
  it('@font-face: swap, woff2, split Arabic/Latin by unicode-range, display Arabic narrower than body Arabic', () => {
    const css = fontFaceCss('/fonts', 'amiri');
    expect(css).toContain(`url("/fonts/${fontFile('amiri', 700, 'arabic')}") format("woff2")`);
    expect(css.match(/font-display:swap/g)).toHaveLength(BODY_FONT.weights.length * 2 + 2);
    expect(unicodeRange('arabic', 'body')).toContain('U+600-6FF');
    expect(unicodeRange('arabic', 'display')).not.toContain('U+600-6FF');
    expect(unicodeRange('latin')).toContain('U+20-7E');
  });
});

const manifestUrl = new URL('../fonts/manifest.json', import.meta.url);
describe.runIf(existsSync(manifestUrl))('subset output (fonts/manifest.json)', () => {
  const m = JSON.parse(readFileSync(manifestUrl, 'utf8')) as { fonts: { id: string; role: string; subset: string; bytes: number; file: string }[]; missing: unknown[] };
  it('nothing missing; every file and licence present', () => {
    expect(m.missing).toEqual([]);
    for (const f of m.fonts) expect(existsSync(new URL(`../fonts/out/${f.file}`, import.meta.url)), f.file).toBe(true);
    for (const id of [BODY_FONT.id, ...DISPLAY_FONT_IDS]) expect(existsSync(new URL(`../fonts/out/OFL-${id}.txt`, import.meta.url)), id).toBe(true);
  });
  it('headline budget: every display Arabic file <= 48 KB (target ~40 KB)', () => {
    const over = m.fonts.filter((f) => f.role === 'display' && f.subset === 'arabic' && f.bytes > 48 * 1024).map((f) => `${f.file} ${f.bytes}`);
    expect(over).toEqual([]);
  });
});
