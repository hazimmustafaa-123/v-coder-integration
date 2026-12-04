// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { autoInit, closeSheet, initStepper, openSheet, publishStickyHeight, toast } from '@v-coder/storefront/runtime';

beforeEach(() => {
  document.body.innerHTML = '';
  document.documentElement.className = '';
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(() => cb(0), 0));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const sheetHtml = `<div class="sf"><button id="launcher">open</button>
  <div class="sf-sheet-backdrop" hidden></div>
  <div class="sf-sheet" id="s" role="dialog" aria-labelledby="t" hidden><h2 id="t">Title</h2><button id="a">A</button><button id="b" data-sf-close>Close</button></div></div>`;

describe('sheet', () => {
  it('opens, focuses inside, locks scroll, closes on Esc and returns focus', () => {
    document.body.innerHTML = sheetHtml;
    const launcher = document.getElementById('launcher')!;
    launcher.focus();
    const el = document.getElementById('s')!;
    const onClose = vi.fn();
    const h = openSheet(el, { onClose, history: false });
    expect(el.hidden).toBe(false);
    expect(el.getAttribute('aria-modal')).toBe('true');
    expect(document.documentElement.classList.contains('sf-scroll-lock')).toBe(true);
    expect(document.activeElement?.id).toBe('a');
    vi.advanceTimersByTime(1);
    expect(el.hasAttribute('data-open')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(h.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledWith('esc');
    expect(document.documentElement.classList.contains('sf-scroll-lock')).toBe(false);
    expect(document.activeElement).toBe(launcher);
    vi.advanceTimersByTime(300);
    expect(el.hidden).toBe(true);
  });
  it('closes from the backdrop and from a [data-sf-close] button', () => {
    document.body.innerHTML = sheetHtml;
    const el = document.getElementById('s')!;
    const f = vi.fn();
    openSheet(el, { onClose: f, history: false });
    (el.previousElementSibling as HTMLElement).click();
    expect(f).toHaveBeenLastCalledWith('backdrop');
    openSheet(el, { onClose: f, history: false });
    document.getElementById('b')!.click();
    expect(f).toHaveBeenLastCalledWith('api');
  });
  it('adds a history entry and closes on the back button (popstate)', () => {
    document.body.innerHTML = sheetHtml;
    const el = document.getElementById('s')!;
    const push = vi.spyOn(history, 'pushState');
    const f = vi.fn();
    openSheet(el, { onClose: f });
    expect(push).toHaveBeenCalledTimes(1);
    expect((push.mock.calls[0]![0] as { sfSheet: string }).sfSheet).toMatch(/^sf\d+$/);
    window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    expect(f).toHaveBeenCalledWith('back');
  });
  it('keeps Tab inside the sheet', () => {
    document.body.innerHTML = sheetHtml;
    const el = document.getElementById('s')!;
    openSheet(el, { history: false });
    // happy-dom has no layout: make the buttons count as visible
    for (const b of el.querySelectorAll('button')) Object.defineProperty(b, 'offsetParent', { get: () => el });
    document.getElementById('b')!.focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    expect(document.activeElement?.id).toBe('a');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }));
    expect(document.activeElement?.id).toBe('b');
    closeSheet(el);
  });
});

describe('stepper', () => {
  const html = `<div class="sf-stepper" data-sf-stepper data-min="0" data-max="3" data-value="1">
    <button type="button" data-sf-dec aria-label="less">−</button><output data-sf-value></output><button type="button" data-sf-inc aria-label="more">+</button></div>`;
  it('steps within bounds, disables at the ends and fires sf-change', () => {
    document.body.innerHTML = html;
    const el = document.querySelector<HTMLElement>('[data-sf-stepper]')!;
    const seen: number[] = [];
    el.addEventListener('sf-change', (e) => seen.push((e as CustomEvent).detail.value));
    const h = initStepper(el, { label: (n) => `qty ${n}` });
    const [dec, inc] = [el.querySelector<HTMLButtonElement>('[data-sf-dec]')!, el.querySelector<HTMLButtonElement>('[data-sf-inc]')!];
    const out = el.querySelector('output')!;
    expect(out.textContent).toBe('1');
    expect(out.getAttribute('aria-live')).toBe('polite');
    inc.click(); inc.click(); inc.click();
    expect(h.get()).toBe(3);
    expect(inc.disabled).toBe(true);
    dec.click(); dec.click(); dec.click(); dec.click();
    expect(h.get()).toBe(0);
    expect(dec.disabled).toBe(true);
    expect(seen).toEqual([2, 3, 2, 1, 0]);
    expect(out.getAttribute('aria-label')).toBe('qty 0');
  });
  it('supports decimal steps (sold by weight)', () => {
    document.body.innerHTML = html;
    const el = document.querySelector<HTMLElement>('[data-sf-stepper]')!;
    const h = initStepper(el, { step: 0.25, min: 0.25, max: 5, value: 0.5 });
    el.querySelector<HTMLButtonElement>('[data-sf-inc]')!.click();
    expect(h.get()).toBe(0.75);
    expect(el.querySelector('output')!.textContent).toBe('0.75');
    h.set(99);
    expect(h.get()).toBe(5);
  });
});

describe('toast', () => {
  it('shows a message, runs undo, and hides', () => {
    document.body.innerHTML = '<div class="sf"></div>';
    const undo = vi.fn();
    toast('Removed', { actionLabel: 'Undo', onAction: undo });
    const region = document.querySelector('.sf .sf-toaster')!;
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toContain('Removed');
    region.querySelector<HTMLButtonElement>('.sf-toast__action')!.click();
    expect(undo).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(300);
    expect(region.querySelector('.sf-toast')).toBeNull();
  });
  it('gives at least 6 s when there is an action', () => {
    document.body.innerHTML = '<div class="sf"></div>';
    toast('x', { actionLabel: 'Undo', onAction: () => {}, duration: 1000 });
    vi.advanceTimersByTime(5000);
    expect(document.querySelector('.sf-toast')).not.toBeNull();
    vi.advanceTimersByTime(1500);
    expect(document.querySelector('.sf-toast')).toBeNull();
  });
});

describe('sticky height + autoInit', () => {
  it('publishes the height as a CSS variable and removes it on cleanup', () => {
    document.body.innerHTML = '<div class="sf-dock">x</div>';
    const el = document.querySelector<HTMLElement>('.sf-dock')!;
    el.getBoundingClientRect = () => ({ height: 71.2 }) as DOMRect;
    const stop = publishStickyHeight(el);
    expect(document.documentElement.style.getPropertyValue('--sf-sticky-h')).toBe('72px');
    stop();
    expect(document.documentElement.style.getPropertyValue('--sf-sticky-h')).toBe('');
  });
  it('autoInit wires steppers, sheet launchers and sticky bars once', () => {
    document.body.innerHTML = sheetHtml.replace('<button id="launcher">', '<button id="launcher" data-sf-open="s">') +
      '<div class="sf-stepper" data-sf-stepper data-value="2"><button data-sf-dec></button><output data-sf-value></output><button data-sf-inc></button></div><div data-sf-sticky></div>';
    const stop = autoInit();
    autoInit(); // second call is a no-op
    expect(document.querySelector('output')!.textContent).toBe('2');
    document.getElementById('launcher')!.click();
    expect(document.getElementById('s')!.hidden).toBe(false);
    expect(document.getElementById('launcher')!.getAttribute('aria-haspopup')).toBe('dialog');
    closeSheet(document.getElementById('s')!);
    stop();
    expect(document.querySelectorAll('[data-sf-ready]')).toHaveLength(0);
  });
});
