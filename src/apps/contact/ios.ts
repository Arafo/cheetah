import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import type { IOSContact } from '../../system/prefs';
import { cv } from '../../content/cv';
import { revealEmail } from '../../content/format';
import { h } from '../../ui/aqua';
import { createNav, groupedTable, plainTable, present, removeModal } from '../../shells/iphoneos/uikit';
import type { BarButton, Cell, NavController, Screen } from '../../shells/iphoneos/uikit';
import { wallpaperThumb } from '../../shells/iphoneos/wallpapers';
import { newId } from '../safari/bookmarks';
import { contactForm } from './editor';
import { addressText, byName, dateText, fieldName, fullName, letter, linkFor, listName, valueOf } from './people';

/** Contacts: the card the phone came with, and whoever the visitor adds. */
export function mount(container: HTMLElement, { prefs }: IOSAppContext): AppInstance {
  const [first = '', ...rest] = cv.shortName.split(' ');
  const owner: IOSContact = {
    id: 'owner',
    items: [{ kind: 'first', value: first }, { kind: 'last', value: rest.join(' ') }],
  };
  const root = h('div', { className: 'contact' });

  const ownerCard = () => {
    // Assembled when the card opens, so the bundle never holds the literal address.
    const address = revealEmail(cv.email);
    return groupedTable(
      [
        { cells: [{ label: 'email', value: address, href: `mailto:${address}` }] },
        { cells: cv.links.map((l) => ({ label: l.label.toLowerCase(), value: l.handle, href: l.href })) },
        { cells: [{ label: 'home', value: cv.location }] },
      ],
      head(h('i', { className: 'contact__photo', text: first.charAt(0) + rest.join(' ').charAt(0) }), cv.shortName, cv.headline),
    );
  };

  const head = (photo: HTMLElement, name: string, line: string) => h('header', { className: 'contact__head' }, [
    photo,
    h('div', {}, [h('h2', { text: name }), line ? h('p', { text: line }) : null]),
  ]);

  function card(c: IOSContact): HTMLElement {
    const groups = ['phone', 'email', 'url', 'address', 'birthday', 'date', 'note'].flatMap((kind) => {
      const cells = c.items.filter((i) => i.kind === kind).map((item): Cell => {
        const href = linkFor(item);
        return {
          label: item.label ?? fieldName(kind).toLowerCase(),
          value: kind === 'address' ? addressText(item.value) : kind === 'birthday' || kind === 'date' ? dateText(item.value) : item.value,
          className: kind === 'address' || kind === 'note' ? 'contact__long' : '',
          ...(href ? { href } : {}),
        };
      });
      return cells.length ? [{ cells }] : [];
    });
    const name = fullName(c) || 'No Name';
    const work = [valueOf(c, 'jobTitle'), valueOf(c, 'department')].filter(Boolean).join(' - ');
    const company = valueOf(c, 'company');
    const photo = c.photo
      ? h('i', { className: 'contact__photo' }, [h('img', { attrs: { src: wallpaperThumb(c.photo), alt: '' } })])
      : h('i', { className: 'contact__photo', text: listName(c).plain.charAt(0) + listName(c).bold.charAt(0) });
    return groupedTable(groups, head(photo, name, [work, company === name ? '' : company].filter(Boolean).join('\n')));
  }

  const store = (c: IOSContact) => {
    const all = prefs.get().iosContacts;
    prefs.set({ iosContacts: all.some((x) => x.id === c.id) ? all.map((x) => (x.id === c.id ? c : x)) : [...all, c] });
  };

  /** Edit turns the card into the form where it stands; Done turns it back. */
  function info(start: IOSContact): Screen {
    let contact = start;
    const view = h('div', {}, [card(contact)]);
    const show = (editing: boolean) => {
      view.replaceChildren(editing
        ? contactForm({
          nav,
          over: root,
          contact,
          onChange: (next) => {
            contact = next;
            store(contact);
          },
          onDelete: () => {
            prefs.set({ iosContacts: prefs.get().iosContacts.filter((c) => c.id !== contact.id) });
            nav.pop();
          },
        })
        : card(contact));
      screen.right = button(editing);
      nav.refresh();
    };
    const button = (editing: boolean): BarButton => (editing
      ? { label: 'Done', style: 'done', onTap: () => show(false) }
      : { label: 'Edit', onTap: () => show(true) });
    const screen: Screen = { title: 'Info', view, right: button(false), onPop: paint };
    return screen;
  }

  function create(): void {
    let draft: IOSContact = { id: newId(), items: [] };
    const cancel = { label: 'Cancel', onTap: () => dismiss() };
    const save = (): BarButton => ({
      label: 'Save',
      style: draft.items.length || draft.photo ? 'done' : 'default',
      disabled: !draft.items.length && !draft.photo,
      onTap: () => {
        store(draft);
        paint();
        // The new card is what the form uncovers as it goes.
        nav.jump(info(draft));
        dismiss();
      },
    });
    const host = h('div');
    const screen: Screen = { title: 'New Contact', view: host, left: cancel, right: save() };
    const form: NavController = createNav(screen);
    host.append(contactForm({
      nav: form,
      over: root,
      contact: draft,
      onChange: (next) => {
        draft = next;
        screen.right = save();
      },
    }));
    const dismiss = present(root, form.el);
    modal = { nav: form, dismiss };
  }

  const list = h('div');
  function paint(): void {
    const at = list.querySelector('.ios-scroll__body')?.scrollTop ?? 0;
    const all = [owner, ...prefs.get().iosContacts].sort(byName);
    const letters = [...new Set(all.map(letter))].sort((a, b) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)));
    list.replaceChildren(plainTable(letters.map((header) => ({
      header,
      cells: all.filter((c) => letter(c) === header).map((c) => {
        const { plain, bold } = listName(c);
        return {
          body: h('span', { className: 'contact__name' }, [document.createTextNode(plain && `${plain} `), h('b', { text: bold })]),
          className: 'contact__row',
          onTap: (row: HTMLElement) => {
            row.dataset.selected = 'true';
            nav.push(c === owner ? { title: 'Info', view: ownerCard() } : info(c));
          },
        };
      }),
    }))));
    list.querySelector('.ios-scroll__body')!.scrollTop = at;
  }

  let modal: { nav: NavController; dismiss(): void } | null = null;
  const nav: NavController = createNav({ title: 'All Contacts', view: list, right: { label: 'Add', icon: 'add', onTap: create } });
  paint();
  root.append(nav.el);
  container.append(root);
  return {
    back() {
      const open = [...root.querySelectorAll<HTMLElement>(':scope > .ios-modal')].pop();
      if (!open) return nav.pop();
      if (open === modal?.nav.el) {
        if (!modal.nav.pop()) modal.dismiss();
      } else removeModal(open);
      return true;
    },
    unmount: () => {
      nav.destroy();
      root.remove();
    },
  };
}
