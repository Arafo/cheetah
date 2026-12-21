import { openLink } from '../types';
import type { AppInstance } from '../types';
import type { IOSAppContext } from '../../shells/iphoneos/types';
import { h } from '../../ui/aqua';
import { actionSheet, reach, removeModal } from '../../shells/iphoneos/uikit';
import { frameUrl, resolveInput } from './index';
import { host } from './bookmarks';
import { addBookmark, bookmarksPanel } from './bookmarksPanel';
import type { BookmarksPanel } from './bookmarksPanel';

interface Page {
  el: HTMLElement;
  frame: HTMLIFrameElement;
  history: string[];
  cursor: number;
  loading: boolean;
}

const MAX_PAGES = 8;

/**
 * Safari with its real furniture: title and address above, four buttons below, up
 * to eight pages kept alive side by side. The limits on what a framed page can
 * report are the desktop version's; see ./index.ts.
 */
export function mount(container: HTMLElement, { prefs }: IOSAppContext): AppInstance {
  const pages: Page[] = [];
  const visited: string[] = [];
  let active = 0;
  let panel: BookmarksPanel | null = null;

  const title = h('div', { className: 'mobsafari__title' });
  const url = h('button', { className: 'mobsafari__url', attrs: { type: 'button', 'aria-label': 'Address' } });
  const reload = h('button', { className: 'mobsafari__reload', attrs: { type: 'button', 'aria-label': 'Reload' } });
  const add = h('button', { className: 'mobsafari__out', attrs: { type: 'button', 'aria-label': 'Add Bookmark' } });
  const strip = h('div', { className: 'mobsafari__pages' });
  const dots = h('div', { className: 'mobsafari__dots', attrs: { 'aria-hidden': 'true' } });

  const tool = (icon: string, label: string, onTap: () => void) => {
    const btn = h('button', { attrs: { type: 'button', 'aria-label': label, 'data-icon': icon } });
    btn.addEventListener('click', onTap);
    return btn;
  };
  const back = tool('back', 'Back', () => step(-1));
  const forward = tool('forward', 'Forward', () => step(1));
  const tabs = tool('pages', 'Pages', () => switcher(true));
  const tools = h('div', { className: 'mobsafari__tools' }, [back, forward, tool('bookmarks', 'Bookmarks', bookmarks), tabs]);

  const newPage = h('button', { className: 'ios-navbar__button', text: 'New Page', attrs: { type: 'button' } });
  newPage.addEventListener('click', () => {
    open('https://www.google.com/');
    switcher(false);
  });
  const done = h('button', { className: 'ios-navbar__button ios-navbar__button--done', text: 'Done', attrs: { type: 'button' } });
  done.addEventListener('click', () => switcher(false));
  const switchTools = h('div', { className: 'mobsafari__switch' }, [newPage, done]);

  const root = h('div', { className: 'mobsafari' }, [
    h('div', { className: 'mobsafari__bar' }, [title, add, url, reload]),
    strip,
    dots,
    tools,
    switchTools,
  ]);

  const page = () => pages[active]!;
  const current = (p: Page) => p.history[p.cursor]!;

  function paint(): void {
    const p = page();
    title.textContent = host(current(p)).split('/')[0]!;
    url.textContent = host(current(p));
    root.dataset.loading = String(p.loading);
    reload.setAttribute('aria-label', p.loading ? 'Stop' : 'Reload');
    back.disabled = p.cursor < 1;
    forward.disabled = p.cursor >= p.history.length - 1;
    tabs.dataset.count = pages.length > 1 ? String(pages.length) : '';
    newPage.disabled = pages.length >= MAX_PAGES;
    pages.forEach((q, i) => {
      q.el.dataset.active = String(i === active);
    });
    dots.replaceChildren(...pages.map((_, i) => h('i', { attrs: { 'data-active': String(i === active) } })));
  }

  function load(p: Page): void {
    p.loading = true;
    p.frame.src = frameUrl(current(p));
    paint();
  }
  function go(address: string): void {
    const p = page();
    p.history.splice(p.cursor + 1);
    p.history.push(address);
    p.cursor = p.history.length - 1;
    visited.unshift(address);
    load(p);
  }
  function step(by: number): void {
    const p = page();
    if (!p.history[p.cursor + by]) return;
    p.cursor += by;
    load(p);
  }

  function open(address: string): void {
    const frame = h('iframe', {
      attrs: {
        title: 'Safari page',
        // Same terms as the desktop Safari, and safe for the same reason: what is
        // framed is always cross-origin.
        sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups',
        referrerpolicy: 'no-referrer',
      },
    });
    const close = h('button', { className: 'mobsafari__close', attrs: { type: 'button', 'aria-label': 'Close page' } });
    const shield = h('button', { className: 'mobsafari__shield', attrs: { type: 'button', 'aria-label': 'Show page' } });
    const el = h('div', { className: 'mobsafari__page' }, [frame, shield, close]);
    const p: Page = { el, frame, history: [], cursor: -1, loading: false };
    frame.addEventListener('load', () => {
      // Attaching the frame loads a blank page before there is an address.
      if (!p.history.length) return;
      p.loading = false;
      if (p === page()) paint();
    });
    shield.addEventListener('click', () => {
      active = pages.indexOf(p);
      switcher(false);
    });
    close.addEventListener('click', () => {
      const i = pages.indexOf(p);
      pages.splice(i, 1);
      el.remove();
      active = Math.min(active, pages.length - 1);
      if (!pages.length) open('https://www.google.com/');
      else paint();
    });
    pages.push(p);
    strip.append(el);
    active = pages.length - 1;
    go(address);
  }

  function switcher(on: boolean): void {
    root.dataset.switching = String(on);
    if (on) requestAnimationFrame(() => {
      strip.scrollLeft = active * 220;
    });
    paint();
  }
  strip.addEventListener('scroll', () => {
    if (root.dataset.switching !== 'true') return;
    const next = Math.max(0, Math.min(pages.length - 1, Math.round(strip.scrollLeft / 220)));
    if (next === active) return;
    active = next;
    paint();
  }, { passive: true });

  /** Address and search, over a dimmed page. */
  function edit(): void {
    const address = h('input', {
      attrs: { type: 'text', inputmode: 'url', 'aria-label': 'Address', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' },
    });
    address.value = current(page());
    const search = h('input', { attrs: { type: 'search', placeholder: 'Google', 'aria-label': 'Google' } });
    const cancel = h('button', { className: 'ios-navbar__button', text: 'Cancel', attrs: { type: 'button' } });
    const form = h('div', { className: 'mobsafari__edit' }, [
      h('div', { className: 'mobsafari__fields' }, [cancel, address, search]),
    ]);
    const close = () => form.remove();
    cancel.addEventListener('click', close);
    form.addEventListener('click', (e) => {
      if (e.target === form) close();
    });
    address.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      close();
      go(resolveInput(address.value));
    });
    search.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !search.value.trim()) return;
      close();
      go(`https://www.google.com/search?q=${encodeURIComponent(search.value.trim())}`);
    });
    root.append(form);
    address.focus();
    address.select();
  }

  function bookmarks(): void {
    const close = () => {
      if (panel) removeModal(panel.el);
      panel = null;
    };
    panel = bookmarksPanel(prefs, {
      visited,
      onClose: close,
      visit: (address) => {
        close();
        go(address);
      },
    });
    root.append(panel.el);
    reach(root);
  }

  add.addEventListener('click', () => {
    const address = current(page());
    actionSheet('', [
      { label: 'Add Bookmark', onTap: () => addBookmark(prefs, root, address) },
      // A site that refuses to be framed shows nothing here, and there is no way to
      // detect that, so the way out has to be on offer all the time.
      { label: 'Open in New Tab', onTap: () => openLink(address) },
      { label: 'Cancel', style: 'cancel' },
    ]);
  });
  url.addEventListener('click', edit);
  reload.addEventListener('click', () => {
    const p = page();
    if (!p.loading) return load(p);
    p.loading = false;
    paint();
  });

  container.append(root);
  open('https://www.google.com/');

  return {
    back() {
      if (panel?.back()) return true;
      // The last one is on top: the folder list opens over Add Bookmark.
      const over = [...root.querySelectorAll<HTMLElement>(':scope > .mobsafari__edit, :scope > .ios-modal')].pop();
      if (over) {
        removeModal(over);
        panel = null;
        return true;
      }
      if (root.dataset.switching === 'true') {
        switcher(false);
        return true;
      }
      if (page().cursor < 1) return false;
      step(-1);
      return true;
    },
    unmount() {
      for (const p of pages) p.frame.src = 'about:blank';
      container.innerHTML = '';
    },
  };
}
