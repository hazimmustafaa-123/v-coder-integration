# @v-coder/storefront

The shared foundation of the V CODER online-store themes (standard **VC-STD-43 «Store themes»**). Two products have an online store for
every business — V-SUFRA (themes المنيو default, الكاونتر, الكافيه, السهرة) and V-MART (السوق default, الحي, المعرض, الأتيليه) — and all
eight themes sit on this one package, mobile-first.

Same rules as the rest of the kit: a build-time dependency pinned as a `.tgz` in each product's `vendor/v-coder/`; no database, no
business knowledge, no runtime dependency; compiled ESM with type declarations.

## Layers (VC-STD-43)

| Layer | Where | Who changes it |
|---|---|---|
| 1. Tokens | this package: `tokens.css`, `tokens.json`, `resolveColors()` | the kit only |
| 2. Components (CSS with stable `sf-*` class names + small runtime) | this package: `storefront.css`, `runtime` | the kit only |
| 3. Theme = manifest (+ optional custom home) | `themes.ts` here for the 8 themes; products may add their own manifests later | theme authors |
| 4. Shared flows: item page, cart, checkout, tracking, search/filters, account | each product, written **once** | the product |

A theme changes personality only: header, home layout, card shape, category style, display font, radius, density, palette, brand
default and an optional second colour. `validateManifest()` rejects any manifest that names a shared flow.

## What is inside

| Export | What |
|---|---|
| `@v-coder/storefront` | everything below except the runtime |
| `./color` | `contrast()`, `brandSet()`, `accentSet()`, `ensureContrast()` (WCAG 2.x) |
| `./tokens` | `resolveColors(theme, mode, {brand, accent})`, `shapeTokens()`, `RADIUS_SCALE`, `DENSITY_SCALE`, `BASE_TOKENS` |
| `./themes` | the 8 manifests, `THEME_ORDER`, `getTheme()`, `themeOrDefault(product, id)` |
| `./manifest` | `ThemeManifest` type, `PARTS`, `SHARED_FLOWS`, `validateManifest()`, `assertManifest()` |
| `./css-vars` | `tokensCss()`, `brandStyle(theme, {brand, accent})`, `rootClass(theme, mode)`, `tokensJson()` |
| `./fonts` | `BODY_FONT`, `DISPLAY_FONTS`, `fontFaceCss(baseUrl, displayFont)`, subset ranges |
| `./runtime` | `openSheet`, `closeSheet`, `initStepper`, `toast`, `publishStickyHeight`, `autoInit` (DOM; browser only) |
| `./storefront.css` | tokens + components in one file (37 KB unminified, ~6 KB gzip) |
| `./browser/storefront.js` / `.min.js` | the runtime as a plain script: `window.VCStorefront` (~7 KB min) |
| `./tokens.json` | every theme's resolved tokens as data |
| `./fonts/*` | woff2 subsets + `OFL-*.txt` licences |

## Use (server-rendered, e.g. V-MART)

```html
<link rel="stylesheet" href="/static/storefront/storefront.css">
<style>${fontFaceCss('/static/storefront/fonts/', theme.displayFont)}</style>
<div class="${rootClass(theme, shop.mode ?? 'auto')}" style="${brandStyle(theme, { brand: shop.colour, accent: shop.accent })}"> … </div>
<script src="/static/storefront/storefront.min.js" defer></script>
<script>addEventListener('DOMContentLoaded', () => VCStorefront.autoInit());</script>
```

`themeOrDefault('v-mart', shop.themeId)` gives the theme; an unknown or other product's id falls back to the product default.
Mode classes: `sf-light`, `sf-dark`, `sf-auto` (follows the phone). The brand style carries both modes, so `sf-auto` needs no script.

## Use (React, e.g. V-SUFRA storefront)

Import `@v-coder/storefront/storefront.css` once; put the same classes on the root; call the runtime from effects and clean up:

```ts
useEffect(() => { const h = initStepper(ref.current!, { onChange: setQty }); return () => h.destroy(); }, []);
const open = () => { sheetRef.current = openSheet(el, { onClose: () => setOpen(false) }); };
```

## Markup (stable class names)

| Component | Classes / attributes |
|---|---|
| Button | `.sf-btn` + `--secondary` `--outline` `--ghost` `--block` `--lg`; `.sf-icon-btn`; card «+» `.sf-add` (`--brand`) |
| Stepper | `.sf-stepper[data-sf-stepper][data-min][data-max][data-step][data-value]` > `button[data-sf-dec]` `output[data-sf-value]` `button[data-sf-inc]`; `--quiet`; fires `sf-change` |
| Chip | `.sf-chips` > `.sf-chip[aria-pressed]` |
| Bottom sheet | `.sf-sheet-backdrop[hidden]` + `.sf-sheet[role=dialog][aria-labelledby][hidden]` > `__grab` `__head` `__body` `__foot`; `[data-sf-open=id]` opens, `[data-sf-close]` closes |
| Cart bar / dock | `.sf-dock[data-sf-sticky]` > `.sf-cartbar` (`__count` `__label` `__total`) + `.sf-tabbar` |
| Tab bar | `.sf-tabbar` (`--mobile` hides ≥ 1024px) > `.sf-tabbar__item[aria-current=page]` (12px labels allowed here only) |
| Toast | `toast(msg, {actionLabel, onAction})` → `.sf-toaster[role=status]` > `.sf-toast` |
| Price | `.sf-price` (`--offer`) > `__now` `__cur` `__was` `__unit` |
| Badge | `.sf-badge` + `--brand` `--accent` `--ok` `--warn` `--bad` |
| Skeleton | `.sf-skeleton` |
| Form field | `.sf-field` (`--error`) > `__label` `.sf-input` `__hint` `__error` |
| Radio | `label.sf-radio` > `input[type=radio]` `.sf-radio__dot` `.sf-radio__text` `__end` |
| Summary | `dl.sf-summary` > `.sf-summary__row` (`--saving`) `.sf-summary__total` |
| Timeline | `ol.sf-timeline` > `.sf-timeline__step.is-done/.is-now/.is-todo` > `__dot` `__body` |
| Box | `.sf-box` |

## Colour guarantees

`resolveColors()` turns any owner colour into tokens that pass, in every theme and both modes (tested with 12 hard colours, from very
light yellow to very dark navy, plus every accent option): text on fills ≥ 4.5:1, brand as text (`primary-ink`) ≥ 4.5:1 on every
surface, non-text marks (`primary-mark`, `line-strong`, focus ring) ≥ 3:1. The fill keeps the owner's exact colour whenever text on it
can reach 4.5:1 (light yellow stays yellow with dark text).

| Token | Used by |
|---|---|
| `primary` / `on-primary` / `primary-strong` | buttons, cart bar, stepper, brand badge |
| `primary-ink` | links, active tab, focus ring, brand-coloured text |
| `primary-mark` | selected radio, timeline, progress, focused input ring |
| `primary-soft` | quiet selected backgrounds |
| `accent` / `on-accent` / `accent-ink` | the optional second colour (`fill` for الكاونتر offer badges; `text` elsewhere) |
| `line-strong` | form borders, chip outline, radio ring (≥ 3:1) |

## Fonts

Body: IBM Plex Sans Arabic (400/500/700). Display (headlines only), one per theme: Rubik (المنيو), Cairo (الكاونتر), Baloo Bhaijaan 2
(الكافيه), Amiri (السهرة), Readex Pro (السوق), Lemonada (الحي), Noto Kufi Arabic (المعرض), El Messiri (الأتيليه). All SIL Open Font
License 1.1; sources are the Fontsource npm packages pinned in the kit's `package.json` (unchanged Google Fonts builds); licences ship in
`dist/fonts/OFL-*.txt`.

`node packages/storefront/scripts/subset-fonts.mjs` (after a build) makes one Arabic and one Latin woff2 per weight with HarfBuzz
(`subset-font`), keeping layout tables so Arabic joins correctly. Display fonts keep a narrower Arabic set (letters, hamza forms,
basic harakat, digits, punctuation, پ چ ڤ گ ی); anything else falls back to the body font. Sizes and SHA-256 are in
`fonts/manifest.json`. Largest display Arabic file: Amiri 700 ≈ 40 KB; the rest 8–14 KB. The subsets are committed (`fonts/out/`) so a
release needs no network.

## Quality gate (VC-STD-43, 8 items)

```
node packages/storefront/gate/gate.mjs --theme market --url <page> [--url <page> …] [--lang-param lang] [--mode-param mode] [--theme-param theme] [--manifest m.json]
node packages/storefront/gate/selftest.mjs        # proves the gate catches each failure and passes the demo
```

Uses `playwright-core` with the installed Microsoft Edge (no browser download) and `axe-core`. Sizes 360×740, 390×844, 412×915,
430×932, 768×1024, 1280×800 × light/dark × ar/en; writes `results.json`, `report.md` and screenshots. See the limits listed at the end
of every report: contrast over images is not judged; speed is a lab number (Edge with slow-4G + 4× CPU throttling), not a real phone;
`file://` pages are not network-throttled.

## Demo

`demo/index.html` (open from disk after `pnpm run build`): every component, the 8 themes, light/dark/auto, Arabic/English, any brand
colour. Query: `?theme=hayy&mode=dark&lang=en&brand=%23FFF9C4`.

## Not in this package

The shared flows (written once per product), product data, the owner's theme picker, images. Phase 0 vendors the tarball into V-MART and
V-SUFRA without using it; phase 1 starts using it.
