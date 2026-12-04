// Makes the store fonts: for the body font and each theme's display font, per weight one Arabic and one Latin woff2 holding only the
// characters of src/fonts.ts SUBSET_RANGES. Source files come from the Fontsource npm packages pinned in the kit's package.json (SIL OFL
// 1.1, unchanged Google Fonts builds), so this runs offline once `pnpm install` has the packages in the store. Subsetting: HarfBuzz
// through the `subset-font` package (layout tables kept, so Arabic shaping and joining still work).
//
//   pnpm run build && node packages/storefront/scripts/subset-fonts.mjs   → fonts/out/*.woff2, fonts/out/OFL-*.txt, fonts/manifest.json
//
// Budget (VC-STD-43): a theme's headline (display) Arabic file should stay near 40 KB; sizes are printed and files over 48 KB flagged.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(pkg, '..', '..');
const require = createRequire(join(root, 'package.json'));
const subsetFont = (await import('subset-font')).default;
const distIndex = join(pkg, 'dist', 'index.js');
if (!existsSync(distIndex)) { console.error('run `pnpm run build` first (the font list is read from dist/index.js)'); process.exit(1); }
const { BODY_FONT, DISPLAY_FONTS, rangesFor, fontFile, unicodeRange } = await import(pathToFileURL(distIndex).href);

const textOf = (ranges) => { let t = ''; for (const [a, b] of ranges) for (let c = a; c <= b; c++) t += String.fromCodePoint(c); return t; };

const out = join(pkg, 'fonts', 'out');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const manifest = { tool: 'subset-font (HarfBuzz hb-subset)', ranges: { bodyArabic: unicodeRange('arabic', 'body'), displayArabic: unicodeRange('arabic', 'display'), latin: unicodeRange('latin') }, fonts: [], missing: [] };

const fonts = [{ ...BODY_FONT, role: 'body' }, ...Object.values(DISPLAY_FONTS).map((f) => ({ ...f, role: 'display' }))];
let over = 0;
for (const f of fonts) {
  let pkgDir;
  try { pkgDir = dirname(require.resolve(`${f.source}/package.json`)); }
  catch { manifest.missing.push({ id: f.id, source: f.source, reason: 'npm package not installed (run pnpm install; needs the registry once)' }); console.warn(`MISSING ${f.id}: ${f.source} not installed`); continue; }
  const version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version;
  const licence = join(pkgDir, 'LICENSE');
  if (existsSync(licence)) writeFileSync(join(out, `OFL-${f.id}.txt`), readFileSync(licence));
  else manifest.missing.push({ id: f.id, reason: 'LICENSE file not found in the package' });
  for (const w of f.weights) {
    for (const s of ['arabic', 'latin']) {
      const src = join(pkgDir, 'files', `${f.id}-${s}-${w}-normal.woff2`);
      if (!existsSync(src)) { manifest.missing.push({ id: f.id, weight: w, subset: s, reason: `no source file ${src.slice(pkgDir.length + 1)}` }); console.warn(`MISSING ${f.id} ${w} ${s}`); continue; }
      const buf = await subsetFont(readFileSync(src), textOf(rangesFor(f.role, s)), { targetFormat: 'woff2' });
      const file = fontFile(f.id, w, s);
      writeFileSync(join(out, file), buf);
      const kb = buf.length / 1024;
      const flag = f.role === 'display' && s === 'arabic' && kb > 48;
      if (flag) over++;
      manifest.fonts.push({ id: f.id, family: f.family, role: f.role, weight: w, subset: s, file, bytes: buf.length, sourceBytes: readFileSync(src).length,
        sha256: createHash('sha256').update(buf).digest('hex'), source: `${f.source}@${version}`, sourceFile: `files/${f.id}-${s}-${w}-normal.woff2`, licence: f.licence, upstream: f.upstream });
      console.log(`${f.role.padEnd(7)} ${file.padEnd(40)} ${kb.toFixed(1).padStart(6)} KB${flag ? '  <- over the ~40 KB headline budget' : ''}`);
    }
  }
}
writeFileSync(join(pkg, 'fonts', 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
if (over) console.warn(`\n${over} display file(s) over budget`);
if (manifest.missing.length) { console.warn(`\n${manifest.missing.length} font file(s) missing — see fonts/manifest.json`); process.exitCode = 2; }
