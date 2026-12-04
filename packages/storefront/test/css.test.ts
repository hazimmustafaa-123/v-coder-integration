// Static checks of the component CSS and the generated tokens: the VC-STD-43 rules that can be read from the stylesheet itself.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { brandStyle, MARKET, rootClass, THEMES, tokensCss, tokensJson } from '@v-coder/storefront';

const css = readFileSync(new URL('../css/components.css', import.meta.url), 'utf8');
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}@]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1]!.trim(), body: m[2]! }));

describe('components.css', () => {
  it('every selector is scoped under .sf (or is the toast region, the scroll lock, or a direction-scoped .sf)', () => {
    const allowed = /^(\.sf\b|\.sf-toast|\.sf-toaster|html\.sf-scroll-lock|\[dir="(ltr|rtl)"\] \.sf|to$|from$)/;
    const bad = rules.flatMap((r) => r.sel.split(',').map((s) => s.trim())).filter((s) => !allowed.test(s));
    expect(bad).toEqual([]);
  });
  it('no text below 14px except tab-bar labels (12px via --sf-fs-tab)', () => {
    const bad: string[] = [];
    for (const r of rules) {
      for (const m of r.body.matchAll(/font-size:\s*([^;]+)/g)) {
        const v = m[1]!.trim();
        const px = /^(\d+(?:\.\d+)?)px$/.exec(v);
        if (px && Number(px[1]) < 14) bad.push(`${r.sel}: ${v}`);
        if (/--sf-fs-tab/.test(v) && !/sf-tabbar/.test(r.sel)) bad.push(`${r.sel}: tab size outside the tab bar`);
        if (/em$|rem$|%$/.test(v)) bad.push(`${r.sel}: relative size ${v} (use tokens)`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('interactive parts are at least 44px (the touch token) in both directions', () => {
    const need: Record<string, RegExp[]> = {
      '.sf .sf-btn': [/min-height:\s*48px/, /min-width:\s*var\(--sf-touch\)/],
      '.sf .sf-icon-btn': [/width:\s*var\(--sf-touch\)/, /height:\s*var\(--sf-touch\)/],
      '.sf .sf-add': [/width:\s*var\(--sf-touch\)/, /height:\s*var\(--sf-touch\)/],
      '.sf .sf-stepper button': [/width:\s*var\(--sf-touch\)/, /height:\s*var\(--sf-touch\)/],
      '.sf .sf-chip': [/min-height:\s*var\(--sf-touch\)/],
      '.sf .sf-input': [/min-height:\s*48px/],
      '.sf .sf-radio': [/min-height:\s*56px/],
      '.sf .sf-cartbar': [/min-height:\s*56px/],
      '.sf .sf-tabbar__item': [/min-height:\s*52px/, /min-width:\s*var\(--sf-touch\)/],
      '.sf-toast__action': [/min-height:\s*var\(--sf-touch, 44px\)/, /min-width:\s*var\(--sf-touch, 44px\)/],
    };
    for (const [sel, res] of Object.entries(need)) {
      const r = rules.find((x) => x.sel === sel);
      expect(r, sel).toBeDefined();
      for (const re of res) expect(r!.body, `${sel} ${re}`).toMatch(re);
    }
  });
  it('uses logical properties (RTL first): no physical left/right margins, paddings or text-align', () => {
    const bad = rules.filter((r) => /(margin|padding)-(left|right)\s*:|text-align:\s*(left|right)|(^|[;\s])(left|right)\s*:/.test(r.body))
      .filter((r) => !(r.sel === '.sf .sf-sheet' && /left:\s*50%/.test(r.body))); // centred dialog on wide screens, documented
    expect(bad.map((r) => r.sel)).toEqual([]);
  });
  it('has a focus-visible ring and respects reduced motion', () => {
    expect(css).toMatch(/\.sf :focus-visible \{ outline: 3px solid var\(--sf-primary-ink\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
  it('only reads colours from tokens (no hex colours in component rules)', () => {
    const bad = rules.filter((r) => /#[0-9a-f]{3,8}\b/i.test(r.body) && !/var\(--sf-[a-z-]+, #[0-9A-F]{6}\)/.test(r.body));
    expect(bad.map((r) => r.sel)).toEqual([]);
  });
  it('every stable class named in the standard exists', () => {
    for (const c of ['sf-btn', 'sf-stepper', 'sf-chip', 'sf-sheet', 'sf-sheet-backdrop', 'sf-cartbar', 'sf-dock', 'sf-tabbar', 'sf-toast', 'sf-price', 'sf-badge', 'sf-skeleton', 'sf-field', 'sf-input', 'sf-radio', 'sf-summary', 'sf-timeline', 'sf-box', 'sf-add', 'sf-icon-btn'])
      expect(css, c).toMatch(new RegExp(`\\.${c}\\b`));
  });
});

describe('tokens.css / tokens.json', () => {
  const t = tokensCss();
  it('has one rule per theme and the three mode switches', () => {
    for (const th of THEMES) expect(t).toContain(`.sf-theme-${th.id}{`);
    expect(t).toContain('.sf,.sf.sf-light{--sf-bg:var(--sf-l-bg);');
    expect(t).toContain('.sf.sf-dark{--sf-bg:var(--sf-d-bg);');
    expect(t).toMatch(/@media \(prefers-color-scheme: dark\)\{\.sf\.sf-auto\{--sf-bg:var\(--sf-d-bg\);/);
  });
  it('brandStyle overrides only brand/accent tokens for both modes', () => {
    const s = brandStyle(MARKET, { brand: '#1F6FB2' });
    expect(s).toContain('--sf-l-primary:#1F6FB2;');
    expect(s).toContain('--sf-d-primary:');
    expect(s).not.toContain('--sf-l-bg');
    expect(brandStyle(MARKET, {})).toBe('');
  });
  it('rootClass', () => {
    expect(rootClass(MARKET, 'dark')).toBe('sf sf-theme-market sf-dark');
  });
  it('json lists all themes with both modes', () => {
    const j = tokensJson();
    expect(Object.keys(j.themes)).toHaveLength(8);
    expect(j.themes.soiree!.defaultMode).toBe('dark');
    expect(j.themes.market!.light.primary).toBe('#D35F21');
  });
});
