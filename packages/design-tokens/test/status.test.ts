import { describe, expect, it } from 'vitest';
import { contrast, isPlainHex, STATUS_COLOR_NAMES, STATUS_NAMES, STATUS_SWATCHES, STATUS_TOKENS } from '@v-coder/design-tokens';
import { DARK, LIGHT } from './fixture.js';

describe('operational status family (VCS-12 R3)', () => {
  it('has the 13 shared statuses, each with x, x-soft and on-x', () => {
    expect(STATUS_NAMES).toHaveLength(13);
    expect(STATUS_COLOR_NAMES).toHaveLength(39);
    for (const theme of ['light', 'dark'] as const) expect(Object.keys(STATUS_TOKENS[theme]).sort()).toEqual([...STATUS_COLOR_NAMES].sort());
  });
  it('uses plain #rrggbb only', () => {
    for (const theme of ['light', 'dark'] as const) for (const v of Object.values(STATUS_TOKENS[theme])) expect(isPlainHex(v)).toBe(true);
  });
  it('passes AA 4.5:1 for on-x on x and x on x-soft, in light and dark', () => {
    let minLight = 99;
    let minDark = 99;
    for (const s of STATUS_NAMES) {
      for (const theme of ['light', 'dark'] as const) {
        const w = STATUS_SWATCHES[s][theme];
        const a = contrast(w.on, w.base);
        const b = contrast(w.base, w.soft);
        expect(a, `${theme} on-${s}`).toBeGreaterThanOrEqual(4.5);
        expect(b, `${theme} ${s} on soft`).toBeGreaterThanOrEqual(4.5);
        if (theme === 'light') minLight = Math.min(minLight, a, b);
        else minDark = Math.min(minDark, a, b);
      }
    }
    expect(minLight).toBeGreaterThan(5.1);
    expect(minDark).toBeGreaterThan(6.5);
  });
  it('reads as text on plain white (light) and on #121212 (dark)', () => {
    for (const s of STATUS_NAMES) {
      expect(contrast(STATUS_SWATCHES[s].light.base, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
      expect(contrast(STATUS_SWATCHES[s].dark.base, '#121212')).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('is frozen', () => {
    expect(Object.isFrozen(STATUS_TOKENS.light)).toBe(true);
    expect(() => {
      (STATUS_TOKENS.light as Record<string, string>)['status-new'] = '#000000';
    }).toThrow();
  });
  it('one meaning, one hue: ready = free = online, late = offline, new = seated = syncing', () => {
    expect(STATUS_SWATCHES['status-ready']).toBe(STATUS_SWATCHES['table-free']);
    expect(STATUS_SWATCHES['status-ready']).toBe(STATUS_SWATCHES['device-online']);
    expect(STATUS_SWATCHES['status-late']).toBe(STATUS_SWATCHES['device-offline']);
    expect(STATUS_SWATCHES['status-new']).toBe(STATUS_SWATCHES['device-syncing']);
  });
  it('the fixture brand colour is not used by any status (status never takes the brand)', () => {
    const all = [...Object.values(STATUS_TOKENS.light), ...Object.values(STATUS_TOKENS.dark)];
    expect(all).not.toContain(LIGHT.primary);
    expect(all).not.toContain(DARK.primary);
  });
});
