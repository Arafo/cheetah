import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

/**
 * Doom integration point.
 *
 * The game itself is NOT vendored here. Running it needs two third-party binaries —
 * a WASM port of the engine and the shareware `DOOM1.WAD` — and pulling several
 * megabytes of executable code from an upstream nobody in this repo has vetted is a
 * decision for a human, not something to do on a build's behalf.
 *
 * To enable it, drop a build into `public/doom/`:
 *
 *   public/doom/doom.js     the port's loader script
 *   public/doom/doom.wasm   the compiled engine
 *   public/doom/doom1.wad   the shareware episode
 *
 * id Software's shareware licence permits redistributing the unmodified shareware
 * WAD; the registered episodes are not redistributable. Check the licence of
 * whichever port you choose — they vary.
 *
 * With those files present this app loads `doom.js`, hands it the canvas, and gets
 * out of the way. Without them it says so plainly instead of showing a black box.
 */

const LOADER = 'doom/doom.js';

interface DoomModule {
  default?: (opts: { canvas: HTMLCanvasElement; wad: string }) => Promise<void>;
}

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const canvas = h('canvas', {
    className: 'doom__canvas',
    attrs: { width: '640', height: '400', 'aria-label': 'Doom' },
  });

  const message = h('div', { className: 'doom__message' });
  const screen = h('div', { className: 'doom' }, [message]);
  container.append(screen);

  let cancelled = false;

  function explain(): void {
    message.replaceChildren(
      h('h2', { text: 'Doom is not installed', style: { margin: '0 0 10px', fontSize: '15px' } }),
      h('p', {
        text: 'The engine and its data file are third-party binaries and are not bundled with this site.',
        style: { margin: '0 0 8px', lineHeight: '1.6' },
      }),
      h('p', { text: 'To enable it, add a WASM build you trust:', style: { margin: '0 0 6px' } }),
      h('pre', {
        className: 'doom__paths',
        text: 'public/doom/doom.js\npublic/doom/doom.wasm\npublic/doom/doom1.wad',
      }),
      h('p', {
        text: "id Software's shareware licence allows redistributing the unmodified shareware episode. Check your chosen port's licence too.",
        style: { margin: '8px 0 0', lineHeight: '1.6', color: 'var(--text-dim)' },
      }),
    );
  }

  async function boot(): Promise<void> {
    try {
      const probe = await fetch(LOADER, { method: 'HEAD' });
      if (!probe.ok) throw new Error('loader missing');
      if (cancelled) return;

      const module = (await import(/* @vite-ignore */ `/${LOADER}`)) as DoomModule;
      if (cancelled) return;

      if (typeof module.default !== 'function') throw new Error('loader has no default export');

      message.replaceChildren();
      screen.append(canvas);
      await module.default({ canvas, wad: 'doom/doom1.wad' });
    } catch {
      if (!cancelled) explain();
    }
  }

  void boot();

  return {
    unmount() {
      cancelled = true;
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
