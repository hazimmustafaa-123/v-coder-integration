// In-page checks of the VC-STD-43 quality gate. Injected into every page the gate opens; `window.__sfGate(opts)` returns the findings for
// the current viewport. Generalised from the size audits of 2026-12 (audit-checks-v2.js): same overflow/clipped/covered/tap/text logic,
// plus a computed-colour contrast check and the tab-bar 12px exception.
//
// Honest limits (also in README): contrast is computed from CSS colours only — text over images or gradients is counted as "unknown",
// not passed or failed; `covered` uses the element's centre point only; text size is the computed font-size, not the rendered x-height.
window.__sfGate = function (opts) {
  opts = Object.assign({ minTap: 44, minFont: 14, smallFontAllowed: 12, smallFontScope: '.sf-tabbar, [data-sf-allow-small]', ignore: '[data-gate-ignore]', max: 15 }, opts || {});
  // With mobile emulation a too-wide page zooms out and innerWidth grows to fit it, hiding the overflow: use the configured width.
  const vw = opts.viewportWidth || window.innerWidth, vh = opts.viewportHeight || window.innerHeight;
  const rw = window.innerWidth, rh = window.innerHeight; // the real (possibly zoomed-out) viewport, for hit-testing
  const de = document.documentElement;
  const ignored = (el) => !!(opts.ignore && el.closest(opts.ignore));
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const desc = (el) => {
    const t = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 32);
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls}${t ? ` "${t}"` : ''}`;
  };
  const isFixed = (el) => { for (let p = el; p && p !== document.body; p = p.parentElement) { const pos = getComputedStyle(p).position; if (pos === 'fixed' || pos === 'sticky') return true; } return false; };

  // ------------------------------------------------------------ colour helpers
  const parse = (c) => {
    const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(c);
    if (!m) return null;
    let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  };
  const over = (top, bottom) => { const a = top[3]; return [top[0] * a + bottom[0] * (1 - a), top[1] * a + bottom[1] * (1 - a), top[2] * a + bottom[2] * (1 - a), 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const canvas = (() => { for (const el of [document.body, de]) { const c = el && parse(getComputedStyle(el).backgroundColor); if (c && c[3] > 0) return over(c, [255, 255, 255, 1]); } return [255, 255, 255, 1]; })();
  // Effective background behind `el`: composite the background colours of its ancestors; null when an image/gradient is in the way.
  const bgOf = (el) => {
    const layers = [];
    for (let p = el; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = parse(s.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let acc = canvas;
    for (let i = layers.length - 1; i >= 0; i--) acc = over(layers[i], acc);
    return acc;
  };

  const res = { vw, vh, dpr: window.devicePixelRatio, lang: de.lang, dir: de.dir || getComputedStyle(de).direction, hOverflow: Math.max(0, Math.max(de.scrollWidth, document.body ? document.body.scrollWidth : 0) - vw) };
  const dialogs = [...document.querySelectorAll('[role=dialog][aria-modal=true],dialog[open]')].filter(visible);
  const scope = dialogs.length ? dialogs[dialogs.length - 1] : document.body;
  res.scope = dialogs.length ? 'dialog:' + desc(scope) : 'page';

  // ------------------------------------------------------------ controls: offscreen / clipped / covered / tap size
  const inter = [...scope.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=menuitem],[role=switch],[role=checkbox],[role=radio],[tabindex]:not([tabindex="-1"])')]
    .filter((el) => visible(el) && !ignored(el));
  const offscreen = [], covered = [], smallTap = [], clipped = [];
  for (const el of inter) {
    const r = el.getBoundingClientRect();
    let scroller = null, clipper = null;
    for (let p = el.parentElement; p && p !== de; p = p.parentElement) {
      const s = getComputedStyle(p), pr = p.getBoundingClientRect();
      if (/(auto|scroll)/.test(s.overflowX + s.overflowY)) scroller = scroller || p;
      else if (/(hidden|clip)/.test(s.overflowX + s.overflowY) && !clipper && !scroller) {
        const cutX = /(hidden|clip)/.test(s.overflowX) && (r.left < pr.left - 2 || r.right > pr.right + 2);
        const cutY = /(hidden|clip)/.test(s.overflowY) && (r.top < pr.top - 2 || r.bottom > pr.bottom + 2);
        if (cutX || cutY) clipper = p;
      }
    }
    // a visually-hidden native input inside a label is operated through the label
    const viaLabel = el.tagName === 'INPUT' && /checkbox|radio/.test(el.type) && el.closest('label');
    if (clipper && !viaLabel && !/visually-hidden|sr-only/.test(el.className)) clipped.push(desc(el) + ' cut by ' + desc(clipper));
    const outH = r.right > rw + 1 || r.left < -1;
    if (outH && !scroller && !isFixed(el)) offscreen.push(`${desc(el)} @${Math.round(r.left)}..${Math.round(r.right)}`);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let inScrollerView = true;
    if (scroller) { const sr = scroller.getBoundingClientRect(); inScrollerView = cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom; }
    if (inScrollerView && !viaLabel && cx >= 0 && cx < rw && cy >= 0 && cy < rh) {
      const hit = document.elementFromPoint(cx, cy);
      if (hit && !el.contains(hit) && !hit.contains(el) && !(el.labels && [...el.labels].some((l) => l.contains(hit)))) {
        // an element under a sticky bar is reachable by scrolling; report it, flagged, so a reviewer can judge
        covered.push(desc(el) + ' under ' + desc(hit) + (isFixed(hit) ? ' (sticky/fixed: scroll reaches it)' : ''));
      }
    }
    const inlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
    let box = r;
    if (viaLabel) box = el.closest('label').getBoundingClientRect();
    if (!inlineLink && Math.min(box.width, box.height) < opts.minTap - 0.5) smallTap.push(`${desc(viaLabel ? el.closest('label') : el)} ${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  const coveredReal = covered.filter((c) => !c.endsWith('scroll reaches it)'));

  // ------------------------------------------------------------ text: size and contrast
  const smallText = [], smallBySize = {}, contrastFail = [];
  let textCount = 0, contrastUnknown = 0;
  const seen = new Set();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!p || seen.has(p) || !n.textContent.trim()) continue;
    seen.add(p);
    if (ignored(p) || p.closest('[aria-hidden=true],script,style,noscript,svg,option')) continue;
    if (!visible(p)) continue;
    const s = getComputedStyle(p);
    if (s.clip === 'rect(0px, 0px, 0px, 0px)' || (p.getBoundingClientRect().width <= 1 && s.overflow === 'hidden')) continue; // visually hidden
    textCount++;
    const fs = parseFloat(s.fontSize);
    const allowed = p.closest(opts.smallFontScope) ? opts.smallFontAllowed : opts.minFont;
    if (fs < allowed - 0.01) {
      const k = String(Math.round(fs * 10) / 10);
      smallBySize[k] = (smallBySize[k] || 0) + 1;
      if (smallText.length < opts.max) smallText.push(`${k}px "${n.textContent.trim().slice(0, 28)}" in ${desc(p).slice(0, 40)}`);
    }
    const fg = parse(s.color);
    const bg = bgOf(p);
    if (!fg || !bg) { contrastUnknown++; continue; }
    const r = ratio(over(fg, bg), bg);
    const large = fs >= 24 || (fs >= 18.66 && Number(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    if (r < need - 0.005) contrastFail.push(`${r.toFixed(2)}<${need} "${n.textContent.trim().slice(0, 24)}" ${s.color} on rgb(${bg.slice(0, 3).map(Math.round).join(',')}) ${desc(p).slice(0, 36)}`);
  }

  res.controls = inter.length;
  res.offscreenN = offscreen.length; res.offscreen = offscreen.slice(0, opts.max);
  res.clippedN = clipped.length; res.clipped = clipped.slice(0, opts.max);
  res.coveredN = coveredReal.length; res.covered = coveredReal.slice(0, opts.max); res.underStickyN = covered.length - coveredReal.length;
  res.smallTapN = smallTap.length; res.smallTap = smallTap.slice(0, opts.max);
  res.textCount = textCount;
  res.smallTextN = Object.values(smallBySize).reduce((a, b) => a + b, 0); res.smallText = smallText; res.smallBySize = smallBySize;
  res.contrastN = contrastFail.length; res.contrast = contrastFail.slice(0, opts.max); res.contrastUnknown = contrastUnknown;
  return res;
};
