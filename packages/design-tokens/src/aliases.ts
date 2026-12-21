// Old names → standard names. A product keeps its old CSS variable names working (`--danger: var(--bad)`) while its screens move to the
// standard names; an alias is removed only when no screen uses it (VC-STD-13, VCS-12 R2). Renaming never changes a colour:
// `checkAliasValues` proves it against the product's old values.

import { normaliseValue } from './internal.js';
import type { CheckResult } from './result.js';
import { resolveTokens, type TokenSource } from './tokens.js';

/** Old name (with or without the leading `--`) → the standard (or identity) name it now means, e.g. `{ danger: 'bad', 'bad-600': 'bad' }`. */
export type AliasMap = Readonly<Record<string, string>>;

const OLD_NAME = /^[A-Za-z_][A-Za-z0-9_-]*$/;

/** The map as `[old, target]` pairs with the leading `--` removed from both sides. */
export function aliasEntries(map: AliasMap): Array<[string, string]> {
  return Object.entries(map).map(([o, t]) => [o.replace(/^--/, ''), String(t).replace(/^--/, '')]);
}

/** Follows an old name to the name it now means; any other name comes back unchanged. */
export function resolveAlias(map: AliasMap, name: string): string {
  const n = name.replace(/^--/, '');
  for (const [o, t] of aliasEntries(map)) if (o === n) return t;
  return n;
}

/** Every token name the source generates (colours in both themes, scales, identity). */
export function tokenNames(src: TokenSource): Set<string> {
  const r = resolveTokens(src);
  return new Set([...Object.keys(r.colors.light), ...Object.keys(r.scales)]);
}

/**
 * Checks an alias map against a source: each old name is a valid CSS name and is not itself a generated token (it would hide the
 * standard one), each target exists, no target is another alias (no chains), no old name is listed twice.
 */
export function checkAliases(map: AliasMap, src: TokenSource): CheckResult {
  const names = tokenNames(src);
  const errors: string[] = [];
  const seen = new Set<string>();
  const entries = aliasEntries(map);
  const olds = new Set(entries.map(([o]) => o));
  for (const [o, t] of entries) {
    if (!OLD_NAME.test(o)) errors.push(`alias ${o}: not a valid CSS custom property name`);
    if (seen.has(o)) errors.push(`alias ${o}: listed twice`);
    seen.add(o);
    if (names.has(o)) errors.push(`alias ${o}: is a generated token name; an alias may not hide it`);
    if (olds.has(t)) errors.push(`alias ${o} → ${t}: points at another alias (point at the standard name directly)`);
    else if (!names.has(t)) errors.push(`alias ${o} → ${t}: no such token`);
  }
  return { ok: errors.length === 0, errors };
}

/** The product's values before the move, per theme, keyed by OLD name (with or without `--`). */
export interface OldValues {
  light?: Readonly<Record<string, string>>;
  dark?: Readonly<Record<string, string>>;
}

/**
 * Proves «no colour changes because of the renaming»: for every old name that had a value, the standard token it now points at has
 * exactly that value in the same theme (case-insensitive). Old names missing from the map are reported too, so nothing is dropped.
 */
export function checkAliasValues(old: OldValues, map: AliasMap, src: TokenSource): CheckResult {
  const r = resolveTokens(src);
  const errors: string[] = [];
  const entries = new Map(aliasEntries(map));
  for (const theme of ['light', 'dark'] as const) {
    const values: Record<string, string> = { ...r.scales, ...(theme === 'dark' ? r.darkShadows : {}), ...r.colors[theme] };
    for (const [rawName, oldValue] of Object.entries(old[theme] ?? {})) {
      const name = rawName.replace(/^--/, '');
      const target = entries.get(name) ?? name;
      const now = values[target];
      if (now === undefined) errors.push(`${theme}: --${name} has no alias and no token of the same name`);
      else if (normaliseValue(now) !== normaliseValue(oldValue)) errors.push(`${theme}: --${name} was ${oldValue}, --${target} is ${now} (a renaming must not change a value)`);
    }
  }
  return { ok: errors.length === 0, errors };
}
