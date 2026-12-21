import { h } from '../../../ui/aqua';

export interface Cell {
  label?: string;
  /** Right-aligned and blue in a grouped table. */
  value?: string;
  /** A second, smaller line. */
  sub?: string;
  icon?: string;
  /** Free text, or any element, in place of the label. */
  body?: HTMLElement;
  control?: HTMLElement;
  chevron?: boolean;
  checked?: boolean;
  disabled?: boolean;
  className?: string;
  onTap?(row: HTMLElement): void;
  href?: string;
}

export interface Group {
  header?: string;
  footer?: string;
  cells: Cell[];
}

/**
 * A scrolling view with iPhone OS's own indicator, which shows while the content
 * moves and fades after. The native bar is hidden, not doubled.
 */
export function scrollView(children: (Node | null)[], className = ''): HTMLElement {
  const body = h('div', { className: `ios-scroll__body ${className}`.trim() }, children);
  const thumb = h('i', { className: 'ios-scroll__bar', attrs: { 'aria-hidden': 'true' } });
  const el = h('div', { className: 'ios-scroll' }, [body, thumb]);
  let timer: ReturnType<typeof setTimeout>;
  body.addEventListener(
    'scroll',
    () => {
      const { scrollTop, scrollHeight, clientHeight } = body;
      if (scrollHeight <= clientHeight) return;
      const track = clientHeight - 4;
      const size = Math.max(32, (track * clientHeight) / scrollHeight);
      const at = ((track - size) * scrollTop) / (scrollHeight - clientHeight);
      thumb.style.height = `${size}px`;
      thumb.style.transform = `translateY(${Math.max(0, Math.min(track - size, at))}px)`;
      thumb.dataset.visible = 'true';
      clearTimeout(timer);
      timer = setTimeout(() => delete thumb.dataset.visible, 400);
    },
    { passive: true },
  );
  return el;
}

export function cellRow(cell: Cell): HTMLElement {
  const tag = cell.href ? 'a' : cell.onTap ? 'button' : 'div';
  const row = h(tag as 'div', { className: `ios-cell ${cell.className ?? ''}`.trim() });
  if (cell.href) {
    row.setAttribute('href', cell.href);
    if (!cell.href.startsWith('mailto:')) {
      row.setAttribute('target', '_blank');
      row.setAttribute('rel', 'noopener noreferrer');
    }
  }
  if (cell.onTap) row.setAttribute('type', 'button');
  if (cell.disabled) row.dataset.disabled = 'true';
  if (cell.icon) row.append(h('img', { className: 'ios-cell__icon', attrs: { src: cell.icon, alt: '' } }));
  if (cell.label !== undefined) {
    row.append(
      h('span', { className: 'ios-cell__text' }, [
        h('span', { className: 'ios-cell__label', text: cell.label }),
        cell.sub ? h('span', { className: 'ios-cell__sub', text: cell.sub }) : null,
      ]),
    );
  }
  if (cell.body) row.append(cell.body);
  if (cell.value !== undefined) row.append(h('span', { className: 'ios-cell__value', text: cell.value }));
  if (cell.control) row.append(cell.control);
  if (cell.chevron) row.append(h('i', { className: 'ios-cell__chevron' }));
  if (cell.checked) row.append(h('i', { className: 'ios-cell__check' }));
  if (cell.onTap) {
    // The press ends a moment before the click arrives; without this the row would blink.
    if (cell.chevron) {
      row.addEventListener('pointerup', () => {
        row.dataset.selected = 'true';
        const missed = setTimeout(() => row.removeAttribute('data-selected'), 400);
        row.addEventListener('click', () => clearTimeout(missed), { once: true });
      });
    }
    row.addEventListener('click', () => {
      // Only rows that lead somewhere stay lit; the nav controller clears them.
      if (cell.chevron) row.dataset.selected = 'true';
      cell.onTap!(row);
    });
  }
  return row;
}

/** The rounded, pinstriped table Settings is made of. */
export function groupedTable(groups: Group[], lead: HTMLElement | null = null): HTMLElement {
  return scrollView(
    [
      lead,
      ...groups.map((group) =>
        h('section', { className: 'ios-group' }, [
          group.header ? h('h2', { className: 'ios-group__header', text: group.header }) : null,
          h('div', { className: 'ios-group__cells' }, group.cells.map(cellRow)),
          group.footer ? h('p', { className: 'ios-group__footer', text: group.footer }) : null,
        ]),
      ),
    ],
    'ios-table--grouped',
  );
}

/** The white, edge-to-edge table. Its rules carry on below the last row. */
export function plainTable(groups: Group[], rowHeight: 44 | 48 = 44): HTMLElement {
  const el = scrollView(
    [
      ...groups.flatMap((group) => [
        group.header ? h('h2', { className: 'ios-plain__header', text: group.header }) : null,
        ...group.cells.map(cellRow),
      ]),
      h('div', { className: 'ios-plain__rest' }),
    ],
    'ios-table--plain',
  );
  el.style.setProperty('--row', `${rowHeight}px`);
  return el;
}

/** A paragraph set inside a table cell. */
export const prose = (text: string) => h('p', { className: 'ios-cell__prose', text });
