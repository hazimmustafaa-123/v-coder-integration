# @v-coder/storefront

## 0.1.0 — 2026-12-04
First release (phase 0 of the online-store themes programme, standard VC-STD-43). Nothing in a product uses it yet.
- Tokens: VC-STD-13 names under `--sf-`, the 8 theme palettes (light + dark) from the approved concept, radius and density scales;
  `tokens.css` (all themes, `sf-light` / `sf-dark` / `sf-auto`) and `tokens.json`.
- Colour: `brandSet()` / `accentSet()` / `ensureContrast()` — any owner colour gives text ≥ 4.5:1 and marks ≥ 3:1 (tested 12 colours × 8
  themes × 2 modes, plus every accent option).
- Components: `storefront.css` with stable `sf-*` classes (button, icon button, add, stepper, chip, bottom sheet, dock + cart bar, tab
  bar, toast, price, badge, skeleton, box, form field, radio, summary, timeline), RTL-first, 44px targets, 14px text (12px tab labels),
  focus-visible, reduced motion.
- Runtime (no framework): bottom sheet (Esc, back button, focus trap, scroll lock), stepper, toast with undo, sticky-height publisher,
  `autoInit()`; ESM and a plain script (`window.VCStorefront`).
- Fonts: list (OFL), `fontFaceCss()`, subsetting script and the woff2 subsets.
- Theme manifest schema + `validateManifest()` (refuses anything touching the shared flows); the 8 manifests.
- Quality gate tooling (kit repository only, not in the tarball): `gate/gate.mjs`, `gate/selftest.mjs`.
