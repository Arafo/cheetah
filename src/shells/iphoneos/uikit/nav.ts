import { h } from '../../../ui/aqua';
import { animate, canAnimate, NAV_MS } from '../motion';

export interface BarButton {
  label: string;
  /** `add` draws the plus from the artwork instead of the label. */
  icon?: 'add';
  style?: 'default' | 'done';
  disabled?: boolean;
  onTap(): void;
}

export interface Screen {
  title: string;
  view: HTMLElement;
  left?: BarButton;
  right?: BarButton;
  /** Replaces the title, as Calendar's segmented control does. */
  titleView?: HTMLElement;
  /** Called on the way back, before the screen below slides in. */
  onPop?(): void;
  /** The screen has left the stack for good. */
  onRemove?(): void;
}

export interface NavController {
  el: HTMLElement;
  push(screen: Screen): void;
  /** False at the root, where there is nothing to go back to. */
  pop(): boolean;
  /** Puts a screen on top without showing it slide. */
  jump(screen: Screen): void;
  /** Takes the top screen out from under the next push, which then slides over it. */
  drop(): void;
  /** Redraws the bar after a screen changed its own title or buttons. */
  refresh(): void;
  top(): Screen;
  destroy(): void;
}

export type BarStyle = 'default' | 'black' | 'translucent';

export function barButton(spec: BarButton): HTMLButtonElement {
  const btn = h('button', {
    className: `ios-navbar__button${spec.style === 'done' ? ' ios-navbar__button--done' : ''}`,
    text: spec.icon ? '' : spec.label,
    attrs: { type: 'button', 'aria-label': spec.label },
  });
  if (spec.icon) btn.append(h('i', { className: `ios-navbar__${spec.icon}` }));
  btn.disabled = spec.disabled ?? false;
  btn.addEventListener('click', spec.onTap);
  return btn;
}

/**
 * A navigation bar over a stack of views. Pushing slides the whole view in from
 * the right while the bar's contents cross over on their own, and the back button
 * always carries the title of the screen below.
 */
export function createNav(root: Screen, style: BarStyle = 'default'): NavController {
  const stack: Screen[] = [root];
  const bar = h('div', { className: 'ios-navbar', attrs: { 'data-style': style } });
  const content = h('div', { className: 'ios-nav__content' }, [root.view]);
  const el = h('div', { className: 'ios-nav', attrs: { 'data-style': style } }, [content, bar]);

  const top = () => stack[stack.length - 1]!;

  function items(): HTMLElement {
    const screen = top();
    const below = stack[stack.length - 2];
    const row = h('div', { className: 'ios-navbar__items' });
    if (screen.left) {
      const left = barButton(screen.left);
      left.classList.add('ios-navbar__left');
      row.append(left);
    } else if (below) {
      const back = h('button', {
        className: 'ios-navbar__back',
        text: below.title,
        attrs: { type: 'button', 'aria-label': `Back to ${below.title}` },
      });
      back.addEventListener('click', () => pop());
      row.append(back);
    }
    row.append(screen.titleView ?? h('h1', { className: 'ios-navbar__title', text: screen.title }));
    if (screen.right) {
      const right = barButton(screen.right);
      right.classList.add('ios-navbar__right');
      row.append(right);
    }
    return row;
  }

  let row = items();
  let dropped: HTMLElement | null = null;
  bar.append(row);

  /** `dir` is 1 going deeper and -1 coming back. */
  function transition(from: HTMLElement, to: HTMLElement, dir: 1 | -1, done: () => void): void {
    const oldRow = row;
    row = items();
    bar.append(row);
    content.append(to);
    const finish = () => {
      // Going back mid-slide has already put the old screen on top again.
      if (from !== top().view) from.remove();
      oldRow.remove();
      done();
    };
    if (!canAnimate(to)) return finish();

    oldRow.inert = true;
    from.inert = true;
    // It was switched off when it was left, and may be on its way back.
    to.inert = false;
    const slide = (el: HTMLElement, a: number, b: number) =>
      animate(el, [{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], NAV_MS);
    const cross = (el: HTMLElement, a: number, b: number, inward: boolean) =>
      animate(
        el,
        [
          { transform: `translateX(${a}px)`, opacity: inward ? 0 : 1 },
          { transform: `translateX(${b}px)`, opacity: inward ? 1 : 0 },
        ],
        NAV_MS,
      );
    void cross(oldRow, 0, -160 * dir, false);
    void cross(row, 160 * dir, 0, true);
    void slide(from, 0, -320 * dir);
    void slide(to, 320 * dir, 0).then(finish);
  }

  function push(screen: Screen): void {
    const from = dropped ?? top().view;
    dropped = null;
    stack.push(screen);
    transition(from, screen.view, 1, () => undefined);
  }

  function pop(): boolean {
    if (stack.length < 2) return false;
    const gone = stack.pop()!;
    gone.onPop?.();
    const to = top().view;
    transition(gone.view, to, -1, () => {
      gone.onRemove?.();
      // The row that was tapped stays lit until you are back, then fades.
      to.querySelectorAll('[data-selected]').forEach((r) => r.removeAttribute('data-selected'));
    });
    return true;
  }

  return {
    el,
    push,
    pop,
    jump(screen) {
      const from = top().view;
      stack.push(screen);
      from.remove();
      content.append(screen.view);
      this.refresh();
    },
    drop() {
      dropped = top().view;
      stack.pop();
    },
    top,
    refresh() {
      const next = items();
      row.replaceWith(next);
      row = next;
    },
    destroy() {
      for (const screen of stack.reverse()) screen.onRemove?.();
      el.remove();
    },
  };
}
