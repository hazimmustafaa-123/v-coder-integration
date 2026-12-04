// @v-coder/storefront — the shared foundation of the V CODER online-store themes (VC-STD-43). Public surface = these exports.
export { WHITE, INK, isHex, parseHex, toHex, luminance, contrast, mix, brandSet, accentSet, ensureContrast } from './color.js';
export type { Rgb, Surfaces, BrandSet, AccentSet, AccentMode } from './color.js';
export { BASE_TOKENS, RADIUS_SCALE, DENSITY_SCALE, resolveColors, shapeTokens } from './tokens.js';
export type { ColorTokens, Mode, ResolveOptions } from './tokens.js';
export { PRODUCTS, PARTS, SHARED_FLOWS, RADIUS_NAMES, DENSITY_NAMES, validateManifest, assertManifest } from './manifest.js';
export type { Product, Palette, ThemeManifest, AccentOption, LocalText, RadiusName, DensityName, ValidationResult } from './manifest.js';
export { THEMES, THEME_ORDER, MENU, COUNTER, CAFE, SOIREE, MARKET, HAYY, SHOW, ATELIER, getTheme, themeOrDefault } from './themes.js';
export { tokensCss, themeRule, brandStyle, rootClass, tokensJson } from './css-vars.js';
export { BODY_FONT, DISPLAY_FONTS, DISPLAY_FONT_IDS, SUBSET_RANGES, DISPLAY_ARABIC_RANGES, rangesFor, unicodeRange, fontFile, fontFaceCss } from './fonts.js';
export type { DisplayFontId, FontInfo, FontSubset } from './fonts.js';
