// The eight themes of the plan (palettes from the approved concept, store-themes/system/base.css + system.css; parts from its slot
// lists). V-SUFRA: المنيو (default), الكاونتر, الكافيه, السهرة. V-MART: السوق (default), الحي, المعرض, الأتيليه.
// Every manifest here passes validateManifest (test/themes.test.ts).

import type { Product, ThemeManifest } from './manifest.js';

const t = (ar: string, en: string) => ({ ar, en });

export const MENU: ThemeManifest = {
  schema: 1, id: 'menu', product: 'v-sufra', name: t('المنيو', 'Menu'), isDefault: true, defaultMode: 'light',
  tokens: {
    light: { bg: '#FAFAF8', surface: '#FFFFFF', surface2: '#F0F1EE', tint: '#EFEDE8', media: '#E7E1D6', line: '#E4E6E2', ink: '#181C1A', muted: '#5E6561' },
    dark: { bg: '#0E1110', surface: '#161A18', surface2: '#1F2421', tint: '#1F2421', media: '#1B1F1C', line: '#2A302D', ink: '#EEF1EF', muted: '#A1AAA5' },
  },
  brand: { default: '#0E7A5A', swatches: ['#0E7A5A', '#9A2E1F', '#1F4E79', '#C2185B', '#5D4037'] },
  radius: 'round', buttonShape: 'match', density: 'regular', displayFont: 'rubik', displayWeight: 700,
  parts: { header: 'cover-card', categories: 'sticky-tabs', card: 'row-thumb', home: ['most-ordered', 'categories', 'all-items'] },
  accent: { mode: 'text', default: { light: '#D99512', dark: '#F0B640' }, options: [] },
};

export const COUNTER: ThemeManifest = {
  schema: 1, id: 'counter', product: 'v-sufra', name: t('الكاونتر', 'Counter'), defaultMode: 'light',
  tokens: {
    light: { bg: '#FFFFFF', surface: '#FFFFFF', surface2: '#F2F2EF', tint: '#F2F2EF', media: '#EFECE6', line: '#E6E6E2', ink: '#121212', muted: '#5B5B57' },
    dark: { bg: '#0E0E0E', surface: '#171717', surface2: '#202020', tint: '#202020', media: '#1D1D1C', line: '#2C2C2C', ink: '#F4F4F2', muted: '#A6A6A0' },
  },
  brand: { default: '#E04F1A', swatches: ['#E04F1A', '#0E7A5A', '#1F4E79', '#C2185B', '#121212'] },
  radius: 'rounder', buttonShape: 'match', density: 'regular', displayFont: 'cairo', displayWeight: 800,
  parts: { header: 'centered-logo', categories: 'brand-buttons', card: 'photo-grid', home: ['offer-banner', 'combos', 'categories', 'all-items'] },
  accent: {
    mode: 'fill', default: { light: '#F2B705', dark: '#F2B705' },
    options: [
      { id: 'yellow', label: t('أصفر', 'Yellow'), hex: '#F2B705' },
      { id: 'orange', label: t('برتقاني', 'Orange'), hex: '#FF8A1F' },
      { id: 'lime', label: t('ليموني', 'Lime'), hex: '#B5E61D' },
      { id: 'sky', label: t('سماوي', 'Sky blue'), hex: '#3FC1F0' },
      { id: 'pink', label: t('وردي', 'Pink'), hex: '#FF6FA8' },
      { id: 'white', label: t('أبيض', 'White'), hex: '#FFFFFF' },
    ],
  },
};

export const CAFE: ThemeManifest = {
  schema: 1, id: 'cafe', product: 'v-sufra', name: t('الكافيه', 'Café'), defaultMode: 'light',
  tokens: {
    light: { bg: '#F2F4F0', surface: '#FFFFFF', surface2: '#E6EAE3', tint: '#E6EAE3', media: '#E8E1D5', line: '#D9DFD5', ink: '#1D2621', muted: '#5B675F' },
    dark: { bg: '#111512', surface: '#1A201C', surface2: '#232A25', tint: '#232A25', media: '#26231E', line: '#2F3832', ink: '#EAF0EC', muted: '#A0ADA5' },
  },
  brand: { default: '#2F5D50', swatches: ['#2F5D50', '#8A4B2A', '#3B4A8C', '#B0476B', '#1D2621'] },
  radius: 'pill', buttonShape: 'pill', density: 'airy', displayFont: 'baloo-bhaijaan-2', displayWeight: 700,
  parts: { header: 'greeting', categories: 'round-photos', card: 'rounded-photo', home: ['usual-again', 'categories', 'all-items'] },
  accent: { mode: 'text', default: { light: '#B9703F', dark: '#B9703F' }, options: [] },
};

export const SOIREE: ThemeManifest = {
  schema: 1, id: 'soiree', product: 'v-sufra', name: t('السهرة', 'Soirée'), defaultMode: 'dark',
  tokens: {
    light: { bg: '#EFEEE9', surface: '#F8F7F3', surface2: '#E3E1D9', tint: '#E3E1D9', media: '#DCD8CC', line: '#D0CDC3', ink: '#1A1D1B', muted: '#5D5F5A' },
    dark: { bg: '#111513', surface: '#161B18', surface2: '#1E2420', tint: '#1E2420', media: '#1A1F1C', line: '#2D3530', ink: '#ECE7DE', muted: '#A39C90' },
  },
  brand: { default: '#8E2B3A', swatches: ['#8E2B3A', '#C7B286', '#2F4858', '#3D5A40', '#5E4B8B'] },
  radius: 'sharp', buttonShape: 'match', density: 'airy', displayFont: 'amiri', displayWeight: 700,
  parts: { header: 'centered-reserve', categories: 'centered-titles', card: 'menu-line', home: ['reserve-table', 'chef-pick', 'all-items'] },
  accent: {
    mode: 'text', default: { light: '#7A6431', dark: '#C7B286' },
    options: [
      { id: 'copper', label: t('نحاسي', 'Copper'), hex: null },
      { id: 'rose', label: t('ورد مطفي', 'Dusty rose'), hex: '#C9958A' },
      { id: 'sage', label: t('زيتي', 'Sage'), hex: '#9DB38A' },
      { id: 'slate', label: t('أزرق رمادي', 'Slate blue'), hex: '#8FA6BF' },
      { id: 'pale-gold', label: t('دهبي باهت', 'Pale gold'), hex: '#D8C27A' },
      { id: 'ivory', label: t('عاجي', 'Ivory'), hex: '#E8E1D0' },
    ],
  },
};

export const MARKET: ThemeManifest = {
  schema: 1, id: 'market', product: 'v-mart', name: t('السوق', 'Market'), isDefault: true, defaultMode: 'light',
  tokens: {
    light: { bg: '#F5F6F4', surface: '#FFFFFF', surface2: '#ECEEEA', tint: '#EEF0EC', media: '#ECEEEA', line: '#E0E3DD', ink: '#141A17', muted: '#5B655F' },
    dark: { bg: '#0F1311', surface: '#171C19', surface2: '#20261F', tint: '#1D231F', media: '#20261F', line: '#2B322E', ink: '#EDF1EE', muted: '#A0AAA4' },
  },
  brand: { default: '#D35F21', swatches: ['#D35F21', '#1F6FB2', '#B3261E', '#2E7D32', '#6B3FA0'] },
  radius: 'medium', buttonShape: 'match', density: 'compact', displayFont: 'readex-pro', displayWeight: 600,
  parts: { header: 'address-search', categories: 'round-photos', card: 'grid-stepper', home: ['reorder', 'offers', 'free-delivery-bar', 'categories', 'all-items'] },
  accent: { mode: 'text', default: { light: '#137443', dark: '#5CCB8E' }, options: [] },
};

export const HAYY: ThemeManifest = {
  schema: 1, id: 'hayy', product: 'v-mart', name: t('الحي', 'Neighbourhood'), defaultMode: 'light',
  tokens: {
    light: { bg: '#FFFFFF', surface: '#FFFFFF', surface2: '#F3F2F7', tint: '#F4F3F8', media: '#F3F2F7', line: '#E8E6EF', ink: '#17151F', muted: '#5E5A6C' },
    dark: { bg: '#0F0E14', surface: '#18171F', surface2: '#211F2A', tint: '#211F2A', media: '#211F2A', line: '#2D2B37', ink: '#F1EFF7', muted: '#A9A5B8' },
  },
  brand: { default: '#5B2EE0', swatches: ['#5B2EE0', '#E04F1A', '#0E7A5A', '#C2185B', '#1F6FB2'] },
  radius: 'rounder', buttonShape: 'match', density: 'regular', displayFont: 'lemonada', displayWeight: 700,
  parts: { header: 'promise-strip', categories: 'colour-tiles', card: 'row-stepper', home: ['repeat-last-order', 'categories', 'offers'] },
  accent: { mode: 'text', default: { light: '#12A150', dark: '#4DD38A' }, options: [] },
};

export const SHOW: ThemeManifest = {
  schema: 1, id: 'show', product: 'v-mart', name: t('المعرض', 'Showroom'), defaultMode: 'light',
  tokens: {
    light: { bg: '#FAFAF9', surface: '#FFFFFF', surface2: '#EFEFED', tint: '#EDECE8', media: '#EFEFED', line: '#E3E3E0', ink: '#0F0F10', muted: '#5D5D61' },
    dark: { bg: '#0D0D0E', surface: '#161617', surface2: '#1F1F21', tint: '#1C1C1E', media: '#1F1F21', line: '#2C2C2F', ink: '#F2F2F0', muted: '#A5A5AA' },
  },
  brand: { default: '#111111', swatches: ['#111111', '#8A4B2A', '#2B4560', '#7A2638', '#3D5A40'] },
  radius: 'soft', buttonShape: 'pill', density: 'regular', displayFont: 'noto-kufi-arabic', displayWeight: 700,
  parts: { header: 'collection-banner', categories: 'large-photos', card: 'tall-4x5', home: ['new-arrivals', 'categories', 'trust'] },
  accent: { mode: 'text', default: { light: '#0F0F10', dark: '#F2F2F0' }, options: [] },
};

export const ATELIER: ThemeManifest = {
  schema: 1, id: 'atelier', product: 'v-mart', name: t('الأتيليه', 'Atelier'), defaultMode: 'light',
  tokens: {
    light: { bg: '#F2F0EC', surface: '#FFFFFF', surface2: '#E7E3DD', tint: '#E6DFD7', media: '#D8CFC4', line: '#D9D3CB', ink: '#221B17', muted: '#6B6058' },
    dark: { bg: '#14110F', surface: '#1D1916', surface2: '#27221E', tint: '#2A241F', media: '#2E2721', line: '#3A322C', ink: '#F0EAE3', muted: '#B2A69C' },
  },
  brand: { default: '#8A4B2A', swatches: ['#8A4B2A', '#2F4858', '#7A1F3D', '#3D5A40', '#C08A2C'] },
  radius: 'fine', buttonShape: 'match', density: 'airy', displayFont: 'el-messiri', displayWeight: 600,
  parts: { header: 'hero-image', categories: 'collections', card: 'editorial', home: ['schedule-picker', 'collections', 'all-items'] },
  accent: {
    mode: 'text', default: { light: '#221B17', dark: '#F0EAE3' },
    options: [
      { id: 'ink', label: t('حبر', 'Ink'), hex: null },
      { id: 'brick', label: t('طوبي', 'Brick'), hex: '#A4532F' },
      { id: 'olive', label: t('زيتوني', 'Olive'), hex: '#5B6B2F' },
      { id: 'navy', label: t('كحلي', 'Navy'), hex: '#2B4560' },
      { id: 'burgundy', label: t('عنابي', 'Burgundy'), hex: '#7A2638' },
      { id: 'gold', label: t('دهبي', 'Gold'), hex: '#B08A3E' },
    ],
  },
};

export const THEMES: readonly ThemeManifest[] = [MENU, COUNTER, CAFE, SOIREE, MARKET, HAYY, SHOW, ATELIER];

export const THEME_ORDER: Record<Product, string[]> = {
  'v-sufra': ['menu', 'counter', 'cafe', 'soiree'],
  'v-mart': ['market', 'hayy', 'show', 'atelier'],
};

export function getTheme(id: string): ThemeManifest | undefined {
  return THEMES.find((x) => x.id === id);
}

/** The theme a shop gets when it has none stored (or an unknown/foreign one): the product's default. */
export function themeOrDefault(product: Product, id: string | null | undefined): ThemeManifest {
  const found = id ? THEMES.find((x) => x.id === id && x.product === product) : undefined;
  return found ?? THEMES.find((x) => x.product === product && x.isDefault)!;
}
