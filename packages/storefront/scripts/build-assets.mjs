// Second build step of @v-coder/storefront, after tsc has written dist/*.js:
//   dist/css/tokens.css      generated from the compiled tokens + themes
//   dist/css/components.css  copied from css/components.css
//   dist/css/storefront.css  tokens + components in one file (what a product links)
//   dist/tokens.json         every theme's resolved tokens as data
//   dist/browser/storefront.iife.js (+ .min.js)        the runtime as a plain script: window.VCStorefront
//   dist/browser/storefront-tools.iife.js              colour + tokens + themes + manifest as a plain script (demo, owner preview)
//   dist/fonts/*             copied from fonts/out (made by scripts/subset-fonts.mjs; skipped with a warning if absent)
// Run by the repository build (scripts/build.mjs) or alone: node packages/storefront/scripts/build-assets.mjs
import { build } from 'esbuild';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(pkg, 'dist');
const lib = await import(pathToFileURL(join(dist, 'index.js')).href);

mkdirSync(join(dist, 'css'), { recursive: true });
const tokens = lib.tokensCss();
const components = readFileSync(join(pkg, 'css', 'components.css'), 'utf8');
writeFileSync(join(dist, 'css', 'tokens.css'), tokens);
writeFileSync(join(dist, 'css', 'components.css'), components);
writeFileSync(join(dist, 'css', 'storefront.css'), tokens + '\n' + components);
writeFileSync(join(dist, 'tokens.json'), JSON.stringify(lib.tokensJson(), null, 2) + '\n');

mkdirSync(join(dist, 'browser'), { recursive: true });
const common = { bundle: true, format: 'iife', target: ['es2019', 'chrome80', 'safari13'], logLevel: 'warning', legalComments: 'none' };
await build({ ...common, entryPoints: [join(dist, 'runtime', 'index.js')], globalName: 'VCStorefront', outfile: join(dist, 'browser', 'storefront.iife.js') });
await build({ ...common, entryPoints: [join(dist, 'runtime', 'index.js')], globalName: 'VCStorefront', minify: true, outfile: join(dist, 'browser', 'storefront.iife.min.js') });
await build({ ...common, entryPoints: [join(dist, 'index.js')], globalName: 'VCStorefrontTools', outfile: join(dist, 'browser', 'storefront-tools.iife.js') });

const fontsOut = join(pkg, 'fonts', 'out');
if (existsSync(fontsOut)) {
  mkdirSync(join(dist, 'fonts'), { recursive: true });
  for (const f of readdirSync(fontsOut)) copyFileSync(join(fontsOut, f), join(dist, 'fonts', f));
} else {
  console.warn('storefront: fonts/out is missing — run `node packages/storefront/scripts/subset-fonts.mjs` to make the font subsets (dist/fonts left empty)');
}

const size = (p) => readFileSync(p).length;
console.log(`storefront assets: storefront.css ${size(join(dist, 'css', 'storefront.css'))} B, runtime ${size(join(dist, 'browser', 'storefront.iife.min.js'))} B min`);
