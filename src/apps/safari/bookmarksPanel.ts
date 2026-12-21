import type { IOSBookmark, PrefsStore } from '../../system/prefs';
import { h } from '../../ui/aqua';
import {
  actionSheet, buttonBar, cellRow, createNav, groupedTable, present, removable, removeModal, scrollView, startTyping, textField,
} from '../../shells/iphoneos/uikit';
import type { NavController, Screen } from '../../shells/iphoneos/uikit';
import { resolveInput } from './index';
import { entries, folders, host, move, newId, put, remove } from './bookmarks';
import type { Entry, FolderChoice } from './bookmarks';
import bookmarkIcon from '../../shells/iphoneos/art/safari/Bookmark.png';
import historyIcon from '../../shells/iphoneos/art/safari/HistoryFolder.png';
import folderIcon from '../../shells/iphoneos/art/safari/Folder.png';
import smallFolderIcon from '../../shells/iphoneos/art/safari/SmallFolder.png';

const ROW = 48;

interface Form {
  view: HTMLElement;
  value(): IOSBookmark;
}

/** Title, address and folder. Adding shows the address but does not let you change it. */
function bookmarkForm(prefs: PrefsStore, over: HTMLElement, start: IOSBookmark, adding: boolean, changed: () => void): Form {
  let draft = start;
  const title = textField({
    value: start.title,
    placeholder: 'Title',
    onInput: (value) => {
      draft = { ...draft, title: value };
      changed();
    },
  });
  const cells = [{ body: title.el }];
  if (start.url !== undefined) {
    const address = textField({
      value: start.url,
      placeholder: 'Address',
      type: 'url',
      onInput: (value) => {
        draft = { ...draft, url: value };
        changed();
      },
    });
    address.input.disabled = adding;
    cells.push({ body: address.el });
  }
  const folderName = h('span', { className: 'ios-cell__label' });
  const choices = () => folders(prefs, start.url === undefined ? start.id : undefined);
  const paint = () => {
    folderName.textContent = (choices().find((f) => f.id === draft.parent) ?? choices()[0]!).title;
  };
  paint();
  const view = groupedTable([
    { cells },
    {
      cells: [{
        body: folderName,
        chevron: true,
        className: 'bookmarks__folder',
        onTap: (row) => {
          row.removeAttribute('data-selected');
          pickFolder(over, choices(), (id) => {
            const { parent: _, ...rest } = draft;
            draft = id ? { ...rest, parent: id } : rest;
            paint();
            changed();
          });
        },
      }],
    },
  ]);
  return {
    view,
    value: () => ({
      ...draft,
      title: draft.title.trim(),
      ...(draft.url === undefined ? {} : { url: draft.url.trim() && resolveInput(draft.url) }),
    }),
  };
}

function pickFolder(over: HTMLElement, choices: FolderChoice[], onPick: (id?: string) => void): void {
  const rows = choices.map((f) => {
    const row = cellRow({
      label: f.title,
      icon: smallFolderIcon,
      onTap: () => {
        onPick(f.id);
        dismiss();
      },
    });
    row.style.paddingLeft = `${10 + f.depth * 30}px`;
    return row;
  });
  const nav = createNav({
    title: 'Bookmarks',
    view: plainRows(rows),
    right: { label: 'Cancel', onTap: () => dismiss() },
  });
  const dismiss = present(over, nav.el);
}

function plainRows(rows: HTMLElement[]): HTMLElement {
  const el = scrollView([...rows, h('div', { className: 'ios-plain__rest' })], 'ios-table--plain');
  el.style.setProperty('--row', `${ROW}px`);
  return el;
}

/** The page plus asks for a title and a folder, over whatever you were reading. */
export function addBookmark(prefs: PrefsStore, over: HTMLElement, address: string): void {
  const start: IOSBookmark = { id: newId(), title: host(address), url: address };
  const cancel = { label: 'Cancel', onTap: () => dismiss() };
  const save = () => ({
    label: 'Save',
    style: 'done' as const,
    disabled: !form.value().title,
    onTap: () => {
      put(prefs, form.value());
      dismiss();
    },
  });
  const form: Form = bookmarkForm(prefs, over, start, true, () => {
    screen.right = save();
    nav.refresh();
  });
  const screen: Screen = { title: 'Add Bookmark', view: form.view, left: cancel, right: save() };
  const nav: NavController = createNav(screen);
  nav.el.classList.add('mobsafari__add');
  const dismiss = present(over, nav.el);
}

export interface PanelOptions {
  visited: string[];
  visit(address: string): void;
  onClose(): void;
}

export interface BookmarksPanel {
  el: HTMLElement;
  back(): boolean;
}

/** Bookmarks, its folders and History, with Edit along the bottom. */
export function bookmarksPanel(prefs: PrefsStore, { visited, visit, onClose }: PanelOptions): BookmarksPanel {
  let editing = false;
  const lists: { view: HTMLElement; paint(): void; screen: Screen; folder: string | undefined }[] = [];
  const bar = buttonBar();
  const el = h('div', { className: 'mobsafari__bookmarks ios-modal' });
  const done = { label: 'Done', style: 'done' as const, onTap: onClose };

  const current = () => lists.find((l) => l.screen === nav.top());

  function tools(): void {
    const list = current();
    // The forms have no bar.
    el.dataset.bar = String(!!list);
    bar.el.inert = !list;
    if (!list) return;
    if (editing) {
      bar.set(
        { label: 'Done', style: 'done', onTap: () => edit(false) },
        { label: 'New Folder', onTap: () => info({ id: newId(), title: '', ...(list.folder ? { parent: list.folder } : {}) }, true) },
      );
    } else bar.set({ label: 'Edit', onTap: () => edit(true) });
  }

  function mark(list: (typeof lists)[number]): void {
    list.view.dataset.editing = String(editing);
    for (const row of list.view.querySelectorAll<HTMLElement>('.ios-cell')) row.inert = editing && !row.dataset.editable;
    if (editing) delete list.screen.right;
    else list.screen.right = done;
  }

  function edit(on: boolean): void {
    editing = on;
    lists.forEach(mark);
    nav.refresh();
    tools();
  }

  function info(bookmark: IOSBookmark, isNew = false): void {
    const isFolder = bookmark.url === undefined;
    const form = bookmarkForm(prefs, el, bookmark, false, () => undefined);
    nav.push({
      title: isFolder ? 'Edit Folder' : 'Edit Bookmark',
      view: form.view,
      onPop: () => {
        // Leaving is saving, unless it was left without a title or an address.
        const next = form.value();
        if (next.title && next.url !== '') put(prefs, next);
        settle();
      },
    });
    tools();
    if (isNew) startTyping(form.view);
  }

  function settle(): void {
    current()?.paint();
    tools();
  }

  function row(b: Entry, open: (b: Entry) => void): HTMLElement {
    const isFolder = b.url === undefined;
    const cell = cellRow({
      label: b.title,
      icon: isFolder ? folderIcon : bookmarkIcon,
      chevron: isFolder || !b.builtIn,
      ...(b.outside && b.url ? { href: b.url } : {
        onTap: () => {
          if (editing) info(strip(b));
          else if (b.url === undefined) open(b);
          else visit(b.url);
        },
      }),
    });
    if (!b.builtIn) cell.dataset.editable = 'true';
    if (!isFolder) cell.dataset.leaf = 'true';
    const wrap = removable(cell, b.title, () => {
      remove(prefs, b.id);
      settle();
    });
    if (!b.builtIn) {
      wrap.dataset.id = b.id;
      wrap.append(grabber(wrap, b));
    }
    return wrap;
  }

  function grabber(wrap: HTMLElement, b: Entry): HTMLElement {
    const grab = h('span', { className: 'ios-edit__grab', attrs: { 'aria-hidden': 'true' } });
    grab.addEventListener('pointerdown', (down) => {
      const rows = [...wrap.parentElement!.querySelectorAll<HTMLElement>(':scope > .ios-edit[data-id]')];
      const from = rows.indexOf(wrap);
      // The screen is scaled to the phone, so a row's height on it is the unit.
      const unit = wrap.getBoundingClientRect().height || ROW;
      let to = from;
      down.preventDefault();
      grab.setPointerCapture?.(down.pointerId);
      wrap.dataset.dragging = 'true';
      const drag = (e: PointerEvent) => {
        const by = Math.max(-from, Math.min(rows.length - 1 - from, (e.clientY - down.clientY) / unit));
        to = from + Math.round(by);
        wrap.style.transform = `translateY(${by * ROW}px)`;
        rows.forEach((r, i) => {
          if (r === wrap) return;
          const shift = i > from && i <= to ? -ROW : i < from && i >= to ? ROW : 0;
          r.style.transform = shift ? `translateY(${shift}px)` : '';
        });
      };
      const drop = () => {
        grab.removeEventListener('pointermove', drag);
        grab.removeEventListener('pointerup', drop);
        grab.removeEventListener('pointercancel', drop);
        if (to !== from) move(prefs, b.id, to);
        settle();
      };
      grab.addEventListener('pointermove', drag);
      grab.addEventListener('pointerup', drop);
      grab.addEventListener('pointercancel', drop);
    });
    return grab;
  }

  function list(folder?: Entry): Screen {
    const view = h('div', { className: 'bookmarks__list' });
    const paint = () => {
      const rows = entries(prefs, folder?.id).map((b) => row(b, (inner) => {
        nav.push(list(inner));
        tools();
      }));
      const at = view.querySelector('.ios-scroll__body')?.scrollTop ?? 0;
      view.replaceChildren(plainRows(folder ? rows : [historyRow(), ...rows]));
      view.querySelector('.ios-scroll__body')!.scrollTop = at;
      mark(entry);
    };
    const screen: Screen = {
      title: folder?.title ?? 'Bookmarks',
      view,
      right: done,
      onPop: () => {
        lists.splice(lists.indexOf(entry), 1);
        tools();
      },
    };
    const entry = { view, paint, screen, folder: folder?.id };
    lists.push(entry);
    paint();
    return screen;
  }

  function historyRow(): HTMLElement {
    return cellRow({
      label: 'History',
      icon: historyIcon,
      chevron: true,
      onTap: () => {
        const view = h('div');
        const paint = () => {
          view.replaceChildren(plainRows([...new Set(visited)].map((address) =>
            cellRow({ label: host(address), icon: bookmarkIcon, onTap: () => visit(address) }))));
          bar.set({
            label: 'Clear',
            disabled: !visited.length,
            onTap: () => actionSheet('', [
              { label: 'Clear History', style: 'destroy', onTap: () => {
                visited.length = 0;
                paint();
              } },
              { label: 'Cancel', style: 'cancel' },
            ]),
          });
        };
        nav.push({ title: 'History', right: done, view, onPop: tools });
        paint();
      },
    });
  }

  const nav: NavController = createNav(list());
  el.append(nav.el, bar.el);
  tools();

  return {
    el,
    back() {
      const sheet = el.querySelector<HTMLElement>(':scope > .ios-modal');
      if (sheet) {
        removeModal(sheet);
        return true;
      }
      return nav.pop();
    },
  };
}

const strip = ({ builtIn: _, outside: __, ...b }: Entry): IOSBookmark => b;
