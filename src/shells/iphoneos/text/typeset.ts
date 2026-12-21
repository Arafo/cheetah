import { h } from '../../../ui/aqua';
import { canPaint, paintLine, placeLine, textWidth } from './paint';
import type { Grid, TextStyle } from './paint';

/**
 * The parts that slide, zoom or scroll. They rest on whole points, so text inside one
 * is placed relative to it and stays put while it moves.
 */
const FRAMES =
  '.ios-app, .ios-appview, .ios-nav__content > *, .ios-navbar__items, .ios-switch__strip, ' +
  '.ios-scroll__body, .ios-wheel__rows, .ios-sheet, .ios-alert, .ios-lock > *, .ios-screen';

interface Line {
  text: string;
  x: number;
  right: number;
  top: number;
}

interface Painted {
  canvas: HTMLCanvasElement;
  key: string;
  x: number;
  y: number;
}

/**
 * `--text-start`: what the system did with the start of a line it had centred, `floor`,
 * `ceil` or `round` to a whole point or down to a `half`, and how far past that it began.
 */
function starter(value: string): (x: number) => number {
  const [how, past] = value.split(' ');
  if (how === 'half') return (x) => Math.floor(2 * x + 0.04) / 2 + Number(past ?? 0);
  if (how !== 'floor' && how !== 'ceil' && how !== 'round') return (x) => x;
  // The browser's 64ths must not tip a position that is already whole.
  const slack = how === 'floor' ? 0.02 : how === 'ceil' ? -0.02 : 0;
  return (x) => Math[how](x + slack) + Number(past ?? 0);
}

export interface Typesetter {
  /** Repaints whatever changed. Cheap when nothing did. */
  sync(): void;
  destroy(): void;
}

/** Splits a text node into the lines the browser broke it into, in client pixels. */
function linesOf(node: Text): Line[] {
  const range = document.createRange();
  range.selectNodeContents(node);
  const rects = range.getClientRects();
  if (!rects.length || !rects[0]!.width) return [];
  const flat = (s: string) => s.replace(/\s+/g, ' ');
  if (rects.length === 1) return [{ text: flat(node.data).trimStart(), x: rects[0]!.left, right: rects[0]!.right, top: rects[0]!.top }];

  const lines: Line[] = [];
  const add = (start: number, end: number): void => {
    range.setStart(node, start);
    range.setEnd(node, end);
    const parts = range.getClientRects();
    // A word broken across lines has to be followed letter by letter.
    if (parts.length > 1 && end - start > 1) {
      for (let i = start; i < end; i++) add(i, i + 1);
      return;
    }
    const rect = parts[0];
    if (!rect) return;
    const line = lines[lines.length - 1];
    const text = flat(node.data.slice(start, end));
    if (line && Math.abs(line.top - rect.top) < 2) {
      line.text += text;
      line.right = rect.right;
    } else lines.push({ text, x: rect.left, right: rect.right, top: rect.top });
  };
  let gap = 0;
  for (const word of node.data.matchAll(/\S+/g)) {
    const line = lines[lines.length - 1];
    const before = lines.length;
    if (line && word.index > gap) line.text += ' ';
    add(word.index, word.index + word[0].length);
    if (line && lines.length > before) line.text = line.text.trimEnd();
    gap = word.index + word[0].length;
  }
  return lines;
}

/**
 * Draws every piece of text on the phone's screen as iPhone OS drew it, which no
 * browser does by itself (see `hinting.ts`). The real text stays in the page, only
 * unseen, so it is still what gets read aloud, searched, translated and laid out.
 */
export function createTypesetter(screen: HTMLElement): Typesetter {
  if (!canPaint()) return { sync: () => undefined, destroy: () => undefined };

  const painted = new Map<Text, Painted[]>();
  const ascents = new Map<string, number>();
  screen.classList.add('ios-screen--typeset');

  /** From the top of a line's text to its baseline, in points. */
  function ascentOf(style: TextStyle): number {
    const key = `${style.weight} ${style.size} ${style.family}`;
    let found = ascents.get(key);
    if (found === undefined) {
      const mark = h('i', { style: { display: 'inline-block', width: '0', height: '0' } });
      const probe = h('div', {
        attrs: { 'aria-hidden': 'true' },
        style: { position: 'absolute', visibility: 'hidden', font: `${style.weight} ${style.size}px ${style.family}` },
        text: 'x',
      });
      probe.append(mark);
      screen.append(probe);
      const range = document.createRange();
      range.selectNodeContents(probe.firstChild!);
      const scale = screen.getBoundingClientRect().width / 320;
      found = (mark.getBoundingClientRect().bottom - range.getBoundingClientRect().top) / scale;
      probe.remove();
      ascents.set(key, found);
    }
    return found;
  }

  function drop(node: Text): void {
    painted.get(node)?.forEach((p) => p.canvas.remove());
    painted.delete(node);
  }

  function sync(): void {
    if (!screen.isConnected) return;
    const corner = screen.getBoundingClientRect();
    if (!corner.width) return;
    const dpr = window.devicePixelRatio || 1;
    const grid: Grid = { density: (corner.width / 320) * dpr, x: corner.left * dpr, y: corner.top * dpr };

    // `!important` is the one thing that outranks a running animation.
    const held: { el: HTMLElement; style: string | null }[] = [];
    const hold = (el: HTMLElement): void => {
      if (getComputedStyle(el).transform === 'none') return;
      held.push({ el, style: el.getAttribute('style') });
      el.style.setProperty('transform', 'none', 'important');
    };

    // A frame's place at rest, and how to turn client pixels inside it into points.
    const frames = new Map<Element, { toX(client: number): number; toY(client: number): number; scale: number }>();
    const frameOf = (el: Element) => {
      const frame = el.closest<HTMLElement>(FRAMES) ?? screen;
      let found = frames.get(frame);
      if (!found) {
        let rect = frame.getBoundingClientRect();
        // One that is zooming starts at a hundredth of its size, where nothing can be measured.
        if (Math.abs((rect.width / frame.offsetWidth) * (320 / corner.width) - 1) > 0.01) {
          for (let at: HTMLElement | null = frame; at && at !== screen; at = at.parentElement) hold(at);
          rect = frame.getBoundingClientRect();
        }
        const scale = rect.width / frame.offsetWidth;
        let left = 0;
        let top = 0;
        for (let at: HTMLElement | null = frame; at && at !== screen; at = at.offsetParent as HTMLElement | null) {
          left += at.offsetLeft;
          top += at.offsetTop;
        }
        found = {
          scale,
          toX: (client) => (client - rect.left) / scale + left,
          toY: (client) => (client - rect.top) / scale + top + frame.scrollTop,
        };
        frames.set(frame, found);
      }
      return found;
    };

    const styles = new Map<Element, (TextStyle & { start: (x: number) => number }) | null>();
    const styleOf = (el: Element) => {
      let found = styles.get(el);
      if (found === undefined) {
        const css = getComputedStyle(el);
        found = css.visibility === 'hidden' ? null : {
          family: css.fontFamily,
          weight: css.fontWeight,
          style: css.fontStyle,
          size: parseFloat(css.fontSize),
          color: css.color,
          gap: parseFloat(css.wordSpacing) || 0,
          ink: css.getPropertyValue('--text-ink').trim(),
          shadow: css.getPropertyValue('--text-shadow').trim(),
          start: starter(css.getPropertyValue('--text-start').trim()),
        };
        styles.set(el, found);
      }
      return found;
    };

    // Read everything first and write afterwards, so the page is laid out once.
    const seen = new Set<Text>();
    const jobs: { node: Text; index: number; key: string; paint(canvas: HTMLCanvasElement): { left: number; top: number } }[] = [];
    const counts = new Map<Text, number>();
    const walker = document.createTreeWalker(screen, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement!;
      if (!node.data.trim() || parent.closest('textarea, select, script, style')) continue;
      const style = styleOf(parent);
      if (!style) continue;
      const frame = frameOf(parent);
      const lines = linesOf(node);
      if (!lines.length) continue;
      seen.add(node);
      counts.set(node, lines.length);
      lines.forEach((line, index) => {
        let text = line.text;
        const box = parent.closest<HTMLElement>('.ios-ellipsis') ?? parent;
        const edge = box.getBoundingClientRect().right;
        // Whether it fits is the browser's call: its letters are not quite as wide as ours.
        if (line.right > edge + frame.scale / 2 && getComputedStyle(box).textOverflow === 'ellipsis') {
          const room = (edge - line.x) / frame.scale;
          while (text && textWidth(style, `${text}…`) > room) text = text.slice(0, -1);
          text = `${text.trimEnd()}…`;
        }
        const x = style.start(frame.toX(line.x));
        const baseline = Math.round(frame.toY(line.top) + ascentOf(style));
        const key = [text, x.toFixed(2), baseline, style.weight, style.size, style.color, style.ink, style.shadow, grid.density, grid.x, grid.y].join('|');
        if (painted.get(node)?.[index]?.key === key) return;
        jobs.push({
          node,
          index,
          key,
          paint(canvas) {
            const place = placeLine(style, x, baseline, textWidth(style, text), grid);
            paintLine(canvas, text, style, x, baseline, grid, place);
            canvas.style.width = `${place.width / grid.density}px`;
            canvas.style.height = `${place.height / grid.density}px`;
            return { left: (place.left - grid.x) / grid.density, top: (place.top - grid.y) / grid.density };
          },
        });
      });
    }

    for (const [node, list] of painted) {
      if (!seen.has(node) || !node.isConnected) drop(node);
      else list.splice(counts.get(node)!).forEach((p) => p.canvas.remove());
    }

    const placed: { entry: Painted; want: { left: number; top: number } }[] = [];
    for (const job of jobs) {
      const list = painted.get(job.node) ?? [];
      painted.set(job.node, list);
      let entry = list[job.index];
      if (!entry) {
        entry = { canvas: h('canvas', { className: 'ios-glyphs', attrs: { 'aria-hidden': 'true' } }), key: '', x: 0, y: 0 };
        list[job.index] = entry;
      }
      if (entry.canvas.parentNode !== job.node.parentNode) job.node.parentElement!.append(entry.canvas);
      entry.key = job.key;
      placed.push({ entry, want: job.paint(entry.canvas) });
    }
    // Where each canvas is counted from depends on its ancestors, so ask it.
    const moves = placed.map(({ entry, want }) => {
      const frame = frameOf(entry.canvas.parentElement!);
      const rect = entry.canvas.getBoundingClientRect();
      return { entry, dx: want.left - frame.toX(rect.left), dy: want.top - frame.toY(rect.top) };
    });
    for (const { entry, dx, dy } of moves) {
      entry.x += dx;
      entry.y += dy;
      entry.canvas.style.left = `${entry.x}px`;
      entry.canvas.style.top = `${entry.y}px`;
    }
    for (const { el, style } of held) {
      if (style === null) el.removeAttribute('style');
      else el.setAttribute('style', style);
    }
    observer.takeRecords();
  }

  const observer = new MutationObserver(sync);
  observer.observe(screen, { subtree: true, childList: true, characterData: true, attributes: true });
  // Being pressed or focused changes colours without changing the page.
  const timers = new Set<number>();
  const later = () => {
    requestAnimationFrame(sync);
    // On touch screens the pressed look outlasts the press.
    for (const ms of [80, 400]) {
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        sync();
      }, ms);
      timers.add(timer);
    }
  };
  const events = ['pointerdown', 'pointerup', 'pointercancel', 'focusin', 'focusout', 'keydown', 'keyup'];
  for (const type of events) document.addEventListener(type, later);

  sync();
  return {
    sync,
    destroy() {
      observer.disconnect();
      timers.forEach((timer) => clearTimeout(timer));
      for (const type of events) document.removeEventListener(type, later);
      for (const node of [...painted.keys()]) drop(node);
      screen.classList.remove('ios-screen--typeset');
    },
  };
}
