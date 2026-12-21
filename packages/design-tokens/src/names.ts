// The shared token names of VC-STD-13 (references/shared-standards.md, «Design-token names»). Names only: every product gives its own
// values for light and dark, so its identity stays its own. The operational status family (status.ts) is the one exception: its values
// are shared too (VCS-12 R3).

/** The base colour names every product defines, once for light and once for dark. */
export const BASE_COLOR_NAMES = [
  'bg',
  'surface',
  'surface-2',
  'line',
  'line-strong',
  'ink',
  'muted',
  'primary',
  'primary-strong',
  'primary-soft',
  'on-primary',
  'ok',
  'ok-soft',
  'warn',
  'warn-soft',
  'bad',
  'bad-soft',
  'info',
  'info-soft',
  'overlay',
] as const;
export type BaseColorName = (typeof BASE_COLOR_NAMES)[number];

/** One theme's base colours: every name, a plain `#rrggbb` value. */
export type BaseColors = Record<BaseColorName, string>;

/** The names a shop's own colour may replace (VC-STD-13: «replaces only the `primary` family»). */
export const PRIMARY_FAMILY = ['primary', 'primary-strong', 'primary-soft', 'on-primary'] as const satisfies readonly BaseColorName[];

export const SPACE_NAMES = ['space-1', 'space-2', 'space-3', 'space-4', 'space-5', 'space-6', 'space-7', 'space-8', 'space-9', 'space-10', 'space-11', 'space-12'] as const;
export type SpaceName = (typeof SPACE_NAMES)[number];

export const FONT_SIZE_NAMES = ['fs-xs', 'fs-sm', 'fs-md', 'fs-lg', 'fs-xl', 'fs-2xl', 'fs-3xl'] as const;
export type FontSizeName = (typeof FONT_SIZE_NAMES)[number];

export const RADIUS_NAMES = ['radius-control', 'radius-card'] as const;
export type RadiusName = (typeof RADIUS_NAMES)[number];

export const SHADOW_NAMES = ['shadow-card', 'shadow-pop'] as const;
export type ShadowName = (typeof SHADOW_NAMES)[number];

/** Layers (`z-sticky`, `z-dialog` …) and durations (`duration-fast` …) are open families: the prefix is fixed, the rest is the product's. */
export type ZName = `z-${string}`;
export type DurationName = `duration-${string}`;

export type ScaleName = SpaceName | FontSizeName | RadiusName | ShadowName | ZName | DurationName;

/** The operational status names (shared names AND shared values, VCS-12 R3). */
export const STATUS_NAMES = [
  'status-new',
  'status-preparing',
  'status-ready',
  'status-late',
  'status-done',
  'status-cancelled',
  'table-free',
  'table-seated',
  'table-bill',
  'table-reserved',
  'device-online',
  'device-offline',
  'device-syncing',
] as const;
export type StatusName = (typeof STATUS_NAMES)[number];

/** Every colour name the status family generates: `x`, `x-soft` (background) and `on-x` (text on the `x` fill). */
export type StatusColorName = StatusName | `${StatusName}-soft` | `on-${StatusName}`;

/** Any standard token name (what an alias may point at, besides a product's own identity names). */
export type TokenName = BaseColorName | StatusColorName | ScaleName;

const isOneOf = <T extends string>(list: readonly T[], v: string): v is T => (list as readonly string[]).includes(v);

/** True when `name` is a scale name of VC-STD-13 (`space-1…12`, `fs-xs…3xl`, radii, shadows, `z-*`, `duration-*`). */
export function isScaleName(name: string): name is ScaleName {
  return (
    isOneOf(SPACE_NAMES, name) ||
    isOneOf(FONT_SIZE_NAMES, name) ||
    isOneOf(RADIUS_NAMES, name) ||
    isOneOf(SHADOW_NAMES, name) ||
    /^z-[a-z0-9]+(-[a-z0-9]+)*$/.test(name) ||
    /^duration-[a-z0-9]+(-[a-z0-9]+)*$/.test(name)
  );
}

/** Every status colour name, in a fixed order: for each status `x`, then `x-soft`, then `on-x`. */
export const STATUS_COLOR_NAMES: readonly StatusColorName[] = STATUS_NAMES.flatMap((s) => [s, `${s}-soft`, `on-${s}`] as StatusColorName[]);

/** True when `name` is a standard colour name (base or status). */
export function isStandardColorName(name: string): boolean {
  return isOneOf(BASE_COLOR_NAMES, name) || (STATUS_COLOR_NAMES as readonly string[]).includes(name);
}
