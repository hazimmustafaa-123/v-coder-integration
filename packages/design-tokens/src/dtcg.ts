// Design Tokens Community Group format (2025.10) export, so design tools and other build steps read the same tokens.
// Layout: `light.color.*` and `dark.color.*` (base, status, identity), `light.shadow.*` / `dark.shadow.*`, and the theme-free scales
// `space.*`, `fs.*`, `radius.*`, `z.*`, `duration.*`. Colours use the 2025.10 object form (`colorSpace`, `components`, `hex`).

import { parseHex } from './color.js';
import { resolveTokens, type TokenSource } from './tokens.js';

export interface DtcgColor {
  colorSpace: 'srgb';
  components: [number, number, number];
  alpha?: number;
  hex?: string;
}
export interface DtcgDimension {
  value: number;
  unit: 'px' | 'rem';
}
export interface DtcgDuration {
  value: number;
  unit: 'ms' | 's';
}
export interface DtcgShadow {
  color: DtcgColor;
  offsetX: DtcgDimension;
  offsetY: DtcgDimension;
  blur: DtcgDimension;
  spread: DtcgDimension;
  inset?: boolean;
}
export interface DtcgToken {
  $type: 'color' | 'dimension' | 'duration' | 'number' | 'shadow';
  $value: DtcgColor | DtcgDimension | DtcgDuration | number | DtcgShadow | DtcgShadow[];
  $description?: string;
}
export interface DtcgGroup {
  $description?: string;
  [name: string]: DtcgToken | DtcgGroup | string | undefined;
}

const round = (n: number) => Math.round(n * 10000) / 10000;

/** `#rrggbb` → DTCG colour (the hex is kept as the 2025.10 fallback). */
export function dtcgColor(hex: string): DtcgColor {
  const [r, g, b] = parseHex(hex);
  return { colorSpace: 'srgb', components: [round(r / 255), round(g / 255), round(b / 255)], hex: hex.toLowerCase() };
}

/** `12px`, `1.5rem`, `0` → DTCG dimension. Throws on any other unit (DTCG 2025.10 allows px and rem only). */
export function dtcgDimension(v: string): DtcgDimension {
  const t = v.trim();
  if (t === '0') return { value: 0, unit: 'px' };
  const m = /^(-?\d*\.?\d+)(px|rem)$/.exec(t);
  if (!m) throw new Error(`not a px/rem dimension: ${v}`);
  return { value: Number(m[1]), unit: m[2] as 'px' | 'rem' };
}

/** `200ms`, `0.2s` → DTCG duration. */
export function dtcgDuration(v: string): DtcgDuration {
  const m = /^(\d*\.?\d+)(ms|s)$/.exec(v.trim());
  if (!m) throw new Error(`not a duration: ${v}`);
  return { value: Number(m[1]), unit: m[2] as 'ms' | 's' };
}

function shadowColor(v: string): DtcgColor {
  const t = v.trim();
  const hex = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(t);
  if (hex) {
    const c = dtcgColor(`#${hex[1]}`);
    if (hex[2]) c.alpha = round(parseInt(hex[2], 16) / 255);
    return c;
  }
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?\)$/.exec(t);
  if (rgb) {
    const ch = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
    if (ch.some((x) => x > 255)) throw new Error(`not a shadow colour: ${v}`);
    const c: DtcgColor = { colorSpace: 'srgb', components: [round(ch[0]! / 255), round(ch[1]! / 255), round(ch[2]! / 255)] };
    c.hex = '#' + ch.map((x) => x.toString(16).padStart(2, '0')).join('');
    if (rgb[4] !== undefined) c.alpha = round(Number(rgb[4]));
    return c;
  }
  throw new Error(`not a shadow colour (use #rrggbb, #rrggbbaa or rgb/rgba): ${v}`);
}

/** Splits on commas that are not inside parentheses. */
function splitTop(v: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of v) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

/** A CSS box-shadow (`[inset] x y [blur [spread]] colour`, comma-separated layers) → DTCG shadow (an array for several layers). */
export function dtcgShadow(v: string): DtcgShadow | DtcgShadow[] {
  const layers = splitTop(v).map((layer) => {
    const parts = layer.match(/[a-z]+\([^)]*\)|\S+/gi) ?? [];
    let inset = false;
    const lengths: string[] = [];
    let color: string | undefined;
    for (const part of parts) {
      if (part === 'inset') inset = true;
      else if (/^(-?\d*\.?\d+(px|rem)|0)$/.test(part)) lengths.push(part);
      else if (color === undefined) color = part;
      else throw new Error(`not a shadow: ${v}`);
    }
    if (lengths.length < 2 || lengths.length > 4 || color === undefined) throw new Error(`not a shadow: ${v}`);
    const s: DtcgShadow = {
      color: shadowColor(color),
      offsetX: dtcgDimension(lengths[0]!),
      offsetY: dtcgDimension(lengths[1]!),
      blur: dtcgDimension(lengths[2] ?? '0'),
      spread: dtcgDimension(lengths[3] ?? '0'),
    };
    if (inset) s.inset = true;
    return s;
  });
  return layers.length === 1 ? layers[0]! : layers;
}

function scaleToken(name: string, value: string): DtcgToken {
  if (name.startsWith('z-')) {
    const n = Number(value);
    if (!Number.isInteger(n)) throw new Error(`${name}: a layer must be an integer, got ${value}`);
    return { $type: 'number', $value: n };
  }
  if (name.startsWith('duration-')) return { $type: 'duration', $value: dtcgDuration(value) };
  if (name.startsWith('shadow-')) return { $type: 'shadow', $value: dtcgShadow(value) };
  return { $type: 'dimension', $value: dtcgDimension(value) };
}

const GROUPS: Array<[prefix: string, group: string]> = [
  ['space-', 'space'],
  ['fs-', 'fs'],
  ['radius-', 'radius'],
  ['z-', 'z'],
  ['duration-', 'duration'],
];

/**
 * The tokens as a DTCG 2025.10 JSON object (write it with `JSON.stringify(x, null, 2)`). Token names inside a group keep the CSS name
 * without the group prefix: `space.1`, `fs.xs`, `radius.card`, `light.color.status-new-soft`, `dark.shadow.pop`.
 */
export function toDtcg(src: TokenSource): DtcgGroup {
  const r = resolveTokens(src);
  const out: DtcgGroup = { $description: 'V CODER design tokens (VC-STD-13), generated by @v-coder/design-tokens.' };
  for (const theme of ['light', 'dark'] as const) {
    const color: DtcgGroup = {};
    for (const [k, v] of Object.entries(r.colors[theme])) color[k] = { $type: 'color', $value: k === 'overlay' ? shadowColor(v) : dtcgColor(v) };
    const shadow: DtcgGroup = {};
    const shadows = theme === 'dark' ? r.darkShadows : { 'shadow-card': r.scales['shadow-card']!, 'shadow-pop': r.scales['shadow-pop']! };
    for (const [k, v] of Object.entries(shadows)) shadow[k.slice('shadow-'.length)] = scaleToken(k, v);
    out[theme] = { color, shadow };
  }
  for (const [prefix, group] of GROUPS) {
    const g: DtcgGroup = {};
    for (const [k, v] of Object.entries(r.scales)) if (k.startsWith(prefix)) g[k.slice(prefix.length)] = scaleToken(k, v);
    out[group] = g;
  }
  return out;
}
