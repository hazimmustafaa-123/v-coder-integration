// The theme manifest: everything a theme may choose, and nothing else (VC-STD-43, layer 3). A theme changes personality — header, home
// layout, card shape, category style, display font, radius, density, palette, brand default and an optional second colour. It may NOT
// touch the shared flows (item page, cart, checkout, tracking, search/filters, account): the validator rejects any key that tries.

import { contrast, isHex } from './color.js';
import { DISPLAY_FONT_IDS, type DisplayFontId } from './fonts.js';

export const PRODUCTS = ['v-sufra', 'v-mart'] as const;
export type Product = (typeof PRODUCTS)[number];

export const RADIUS_NAMES = ['sharp', 'fine', 'soft', 'medium', 'round', 'rounder', 'pill'] as const;
export type RadiusName = (typeof RADIUS_NAMES)[number];

export const DENSITY_NAMES = ['compact', 'regular', 'airy'] as const;
export type DensityName = (typeof DENSITY_NAMES)[number];

/** The parts each product's themes choose from. A part is rendered by the product; the theme only names it. */
export const PARTS = {
  'v-sufra': {
    header: ['cover-card', 'centered-logo', 'greeting', 'centered-reserve'],
    categories: ['sticky-tabs', 'brand-buttons', 'round-photos', 'centered-titles'],
    card: ['row-thumb', 'photo-grid', 'rounded-photo', 'menu-line'],
    home: ['most-ordered', 'offer-banner', 'combos', 'usual-again', 'chef-pick', 'reserve-table', 'categories', 'all-items', 'reviews'],
  },
  'v-mart': {
    header: ['address-search', 'promise-strip', 'collection-banner', 'hero-image'],
    categories: ['round-photos', 'colour-tiles', 'large-photos', 'collections'],
    card: ['grid-stepper', 'row-stepper', 'tall-4x5', 'editorial'],
    home: ['reorder', 'offers', 'free-delivery-bar', 'categories', 'repeat-last-order', 'new-arrivals', 'trust', 'schedule-picker', 'collections', 'all-items'],
  },
} as const satisfies Record<Product, Record<'header' | 'categories' | 'card' | 'home', readonly string[]>>;

/** The flows written once per product. A manifest naming any of them (as a key anywhere) is rejected. */
export const SHARED_FLOWS = ['item', 'itemPage', 'cart', 'checkout', 'tracking', 'search', 'filters', 'account', 'flows', 'payment', 'login'] as const;

/** A theme's own colours for one mode (hex). The brand colour is not here: it is the owner's choice, see `brand`. */
export interface Palette {
  /** Page background. */
  bg: string;
  /** Cards, sheets, bars. */
  surface: string;
  /** Sunk areas: inputs, skeletons, secondary buttons. */
  surface2: string;
  /** Picked/selected neutral (chip, segmented control). */
  tint: string;
  /** Behind product images while they load and for image-less items. */
  media: string;
  /** Hairlines (decorative; form borders use the derived `line-strong`). */
  line: string;
  /** Main text. */
  ink: string;
  /** Secondary text. */
  muted: string;
}

export interface LocalText {
  ar: string;
  en: string;
}

export interface AccentOption {
  id: string;
  label: LocalText;
  /** null = the theme's own default accent. */
  hex: string | null;
}

export interface ThemeManifest {
  /** Schema version of this manifest shape. */
  schema: 1;
  /** Stable id, lower-case latin: used in class names (`sf-theme-<id>`) and stored per shop. */
  id: string;
  product: Product;
  name: LocalText;
  /** One theme per product is the default for new shops. */
  isDefault?: boolean;
  /** Mode a shop starts in; both modes always exist. */
  defaultMode: 'light' | 'dark';
  tokens: { light: Palette; dark: Palette };
  brand: {
    /** The brand colour shown when the owner has not picked one. */
    default: string;
    /** Suggested colours shown first in the owner's picker (the owner may still choose any colour). */
    swatches: string[];
  };
  radius: RadiusName;
  /** `pill` = buttons fully rounded whatever the card radius. */
  buttonShape: 'match' | 'pill';
  density: DensityName;
  displayFont: DisplayFontId;
  /** Weight used for headlines in the display font. */
  displayWeight: 400 | 500 | 600 | 700 | 800;
  parts: {
    header: string;
    categories: string;
    card: string;
    /** Home sections in order, 1–8, no repeats. */
    home: string[];
  };
  accent: {
    /** `fill`: a background with text on it; `text`: text and lines only. */
    mode: 'fill' | 'text';
    /** The theme's own second colour (light, dark). */
    default: { light: string; dark: string };
    /** Fixed choices the owner may pick from (empty = not changeable). */
    options: AccentOption[];
  };
  /**
   * Optional custom home, loaded lazily by the product (path relative to the theme's folder, `./x.js`). It may only render the home
   * page; the product passes it data and the shared components. Never a flow.
   */
  customHome?: { module: string; export?: string };
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const TOP_KEYS = new Set(['schema', 'id', 'product', 'name', 'isDefault', 'defaultMode', 'tokens', 'brand', 'radius', 'buttonShape', 'density', 'displayFont', 'displayWeight', 'parts', 'accent', 'customHome']);
const PALETTE_KEYS: (keyof Palette)[] = ['bg', 'surface', 'surface2', 'tint', 'media', 'line', 'ink', 'muted'];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is LocalText => isObj(v) && typeof v.ar === 'string' && v.ar.trim() !== '' && typeof v.en === 'string' && v.en.trim() !== '';

function findFlowKeys(v: unknown, path: string, out: string[]): void {
  if (Array.isArray(v)) { v.forEach((x, i) => findFlowKeys(x, `${path}[${i}]`, out)); return; }
  if (!isObj(v)) return;
  for (const [k, x] of Object.entries(v)) {
    if ((SHARED_FLOWS as readonly string[]).includes(k)) out.push(`${path}.${k}`);
    findFlowKeys(x, `${path}.${k}`, out);
  }
}

/**
 * Checks a manifest (from code, a file, or a future theme upload). Returns every problem, not just the first.
 * Contrast of the palette is checked here too, so a theme that would ship unreadable text never validates:
 * ink and muted >= 4.5:1 on bg/surface/surface2/tint (muted is corrected upward at render time anyway, but a theme must not rely on it).
 */
export function validateManifest(input: unknown): ValidationResult {
  const e: string[] = [];
  if (!isObj(input)) return { ok: false, errors: ['manifest must be an object'] };
  const m = input;

  const flows: string[] = [];
  findFlowKeys(m, 'manifest', flows);
  for (const f of flows) e.push(`${f}: themes may not override a shared flow (item, cart, checkout, tracking, search/filters, account)`);
  for (const k of Object.keys(m)) if (!TOP_KEYS.has(k) && !(SHARED_FLOWS as readonly string[]).includes(k)) e.push(`unknown key: ${k}`);

  if (m.schema !== 1) e.push('schema must be 1');
  if (typeof m.id !== 'string' || !/^[a-z][a-z0-9-]{1,31}$/.test(m.id)) e.push('id must be 2–32 chars: a–z, 0–9, "-" (starts with a letter)');
  const product = m.product as Product;
  if (!(PRODUCTS as readonly unknown[]).includes(product)) e.push(`product must be one of ${PRODUCTS.join(', ')}`);
  if (!isText(m.name)) e.push('name must have non-empty ar and en');
  if (m.isDefault !== undefined && typeof m.isDefault !== 'boolean') e.push('isDefault must be boolean');
  if (m.defaultMode !== 'light' && m.defaultMode !== 'dark') e.push('defaultMode must be light or dark');

  if (!isObj(m.tokens) || !isObj(m.tokens.light) || !isObj(m.tokens.dark)) e.push('tokens.light and tokens.dark are required');
  else {
    for (const mode of ['light', 'dark'] as const) {
      const p = (m.tokens as Record<string, Record<string, unknown>>)[mode]!;
      let complete = true;
      for (const k of PALETTE_KEYS) if (!isHex(p[k])) { e.push(`tokens.${mode}.${k} must be a hex colour`); complete = false; }
      for (const k of Object.keys(p)) if (!(PALETTE_KEYS as string[]).includes(k)) e.push(`tokens.${mode}: unknown key ${k}`);
      if (complete) {
        const pal = p as unknown as Palette;
        for (const fg of ['ink', 'muted'] as const)
          for (const bg of ['bg', 'surface', 'surface2', 'tint'] as const) {
            const r = contrast(pal[fg], pal[bg]);
            if (r < 4.5) e.push(`tokens.${mode}: ${fg} on ${bg} is ${r.toFixed(2)}:1, needs 4.5:1`);
          }
        const lum = contrast(pal.bg, '#000000');
        if (mode === 'dark' && lum > 4) e.push('tokens.dark.bg is not dark');
        if (mode === 'light' && lum < 12) e.push('tokens.light.bg is not light');
      }
    }
  }

  if (!isObj(m.brand) || !isHex(m.brand.default)) e.push('brand.default must be a hex colour');
  else if (!Array.isArray(m.brand.swatches) || m.brand.swatches.length < 1 || m.brand.swatches.length > 8 || !m.brand.swatches.every(isHex)) e.push('brand.swatches must be 1–8 hex colours');

  if (!(RADIUS_NAMES as readonly unknown[]).includes(m.radius)) e.push(`radius must be one of ${RADIUS_NAMES.join(', ')}`);
  if (m.buttonShape !== 'match' && m.buttonShape !== 'pill') e.push('buttonShape must be match or pill');
  if (!(DENSITY_NAMES as readonly unknown[]).includes(m.density)) e.push(`density must be one of ${DENSITY_NAMES.join(', ')}`);
  if (!(DISPLAY_FONT_IDS as readonly unknown[]).includes(m.displayFont)) e.push(`displayFont must be one of ${DISPLAY_FONT_IDS.join(', ')}`);
  if (![400, 500, 600, 700, 800].includes(m.displayWeight as number)) e.push('displayWeight must be 400, 500, 600, 700 or 800');

  if (!isObj(m.parts)) e.push('parts is required');
  else if ((PRODUCTS as readonly unknown[]).includes(product)) {
    const allowed = PARTS[product];
    for (const k of ['header', 'categories', 'card'] as const) {
      if (!(allowed[k] as readonly unknown[]).includes(m.parts[k])) e.push(`parts.${k} must be one of ${allowed[k].join(', ')} for ${product}`);
    }
    const home = m.parts.home;
    if (!Array.isArray(home) || home.length < 1 || home.length > 8) e.push('parts.home must list 1–8 sections');
    else {
      for (const h of home) if (!(allowed.home as readonly unknown[]).includes(h)) e.push(`parts.home: unknown section ${String(h)} for ${product}`);
      if (new Set(home).size !== home.length) e.push('parts.home has a section twice');
    }
    for (const k of Object.keys(m.parts)) if (!['header', 'categories', 'card', 'home'].includes(k) && !(SHARED_FLOWS as readonly string[]).includes(k)) e.push(`parts: unknown key ${k}`);
  }

  if (!isObj(m.accent)) e.push('accent is required');
  else {
    if (m.accent.mode !== 'fill' && m.accent.mode !== 'text') e.push('accent.mode must be fill or text');
    if (!isObj(m.accent.default) || !isHex(m.accent.default.light) || !isHex(m.accent.default.dark)) e.push('accent.default.light/dark must be hex colours');
    if (!Array.isArray(m.accent.options)) e.push('accent.options must be an array');
    else {
      const ids = new Set<string>();
      m.accent.options.forEach((o: unknown, i: number) => {
        if (!isObj(o) || typeof o.id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(o.id)) { e.push(`accent.options[${i}].id is invalid`); return; }
        if (ids.has(o.id)) e.push(`accent.options: id ${o.id} twice`);
        ids.add(o.id);
        if (!isText(o.label)) e.push(`accent.options[${i}].label needs ar and en`);
        if (o.hex !== null && !isHex(o.hex)) e.push(`accent.options[${i}].hex must be a hex colour or null`);
      });
      if (m.accent.options.length > 8) e.push('accent.options: at most 8');
    }
  }

  if (m.customHome !== undefined) {
    const c = m.customHome;
    if (!isObj(c) || typeof c.module !== 'string' || !/^\.\/[a-z0-9][a-z0-9/_-]*\.m?js$/i.test(c.module) || c.module.includes('..')) e.push('customHome.module must be a relative "./name.js" path inside the theme folder');
    else if (c.export !== undefined && (typeof c.export !== 'string' || !/^[A-Za-z_$][\w$]*$/.test(c.export))) e.push('customHome.export must be an identifier');
  }

  return { ok: e.length === 0, errors: e };
}

/** Throws with every problem listed; for build scripts and tests. */
export function assertManifest(input: unknown): ThemeManifest {
  const r = validateManifest(input);
  if (!r.ok) throw new Error(`invalid theme manifest${isObj(input) && typeof input.id === 'string' ? ` "${input.id}"` : ''}:\n- ${r.errors.join('\n- ')}`);
  return input as unknown as ThemeManifest;
}
