import type { AppContext, AppInstance } from '../types';
import { h } from '../../ui/aqua';

/**
 * The port's `onFrameRender` always hands back its native 640x400 buffer - the
 * `screenWidth`/`screenHeight` options only downscale the per-pixel callback, which
 * we do not use. Sizing the canvas any other way makes every ImageData throw.
 */
const DOOM_W = 640;
const DOOM_H = 400;

/**
 * Doom, via the MIT-licensed `wasm-doom` package. The WASM binary is copied out of
 * node_modules into public/doom/ at build time and served from our own origin -
 * the package would otherwise fetch it from jsDelivr, and the site should not depend
 * on a third-party CDN at runtime.
 *
 * The engine and its shareware data trace to Cornelius Diekmann's wasm-fizzbuzz build.
 */
export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  container.style.padding = '0';

  const canvas = h('canvas', {
    className: 'doom__canvas',
    attrs: { width: String(DOOM_W), height: String(DOOM_H), tabindex: '0', 'aria-label': 'Doom' },
  });

  const status = h('div', { className: 'doom__status', text: 'Loading Doom…' });
  const screen = h('div', { className: 'doom' }, [canvas, status]);
  container.append(screen);

  const ctx2d = canvas.getContext('2d');
  let cancelled = false;

  async function boot(): Promise<void> {
    try {
      const { DOOM } = await import('wasm-doom');
      if (cancelled) return;

      const doom = new DOOM({
        screenWidth: DOOM_W,
        screenHeight: DOOM_H,
        wasmURL: 'doom/doom.wasm',
        keyboardTarget: canvas,
        onFrameRender: ({ screen: pixels }) => {
          if (cancelled || !ctx2d) return;
          ctx2d.putImageData(new ImageData(pixels, DOOM_W, DOOM_H), 0, 0);
        },
      });

      await doom.start();
      if (cancelled) return;

      status.textContent = 'Click the screen, then use arrows, Ctrl to fire, Space to open.';
      canvas.focus();
    } catch (error) {
      if (cancelled) return;
      status.textContent = `Doom failed to start: ${
        error instanceof Error ? error.message : 'unknown error'
      }`;
    }
  }

  canvas.addEventListener('click', () => canvas.focus());
  void boot();

  return {
    unmount() {
      cancelled = true;
      container.innerHTML = '';
      container.removeAttribute('style');
    },
  };
}
