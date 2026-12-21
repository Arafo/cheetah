/**
 * 10.0 started every run of text on a whole pixel, centred or not. A browser centres to
 * the fraction, which blurs a label by up to half a pixel and is easy to see beside the
 * real thing. This moves each centred label left to the pixel it would have started on.
 */
const LABELS = '.window__title, .deskicon span, .finder__icon > *, .finder__place span, .pref__tool span, .pref__pane span, .ends span, .name, .finder__col, .about p, .about-mac p, .about-mac dt, .menu__key, .finder__col--size, .btn-aqua > .btn-aqua__text, .dock__label';

export function snapLabels(root: HTMLElement): void {
  const labels = [...root.querySelectorAll<HTMLElement>(LABELS)];
  for (const el of labels) el.style.translate = '';
  const range = document.createRange();
  // Read them all before moving any, so the page is laid out once.
  const lefts = labels.map((el) => {
    range.selectNodeContents(el);
    return (el instanceof HTMLImageElement ? el : range).getBoundingClientRect?.().left ?? 0;
  });
  labels.forEach((el, i) => {
    // What is set against the right goes to the nearest pixel, the rest to the one before.
    const slack = el.classList.contains('finder__col--size') ? 0.5 : 0.12;
    const over = lefts[i]! - Math.floor(lefts[i]! + slack);
    if (Math.abs(over) > 0.01) el.style.translate = `${-over}px 0`;
  });
}

/** Keeps them there as windows come, go and change size. Returns how to stop. */
export function keepSnapped(root: HTMLElement): { again(): void; stop(): void } {
  let frame = 0;
  const again = () => {
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        snapLabels(root);
      });
    }
  };
  const observer = new MutationObserver(again);
  observer.observe(root, { childList: true, subtree: true });
  again();
  return {
    again,
    stop() {
      cancelAnimationFrame(frame);
      observer.disconnect();
    },
  };
}
