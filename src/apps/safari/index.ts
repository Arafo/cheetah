import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

/**
 * Safari 1.0, an anachronism by two years (Cheetah shipped with Internet
 * Explorer 5), chosen for recognizability and recorded as deliberate in the spec.
 *
 * This is a real browser, not a viewer for local pages: it frames the live web
 * and opens on google.com.
 *
 * ## Framing Google
 *
 * www.google.com sends `x-frame-options: SAMEORIGIN`, so the plain URL renders
 * as an empty box. Google also serves the same pages with `igu=1`, and those
 * responses carry no frame-ancestors restriction at all - verified against both
 * `/webhp?igu=1` and `/search?igu=1`. That is what actually goes in the frame,
 * while the address bar shows the clean URL, the way a browser shows the page
 * you asked for rather than the request it made.
 *
 * ## What a sandboxed frame cannot do
 *
 * The framed page is cross-origin, so its URL, its title and its own history are
 * all unreadable from here. Back and forward therefore walk a stack this app
 * keeps itself: they return to pages *this browser* navigated to, and cannot see
 * a link the user followed inside the frame. Nor can a load failure be detected
 * - a refused frame fires `load` just like a successful one - which is why the
 * status bar always carries a way out to a real tab rather than waiting to
 * offer one after something goes wrong.
 */
const HOME = 'https://www.google.com/';

/** What goes in the frame: Google's embeddable variant, everything else as-is. */
export function frameUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (!/(^|\.)google\.[a-z.]+$/i.test(parsed.hostname)) return url;
  if (parsed.pathname === '/') parsed.pathname = '/webhp';
  parsed.searchParams.set('igu', '1');
  return parsed.toString();
}

/**
 * What the user typed, resolved the way an address bar resolves it: a URL if it
 * can be one, a Google search if it cannot.
 */
export function resolveInput(input: string): string {
  const value = input.trim();
  if (!value) return HOME;
  if (/^https?:\/\//i.test(value)) return value;
  // A bare host, with or without a path: "apple.com", "github.com/arafo".
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(value)) return `https://${value}`;
  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const history: string[] = [];
  let cursor = -1;

  const back = h('button', {
    className: 'safari__btn',
    text: '◀',
    attrs: { type: 'button', 'aria-label': 'Back' },
  });
  const forward = h('button', {
    className: 'safari__btn',
    text: '▶',
    attrs: { type: 'button', 'aria-label': 'Forward' },
  });
  const reload = h('button', {
    className: 'safari__btn',
    text: '⟳',
    attrs: { type: 'button', 'aria-label': 'Reload' },
  });
  const home = h('button', {
    className: 'safari__btn',
    text: '⌂',
    attrs: { type: 'button', 'aria-label': 'Home' },
  });
  const address = h('input', {
    className: 'safari__address',
    attrs: { type: 'text', 'aria-label': 'Address', spellcheck: 'false' },
  });

  const frame = h('iframe', {
    className: 'safari__frame',
    attrs: {
      title: 'Safari',
      // allow-same-origin is safe here only because the framed page is always
      // cross-origin: a same-origin page granted both this and allow-scripts
      // could reach back into the desktop and lift the sandbox off itself.
      sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups',
      referrerpolicy: 'no-referrer',
    },
  });

  const status = h('span', { className: 'safari__status-text', text: 'Done' });
  const escape = h('a', {
    className: 'safari__external',
    text: 'Open in a new tab',
    attrs: { href: HOME, target: '_blank', rel: 'noopener noreferrer' },
  });

  function render(): void {
    const url = history[cursor] ?? HOME;
    address.value = url;
    escape.setAttribute('href', url);
    back.disabled = cursor < 1;
    forward.disabled = cursor >= history.length - 1;
    status.textContent = 'Loading…';
    frame.setAttribute('src', frameUrl(url));
  }

  /** Pushes a new entry, discarding anything forward of here, as browsers do. */
  function go(url: string): void {
    history.splice(cursor + 1);
    history.push(url);
    cursor = history.length - 1;
    render();
  }

  back.addEventListener('click', () => {
    if (cursor < 1) return;
    cursor -= 1;
    render();
  });
  forward.addEventListener('click', () => {
    if (cursor >= history.length - 1) return;
    cursor += 1;
    render();
  });
  reload.addEventListener('click', render);
  home.addEventListener('click', () => go(HOME));

  address.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    go(resolveInput(address.value));
  });
  // Clicking the field selects the whole address, as it does in a real browser.
  address.addEventListener('focus', () => address.select());

  frame.addEventListener('load', () => {
    // Only ever means "the frame settled". A site that refuses to be embedded
    // fires this too, having rendered nothing.
    status.textContent = 'Done';
  });

  container.append(
    h('div', { className: 'safari' }, [
      h('div', { className: 'safari__toolbar' }, [back, forward, reload, home, address]),
      frame,
      h('div', { className: 'safari__status' }, [status, escape]),
    ]),
  );

  go(HOME);

  return {
    unmount() {
      // Stops whatever the page is doing before it is detached; without this a
      // framed page keeps running until the frame is collected.
      frame.setAttribute('src', 'about:blank');
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
