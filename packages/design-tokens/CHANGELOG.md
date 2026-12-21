# @v-coder/design-tokens

## 0.1.0 — 2026-12-21
First release (VCS-12 «Design and experience», stage 7 of the standards plan; standard VC-STD-13). Nothing in a product uses it yet.
- Names: the VC-STD-13 base colours and scales as TypeScript types and lists; each product gives its own light and dark values.
- Status family with shared values (light + dark): `status-new/preparing/ready/late/done/cancelled`, `table-free/seated/bill/reserved`,
  `device-online/offline/syncing`, each with `-soft` and `on-`; every pair ≥ 4.5:1 in both themes.
- Neutral default scales (space, font sizes, radii, shadows, layers, durations), the same values `@v-coder/storefront` uses where it has them.
- Alias map (old name → standard name) with `checkAliases` and `checkAliasValues` (a renaming never changes a value).
- Generators: `toCss` (light + dark custom properties, aliases, prefix) and `toDtcg` (Design Tokens Community Group 2025.10).
- Checks for products' tests: `contrast`, `checkContrast`, `checkHex`, `checkDrift`, `checkChromium108Css`, `checkCustomerPrimary`.
- Review fix (same day, before any use): `overlay` may be `rgba(r, g, b, a)` as well as `#rrggbb` (an opaque overlay hides the page; V-SUFRA's
  is translucent today), in `checkHex`, `toCss` and `toDtcg`; `isOverlayColor` exported. `checkChromium108Css` also refuses `light-dark()`
  and says plainly that it covers colour and theming syntax only, not all CSS.
