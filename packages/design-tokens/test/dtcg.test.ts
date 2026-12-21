import { describe, expect, it } from 'vitest';
import { dtcgColor, dtcgDimension, dtcgDuration, dtcgShadow, toDtcg, type DtcgGroup } from '@v-coder/design-tokens';
import { SOURCE } from './fixture.js';

const g = (x: unknown) => x as DtcgGroup;

describe('DTCG 2025.10 export', () => {
  it('converts values to the 2025.10 object forms', () => {
    expect(dtcgColor('#FF8000')).toEqual({ colorSpace: 'srgb', components: [1, 0.502, 0], hex: '#ff8000' });
    expect(dtcgDimension('12px')).toEqual({ value: 12, unit: 'px' });
    expect(dtcgDimension('1.5rem')).toEqual({ value: 1.5, unit: 'rem' });
    expect(dtcgDimension('0')).toEqual({ value: 0, unit: 'px' });
    expect(dtcgDuration('200ms')).toEqual({ value: 200, unit: 'ms' });
    expect(dtcgDuration('0.2s')).toEqual({ value: 0.2, unit: 's' });
  });
  it('parses shadows: one layer, several layers, inset, #rrggbbaa', () => {
    expect(dtcgShadow('0 8px 24px rgba(0, 0, 0, 0.16)')).toEqual({
      color: { colorSpace: 'srgb', components: [0, 0, 0], hex: '#000000', alpha: 0.16 },
      offsetX: { value: 0, unit: 'px' },
      offsetY: { value: 8, unit: 'px' },
      blur: { value: 24, unit: 'px' },
      spread: { value: 0, unit: 'px' },
    });
    const two = dtcgShadow('0 1px 2px rgba(0,0,0,.08), inset 0 1px 3px 1px #00000080');
    expect(Array.isArray(two) && two.length === 2).toBe(true);
    const second = (two as ReturnType<typeof dtcgShadow> & unknown[])[1] as { inset: boolean; color: { alpha: number }; spread: { value: number } };
    expect(second.inset).toBe(true);
    expect(second.color.alpha).toBe(0.502);
    expect(second.spread.value).toBe(1);
  });
  it('refuses what it cannot express', () => {
    expect(() => dtcgColor('red')).toThrow();
    expect(() => dtcgDimension('1em')).toThrow();
    expect(() => dtcgDuration('fast')).toThrow();
    expect(() => dtcgShadow('none')).toThrow();
    expect(() => dtcgShadow('0 1px hsl(0 0% 0%)')).toThrow();
    expect(() => toDtcg({ ...SOURCE, scales: { 'z-toast': 'top' } })).toThrow(/integer/);
  });
  it('lays out light, dark and the scales', () => {
    const d = toDtcg(SOURCE);
    expect(JSON.parse(JSON.stringify(d))).toEqual(d);
    expect(g(g(g(d.light).color).bg)).toEqual({ $type: 'color', $value: dtcgColor('#F6F7F8') });
    expect(g(g(g(d.dark).color)['status-late-soft']).$value).toEqual(dtcgColor('#45171A'));
    expect(g(g(g(d.dark).color)['brand-accent']).$type).toBe('color');
    expect(g(g(g(d.dark).shadow).pop).$type).toBe('shadow');
    expect(g(g(d.space)['1'])).toEqual({ $type: 'dimension', $value: { value: 4, unit: 'px' } });
    expect(g(g(d.fs)['3xl']).$value).toEqual({ value: 30, unit: 'px' });
    expect(g(g(d.radius).card).$type).toBe('dimension');
    expect(g(g(d.z).toast)).toEqual({ $type: 'number', $value: 50 });
    expect(g(g(d.duration).base)).toEqual({ $type: 'duration', $value: { value: 200, unit: 'ms' } });
    // DTCG: no token or group name may start with "$" or contain "{", "}" or "."
    const walk = (o: DtcgGroup) => {
      for (const [k, v] of Object.entries(o)) {
        if (k.startsWith('$')) continue;
        expect(k).not.toMatch(/[{}.]/);
        if (v && typeof v === 'object' && !('$type' in v)) walk(v as DtcgGroup);
      }
    };
    walk(d);
  });
});
