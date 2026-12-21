# @v-coder/design-tokens

The shared token layer of V CODER (standard VCS-12 «Design and experience», rule R2; token names VC-STD-13). A build-time library:
compiled ESM with type declarations, no runtime dependency, no database, no business knowledge.

## What it is
- **The names** every product uses: colours `bg surface surface-2 line line-strong ink muted primary primary-strong primary-soft on-primary
  ok ok-soft warn warn-soft bad bad-soft info info-soft overlay`; scales `space-1…12`, `fs-xs…3xl`, `radius-control`, `radius-card`,
  `shadow-card`, `shadow-pop`, `z-*`, `duration-*` — as TypeScript types (`BaseColors`, `ScaleName` …), so a missing name fails the build.
- **The operational status family, with shared values** (VCS-12 R3): `status-new` `status-preparing` `status-ready` `status-late`
  `status-done` `status-cancelled`, `table-free` `table-seated` `table-bill` `table-reserved`, `device-online` `device-offline`
  `device-syncing`; each has `x` (fill, and text on `x-soft`), `x-soft` (background) and `on-x` (text on the fill). Every pair is ≥ 4.5:1
  in light and dark. They never take the brand colour, and colour never carries a status alone: always a text label and an icon too.
- **Neutral default scales** (the values `@v-coder/storefront` already uses where it has them); a product overrides any of them.
- **Aliases**: old name → standard name (`danger → bad`), written as `--danger: var(--bad)` so old screens keep working.
- **Generators**: `toCss(tokens, { selector, darkSelector, aliases, prefix })` and `toDtcg(tokens)` (Design Tokens Community Group 2025.10).
- **Checks** for the product's own tests: `contrast(a, b)`, `checkContrast(tokens)`, `checkHex(tokens)`, `checkDrift(cssText, tokens, opts)`,
  `checkChromium108Css(cssText)`, `checkCustomerPrimary(hex, surfaceHex)`, plus `checkAliases` and `checkAliasValues`.

## What it is not
- **No brand values.** The package holds no product palette: V-SUFRA's emerald and gold, V-Fit's carbon and lime, V-MART's burnt orange and
  slate stay in each product's own token source. A product's own colours (illustrations, accents) go in `identity`, under its own names.
- Not a component library (that is the later `@v-coder/ui-core`), not a theme engine for online stores (that is `@v-coder/storefront`).
- Nothing runs in the browser from this package: the product generates a CSS file at build time and ships that file.

## Adopting it in a product — 3 steps, zero colour change
1. **Generate.** Write one token source (`src/tokens.ts`) with the product's CURRENT values under the standard names, and a small script
   that writes the CSS file the app already loads:
   ```ts
   import { toCss, type TokenSource } from '@v-coder/design-tokens';
   export const TOKENS: TokenSource = { light: { bg: '#…', surface: '#…', /* every base name */ }, dark: { /* … */ },
     scales: { 'radius-card': '12px' /* only where the product differs */ }, identity: { light: { gold: '#…' }, dark: { gold: '#…' } } };
   export const CSS_OPTIONS = { selector: ':root', darkSelector: '[data-theme="dark"]', aliases: ALIASES };
   // scripts/tokens.ts: writeFileSync('src/styles/tokens.css', toCss(TOKENS, CSS_OPTIONS));
   ```
2. **Alias the old names.** List every old variable name with the standard name it now means: `const ALIASES = { danger: 'bad', 'bad-600': 'bad', clay: 'bad' }`.
   Screens keep using `var(--danger)` until they move; an alias is removed only when no screen uses it.
3. **Add the tests** (vitest or node:test):
   ```ts
   expect(checkAliasValues(OLD_VALUES, ALIASES, TOKENS).errors).toEqual([]); // the old CSS values, once: proves no colour changed
   expect(checkDrift(readFileSync('src/styles/tokens.css', 'utf8'), TOKENS, CSS_OPTIONS).errors).toEqual([]);
   expect(checkHex(TOKENS).errors).toEqual([]);
   expect(checkContrast(TOKENS).errors).toEqual([]);                 // ink/surface, on-primary/primary, every status pair, light + dark
   expect(checkChromium108Css(readFileSync('src/styles/tokens.css', 'utf8')).errors).toEqual([]);
   ```
   Where an owner picks the shop colour, refuse it with `checkCustomerPrimary(hex, surface)` (below 4.5:1 is refused); it replaces only
   the `primary` family (`PRIMARY_FAMILY`).

If `checkContrast` fails on a value the product uses today, do not change the colour in this step: record the failing pair as debt, keep
the step colour-neutral, and fix the colour later as its own owner-visible change.

## The Chromium 108 rule (installed programs)
The cashier, reception and till programs run Electron 22 = Chromium 108 (they must keep working on Windows 7). Renderer CSS may not use
`oklch()`, `oklab()`, `lab()`, `lch()`, `color-mix()`, `color(display-p3 …)`, relative colour syntax (`rgb(from …)`) or
`@container style()`. That is why every token value is a plain `#rrggbb` (only `overlay`, the dimming layer, may also be `rgba(r, g, b, a)`), and why installed-program builds run
`checkChromium108Css` over every CSS bundle, not only the tokens file (VCS-12 R7).

## Work on it
From the kit root: `pnpm run build`, `pnpm test`. Released like every kit package (`node scripts/release.mjs design-tokens`, see
`docs/release-policy.md`); a product pins the `.tgz` in its own `vendor/v-coder/`.
