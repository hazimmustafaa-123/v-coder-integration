#!/usr/bin/env node
// Self-test of the quality gate, so we know it works before trusting it on a product:
//   1. fixtures/bad.html  — a page with each failure once: the gate MUST report G1–G6 as FAIL and name each problem.
//   2. demo/index.html    — the package's own demo, all 6 sizes x light/dark x ar/en: the gate MUST pass G1–G6 (and G8 = REVIEW).
//   3. the approved concept page (store-themes/system/store-theme-system.html), if present: run and summarise only (it is a review
//      document with mock phones, not a store, so findings there are expected and do not fail the self-test).
//
//   node packages/storefront/gate/selftest.mjs [--concept <path to store-theme-system.html>] [--out dir]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runGate } from './gate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = resolve(opt('--out', join(here, '..', 'gate-out', 'selftest')));
const concept = opt('--concept', 'C:/Users/NOUR SOFT/gym/store-themes/system/store-theme-system.html');
mkdirSync(out, { recursive: true });

const problems = [];
const expect = (cond, msg) => { if (!cond) problems.push(msg); console.log(`${cond ? 'ok  ' : 'FAIL'} ${msg}`); };
const status = (r, id) => r.summary.find((s) => s.id === id).status;

console.log('\n== 1. fixtures/bad.html (must fail)');
const bad = await runGate({ urls: [pathToFileURL(join(here, 'fixtures', 'bad.html')).href], theme: 'fixture', langs: ['ar'], modes: ['light'], sizes: ['390x844', '1280x800'], axe: true, perf: false, out: join(out, 'bad') });
const b = bad.runs[0].checks;
expect(status(bad, 'G1') === 'FAIL' && b.hOverflow > 400, `G1 detects the 900px block (overflow ${b.hOverflow}px)`);
expect(status(bad, 'G2') === 'FAIL' && b.clipped.some((s) => s.includes('مقصوص')), 'G2 detects the clipped button');
expect(b.covered.some((s) => s.includes('متغطي')), 'G2 detects the covered button');
expect(status(bad, 'G3') === 'FAIL' && b.smallTap.some((s) => s.includes('tiny') && s.includes('30x30')), 'G3 detects the 30x30 button');
expect(status(bad, 'G4') === 'FAIL' && b.smallText.some((s) => s.startsWith('11px')), 'G4 detects 11px text');
expect(!b.smallText.some((s) => s.includes('مسموح')), 'G4 allows 12px inside .sf-tabbar');
expect(status(bad, 'G5') === 'FAIL' && b.contrast.some((s) => s.includes('نص باهت')), 'G5 detects the faint text');
expect(status(bad, 'G6') === 'FAIL', `G6 axe reports serious/critical issues (${bad.runs[0].axe ? bad.runs[0].axe.map((v) => v.id).join(', ') : 'axe not run at this size'})`);

console.log('\n== 2. demo/index.html (must pass)');
const demoUrl = pathToFileURL(join(here, '..', 'demo', 'index.html')).href;
if (!existsSync(join(here, '..', 'dist', 'css', 'storefront.css'))) { console.error('build first: pnpm run build'); process.exit(2); }
const demos = [];
for (const theme of ['market', 'soiree', 'counter']) {
  const r = await runGate({ urls: [demoUrl], theme, themeParam: 'theme', langParam: 'lang', modeParam: 'mode', langs: ['ar', 'en'], modes: ['light', 'dark'], sizes: ['360x740', '390x844', '412x915', '430x932', '768x1024', '1280x800'], axe: true, perf: theme === 'market', out: join(out, `demo-${theme}`) });
  demos.push(r);
  for (const id of ['G1', 'G2', 'G3', 'G4', 'G5', 'G6']) expect(status(r, id) === 'PASS', `demo ${theme}: ${id} PASS (${r.summary.find((s) => s.id === id).detail})`);
  expect(status(r, 'G8') === 'REVIEW', `demo ${theme}: G8 all ${r.runs.length} combinations rendered`);
}

let conceptRun = null;
if (existsSync(concept)) {
  console.log('\n== 3. concept page (summary only)');
  conceptRun = await runGate({ urls: [pathToFileURL(concept).href], theme: 'concept', langs: ['ar'], modes: ['light', 'dark'], sizes: ['360x740', '390x844', '412x915', '430x932', '768x1024', '1280x800'], axe: true, perf: true, out: join(out, 'concept') });
  for (const s of conceptRun.summary) console.log(`     ${s.id} ${s.status.padEnd(7)} ${s.detail}`);
} else console.log(`\n== 3. concept page not found at ${concept} (skipped)`);

const summary = { at: new Date().toISOString(), passed: problems.length === 0, problems,
  bad: bad.summary, demos: demos.map((d) => ({ theme: d.theme, summary: d.summary, perf: d.perf })), concept: conceptRun ? { summary: conceptRun.summary, perf: conceptRun.perf } : null };
writeFileSync(join(out, 'selftest.json'), JSON.stringify(summary, null, 2));
console.log(`\n${problems.length === 0 ? 'SELF-TEST PASSED' : `SELF-TEST FAILED (${problems.length})`} — ${join(out, 'selftest.json')}`);
process.exit(problems.length === 0 ? 0 : 1);
