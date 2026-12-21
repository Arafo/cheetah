import type { IOSContact } from '../../system/prefs';
import { h } from '../../ui/aqua';
import {
  actionSheet, cellRow, createNav, groupedTable, insertable, picker, plainTable, present, removable, scrollView, startTyping, textField, wheel,
} from '../../shells/iphoneos/uikit';
import type { NavController, Screen } from '../../shells/iphoneos/uikit';
import { IOS_WALLPAPERS, wallpaperThumb } from '../../shells/iphoneos/wallpapers';
import {
  addressText, dateText, EXTRA_FIELDS, fieldName, fullName, isoDate, LABELS, NAME_FIELDS, valueOf, withValue,
} from './people';
import type { Item } from './people';

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-US', { month: 'long' }));
const FIRST_YEAR = 1850;
const ADDRESS_LINES = ['Street', 'Street', 'City', 'State', 'ZIP', 'Country'];

export interface EditorOptions {
  nav: NavController;
  /** Covers the whole app, for the photo picker. */
  over: HTMLElement;
  contact: IOSContact;
  onChange(contact: IOSContact): void;
  onDelete?(): void;
}

/** The contact with a button beside every row: green adds, red takes away. */
export function contactForm({ nav, over, contact, onChange, onDelete }: EditorOptions): HTMLElement {
  let draft = contact;
  const view = h('div');

  function set(next: IOSContact): void {
    draft = next;
    paint();
    onChange(draft);
  }

  function paint(): void {
    const at = view.querySelector('.ios-scroll__body')?.scrollTop ?? 0;
    view.replaceChildren(scrollView([
      h('div', { className: 'contact__top' }, [photoWell(), nameCell()]),
      ...['phone', 'email', 'url', 'address'].map(group),
      ...['birthday', 'date', 'note'].filter((kind) => draft.items.some((i) => i.kind === kind)).map(group),
      h('div', { className: 'contact__group' }, [insertable(add('Add Field', pickField))]),
      onDelete ? deleteButton(onDelete) : null,
    ], 'ios-table--grouped contact__form'));
    view.querySelector('.ios-scroll__body')!.scrollTop = at;
  }

  function photoWell(): HTMLElement {
    const well = h('button', {
      className: 'contact__well',
      attrs: { type: 'button', 'aria-label': draft.photo ? 'Edit photo' : 'Add photo' },
    }, draft.photo
      ? [h('img', { attrs: { src: wallpaperThumb(draft.photo), alt: '' } }), h('span', { text: 'Edit' })]
      : [h('span', { text: 'Add' }), h('span', { text: 'Photo' })]);
    well.dataset.filled = String(!!draft.photo);
    const choose = () => pickPhoto(over, (photo) => set({ ...draft, photo }));
    well.addEventListener('click', () => {
      if (!draft.photo) return choose();
      actionSheet('', [
        { label: 'Choose Existing Photo', onTap: choose },
        { label: 'Delete Photo', style: 'destroy', onTap: () => {
          const { photo: _, ...rest } = draft;
          set(rest);
        } },
        { label: 'Cancel', style: 'cancel' },
      ]);
    });
    return well;
  }

  function nameCell(): HTMLElement {
    const name = fullName(draft);
    const company = valueOf(draft, 'company');
    const cell = cellRow({
      label: name || 'First Last',
      ...(company && company !== name ? { sub: company } : {}),
      chevron: true,
      className: 'contact__namecell',
      onTap: () => editName(),
    });
    cell.dataset.empty = String(!name);
    return cell;
  }

  const add = (label: string, onTap: () => void) =>
    cellRow({ label, chevron: true, className: 'contact__add', onTap });

  function group(kind: string): HTMLElement {
    const rows = draft.items.flatMap((item, i) => {
      if (item.kind !== kind) return [];
      const text = kind === 'address' ? addressText(item.value) : kind === 'birthday' || kind === 'date' ? dateText(item.value) : item.value;
      const cell = cellRow({
        body: h('span', { className: 'contact__item' }, [
          h('span', { text: item.label ?? fieldName(kind) }),
          h('b', {}, text.split('\n').map((line) => h('span', { text: line }))),
        ]),
        chevron: true,
        onTap: () => editItem(kind, item, i),
      });
      return [removable(cell, `${item.label ?? fieldName(kind)} ${text}`, () =>
        set({ ...draft, items: draft.items.filter((_, j) => j !== i) }))];
    });
    if (LABELS[kind]) rows.push(insertable(add(`Add new ${fieldName(kind)}`, () => editItem(kind))));
    return h('div', { className: 'contact__group' }, rows);
  }

  /** A page of its own for typing one thing, with Cancel and Save. */
  function page(title: string, view: HTMLElement, value: () => IOSContact | null): { check(): void } {
    const save = () => ({
      label: 'Save',
      style: 'done' as const,
      disabled: !value(),
      onTap: () => {
        const next = value();
        if (next) set(next);
        nav.pop();
      },
    });
    const screen: Screen = { title, view, left: { label: 'Cancel', onTap: () => void nav.pop() }, right: save() };
    nav.push(screen);
    startTyping(view);
    return {
      check() {
        screen.right = save();
        if (nav.top() === screen) nav.refresh();
      },
    };
  }

  /** `extra` is a field from the Add Field list, which joins the page and is typed in first. */
  function editName(extra?: string): void {
    const kinds = Object.keys(NAME_FIELDS).filter((kind) =>
      ['first', 'last', 'company'].includes(kind) || kind === extra || valueOf(draft, kind));
    const typed = new Map(kinds.map((kind) => [kind, valueOf(draft, kind)]));
    const only = extra ? [extra] : kinds;
    const next = () => [...typed].reduce((c, [kind, value]) => withValue(c, kind, value), draft);
    const { check } = page(extra ? `Edit ${fieldName(extra)}` : 'Edit Name', fields(only.map((kind) => textField({
      value: typed.get(kind)!,
      placeholder: fieldName(kind),
      onInput: (value) => {
        typed.set(kind, value);
        check();
      },
    }).el)), () => (extra && !typed.get(extra)!.trim() ? null : next()));
  }

  function editItem(kind: string, item?: Item, index = draft.items.length): void {
    let label = item?.label ?? LABELS[kind]?.[0];
    const lines = (item?.value ?? '').split('\n');
    const isDate = kind === 'date' || kind === 'birthday';
    let check: () => void = () => undefined;

    const body: HTMLElement[] = [];
    let value: () => string;
    let wheels: HTMLElement | null = null;
    if (isDate) {
      const now = new Date();
      const [y, m, d] = item ? item.value.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1, now.getDate()];
      const month = wheel('Month', MONTHS, m! - 1, { endless: true, marked: now.getMonth() });
      const day = wheel('Day', Array.from({ length: 31 }, (_, i) => String(i + 1)), d! - 1, { endless: true, marked: now.getDate() - 1 });
      const year = wheel('Year', Array.from({ length: 300 }, (_, i) => String(FIRST_YEAR + i)), y! - FIRST_YEAR, { marked: now.getFullYear() - FIRST_YEAR });
      let set = item?.value ?? isoDate(y!, m! - 1, d!);
      value = () => set;
      const shown = h('span', { text: dateText(set) });
      wheels = picker([month, day, year]);
      wheels.classList.add('ios-picker--date');
      wheels.addEventListener('scroll', () => {
        set = isoDate(FIRST_YEAR + year.value(), month.value(), day.value() + 1);
        shown.textContent = dateText(set);
      }, { capture: true, passive: true });
      body.push(h('div', { className: 'ios-bubble' }, [shown]));
    } else {
      const texts = (kind === 'address' ? ADDRESS_LINES : [fieldName(kind)]).map((placeholder, i) => {
        const field = textField({
          value: lines[i] ?? '',
          placeholder,
          ...(kind === 'phone' ? { type: 'tel' as const } : kind === 'email' || kind === 'url' ? { type: kind } : {}),
          onInput: () => check(),
        });
        return field;
      });
      value = () => (texts.some((t) => t.input.value.trim()) ? texts.map((t) => t.input.value.trim()).join('\n') : '');
      const bubble = h('div', { className: 'ios-bubble', attrs: { 'data-kind': kind } }, texts.map((t) => t.el));
      body.push(bubble);
    }
    if (label) {
      const name = h('span', { text: label });
      const button = h('button', { className: 'ios-bubble', attrs: { type: 'button', 'aria-label': `Label: ${label}` } }, [
        name,
        h('i', { className: 'ios-cell__chevron' }),
      ]);
      button.addEventListener('click', () => pickLabel(LABELS[kind]!, label!, (next) => {
        label = next;
        name.textContent = next;
        button.setAttribute('aria-label', `Label: ${next}`);
      }));
      body.push(button);
    }
    const area = h('div', { className: 'contact__page' }, [fields(body), wheels]);
    ({ check } = page(`Edit ${fieldName(kind)}`, area, () => {
      const text = value();
      if (!text) return null;
      const items = [...draft.items];
      items[index] = { kind, ...(label ? { label } : {}), value: text };
      return { ...draft, items };
    }));
  }

  function pickLabel(labels: string[], current: string, onPick: (label: string) => void): void {
    nav.push({
      title: 'Label',
      view: groupedTable([{
        cells: labels.map((label) => ({
          label,
          checked: label === current,
          className: label === current ? 'contact__label contact__label--on' : 'contact__label',
          onTap: () => {
            onPick(label);
            nav.pop();
          },
        })),
      }]),
    });
  }

  function pickField(): void {
    const free = EXTRA_FIELDS.filter((kind) => kind === 'date' || !valueOf(draft, kind));
    nav.push({
      title: 'Add Field',
      left: { label: 'Cancel', onTap: () => void nav.pop() },
      view: groupedTable(free.map((kind) => ({
        cells: [{
          label: fieldName(kind),
          chevron: true,
          className: 'contact__field',
          onTap: () => {
            // The field's page takes this list's place, so that Save lands on the contact.
            nav.drop();
            if (kind in NAME_FIELDS) editName(kind);
            else editItem(kind);
          },
        }],
      }))),
    });
  }

  paint();
  return view;
}

const fields = (children: HTMLElement[]) => scrollView([
  h('div', { className: 'contact__fields' }, children.map((el) =>
    (el.classList.contains('ios-bubble') ? el : h('div', { className: 'ios-bubble' }, [el])))),
], 'ios-table--grouped');

function deleteButton(onDelete: () => void): HTMLElement {
  const btn = h('button', { className: 'contact__delete', text: 'Delete Contact', attrs: { type: 'button' } });
  btn.addEventListener('click', () => actionSheet('', [
    { label: 'Delete Contact', style: 'destroy', onTap: onDelete },
    { label: 'Cancel', style: 'cancel' },
  ]));
  return btn;
}

/** The phone's one album, straight from the well: nothing else asks first. */
function pickPhoto(over: HTMLElement, onPick: (id: string) => void): void {
  const cancel = { label: 'Cancel', onTap: () => dismiss() };
  const album = () => scrollView([
    h('div', { className: 'photos__grid' }, IOS_WALLPAPERS.map((id, i) => {
      const btn = h('button', { attrs: { type: 'button', 'aria-label': `Photo ${i + 1}` } }, [
        h('img', { attrs: { src: wallpaperThumb(id), alt: '' } }),
      ]);
      btn.addEventListener('click', () => {
        onPick(id);
        dismiss();
      });
      return btn;
    })),
  ], 'photos__album photos__album--picker');
  const nav = createNav({
    title: 'Photo Albums',
    right: cancel,
    view: plainTable([{
      cells: [{
        label: `Wallpaper (${IOS_WALLPAPERS.length})`,
        icon: wallpaperThumb(IOS_WALLPAPERS[0]!),
        chevron: true,
        className: 'photos__row',
        onTap: () => nav.push({ title: 'Wallpaper', right: cancel, view: album() }),
      }],
    }]),
  });
  const dismiss = present(over, nav.el);
}
