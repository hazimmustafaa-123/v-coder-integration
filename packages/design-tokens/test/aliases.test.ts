import { describe, expect, it } from 'vitest';
import { aliasEntries, checkAliases, checkAliasValues, resolveAlias, tokenNames } from '@v-coder/design-tokens';
import { LIGHT, SOURCE } from './fixture.js';

const MAP = { '--danger': 'bad', 'bad-600': 'bad', clay: '--bad', 'brand-gold': 'brand-accent', gap: 'space-2' };

describe('aliases', () => {
  it('normalises and resolves old names', () => {
    expect(aliasEntries(MAP)).toContainEqual(['danger', 'bad']);
    expect(aliasEntries(MAP)).toContainEqual(['clay', 'bad']);
    expect(resolveAlias(MAP, '--danger')).toBe('bad');
    expect(resolveAlias(MAP, 'ink')).toBe('ink');
  });
  it('knows every generated name', () => {
    const n = tokenNames(SOURCE);
    for (const k of ['bg', 'status-new-soft', 'on-table-bill', 'space-12', 'brand-accent', 'duration-fast']) expect(n.has(k), k).toBe(true);
  });
  it('accepts a good map', () => {
    expect(checkAliases(MAP, SOURCE)).toEqual({ ok: true, errors: [] });
  });
  it('refuses a missing target, a chain, a hidden token and a bad name', () => {
    const r = checkAliases({ danger: 'red', bad: 'ink', old: 'danger', danger2: 'bad', 'not valid': 'ink' }, SOURCE);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain('alias danger → red: no such token');
    expect(r.errors).toContain('alias bad: is a generated token name; an alias may not hide it');
    expect(r.errors.some((e) => e.startsWith('alias old → danger: points at another alias'))).toBe(true);
    expect(r.errors.some((e) => e.startsWith('alias not valid: not a valid CSS'))).toBe(true);
    expect(r.errors.some((e) => e.startsWith('alias danger2 → bad: points at another alias'))).toBe(true);
    expect(checkAliases({ Danger: 'bad', danger: 'bad' }, SOURCE).ok).toBe(true); // CSS names are case-sensitive
  });
  it('refuses the same old name twice (with and without --)', () => {
    expect(checkAliases({ danger: 'bad', '--danger': 'bad' }, SOURCE).errors).toContain('alias danger: listed twice');
  });
  it('proves no colour changed through the renaming', () => {
    const old = { light: { '--danger': LIGHT.bad, clay: LIGHT.bad.toLowerCase(), gap: '8px', ink: LIGHT.ink }, dark: { danger: '#FF8A80' } };
    expect(checkAliasValues(old, MAP, SOURCE)).toEqual({ ok: true, errors: [] });
  });
  it('fails when a renaming would change a colour, or an old name is dropped', () => {
    const r = checkAliasValues({ light: { danger: '#C62828', forgotten: '#123456' } }, MAP, SOURCE);
    expect(r.ok).toBe(false);
    expect(r.errors).toContain('light: --danger was #C62828, --bad is #B3261E (a renaming must not change a value)');
    expect(r.errors).toContain('light: --forgotten has no alias and no token of the same name');
  });
});
