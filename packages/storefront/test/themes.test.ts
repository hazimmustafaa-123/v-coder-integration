import { describe, expect, it } from 'vitest';
import {
  assertManifest, DISPLAY_FONTS, getTheme, PARTS, THEME_ORDER, THEMES, themeOrDefault, validateManifest, type ThemeManifest,
} from '@v-coder/storefront';

const clone = (t: ThemeManifest) => JSON.parse(JSON.stringify(t)) as Record<string, any>;

describe('the 8 themes of the plan', () => {
  it('are the agreed ones, 4 per product, in order', () => {
    expect(THEME_ORDER['v-sufra']).toEqual(['menu', 'counter', 'cafe', 'soiree']);
    expect(THEME_ORDER['v-mart']).toEqual(['market', 'hayy', 'show', 'atelier']);
    expect(THEMES.map((t) => t.id).sort()).toEqual([...THEME_ORDER['v-sufra'], ...THEME_ORDER['v-mart']].sort());
    expect(THEMES.map((t) => t.name.ar)).toEqual(['المنيو', 'الكاونتر', 'الكافيه', 'السهرة', 'السوق', 'الحي', 'المعرض', 'الأتيليه']);
  });
  it('every manifest validates', () => {
    for (const t of THEMES) expect(validateManifest(t), t.id).toEqual({ ok: true, errors: [] });
  });
  it('exactly one default per product: المنيو and السوق', () => {
    expect(THEMES.filter((t) => t.isDefault).map((t) => `${t.product}:${t.id}`)).toEqual(['v-sufra:menu', 'v-mart:market']);
  });
  it('السهرة starts dark, the rest light', () => {
    expect(THEMES.filter((t) => t.defaultMode === 'dark').map((t) => t.id)).toEqual(['soiree']);
  });
  it('each theme uses its own display font', () => {
    expect(new Set(THEMES.map((t) => t.displayFont)).size).toBe(8);
    for (const t of THEMES) expect(DISPLAY_FONTS[t.displayFont].themes).toContain(t.id);
  });
  it('themeOrDefault falls back to the product default (unknown or other product)', () => {
    expect(themeOrDefault('v-mart', null).id).toBe('market');
    expect(themeOrDefault('v-mart', 'menu').id).toBe('market');
    expect(themeOrDefault('v-sufra', 'soiree').id).toBe('soiree');
    expect(getTheme('nope')).toBeUndefined();
  });
});

describe('validateManifest refuses', () => {
  const base = () => clone(THEMES[4]!); // السوق
  it('a theme that tries to override a shared flow, at any depth', () => {
    const a = base(); a.checkout = { layout: 'one-page' };
    const b = base(); b.parts.cart = 'drawer';
    const c = base(); c.customHome = { module: './home.js', item: 'x' } as any;
    for (const m of [a, b, c]) {
      const r = validateManifest(m);
      expect(r.ok).toBe(false);
      expect(r.errors.join('\n')).toMatch(/may not override a shared flow/);
    }
  });
  it('parts from the other product', () => {
    const m = base(); m.parts.card = 'menu-line';
    expect(validateManifest(m).errors).toContain(`parts.card must be one of ${PARTS['v-mart'].card.join(', ')} for v-mart`);
  });
  it('a palette with unreadable muted text', () => {
    const m = base(); m.tokens.light.muted = '#9AA19C';
    expect(validateManifest(m).errors.some((e) => /muted on bg is .*needs 4.5:1/.test(e))).toBe(true);
  });
  it('a custom home outside the theme folder', () => {
    for (const mod of ['../evil.js', 'https://x.test/a.js', '/abs.js', './a/../../b.js']) {
      const m = base(); m.customHome = { module: mod };
      expect(validateManifest(m).ok, mod).toBe(false);
    }
    const ok = base(); ok.customHome = { module: './home.js', export: 'Home' };
    expect(validateManifest(ok).ok).toBe(true);
  });
  it('bad shapes', () => {
    const m = base();
    m.id = 'X'; m.radius = 'huge'; m.density = 'tight'; m.displayFont = 'comic-sans'; m.parts.home = []; m.brand.swatches = ['blue'];
    m.accent.options = [{ id: 'a', label: { ar: 'أ', en: '' }, hex: 'zz' }]; m.extra = 1;
    const errs = validateManifest(m).errors.join('\n');
    for (const p of ['id must', 'radius must', 'density must', 'displayFont must', 'parts.home must', 'brand.swatches', 'label needs ar and en', 'hex must', 'unknown key: extra'])
      expect(errs).toContain(p);
    expect(() => assertManifest(m)).toThrow(/invalid theme manifest "X"/);
  });
  it('non-objects', () => {
    expect(validateManifest(null).ok).toBe(false);
    expect(validateManifest([]).ok).toBe(false);
  });
});
