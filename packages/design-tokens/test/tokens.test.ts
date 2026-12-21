import { describe, expect, it } from 'vitest';
import {
  BASE_COLOR_NAMES,
  DEFAULT_DARK_SHADOWS,
  DEFAULT_SCALES,
  FONT_SIZE_NAMES,
  isScaleName,
  isStandardColorName,
  resolveTokens,
  sourceProblems,
  SPACE_NAMES,
  type TokenSource,
} from '@v-coder/design-tokens';
import { DARK, LIGHT, SOURCE } from './fixture.js';

describe('names (VC-STD-13)', () => {
  it('lists the 20 base colours and the scales', () => {
    expect(BASE_COLOR_NAMES).toHaveLength(20);
    expect(SPACE_NAMES).toHaveLength(12);
    expect(FONT_SIZE_NAMES).toEqual(['fs-xs', 'fs-sm', 'fs-md', 'fs-lg', 'fs-xl', 'fs-2xl', 'fs-3xl']);
  });
  it('recognises scale names and colour names', () => {
    for (const n of ['space-1', 'space-12', 'fs-3xl', 'radius-card', 'shadow-pop', 'z-toast', 'duration-fast', 'z-top-bar']) expect(isScaleName(n), n).toBe(true);
    for (const n of ['space-13', 'fs-4xl', 'radius', 'z-', 'duration-', 'z-Top']) expect(isScaleName(n), n).toBe(false);
    expect(isStandardColorName('bad-soft')).toBe(true);
    expect(isStandardColorName('on-table-bill')).toBe(true);
    expect(isStandardColorName('danger')).toBe(false);
  });
  it('default scales cover every fixed scale name and give no colour', () => {
    for (const n of [...SPACE_NAMES, ...FONT_SIZE_NAMES, 'radius-control', 'radius-card', 'shadow-card', 'shadow-pop']) expect(DEFAULT_SCALES[n], n).toBeDefined();
    for (const k of Object.keys(DEFAULT_SCALES)) expect(isScaleName(k), k).toBe(true);
    for (const v of Object.values(DEFAULT_SCALES)) expect(v).not.toMatch(/#[0-9a-f]{6}\b/i);
  });
});

describe('resolveTokens', () => {
  it('keeps the product colours exactly, adds the status family and identity, fills the scales', () => {
    const r = resolveTokens({ ...SOURCE, scales: { 'space-1': '2px', 'z-top-bar': '25' }, darkShadows: { 'shadow-pop': '0 4px 8px #000000' } });
    for (const n of BASE_COLOR_NAMES) {
      expect(r.colors.light[n]).toBe(LIGHT[n]);
      expect(r.colors.dark[n]).toBe(DARK[n]);
    }
    expect(r.colors.light['status-late']).toBe('#B3261E');
    expect(r.colors.dark['on-device-online']).toBe('#06180F');
    expect(r.colors.light['brand-accent']).toBe('#C08A1E');
    expect(r.identityNames).toEqual(['brand-accent']);
    expect(r.scales['space-1']).toBe('2px');
    expect(r.scales['space-2']).toBe('8px');
    expect(r.scales['z-top-bar']).toBe('25');
    expect(r.darkShadows['shadow-pop']).toBe('0 4px 8px #000000');
    expect(r.darkShadows['shadow-card']).toBe(DEFAULT_DARK_SHADOWS['shadow-card']);
  });
  it('refuses a source with a missing base name, a stray name, a bad scale or a clashing identity name', () => {
    const { muted: _m, ...noMuted } = LIGHT;
    const bad = {
      light: { ...noMuted, danger: '#FF0000' },
      dark: DARK,
      scales: { 'space-99': '1px' },
      darkShadows: { 'shadow-huge': 'none' },
      identity: { light: { bad: '#000000', 'only-light': '#000000', Bad_Name: '#000000' }, dark: { bad: '#000000', Bad_Name: '#000000' } },
    } as unknown as TokenSource;
    const p = sourceProblems(bad);
    expect(p).toContain('light.muted: missing');
    expect(p.some((e) => e.startsWith('light.danger'))).toBe(true);
    expect(p.some((e) => e.startsWith('scales.space-99'))).toBe(true);
    expect(p.some((e) => e.startsWith('darkShadows.shadow-huge'))).toBe(true);
    expect(p.some((e) => e.startsWith('identity.bad: is a standard name'))).toBe(true);
    expect(p).toContain('identity.dark.only-light: missing (the same names in light and dark)');
    expect(p.some((e) => e.startsWith('identity.Bad_Name'))).toBe(true);
    expect(() => resolveTokens(bad)).toThrow(/design tokens/);
    expect(sourceProblems(SOURCE)).toEqual([]);
  });
});
