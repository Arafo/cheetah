/**
 * Full screen, where the browser has it. iPhone Safari does not offer it to a page:
 * there the site is full screen when opened from its Home Screen icon instead.
 */
export const canFullscreen = (): boolean => document.fullscreenEnabled === true;

export const isFullscreen = (): boolean => !!document.fullscreenElement;

/** Has to come from a click or a tap, or the browser refuses. */
export async function setFullscreen(on: boolean): Promise<void> {
  if (on === isFullscreen()) return;
  try {
    // The whole document: menus and dialogs hang off the body, not off a shell.
    await (on ? document.documentElement.requestFullscreen() : document.exitFullscreen());
  } catch {
    // Refused. Nothing changed, and the browser has its own way in.
  }
}
