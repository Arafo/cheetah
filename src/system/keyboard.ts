import type { WindowManager } from './WindowManager';

/**
 * Binds Cmd/Ctrl+` to window cycling, so the desktop is navigable without a
 * pointer. Required by the spec's accessibility section.
 */
export function attachWindowCycling(
  wm: WindowManager,
  target: EventTarget = window,
): () => void {
  const onKeyDown = (event: Event) => {
    const e = event as KeyboardEvent;
    if (e.key !== '`' || !(e.metaKey || e.ctrlKey)) return;
    e.preventDefault();
    wm.cycle();
  };

  target.addEventListener('keydown', onKeyDown);
  return () => target.removeEventListener('keydown', onKeyDown);
}
