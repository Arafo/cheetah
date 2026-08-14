import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

const URL = 'https://palabro.app/';

/**
 * Palabro, embedded.
 *
 * It is somebody else's site running in a frame, not a reimplementation, so it
 * keeps its own origin, its own storage and its own updates. Checked before
 * building this: palabro.app sends no X-Frame-Options and no frame-ancestors
 * CSP, which is why this works at all - most sites refuse to be framed and show
 * an empty box instead. If that ever changes, the strip at the bottom is the way
 * out, which is also why it is always there rather than only on failure: there
 * is no reliable way for the page to detect that a frame was refused.
 */
export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  const root = h('div', { className: 'palabro' });

  const status = h('div', { className: 'palabro__status', text: 'Loading palabro.app…' });

  const frame = h('iframe', {
    className: 'palabro__frame',
    attrs: {
      src: URL,
      title: 'Palabro',
      // Nothing here needs the parent, and the frame should not be able to
      // navigate this page out from under the desktop.
      sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
      referrerpolicy: 'no-referrer',
      loading: 'lazy',
    },
  }) as HTMLIFrameElement;

  frame.addEventListener('load', () => {
    status.textContent = URL.replace(/^https:\/\/|\/$/g, '');
  });

  const open = h('a', {
    className: 'palabro__open',
    text: 'Open in a new tab',
    attrs: { href: URL, target: '_blank', rel: 'noopener noreferrer' },
  });

  const bar = h('div', { className: 'palabro__bar' }, [status, open]);
  root.append(frame, bar);
  container.append(root);

  return {
    unmount() {
      // Drop the src first so the framed page stops work before it is detached.
      frame.src = 'about:blank';
      root.remove();
    },
  };
}
