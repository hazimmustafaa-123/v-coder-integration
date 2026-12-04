#!/usr/bin/env node
// VC-STD-43 quality gate for a store theme. Opens each page in the installed Microsoft Edge (playwright-core, channel msedge; no browser
// download) at 6 sizes x light/dark x ar/en, screenshots it, and checks: G1 horizontal overflow, G2 clipped/covered controls, G3 touch
// targets < 44px, G4 text < 14px (12px allowed in the tab bar), G5 contrast (4.5:1 text, 3:1 large text), G6 axe-core (no serious/critical),
// G7 speed (first contentful paint under simulated slow 4G + 4x CPU, transfer and font sizes), G8 coverage (every combination rendered
// and screenshotted for a person to review; with --manifest, the theme manifest validates = it does not touch the shared flows).
//
//   node packages/storefront/gate/gate.mjs --theme market --url http://127.0.0.1:3005/s/demo --url http://127.0.0.1:3005/s/demo/cart \
//        [--lang-param lang] [--mode-param mode] [--theme-param theme] [--langs ar,en] [--modes light,dark] [--sizes 360x740,1280x800]
//        [--manifest theme.json] [--out dir] [--no-axe] [--no-perf] [--full-page] [--no-fail]
//
// Output: <out>/results.json, <out>/report.md, <out>/shots/*.jpg. Exit code 0 = every automated item passed, 1 = a failure, 2 = could not run.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '..', '..', '..', 'package.json'));

export const SIZES = [
  { name: '360x740', width: 360, height: 740, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '412x915', width: 412, height: 915, mobile: true },
  { name: '430x932', width: 430, height: 932, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '1280x800', width: 1280, height: 800, mobile: false },
];
/** Lighthouse's "slow 4G" mobile profile: 150 ms RTT, 1.6 Mbps down, 750 kbps up, CPU 4x slower (a mid-range Android). */
export const SLOW_4G = { latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8, cpu: 4 };
export const BUDGET = { fcpMs: 2500, displayFontKB: 48, transferKB: 600 };

export const GATE_ITEMS = [
  ['G1', 'No horizontal overflow (6 sizes)'],
  ['G2', 'No clipped, off-screen or covered controls'],
  ['G3', 'Touch targets >= 44px'],
  ['G4', 'Text >= 14px (12px only in the tab bar)'],
  ['G5', 'Contrast >= 4.5:1 text (3:1 large)'],
  ['G6', 'axe-core: no serious/critical violations'],
  ['G7', `Speed: first render < ${BUDGET.fcpMs / 1000}s on slow 4G + 4x CPU; display font file <= ~40KB`],
  ['G8', 'Coverage: every size x light/dark x ar/en rendered + screenshot reviewed; manifest valid (flows untouched)'],
];

function parseArgs(argv) {
  const a = { urls: [], langs: ['ar', 'en'], modes: ['light', 'dark'], sizes: SIZES.map((s) => s.name), axe: true, perf: true, fail: true, fullPage: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    if (k === '--url') a.urls.push(v());
    else if (k === '--theme') a.theme = v();
    else if (k === '--out') a.out = v();
    else if (k === '--langs') a.langs = v().split(',').filter(Boolean);
    else if (k === '--modes') a.modes = v().split(',').filter(Boolean);
    else if (k === '--sizes') a.sizes = v().split(',').filter(Boolean);
    else if (k === '--lang-param') a.langParam = v();
    else if (k === '--mode-param') a.modeParam = v();
    else if (k === '--theme-param') a.themeParam = v();
    else if (k === '--manifest') a.manifest = v();
    else if (k === '--wait') a.wait = Number(v());
    else if (k === '--no-axe') a.axe = false;
    else if (k === '--no-perf') a.perf = false;
    else if (k === '--no-fail') a.fail = false;
    else if (k === '--full-page') a.fullPage = true;
    else if (k === '--help' || k === '-h') a.help = true;
    else throw new Error(`unknown option ${k}`);
  }
  return a;
}

function withParams(url, params) {
  const entries = Object.entries(params).filter(([k, v]) => k && v);
  if (!entries.length) return url;
  const u = new URL(url);
  for (const [k, v] of entries) u.searchParams.set(k, v);
  return u.href;
}

const slug = (s) => s.replace(/^[a-z]+:\/\/+/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(-60);

/** Runs the gate. `opts` = parsed CLI options; returns the results object (also written to disk). */
export async function runGate(opts) {
  const { chromium } = await import('playwright-core');
  const out = resolve(opts.out ?? join(process.cwd(), 'gate-out', `${opts.theme ?? 'theme'}-${new Date().toISOString().replace(/[:.]/g, '-')}`));
  mkdirSync(join(out, 'shots'), { recursive: true });
  const checks = readFileSync(join(here, 'checks.js'), 'utf8');
  let axeSource = null;
  if (opts.axe) { try { axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch { axeSource = null; } }
  const sizes = SIZES.filter((s) => opts.sizes.includes(s.name));
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const results = { theme: opts.theme ?? null, startedAt: new Date().toISOString(), browser: `msedge ${browser.version()}`, axe: axeSource ? require('axe-core/package.json').version : null,
    sizes: sizes.map((s) => s.name), langs: opts.langs, modes: opts.modes, runs: [], perf: [], manifest: null, errors: [] };

  try {
    for (const url of opts.urls) {
      for (const size of sizes) {
        // bypassCSP: axe-core is injected as an inline script; a store page under a strict policy (script-src 'self', as V-MART's) refused it and the 390x844 runs failed.
        // Only the checking contexts bypass the policy; the speed measurement below loads the page under its real policy.
        const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, isMobile: size.mobile, hasTouch: size.mobile, bypassCSP: true });
        await ctx.addInitScript({ content: checks });
        const page = await ctx.newPage();
        for (const mode of opts.modes) {
          for (const lang of opts.langs) {
            const target = withParams(url, { [opts.langParam ?? '']: lang, [opts.modeParam ?? '']: mode, [opts.themeParam ?? '']: opts.theme });
            const run = { url, target, size: size.name, mode, lang };
            try {
              await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
              await page.goto(target, { waitUntil: 'load', timeout: 60000 });
              await page.waitForTimeout(opts.wait ?? 400);
              await page.evaluate(() => document.fonts && document.fonts.ready);
              run.checks = await page.evaluate((o) => window.__sfGate(o), { viewportWidth: size.width, viewportHeight: size.height });
              run.checks.zoomedOut = (await page.evaluate(() => window.innerWidth)) !== size.width; // the page forced a zoom-out (too wide)
              if (axeSource && size.name === '390x844') {
                await page.addScriptTag({ content: axeSource });
                const ax = await page.evaluate(async () => {
                  const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
                  return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
                });
                run.axe = ax;
              }
              const shot = `shots/${slug(url)}-${size.name}-${mode}-${lang}.jpg`;
              await page.screenshot({ path: join(out, shot), type: 'jpeg', quality: 70, fullPage: opts.fullPage });
              run.shot = shot;
            } catch (e) {
              run.error = String(e && e.message ? e.message : e).split('\n')[0];
              results.errors.push(`${target} ${size.name} ${mode} ${lang}: ${run.error}`);
            }
            results.runs.push(run);
            process.stdout.write(`${run.error ? 'x' : '.'}`);
          }
        }
        await ctx.close();
      }
      if (opts.perf) results.perf.push(await measure(browser, url, opts));
    }
  } finally {
    await browser.close();
  }
  process.stdout.write('\n');

  if (opts.manifest) {
    try {
      const { validateManifest } = await import(pathToFileURL(join(here, '..', 'dist', 'manifest.js')).href);
      const m = JSON.parse(readFileSync(opts.manifest, 'utf8'));
      results.manifest = { file: opts.manifest, ...validateManifest(m) };
    } catch (e) { results.manifest = { file: opts.manifest, ok: false, errors: [String(e.message ?? e)] }; }
  }

  results.summary = summarize(results, opts);
  results.finishedAt = new Date().toISOString();
  writeFileSync(join(out, 'results.json'), JSON.stringify(results, null, 2));
  writeFileSync(join(out, 'report.md'), markdown(results));
  results.outDir = out;
  return results;
}

/** One cold load at 412x915 under slow 4G + 4x CPU, cache off: FCP, LCP, transfer bytes, font bytes. */
async function measure(browser, url, opts) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const r = { url, profile: 'slow 4G (150ms RTT, 1.6Mbps) + 4x CPU, 412x915, cache off', fileUrl: url.startsWith('file:') };
  try {
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: SLOW_4G.latency, downloadThroughput: SLOW_4G.downloadThroughput, uploadThroughput: SLOW_4G.uploadThroughput });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW_4G.cpu });
    const reqs = new Map();
    cdp.on('Network.responseReceived', (e) => { const x = reqs.get(e.requestId) ?? {}; x.url = e.response.url; x.mime = e.response.mimeType; x.type = e.type; reqs.set(e.requestId, x); });
    cdp.on('Network.loadingFinished', (e) => { const x = reqs.get(e.requestId) ?? {}; x.bytes = e.encodedDataLength; reqs.set(e.requestId, x); });
    await page.addInitScript(() => {
      window.__lcp = 0;
      try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch {}
    });
    const t0 = Date.now();
    await page.goto(withParams(url, { [opts.themeParam ?? '']: opts.theme }), { waitUntil: 'load', timeout: 120000 });
    r.loadMs = Date.now() - t0;
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => {
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      const nav = performance.getEntriesByType('navigation')[0];
      const res = performance.getEntriesByType('resource').map((e) => ({ name: e.name, size: e.transferSize || e.encodedBodySize || 0, type: e.initiatorType }));
      return { fcp: fcp ? Math.round(fcp.startTime) : null, lcp: Math.round(window.__lcp) || null, domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : null, resources: res };
    });
    Object.assign(r, { fcpMs: m.fcp, lcpMs: m.lcp, dclMs: m.domContentLoaded });
    const list = [...reqs.values()].filter((x) => x.url);
    r.requests = list.length;
    r.transferBytes = list.reduce((a, x) => a + (x.bytes || 0), 0);
    const fonts = list.filter((x) => x.type === 'Font' || /font|woff/.test(x.mime ?? '') || /\.woff2?($|\?)/.test(x.url));
    // file:// responses report no encoded length to CDP; fall back to the files' own sizes from resource timing
    for (const f of fonts) if (!f.bytes) f.bytes = (m.resources.find((x) => x.name === f.url)?.size) || 0;
    r.fonts = fonts.map((f) => ({ url: f.url.split('/').slice(-1)[0], bytes: f.bytes }));
    if (r.fileUrl) {
      r.note = 'file:// is not throttled by the network emulation; FCP reflects CPU throttling only and transfer sizes are file sizes. Measure a served page for a real G7 verdict.';
      try {
        const sizes = await page.evaluate(async (urls) => Promise.all(urls.map((u) => fetch(u).then((x) => x.arrayBuffer()).then((b) => b.byteLength).catch(() => 0))), fonts.map((f) => f.url));
        r.fonts.forEach((f, i) => { if (!f.bytes) f.bytes = sizes[i]; });
      } catch {}
    }
  } catch (e) {
    r.error = String(e && e.message ? e.message : e).split('\n')[0];
  } finally {
    await ctx.close();
  }
  return r;
}

function summarize(results, opts) {
  const ok = results.runs.filter((r) => r.checks);
  const sum = (f) => ok.reduce((a, r) => a + f(r.checks), 0);
  const axeBad = results.runs.flatMap((r) => (r.axe ?? []).filter((v) => v.impact === 'serious' || v.impact === 'critical'));
  const axeRan = results.runs.some((r) => r.axe);
  const expected = opts.urls.length * results.sizes.length * results.langs.length * results.modes.length;
  const perfBad = results.perf.filter((p) => p.error || p.fcpMs == null || p.fcpMs > BUDGET.fcpMs || (p.fonts ?? []).some((f) => /arabic/.test(f.url) && !/plex/.test(f.url) && f.bytes > BUDGET.displayFontKB * 1024));
  const item = (id, pass, detail) => ({ id, title: GATE_ITEMS.find((g) => g[0] === id)[1], status: pass === null ? 'NOT RUN' : pass === 'review' ? 'REVIEW' : pass ? 'PASS' : 'FAIL', detail });
  const coverageOk = ok.length === expected && results.errors.length === 0;
  const manifestOk = results.manifest ? results.manifest.ok : null;
  return [
    item('G1', sum((c) => (c.hOverflow > 1 || c.zoomedOut ? 1 : 0)) === 0, `${sum((c) => (c.hOverflow > 1 || c.zoomedOut ? 1 : 0))} run(s) with horizontal overflow`),
    item('G2', sum((c) => c.clippedN + c.offscreenN + c.coveredN) === 0, `clipped ${sum((c) => c.clippedN)}, off-screen ${sum((c) => c.offscreenN)}, covered ${sum((c) => c.coveredN)} (under a sticky bar, reachable by scroll: ${sum((c) => c.underStickyN)})`),
    item('G3', sum((c) => c.smallTapN) === 0, `${sum((c) => c.smallTapN)} target(s) under 44px`),
    item('G4', sum((c) => c.smallTextN) === 0, `${sum((c) => c.smallTextN)} text run(s) too small`),
    item('G5', sum((c) => c.contrastN) === 0, `${sum((c) => c.contrastN)} failure(s); ${sum((c) => c.contrastUnknown)} text run(s) over images/gradients not judged`),
    item('G6', axeRan ? axeBad.length === 0 : null, axeRan ? `${axeBad.length} serious/critical violation group(s): ${[...new Set(axeBad.map((v) => v.id))].join(', ') || 'none'}` : 'axe-core not available or --no-axe'),
    item('G7', results.perf.length ? perfBad.length === 0 && !results.perf.every((p) => p.fileUrl) : null,
      results.perf.length ? results.perf.map((p) => `${p.fileUrl ? '[file:// — CPU only] ' : ''}FCP ${p.fcpMs ?? '?'}ms, LCP ${p.lcpMs ?? '?'}ms, ${Math.round((p.transferBytes ?? 0) / 1024)}KB in ${p.requests ?? '?'} requests`).join(' | ') : '--no-perf'),
    item('G8', coverageOk ? (manifestOk === false ? false : 'review') : false,
      `${ok.length}/${expected} combinations rendered${results.errors.length ? `, ${results.errors.length} error(s)` : ''}; screenshots need a person's review` + (results.manifest ? `; manifest ${manifestOk ? 'valid' : 'INVALID: ' + results.manifest.errors.join('; ')}` : '; no --manifest given')),
  ];
}

function markdown(r) {
  const L = [];
  L.push(`# Store theme quality gate (VC-STD-43)${r.theme ? ` — theme \`${r.theme}\`` : ''}`, '');
  L.push(`${r.browser}, axe-core ${r.axe ?? 'not run'}; ${r.startedAt} → ${r.finishedAt}`, '');
  L.push('| Item | What | Result | Detail |', '|---|---|---|---|');
  for (const s of r.summary) L.push(`| ${s.id} | ${s.title} | **${s.status}** | ${s.detail.replace(/\|/g, '\\|')} |`);
  L.push('', '## Every run', '', '| Page | Size | Mode | Lang | Overflow px | Clipped | Off-screen | Covered | Tap<44 | Text<14 | Contrast | axe serious+ | Screenshot |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const x of r.runs) {
    const c = x.checks;
    const axe = x.axe ? x.axe.filter((v) => v.impact === 'serious' || v.impact === 'critical').length : '';
    if (!c) { L.push(`| ${x.url} | ${x.size} | ${x.mode} | ${x.lang} | error: ${x.error} |||||||||`); continue; }
    L.push(`| ${x.url.split('/').slice(-1)[0] || x.url} | ${x.size} | ${x.mode} | ${x.lang} | ${c.hOverflow} | ${c.clippedN} | ${c.offscreenN} | ${c.coveredN} | ${c.smallTapN} | ${c.smallTextN} | ${c.contrastN} | ${axe} | [jpg](${x.shot}) |`);
  }
  if (r.perf.length) {
    L.push('', '## Speed', '', '| Page | FCP ms | LCP ms | Load ms | Requests | Transfer KB | Fonts | Note |', '|---|---|---|---|---|---|---|---|');
    for (const p of r.perf) L.push(`| ${p.url} | ${p.fcpMs ?? ''} | ${p.lcpMs ?? ''} | ${p.loadMs ?? ''} | ${p.requests ?? ''} | ${Math.round((p.transferBytes ?? 0) / 1024)} | ${(p.fonts ?? []).map((f) => `${f.url} ${Math.round(f.bytes / 1024)}KB`).join(', ')} | ${p.error ?? p.note ?? ''} |`);
  }
  const firstFindings = r.runs.filter((x) => x.checks && (x.checks.smallTapN || x.checks.smallTextN || x.checks.contrastN || x.checks.clippedN || x.checks.coveredN || x.checks.offscreenN)).slice(0, 12);
  if (firstFindings.length) {
    L.push('', '## Examples (first runs with findings)', '');
    for (const x of firstFindings) {
      const c = x.checks;
      L.push(`- **${x.size} ${x.mode} ${x.lang}** ${x.url}`);
      for (const [k, list] of [['tap', c.smallTap], ['text', c.smallText], ['contrast', c.contrast], ['clipped', c.clipped], ['covered', c.covered], ['off-screen', c.offscreen]])
        if (list && list.length) L.push(`  - ${k}: ${list.slice(0, 4).map((s) => '`' + s.replace(/`/g, "'") + '`').join(', ')}`);
    }
  }
  const axeAll = r.runs.flatMap((x) => (x.axe ?? []).map((v) => ({ ...v, where: `${x.mode} ${x.lang}` })));
  if (axeAll.length) {
    L.push('', '## axe-core violations (390x844)', '', '| Rule | Impact | Nodes | Where | Help |', '|---|---|---|---|---|');
    for (const v of axeAll) L.push(`| ${v.id} | ${v.impact} | ${v.nodes} | ${v.where} | ${v.help.replace(/\|/g, '\\|')} |`);
  }
  L.push('', '## Limits of this gate', '',
    '- Contrast is computed from CSS colours; text over images or gradients is counted, not judged. axe-core also checks contrast with its own rules.',
    '- "Covered" tests the centre point of each control; controls under a sticky bar are listed separately (reachable by scrolling).',
    '- Speed is a lab number in desktop Edge with network + CPU throttling, not a real phone; file:// pages are not network-throttled.',
    '- A real mid-range Android and a person reviewing the screenshots are still required (G8).', '');
  return L.join('\n');
}

// ------------------------------------------------------------------ CLI
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  if (opts.help || !opts.urls.length) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 12).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(opts.help ? 0 : 2);
  }
  try {
    const r = await runGate(opts);
    for (const s of r.summary) console.log(`${s.id} ${s.status.padEnd(7)} ${s.title} — ${s.detail}`);
    console.log(`report: ${join(r.outDir, 'report.md')}`);
    const failed = r.summary.some((s) => s.status === 'FAIL');
    process.exit(failed && opts.fail ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
}
