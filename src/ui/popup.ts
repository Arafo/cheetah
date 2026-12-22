import { openMenu } from '../system/Menu';
import type { MenuItem } from '../system/Menu';

export interface Choice {
  value: string;
  label: string;
  /** A colour to show beside it: see `.swatch` in sysprefs.css. */
  swatch?: string;
}

/** Opens a list of choices over `button`, with the current one where the button is. */
export function pickFrom(button: HTMLElement, choices: Choice[], now: string, onPick: (value: string) => void): void {
  const rect = button.getBoundingClientRect();
  const at = Math.max(0, choices.findIndex((c) => c.value === now));
  const items: MenuItem[] = choices.map((c) => ({
    kind: 'item',
    label: c.label,
    checked: c.value === now,
    ...(c.swatch ? { swatch: c.swatch } : {}),
    action: () => onPick(c.value),
  }));
  const menu = openMenu({
    x: Math.round(rect.left) - 14,
    y: Math.round(rect.top) - 2 - at * 19,
    items,
    owner: button,
    held: true,
  });
  menu.el.classList.add('menu--popup');
  menu.el.style.minWidth = `${Math.round(rect.width) + 6}px`;
}

/**
 * Gives a `<select>` the system's own menu in place of the browser's. It stays a select:
 * the keyboard, a screen reader and a form all see what they expect.
 */
export function popUp(select: HTMLSelectElement): HTMLSelectElement {
  const open = (e: Event) => {
    e.preventDefault();
    if (select.disabled) return;
    select.focus({ preventScroll: true });
    pickFrom(
      select,
      [...select.options].map((o) => ({ value: o.value, label: o.textContent ?? '', ...(o.dataset.swatch ? { swatch: o.dataset.swatch } : {}) })),
      select.value,
      (value) => {
        if (value === select.value) return;
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      },
    );
  };
  // Mousedown is what makes the browser open its own.
  select.addEventListener('mousedown', open);
  return select;
}
