import { describe, expect, it } from 'vitest';
import {
  checkChromium108Css,
  checkContrast,
  checkCustomerPrimary,
  checkDrift,
  checkHex,
  contrast,
  isOverlayColor,
  isPlainHex,
  luminance,
  parseHex,
  standardPairs,
  toCss,
  toDtcg,
} from '@v-coder/design-tokens';
import { SOURCE, withColors } from './fixture.js';

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 6);
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 6);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
    expect(contrast('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast([255, 0, 0], '#FFFFFF')).toBeCloseTo(4.0, 1);
    expect(luminance('#FFFFFF')).toBeCloseTo(1, 6);
  });
  it('accepts plain #rrggbb only', () => {
    expect(parseHex('#0E7A5A')).toEqual([14, 122, 90]);
    for (const bad of ['#fff', '0E7A5A', '#0E7A5A80', 'red', ' #0E7A5A']) {
      expect(isPlainHex(bad), bad).toBe(false);
      expect(() => contrast(bad, '#FFFFFF')).toThrow();
    }
  });
});

describe('checkContrast', () => {
  it('passes the fixture and reports every pair in both themes', () => {
    const r = checkContrast(SOURCE);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.pairs).toHaveLength(standardPairs().length * 2);
    expect(r.pairs.every((p) => p.ratio >= 4.5)).toBe(true);
    expect(standardPairs()).toContainEqual(['on-primary', 'primary']);
    expect(standardPairs()).toContainEqual(['table-bill', 'table-bill-soft']);
  });
  it('fails ink on surface and on-primary on primary, naming the theme and ratio', () => {
    const r = checkContrast(withColors({ ink: '#9A9A9A' }, { 'on-primary': '#5CC8C8' }));
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.startsWith('light: ink #9A9A9A on surface #FFFFFF is 2.'))).toBe(true);
    expect(r.errors.some((e) => e.startsWith('dark: on-primary #5CC8C8 on primary #5CC8C8 is 1:1'))).toBe(true);
  });
  it('fails a status colour on a product surface it cannot be read on', () => {
    const r = checkContrast(withColors({}, { surface: '#8090A0' }));
    expect(r.errors.some((e) => /^dark: status-new #7DB0FF on surface #8090A0/.test(e))).toBe(true);
  });
  it('checks extra pairs, a custom minimum, and unknown or unmeasurable tokens', () => {
    expect(checkContrast(SOURCE, { extraPairs: [['muted', 'surface']] }).ok).toBe(true);
    expect(checkContrast(SOURCE, { min: 7 }).ok).toBe(false);
    expect(checkContrast(SOURCE, { extraPairs: [['nope', 'surface']] }).errors).toContain('light: nope is not a colour token');
    expect(checkContrast(withColors({ ink: 'black' })).errors[0]).toMatch(/cannot be measured \(ink=black/);
    expect(checkContrast({ light: SOURCE.light } as never).ok).toBe(false);
  });
});

describe('checkHex', () => {
  it('passes plain #rrggbb', () => {
    expect(checkHex(SOURCE)).toEqual({ ok: true, errors: [] });
  });
  it('fails names, short hex, alpha, functions — in base and identity', () => {
    const r = checkHex({
      ...withColors({ overlay: 'rgb(0 0 0 / 50%)', ink: '#111' }, { line: 'oklch(0.3 0 0)', bg: '#0F111480' }),
      identity: { light: { 'brand-accent': 'gold' }, dark: { 'brand-accent': '#E0B350' } },
    });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual([
      'light.ink: "#111" is not a plain #rrggbb',
      'light.overlay: "rgb(0 0 0 / 50%)" is not a plain #rrggbb or rgba(r, g, b, a)',
      'light.brand-accent: "gold" is not a plain #rrggbb',
      'dark.bg: "#0F111480" is not a plain #rrggbb',
      'dark.line: "oklch(0.3 0 0)" is not a plain #rrggbb',
    ]);
  });
});

describe('checkDrift', () => {
  const opts = { aliases: { danger: 'bad' } };
  const stored = toCss(SOURCE, opts);
  it('passes when the stored file equals the generated CSS (CRLF and trailing spaces ignored)', () => {
    expect(checkDrift(stored, SOURCE, opts)).toEqual({ ok: true, errors: [] });
    expect(checkDrift(stored.replace(/\n/g, '  \r\n'), SOURCE, opts).ok).toBe(true);
  });
  it('fails on a hand edit and names the line', () => {
    const edited = stored.replace('--bg: #F6F7F8;', '--bg: #F6F7F9;');
    const r = checkDrift(edited, SOURCE, opts);
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/at line 4: stored "  --bg: #F6F7F9;", generated "  --bg: #F6F7F8;"/);
  });
  it('fails when the source changed but the file was not regenerated, or the options differ', () => {
    expect(checkDrift(stored, withColors({ ink: '#000000' }), opts).ok).toBe(false);
    expect(checkDrift(stored, SOURCE).ok).toBe(false);
    expect(checkDrift(stored + ".x { }\n", SOURCE, opts).errors[0]).toMatch(/stored "\.x \{ \}"/);
    expect(checkDrift(stored, SOURCE, { aliases: { danger: 'missing' } }).errors[0]).toMatch(/no such token/);
  });
});

describe('overlay may be translucent (the only such token)', () => {
  it('accepts rgba(r, g, b, a) for overlay in checkHex, toCss and toDtcg', () => {
    const src = withColors({ overlay: 'rgba(15, 23, 22, 0.55)' }, { overlay: 'rgba(0, 0, 0, .7)' });
    expect(checkHex(src)).toEqual({ ok: true, errors: [] });
    expect(toCss(src)).toContain('--overlay: rgba(15, 23, 22, 0.55);');
    expect(checkChromium108Css(toCss(src)).ok).toBe(true);
    const light = (toDtcg(src).light as any).color.overlay.$value;
    expect(light.alpha).toBe(0.55);
    expect(light.hex).toBe('#0f1716');
  });
  it('still refuses rgba on any other token, and a malformed overlay', () => {
    expect(checkHex(withColors({ surface: 'rgba(0, 0, 0, 0.5)' }, {})).ok).toBe(false);
    for (const bad of ['rgba(300, 0, 0, 0.5)', 'rgba(0, 0, 0, 1.5)', 'hsla(0, 0%, 0%, 0.5)', 'black']) expect(isOverlayColor(bad), bad).toBe(false);
  });
});

describe('checkChromium108Css', () => {
  it('passes plain CSS and ignores comments', () => {
    expect(checkChromium108Css(':root { --a: #112233; --b: rgba(0, 0, 0, .5); }\n/* no oklch( here, nor color-mix( */\n.x { color: var(--a); }').ok).toBe(true);
  });
  it.each([
    ['.a { color: oklch(0.6 0.1 200); }', 'oklch()'],
    ['.a { color: color-mix(in srgb, red, blue); }', 'color-mix()'],
    ['.a { color: rgb(from var(--a) r g b / 50%); }', 'relative colour syntax'],
    ['.a { color: hsl(from #ff0000 h s l); }', 'relative colour syntax'],
    ['@container style(--dense: 1) { .a { gap: 0; } }', '@container style()'],
    ['.a { color: lab(50% 40 59); }', 'lab()'],
    ['.a { color: light-dark(#000000, #ffffff); }', 'light-dark()'],
    ['.a { color: color(display-p3 1 0 0); }', 'color() with a colour space'],
  ])('refuses %s', (css, what) => {
    const r = checkChromium108Css(`:root {}\n${css}`);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.startsWith('line 2: ') && e.includes(what))).toBe(true);
  });
  it('does not mistake a word "from" or a container size query for the refused syntax', () => {
    expect(checkChromium108Css('.a::after { content: "from here"; }\n@container (min-width: 400px) { .a { gap: 0; } }').ok).toBe(true);
  });
});

describe('checkCustomerPrimary', () => {
  it('accepts a shop colour at or above 4.5:1 and reports the ratio', () => {
    const r = checkCustomerPrimary('#0B6E6E', '#FFFFFF');
    expect(r.ok).toBe(true);
    expect(r.ratio).toBeGreaterThanOrEqual(4.5);
    expect(checkCustomerPrimary('#5CC8C8', '#171A1E').ok).toBe(true);
  });
  it('refuses a colour below 4.5:1, and anything that is not #rrggbb', () => {
    const r = checkCustomerPrimary('#FFD400', '#FFFFFF');
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/^shop colour #FFD400 on #FFFFFF is 1\.\d+:1, needs 4\.5:1/);
    expect(checkCustomerPrimary('#777777', '#FFFFFF').ok).toBe(false);
    expect(checkCustomerPrimary('yellow', '#FFFFFF')).toEqual({ ok: false, ratio: 0, errors: ['shop colour "yellow" is not a plain #rrggbb'] });
    expect(checkCustomerPrimary('#0B6E6E', '#fff').ok).toBe(false);
    expect(checkCustomerPrimary('#0B6E6E', '#FFFFFF', 7).ok).toBe(false);
  });
});
