import { describe, it, expect, beforeEach } from 'vitest';
import { askModal } from './dialogs';

let desktop: HTMLElement;
beforeEach(() => {
  desktop = document.createElement('div');
  document.body.replaceChildren(desktop);
});

const ask = () => askModal(desktop, { text: 'Are you sure?', buttons: ['Cancel', 'Log Out'] });
const buttons = () => [...desktop.querySelectorAll<HTMLButtonElement>('button')];
const key = (k: string) => (document.activeElement ?? desktop).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('askModal', () => {
  it('answers with the button that was pressed, and goes away', async () => {
    const answer = ask();
    buttons().find((b) => b.textContent === 'Log Out')!.click();
    expect(await answer).toBe('Log Out');
    expect(buttons()).toHaveLength(0);
  });

  it('takes the last button for Return and Cancel for Escape', async () => {
    const yes = ask();
    key('Enter');
    expect(await yes).toBe('Log Out');
    const no = ask();
    key('Escape');
    expect(await no).toBe('Cancel');
  });
});
