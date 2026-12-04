// The small browser runtime of the store foundation: no framework, no dependency, works in a React app (call from useEffect and keep the
// returned handle for cleanup) and in a server-rendered page (load dist/browser/storefront.iife.js and call VCStorefront.autoInit()).
//
//   sheet   — bottom sheet: open/close, Esc, the phone's back button (one history entry per open sheet), focus kept inside, scroll lock
//   stepper — the quantity control: −/+ buttons, bounds, live value for screen readers
//   toast   — a short message with an optional «تراجع / Undo» action
//   sticky  — publishes the height of the sticky cart bar/dock as a CSS variable so content can pad itself (--sf-sticky-h)
//
// Markup is plain HTML with the sf-* classes (README «Markup»); the runtime only adds behaviour and ARIA state.

type Cleanup = () => void;

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ sheet ------------------------------------------------------------------ */

export interface SheetOptions {
  /** Called after the sheet has closed (by any means). */
  onClose?: (reason: 'esc' | 'back' | 'backdrop' | 'api') => void;
  /** Add a history entry so the phone's back button closes the sheet (default true). */
  history?: boolean;
  /** Element to focus when opened (default: the first focusable inside, else the sheet). */
  initialFocus?: HTMLElement | null;
}

export interface SheetHandle {
  close(reason?: 'esc' | 'back' | 'backdrop' | 'api'): void;
  readonly isOpen: boolean;
}

const openSheets: { el: HTMLElement; handle: SheetHandle; token: string; history: boolean }[] = [];
let popListening = false;
let tokenSeq = 0;

function onPop(ev: PopStateEvent): void {
  // The back button removed our entry: close the top sheet whose entry is gone.
  const top = openSheets[openSheets.length - 1];
  if (!top || !top.history) return;
  const state = ev.state as { sfSheet?: string } | null;
  if (!state || state.sfSheet !== top.token) top.handle.close('back');
}

/**
 * Opens a bottom sheet. The element is the `.sf-sheet` (with role="dialog" and aria-labelledby in the markup); its backdrop is the
 * previous sibling `.sf-sheet-backdrop` if present. Returns a handle; calling open on an already open sheet returns the same handle.
 */
export function openSheet(el: HTMLElement, opts: SheetOptions = {}): SheetHandle {
  const existing = openSheets.find((s) => s.el === el);
  if (existing) return existing.handle;

  const opener = document.activeElement as HTMLElement | null;
  const backdrop = el.previousElementSibling instanceof HTMLElement && el.previousElementSibling.classList.contains('sf-sheet-backdrop') ? el.previousElementSibling : null;
  const useHistory = opts.history !== false && typeof history !== 'undefined' && typeof history.pushState === 'function';
  const token = `sf${++tokenSeq}`;
  let open = true;

  el.hidden = false;
  if (backdrop) backdrop.hidden = false;
  el.setAttribute('aria-modal', 'true');
  if (!el.getAttribute('role')) el.setAttribute('role', 'dialog');
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  document.documentElement.classList.add('sf-scroll-lock');
  // next frame: lets the transition run from the closed state
  requestAnimationFrame(() => { if (open) { el.setAttribute('data-open', ''); backdrop?.setAttribute('data-open', ''); } });

  const onKey = (e: KeyboardEvent) => {
    if (openSheets[openSheets.length - 1]?.el !== el) return;
    if (e.key === 'Escape') { e.preventDefault(); handle.close('esc'); return; }
    if (e.key === 'Tab') {
      const f = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
      if (f.length === 0) { e.preventDefault(); el.focus(); return; }
      const first = f[0]!, last = f[f.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  const onBackdrop = () => handle.close('backdrop');
  const onCloseClick = (e: Event) => {
    const t = e.target as Element | null;
    if (t && t.closest('[data-sf-close]') && el.contains(t)) handle.close('api');
  };
  document.addEventListener('keydown', onKey);
  backdrop?.addEventListener('click', onBackdrop);
  el.addEventListener('click', onCloseClick);

  const handle: SheetHandle = {
    get isOpen() { return open; },
    close(reason = 'api') {
      if (!open) return;
      open = false;
      const i = openSheets.findIndex((s) => s.el === el);
      const entry = openSheets[i];
      if (i >= 0) openSheets.splice(i, 1);
      document.removeEventListener('keydown', onKey);
      backdrop?.removeEventListener('click', onBackdrop);
      el.removeEventListener('click', onCloseClick);
      el.removeAttribute('data-open');
      backdrop?.removeAttribute('data-open');
      const finish = () => { el.hidden = true; if (backdrop) backdrop.hidden = true; };
      if (reducedMotion()) finish(); else setTimeout(finish, 220);
      if (openSheets.length === 0) document.documentElement.classList.remove('sf-scroll-lock');
      // Closed by our UI while our entry is on top: remove it so «back» does not land on a dead entry.
      if (entry?.history && reason !== 'back' && (history.state as { sfSheet?: string } | null)?.sfSheet === token) history.back();
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
      opts.onClose?.(reason);
    },
  };

  openSheets.push({ el, handle, token, history: useHistory });
  if (useHistory) {
    history.pushState({ ...(history.state as object | null), sfSheet: token }, '');
    if (!popListening) { addEventListener('popstate', onPop); popListening = true; }
  }
  const target = opts.initialFocus ?? el.querySelector<HTMLElement>('[autofocus]') ?? el.querySelector<HTMLElement>(FOCUSABLE) ?? el;
  target.focus();
  return handle;
}

/** Closes a sheet opened with openSheet (no-op otherwise). */
export function closeSheet(el: HTMLElement): void {
  openSheets.find((s) => s.el === el)?.handle.close('api');
}

/* ----------------------------------------------------------------- stepper ----------------------------------------------------------------- */

export interface StepperOptions {
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  /** Called with the new value after every change by the user or set(). */
  onChange?: (value: number) => void;
  /** Text for screen readers, e.g. (n) => `الكمية ${n}`. */
  label?: (value: number) => string;
}

export interface StepperHandle {
  get(): number;
  set(value: number): void;
  destroy(): void;
}

/**
 * Wires a `.sf-stepper`: children `[data-sf-dec]`, `[data-sf-inc]` (buttons) and `[data-sf-value]` (output). Bounds come from options or
 * data-min / data-max / data-step / data-value on the element.
 */
export function initStepper(el: HTMLElement, opts: StepperOptions = {}): StepperHandle {
  const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d);
  const min = opts.min ?? num(el.dataset.min, 0);
  const max = opts.max ?? num(el.dataset.max, 99);
  const step = opts.step ?? num(el.dataset.step, 1);
  let value = Math.min(max, Math.max(min, opts.value ?? num(el.dataset.value, min)));
  const dec = el.querySelector<HTMLButtonElement>('[data-sf-dec]');
  const inc = el.querySelector<HTMLButtonElement>('[data-sf-inc]');
  const out = el.querySelector<HTMLElement>('[data-sf-value]');
  if (out) { out.setAttribute('aria-live', 'polite'); out.setAttribute('aria-atomic', 'true'); }

  const render = () => {
    const decimals = (String(step).split('.')[1] ?? '').length;
    if (out) {
      out.textContent = value.toFixed(decimals);
      if (opts.label) out.setAttribute('aria-label', opts.label(value));
    }
    el.dataset.value = String(value);
    if (dec) dec.disabled = value <= min;
    if (inc) inc.disabled = value >= max;
  };
  const change = (v: number) => {
    const next = Math.min(max, Math.max(min, Math.round(v / step) * step));
    const fixed = Number(next.toFixed(6));
    if (fixed === value) return;
    value = fixed;
    render();
    opts.onChange?.(value);
    el.dispatchEvent(new CustomEvent('sf-change', { detail: { value }, bubbles: true }));
  };
  const onDec = () => change(value - step);
  const onInc = () => change(value + step);
  dec?.addEventListener('click', onDec);
  inc?.addEventListener('click', onInc);
  render();
  return {
    get: () => value,
    set: (v: number) => change(v),
    destroy() { dec?.removeEventListener('click', onDec); inc?.removeEventListener('click', onInc); },
  };
}

/* ------------------------------------------------------------------ toast ------------------------------------------------------------------ */

export interface ToastOptions {
  /** Text of the action button, e.g. «تراجع» / «Undo». */
  actionLabel?: string;
  onAction?: () => void;
  /** Milliseconds before it hides (default 5000; with an action at least 6000, WCAG 2.2.1 gives time to react). */
  duration?: number;
  /** Where toasts stack (default: a `.sf-toaster` created at the end of the `.sf` root or body). */
  region?: HTMLElement;
  tone?: 'default' | 'ok' | 'bad';
}

export interface ToastHandle {
  dismiss(): void;
}

function toaster(): HTMLElement {
  let r = document.querySelector<HTMLElement>('.sf-toaster');
  if (!r) {
    r = document.createElement('div');
    r.className = 'sf-toaster';
    r.setAttribute('role', 'status');
    r.setAttribute('aria-live', 'polite');
    (document.querySelector('.sf') ?? document.body).appendChild(r);
  }
  return r;
}

/** Shows a toast. Hovering or focusing it pauses the timer. */
export function toast(message: string, opts: ToastOptions = {}): ToastHandle {
  const region = opts.region ?? toaster();
  const el = document.createElement('div');
  el.className = 'sf-toast' + (opts.tone && opts.tone !== 'default' ? ` sf-toast--${opts.tone}` : '');
  const msg = document.createElement('span');
  msg.className = 'sf-toast__msg';
  msg.textContent = message;
  el.appendChild(msg);
  let done = false;
  const dismiss = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    el.removeAttribute('data-open');
    setTimeout(() => el.remove(), reducedMotion() ? 0 : 200);
  };
  if (opts.actionLabel && opts.onAction) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sf-toast__action';
    b.textContent = opts.actionLabel;
    b.addEventListener('click', () => { opts.onAction?.(); dismiss(); });
    el.appendChild(b);
  }
  const ms = Math.max(opts.duration ?? 5000, opts.actionLabel ? 6000 : 0);
  let timer = setTimeout(dismiss, ms);
  const pause = () => clearTimeout(timer);
  const resume = () => { if (!done) { clearTimeout(timer); timer = setTimeout(dismiss, 2500); } };
  el.addEventListener('mouseenter', pause);
  el.addEventListener('focusin', pause);
  el.addEventListener('mouseleave', resume);
  el.addEventListener('focusout', resume);
  region.appendChild(el);
  requestAnimationFrame(() => { if (!done) el.setAttribute('data-open', ''); });
  return { dismiss };
}

/* ------------------------------------------------------------- sticky height ------------------------------------------------------------- */

/**
 * Keeps `varName` (default --sf-sticky-h) on `target` (default <html>) equal to the element's height, so the page can reserve room under
 * a sticky cart bar/dock: `padding-block-end: var(--sf-sticky-h)`. Returns a function that stops it.
 */
export function publishStickyHeight(el: HTMLElement, varName = '--sf-sticky-h', target: HTMLElement = document.documentElement): Cleanup {
  const set = () => target.style.setProperty(varName, `${Math.ceil(el.getBoundingClientRect().height)}px`);
  set();
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); target.style.removeProperty(varName); };
  }
  addEventListener('resize', set);
  return () => { removeEventListener('resize', set); target.style.removeProperty(varName); };
}

/* ---------------------------------------------------------------- autoInit ---------------------------------------------------------------- */

/**
 * Declarative wiring for server-rendered pages:
 *   [data-sf-stepper]            → initStepper (fires `sf-change` events)
 *   [data-sf-open="<sheet id>"]  → click opens that sheet
 *   [data-sf-sticky]             → publishStickyHeight
 * Safe to call again after inserting HTML (elements are marked once). Returns a cleanup for everything it wired.
 */
export function autoInit(root: ParentNode = document): Cleanup {
  const cleanups: Cleanup[] = [];
  root.querySelectorAll<HTMLElement>('[data-sf-stepper]:not([data-sf-ready])').forEach((el) => {
    el.setAttribute('data-sf-ready', '');
    const h = initStepper(el);
    cleanups.push(() => { h.destroy(); el.removeAttribute('data-sf-ready'); });
  });
  root.querySelectorAll<HTMLElement>('[data-sf-open]:not([data-sf-ready])').forEach((btn) => {
    btn.setAttribute('data-sf-ready', '');
    const click = () => {
      const sheet = document.getElementById(btn.dataset.sfOpen ?? '');
      if (sheet) openSheet(sheet);
    };
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', click);
    cleanups.push(() => { btn.removeEventListener('click', click); btn.removeAttribute('data-sf-ready'); });
  });
  root.querySelectorAll<HTMLElement>('[data-sf-sticky]:not([data-sf-ready])').forEach((el) => {
    el.setAttribute('data-sf-ready', '');
    const stop = publishStickyHeight(el, el.dataset.sfSticky || undefined);
    cleanups.push(() => { stop(); el.removeAttribute('data-sf-ready'); });
  });
  return () => cleanups.forEach((c) => c());
}
