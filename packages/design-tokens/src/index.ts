// @v-coder/design-tokens — the shared token layer of VCS-12 / VC-STD-13. Public surface = these exports.
// Names (layer 1) as types, the operational status family (layer 2) with shared values, aliases for old names, CSS and DTCG generators,
// and the checks each product runs in its own tests. No brand values: each product's identity stays in its own token source.
export {
  BASE_COLOR_NAMES,
  PRIMARY_FAMILY,
  SPACE_NAMES,
  FONT_SIZE_NAMES,
  RADIUS_NAMES,
  SHADOW_NAMES,
  STATUS_NAMES,
  STATUS_COLOR_NAMES,
  isScaleName,
  isStandardColorName,
} from './names.js';
export type {
  BaseColorName,
  BaseColors,
  SpaceName,
  FontSizeName,
  RadiusName,
  ShadowName,
  ZName,
  DurationName,
  ScaleName,
  StatusName,
  StatusColorName,
  TokenName,
} from './names.js';
export { STATUS_SWATCHES, STATUS_TOKENS } from './status.js';
export type { StatusSwatch, StatusColors } from './status.js';
export { DEFAULT_SCALES, DEFAULT_DARK_SHADOWS, resolveTokens, sourceProblems } from './tokens.js';
export type { TokenSource, ResolvedTokens, Theme } from './tokens.js';
export { aliasEntries, resolveAlias, tokenNames, checkAliases, checkAliasValues } from './aliases.js';
export type { AliasMap, OldValues } from './aliases.js';
export { toCss } from './css.js';
export type { CssOptions } from './css.js';
export { toDtcg, dtcgColor, dtcgDimension, dtcgDuration, dtcgShadow } from './dtcg.js';
export type { DtcgColor, DtcgDimension, DtcgDuration, DtcgShadow, DtcgToken, DtcgGroup } from './dtcg.js';
export { contrast, luminance, parseHex, isPlainHex, isOverlayColor } from './color.js';
export type { Rgb } from './color.js';
export { AA, standardPairs, checkContrast, checkHex, checkDrift, checkChromium108Css, checkCustomerPrimary } from './checks.js';
export type { ContrastPair, ContrastResult, ContrastOptions, CustomerPrimaryResult } from './checks.js';
export type { CheckResult } from './result.js';
