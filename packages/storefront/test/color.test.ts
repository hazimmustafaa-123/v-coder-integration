import { describe, expect, it } from 'vitest';
import { accentSet, brandSet, contrast, ensureContrast, isHex, luminance, mix, parseHex, toHex } from '@v-coder/storefront';

const LIGHT = { bg: '#FFFFFF', surface: '#FFFFFF', surface2: '#F2F2EF' };
const DARK = { bg: '#0E0E0E', surface: '#171717', surface2: '#202020' };

describe('colour maths', () => {
  it('parses and prints hex', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
    expect(parseHex('0E7A5A')).toEqual([14, 122, 90]);
    expect(toHex([14, 122, 90])).toBe('#0E7A5A');
    expect(toHex([300, -4, 12.6])).toBe('#FF000D');
    expect(() => parseHex('red')).toThrow();
    expect(isHex('#12345')).toBe(false);
    expect(isHex(' #abc ')).toBe(true);
  });
  it('matches the WCAG reference values', () => {
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 6);
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 6);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2); // the classic "just fails" grey
    expect(contrast('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FF0000', '#FFFFFF')).toBeCloseTo(4.0, 1);
  });
  it('mixes linearly', () => {
    expect(mix([0, 0, 0], [255, 255, 255], 0.5)).toEqual([127.5, 127.5, 127.5]);
  });
});

describe('brandSet', () => {
  it('is pure: same input, same output', () => {
    expect(brandSet('#D35F21', LIGHT, false)).toEqual(brandSet('#D35F21', LIGHT, false));
  });
  it('mid grey cannot carry text at 4.5 either way, so the fill moves (darker in light mode, lighter in dark mode)', () => {
    const l = brandSet('#777777', LIGHT, false);
    const d = brandSet('#777777', DARK, true);
    expect(l.primary).not.toBe('#777777');
    expect(luminance(parseHex(l.primary))).toBeLessThan(luminance(parseHex('#777777')));
    expect(luminance(parseHex(d.primary))).toBeGreaterThan(luminance(parseHex('#777777')));
    expect(contrast(l.primary, l.onPrimary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(d.primary, d.onPrimary)).toBeGreaterThanOrEqual(4.5);
  });
  it('pressed fill keeps the text contrast', () => {
    for (const c of ['#FFF9C4', '#0A1A3F', '#FF0000', '#3FC1F0', '#777777']) {
      const s = brandSet(c, LIGHT, false);
      expect(contrast(s.primaryStrong, s.onPrimary)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('white on a white page: fill stays white with ink text; ink/mark become dark', () => {
    const s = brandSet('#FFFFFF', LIGHT, false);
    expect(s.primary).toBe('#FFFFFF');
    expect(s.onPrimary).toBe('#111111');
    expect(contrast(s.primaryInk, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(s.primaryMark, '#F2F2EF')).toBeGreaterThanOrEqual(3);
  });
});

describe('accentSet', () => {
  it('fill mode gives a fill with readable text', () => {
    const a = accentSet('#F2B705', LIGHT, false, 'fill');
    expect(a.accent).toBe('#F2B705');
    expect(contrast(a.accent, a.onAccent)).toBeGreaterThanOrEqual(4.5);
  });
  it('text mode never returns a fill that fails as text', () => {
    const a = accentSet('#E8E1D0', LIGHT, false, 'text'); // ivory on a light page
    expect(a.accent).toBe(a.accentInk);
    expect(contrast(a.accentInk, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('ensureContrast', () => {
  it('leaves a passing colour alone and fixes a failing one', () => {
    expect(ensureContrast('#000000', ['#FFFFFF'], false, 3)).toBe('#000000');
    const fixed = ensureContrast('#E6E6E2', ['#FFFFFF', '#F2F2EF'], false, 3);
    expect(contrast(fixed, '#F2F2EF')).toBeGreaterThanOrEqual(3);
  });
});
