import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from './WindowManager';
import { createWindowElement, whole } from './Window';

let wm: WindowManager;
let id: string;

beforeEach(() => {
  document.body.innerHTML = '';
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
  id = wm.open({ appId: 'resume', title: 'Résumé', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
});

describe('whole', () => {
  it('ends on a pixel of the page and of the screen alike', () => {
    expect(whole(62.4, 1)).toBe('62px');
    expect(whole(62.4, 2)).toBe('62px');
    expect(whole(561.2, 1.5)).toBe('562px');
    expect(whole(62.4, 1.25)).toBe('64px');
  });

  it('moves by the pixels of the screen while it is dragged', () => {
    expect(whole(62.4, 2, true)).toBe('62.5px');
    expect(whole(41, 1.25, true)).toBe('40.8px');
  });
});

describe('createWindowElement', () => {
  it('renders the title', () => {
    const el = createWindowElement(wm, id);
    expect(el.querySelector('.window__title')!.textContent).toBe('Résumé');
  });

  it('positions itself from the managed rect', () => {
    const el = createWindowElement(wm, id);
    const r = wm.get(id)!.rect;
    expect(el.style.left).toBe(`${r.x}px`);
    expect(el.style.width).toBe(`${r.w}px`);
  });

  it('exposes the window as a labelled dialog', () => {
    const el = createWindowElement(wm, id);
    expect(el.getAttribute('role')).toBe('dialog');
    const labelledBy = el.getAttribute('aria-labelledby')!;
    expect(el.querySelector(`#${labelledBy}`)).not.toBeNull();
  });

  it('closes the window when the red light is clicked', () => {
    const el = createWindowElement(wm, id);
    el.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(wm.get(id)).toBeUndefined();
  });

  it('minimizes when the yellow light is clicked', () => {
    const el = createWindowElement(wm, id);
    el.querySelector<HTMLButtonElement>('.window__light--min')!.click();
    expect(wm.get(id)!.minimized).toBe(true);
  });

  it('gives the traffic lights accessible names', () => {
    const el = createWindowElement(wm, id);
    expect(el.querySelector('.window__light--close')!.getAttribute('aria-label')).toMatch(/close/i);
    expect(el.querySelector('.window__light--min')!.getAttribute('aria-label')).toMatch(/minimi/i);
    expect(el.querySelector('.window__light--zoom')!.getAttribute('aria-label')).toMatch(/zoom/i);
  });

  it('has no grow box when the window is not resizable', () => {
    const el = createWindowElement(wm, id, { resizable: false });
    expect(el.querySelectorAll('.window__grow')).toHaveLength(0);
  });

  it('resizes from the one corner, as every window did until Lion', () => {
    const el = createWindowElement(wm, id, { resizable: true });
    expect(el.querySelectorAll('.window__grow')).toHaveLength(1);
  });

  it('minimises on a double click on the title bar', () => {
    const el = createWindowElement(wm, id);
    el.querySelector('.window__titlebar')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(wm.get(id)!.minimized).toBe(true);
  });

  it('has the button that hides a toolbar only where there is one', () => {
    expect(createWindowElement(wm, id).querySelector('.window__lozenge')).toBeNull();
    const el = createWindowElement(wm, id, { toolbar: true });
    el.querySelector<HTMLButtonElement>('.window__lozenge')!.click();
    expect(el.dataset.toolbarHidden).toBe('true');
  });

  it('marks the focused window', () => {
    const el = createWindowElement(wm, id);
    expect(el.dataset.focused).toBe('true');
  });

  it('syncs position when the manager rect changes', () => {
    const el = createWindowElement(wm, id);
    wm.setRect(id, { x: 250, y: 150, w: 400, h: 300 });
    expect(el.style.left).toBe('250px');
  });
});
