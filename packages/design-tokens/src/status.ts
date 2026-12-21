// The operational status family (VCS-12 R3, design-system.md «Operational status family»): the SAME values in every product, never the
// brand colour, always shown with a text label and an icon too (colour alone never carries the meaning).
//
// For each status `x`: `x` is the fill (and the text colour on `x-soft`), `x-soft` the quiet background, `on-x` the text on the `x` fill.
// Guaranteed (test/status.test.ts): on-x on x >= 4.5:1 and x on x-soft >= 4.5:1, in light and in dark; light fills also >= 4.5:1 on
// white, dark fills >= 4.5:1 on #121212. Plain #rrggbb only (Chromium 108).
//
// One hue per meaning, so the same meaning looks the same across the three families:
//   blue   = new / seated / syncing (attention, something is happening)
//   amber  = preparing / bill (in progress, waiting on someone)
//   green  = ready / free / online (good to go)
//   red    = late / offline (act now)
//   slate  = done (finished, quiet)       plum = cancelled       violet = reserved

import type { StatusColorName, StatusName } from './names.js';
import { STATUS_NAMES } from './names.js';

/** One status in one theme. */
export interface StatusSwatch {
  /** The fill; also the text colour on `soft`. */
  base: string;
  /** The quiet background (badges, rows, cards). */
  soft: string;
  /** Text and icons on `base`. */
  on: string;
}

const BLUE = { light: { base: '#1D5FBF', soft: '#E4EDFB', on: '#FFFFFF' }, dark: { base: '#7DB0FF', soft: '#15294A', on: '#0B1220' } };
const AMBER = { light: { base: '#8F5300', soft: '#FCEFD8', on: '#FFFFFF' }, dark: { base: '#F2B54A', soft: '#36270C', on: '#1A1204' } };
const GREEN = { light: { base: '#17703D', soft: '#E0F2E7', on: '#FFFFFF' }, dark: { base: '#5ED394', soft: '#0F3322', on: '#06180F' } };
const RED = { light: { base: '#B3261E', soft: '#FBE5E3', on: '#FFFFFF' }, dark: { base: '#FF8A80', soft: '#45171A', on: '#220809' } };
const SLATE = { light: { base: '#4A5664', soft: '#ECEFF2', on: '#FFFFFF' }, dark: { base: '#AEB8C4', soft: '#262D36', on: '#12161B' } };
const PLUM = { light: { base: '#7D4462', soft: '#F5E7EE', on: '#FFFFFF' }, dark: { base: '#E3A3C4', soft: '#3A2030', on: '#1C0E16' } };
const VIOLET = { light: { base: '#6E3FA3', soft: '#F0E8F9', on: '#FFFFFF' }, dark: { base: '#C8A6F5', soft: '#2D1F45', on: '#150D22' } };

type Pair = { light: StatusSwatch; dark: StatusSwatch };

/** The shared status values, per status, per theme. Frozen: a product never changes them. */
export const STATUS_SWATCHES: Readonly<Record<StatusName, Readonly<Pair>>> = Object.freeze({
  'status-new': BLUE,
  'status-preparing': AMBER,
  'status-ready': GREEN,
  'status-late': RED,
  'status-done': SLATE,
  'status-cancelled': PLUM,
  'table-free': GREEN,
  'table-seated': BLUE,
  'table-bill': AMBER,
  'table-reserved': VIOLET,
  'device-online': GREEN,
  'device-offline': RED,
  'device-syncing': BLUE,
});

export type StatusColors = Record<StatusColorName, string>;

function flatten(theme: 'light' | 'dark'): StatusColors {
  const out = {} as Record<string, string>;
  for (const s of STATUS_NAMES) {
    const w = STATUS_SWATCHES[s][theme];
    out[s] = w.base;
    out[`${s}-soft`] = w.soft;
    out[`on-${s}`] = w.on;
  }
  return Object.freeze(out) as StatusColors;
}

/** The status colours as flat token names (`status-new`, `status-new-soft`, `on-status-new` …), per theme. */
export const STATUS_TOKENS: Readonly<{ light: StatusColors; dark: StatusColors }> = Object.freeze({ light: flatten('light'), dark: flatten('dark') });
