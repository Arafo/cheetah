# Aqua System Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Mac OS X 10.0 window system — z-order, focus, drag, resize, minimize, Dock, menu bar, desktop — ending with a bootable Aqua shell running a demo app.

**Architecture:** Pure logic (geometry, z-order, preferences) is separated from DOM rendering so the hard parts are unit-testable without a browser. `WindowManager` owns state and emits changes; `Window` renders one window and translates pointer gestures into manager calls. Apps mount into a container and never touch the manager directly.

**Tech Stack:** Vite 8, TypeScript 7 (strict), Vitest 4 + jsdom, Playwright. No runtime dependencies.

**Plan 1 of 5.** Later plans (core CV apps, iPhone OS shell, extra apps, games) build on the interfaces defined here. Nothing ships until all five are done — see the spec.

**Spec:** `docs/superpowers/specs/2026-08-12-macosx-aqua-personal-site-design.md`

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.ts`

- [ ] **Step 1: Initialize the project**

```bash
npm init -y
npm install -D vite typescript vitest jsdom @types/node
```

- [ ] **Step 2: Write `tsconfig.json`**

`vite/client` in `types` is required: TypeScript 7 raises TS2882 on side-effect CSS imports
(`import './styles/aqua.css'`) without it, which breaks the build from Task 6 onward.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["vite/client", "vitest/globals"],
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 3: Write `vite.config.ts`**

Import `defineConfig` from `vitest/config`, not `vite` — in Vitest 4 the `test` key is not
part of Vite's own config type and `tsc` will reject it.

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2022' },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});
```

- [ ] **Step 4: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Rafa Marcén</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Write `.gitignore`**

```
node_modules
dist
.DS_Store
*.local
test-results
playwright-report
```

- [ ] **Step 6: Add scripts to `package.json`**

Set the `"scripts"` block to:

```json
{
  "dev": "vite",
  "build": "tsc --noEmit && vite build",
  "preview": "vite preview",
  "test": "vitest run",
  "test:watch": "vitest"
}
```

Also add `"type": "module"` at the top level.

- [ ] **Step 7: Create a placeholder entry point**

`src/main.ts`:

```ts
document.querySelector('#root')!.textContent = 'boot';
```

- [ ] **Step 8: Verify the toolchain**

Run: `npm run build`
Expected: exits 0, writes `dist/`.

Run: `npm test`
Expected: exits 0 with "No test files found" — this is fine, tests arrive in Task 2.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + TypeScript + Vitest"
```

---

### Task 2: Geometry primitives

Pure functions. No DOM. This is where window positioning correctness is decided, so it gets tested hard.

**Files:**
- Create: `src/system/geometry.ts`
- Test: `src/system/geometry.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/system/geometry.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { clampToDesktop, cascadePosition, resizeRect } from './geometry';
import type { Rect } from './geometry';

const DESKTOP = { w: 1440, h: 900 };
const MENU_BAR = 22;
const MIN = { w: 200, h: 120 };

describe('clampToDesktop', () => {
  it('leaves a fully visible window untouched', () => {
    const r: Rect = { x: 100, y: 100, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR)).toEqual(r);
  });

  it('never lets the title bar go under the menu bar', () => {
    const r: Rect = { x: 100, y: -50, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR).y).toBe(MENU_BAR);
  });

  it('keeps a grabbable strip on screen when dragged off the right', () => {
    const r: Rect = { x: 1430, y: 100, w: 400, h: 300 };
    const out = clampToDesktop(r, DESKTOP, MENU_BAR);
    expect(out.x).toBeLessThanOrEqual(1440 - 80);
  });

  it('keeps a grabbable strip on screen when dragged off the left', () => {
    const r: Rect = { x: -390, y: 100, w: 400, h: 300 };
    const out = clampToDesktop(r, DESKTOP, MENU_BAR);
    expect(out.x + out.w).toBeGreaterThanOrEqual(80);
  });

  it('never pushes the title bar below the bottom edge', () => {
    const r: Rect = { x: 100, y: 2000, w: 400, h: 300 };
    expect(clampToDesktop(r, DESKTOP, MENU_BAR).y).toBeLessThanOrEqual(900 - 22);
  });
});

describe('cascadePosition', () => {
  it('places the first window below the menu bar', () => {
    const p = cascadePosition(0, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(p.y).toBeGreaterThanOrEqual(MENU_BAR);
  });

  it('offsets each successive window down and right', () => {
    const a = cascadePosition(0, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    const b = cascadePosition(1, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(b.x).toBeGreaterThan(a.x);
    expect(b.y).toBeGreaterThan(a.y);
  });

  it('wraps back near the origin instead of marching off screen', () => {
    const far = cascadePosition(40, { w: 400, h: 300 }, DESKTOP, MENU_BAR);
    expect(far.x).toBeLessThan(DESKTOP.w - 400);
    expect(far.y).toBeLessThan(DESKTOP.h - 300);
  });
});

describe('resizeRect', () => {
  const start: Rect = { x: 100, y: 100, w: 400, h: 300 };

  it('grows from the south-east edge', () => {
    expect(resizeRect(start, 'se', 50, 40, MIN)).toEqual({ x: 100, y: 100, w: 450, h: 340 });
  });

  it('moves the origin when dragging the north-west edge', () => {
    expect(resizeRect(start, 'nw', 50, 40, MIN)).toEqual({ x: 150, y: 140, w: 350, h: 260 });
  });

  it('only changes width on an east drag', () => {
    expect(resizeRect(start, 'e', 50, 999, MIN)).toEqual({ x: 100, y: 100, w: 450, h: 300 });
  });

  it('only changes height on a south drag', () => {
    expect(resizeRect(start, 's', 999, 40, MIN)).toEqual({ x: 100, y: 100, w: 400, h: 340 });
  });

  it('clamps to the minimum size', () => {
    const out = resizeRect(start, 'se', -9999, -9999, MIN);
    expect(out.w).toBe(MIN.w);
    expect(out.h).toBe(MIN.h);
  });

  it('does not let a north drag past the minimum push the origin further', () => {
    const out = resizeRect(start, 'nw', 9999, 9999, MIN);
    expect(out.w).toBe(MIN.w);
    expect(out.h).toBe(MIN.h);
    expect(out.x).toBe(start.x + start.w - MIN.w);
    expect(out.y).toBe(start.y + start.h - MIN.h);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/geometry.test.ts`
Expected: FAIL — "Failed to resolve import './geometry'".

- [ ] **Step 3: Implement `src/system/geometry.ts`**

```ts
export interface Rect { x: number; y: number; w: number; h: number; }
export interface Size { w: number; h: number; }
export type Edge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const GRAB_STRIP = 80;
const CASCADE_STEP = 24;
const CASCADE_ORIGIN = 40;
const TITLE_BAR = 22;

export function clampToDesktop(rect: Rect, desktop: Size, menuBarHeight: number): Rect {
  const maxX = desktop.w - GRAB_STRIP;
  const minX = GRAB_STRIP - rect.w;
  const maxY = desktop.h - TITLE_BAR;
  return {
    ...rect,
    x: Math.min(maxX, Math.max(minX, rect.x)),
    y: Math.min(maxY, Math.max(menuBarHeight, rect.y)),
  };
}

export function cascadePosition(index: number, size: Size, desktop: Size, menuBarHeight: number) {
  const usableW = Math.max(1, desktop.w - size.w - CASCADE_ORIGIN);
  const usableH = Math.max(1, desktop.h - size.h - menuBarHeight - CASCADE_ORIGIN);
  const stepsX = Math.max(1, Math.floor(usableW / CASCADE_STEP));
  const stepsY = Math.max(1, Math.floor(usableH / CASCADE_STEP));
  const cycle = Math.min(stepsX, stepsY);
  const n = index % cycle;
  return {
    x: CASCADE_ORIGIN + n * CASCADE_STEP,
    y: menuBarHeight + CASCADE_ORIGIN + n * CASCADE_STEP,
  };
}

export function resizeRect(start: Rect, edge: Edge, dx: number, dy: number, min: Size): Rect {
  const movesWest = edge.includes('w');
  const movesNorth = edge.includes('n');
  const changesWidth = movesWest || edge.includes('e');
  const changesHeight = movesNorth || edge.includes('s');

  let w = changesWidth ? start.w + (movesWest ? -dx : dx) : start.w;
  let h = changesHeight ? start.h + (movesNorth ? -dy : dy) : start.h;

  w = Math.max(min.w, w);
  h = Math.max(min.h, h);

  const x = movesWest ? start.x + start.w - w : start.x;
  const y = movesNorth ? start.y + start.h - h : start.y;

  return { x, y, w, h };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/system/geometry.test.ts`
Expected: PASS, 14 tests.

- [ ] **Step 5: Commit**

```bash
git add src/system/geometry.ts src/system/geometry.test.ts
git commit -m "feat: window geometry primitives with clamping and cascade"
```

---

### Task 3: Preferences store

**Files:**
- Create: `src/system/prefs.ts`
- Test: `src/system/prefs.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/system/prefs.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createPrefs, DEFAULT_PREFS } from './prefs';

beforeEach(() => localStorage.clear());

describe('createPrefs', () => {
  it('starts from defaults when storage is empty', () => {
    expect(createPrefs().get()).toEqual(DEFAULT_PREFS);
  });

  it('persists a change across instances', () => {
    createPrefs().set({ appearance: 'graphite' });
    expect(createPrefs().get().appearance).toBe('graphite');
  });

  it('merges partial updates instead of replacing', () => {
    const p = createPrefs();
    p.set({ appearance: 'graphite' });
    p.set({ dockPosition: 'left' });
    expect(p.get()).toMatchObject({ appearance: 'graphite', dockPosition: 'left' });
  });

  it('notifies subscribers on change', () => {
    const p = createPrefs();
    let seen = 0;
    p.subscribe(() => seen++);
    p.set({ appearance: 'graphite' });
    expect(seen).toBe(1);
  });

  it('stops notifying after unsubscribe', () => {
    const p = createPrefs();
    let seen = 0;
    const off = p.subscribe(() => seen++);
    off();
    p.set({ appearance: 'graphite' });
    expect(seen).toBe(0);
  });

  it('falls back to defaults when stored JSON is corrupt', () => {
    localStorage.setItem('aqua.prefs', '{not json');
    expect(createPrefs().get()).toEqual(DEFAULT_PREFS);
  });

  it('drops unknown keys from stored data', () => {
    localStorage.setItem('aqua.prefs', JSON.stringify({ appearance: 'graphite', bogus: 1 }));
    expect(createPrefs().get()).not.toHaveProperty('bogus');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/prefs.test.ts`
Expected: FAIL — cannot resolve `./prefs`.

- [ ] **Step 3: Implement `src/system/prefs.ts`**

```ts
export interface Prefs {
  appearance: 'blue' | 'graphite';
  dockPosition: 'bottom' | 'left' | 'right';
  dockMagnification: boolean;
  wallpaper: string;
  centeredAppleMenu: boolean;
  hasBooted: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  appearance: 'blue',
  dockPosition: 'bottom',
  dockMagnification: true,
  wallpaper: 'aqua-blue',
  centeredAppleMenu: false,
  hasBooted: false,
};

const KEY = 'aqua.prefs';

export interface PrefsStore {
  get(): Prefs;
  set(patch: Partial<Prefs>): void;
  subscribe(fn: (p: Prefs) => void): () => void;
}

function load(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out = { ...DEFAULT_PREFS };
    for (const key of Object.keys(DEFAULT_PREFS) as (keyof Prefs)[]) {
      if (key in parsed) (out[key] as unknown) = parsed[key];
    }
    return out;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function createPrefs(): PrefsStore {
  let state = load();
  const subscribers = new Set<(p: Prefs) => void>();

  return {
    get: () => state,
    set(patch) {
      state = { ...state, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        // Private browsing or quota exceeded — preferences degrade to session-only.
      }
      for (const fn of subscribers) fn(state);
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/system/prefs.test.ts`
Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add src/system/prefs.ts src/system/prefs.test.ts
git commit -m "feat: localStorage-backed preferences store"
```

---

### Task 4: App manifest types and registry

**Files:**
- Create: `src/apps/types.ts`, `src/apps/registry.ts`
- Test: `src/apps/registry.test.ts`

- [ ] **Step 1: Write `src/apps/types.ts`**

No test — this file is types only and has no runtime behaviour to assert.

```ts
import type { Size } from '../system/geometry';

export type ShellId = 'aqua' | 'iphoneos';

export interface AppContext {
  openApp(appId: string): void;
  closeSelf(): void;
}

export interface AppInstance {
  unmount(): void;
  onResize?(w: number, h: number): void;
}

export interface AppManifest {
  id: string;
  name: string;
  icon: string;
  defaultSize: Size;
  minSize: Size;
  resizable: boolean;
  shells: ShellId[];
  inDock: boolean;
  load(): Promise<{ mount(container: HTMLElement, ctx: AppContext): AppInstance }>;
}
```

- [ ] **Step 2: Write the failing tests**

`src/apps/registry.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { createRegistry } from './registry';
import type { AppManifest } from './types';

const app = (id: string, over: Partial<AppManifest> = {}): AppManifest => ({
  id,
  name: id,
  icon: `${id}.png`,
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: async () => ({ mount: () => ({ unmount() {} }) }),
  ...over,
});

describe('createRegistry', () => {
  it('returns a registered app by id', () => {
    const r = createRegistry([app('resume')]);
    expect(r.get('resume')?.name).toBe('resume');
  });

  it('returns undefined for an unknown id', () => {
    expect(createRegistry([]).get('nope')).toBeUndefined();
  });

  it('rejects duplicate ids', () => {
    expect(() => createRegistry([app('a'), app('a')])).toThrow(/duplicate/i);
  });

  it('filters apps by shell', () => {
    const r = createRegistry([app('terminal', { shells: ['aqua'] }), app('resume')]);
    expect(r.forShell('iphoneos').map((a) => a.id)).toEqual(['resume']);
  });

  it('lists only dock apps in dock order', () => {
    const r = createRegistry([app('a'), app('b', { inDock: false }), app('c')]);
    expect(r.dockApps('aqua').map((x) => x.id)).toEqual(['a', 'c']);
  });

  it('excludes apps from the dock of a shell they do not support', () => {
    const r = createRegistry([app('terminal', { shells: ['aqua'] })]);
    expect(r.dockApps('iphoneos')).toEqual([]);
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npx vitest run src/apps/registry.test.ts`
Expected: FAIL — cannot resolve `./registry`.

- [ ] **Step 4: Implement `src/apps/registry.ts`**

```ts
import type { AppManifest, ShellId } from './types';

export interface Registry {
  get(id: string): AppManifest | undefined;
  all(): AppManifest[];
  forShell(shell: ShellId): AppManifest[];
  dockApps(shell: ShellId): AppManifest[];
}

export function createRegistry(manifests: AppManifest[]): Registry {
  const byId = new Map<string, AppManifest>();
  for (const m of manifests) {
    if (byId.has(m.id)) throw new Error(`Duplicate app id: ${m.id}`);
    byId.set(m.id, m);
  }
  const all = () => [...byId.values()];
  const forShell = (shell: ShellId) => all().filter((m) => m.shells.includes(shell));
  return {
    get: (id) => byId.get(id),
    all,
    forShell,
    dockApps: (shell) => forShell(shell).filter((m) => m.inDock),
  };
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/apps/registry.test.ts`
Expected: PASS, 6 tests.

- [ ] **Step 6: Commit**

```bash
git add src/apps/types.ts src/apps/registry.ts src/apps/registry.test.ts
git commit -m "feat: app manifest types and shell-aware registry"
```

---

### Task 5: WindowManager — open, close, focus, z-order

**Files:**
- Create: `src/system/WindowManager.ts`
- Test: `src/system/WindowManager.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/system/WindowManager.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from './WindowManager';

const DESKTOP = { w: 1440, h: 900 };
let wm: WindowManager;

beforeEach(() => {
  wm = new WindowManager({ desktop: DESKTOP, menuBarHeight: 22 });
});

const open = (appId = 'resume') =>
  wm.open({ appId, title: appId, size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });

describe('open', () => {
  it('returns a unique id per window', () => {
    expect(open()).not.toBe(open());
  });

  it('focuses the newly opened window', () => {
    open('a');
    const b = open('b');
    expect(wm.focused?.id).toBe(b);
  });

  it('cascades so a second window does not sit exactly on the first', () => {
    const a = wm.get(open('a'))!;
    const b = wm.get(open('b'))!;
    expect({ x: b.rect.x, y: b.rect.y }).not.toEqual({ x: a.rect.x, y: a.rect.y });
  });
});

describe('focus', () => {
  it('moves the focused window to the top of the stack', () => {
    const a = open('a');
    open('b');
    wm.focus(a);
    expect(wm.stack.at(-1)?.id).toBe(a);
  });

  it('leaves the stack unchanged when focusing the already-focused window', () => {
    open('a');
    const b = open('b');
    const before = wm.stack.map((w) => w.id);
    wm.focus(b);
    expect(wm.stack.map((w) => w.id)).toEqual(before);
  });

  it('ignores an unknown id', () => {
    open('a');
    expect(() => wm.focus('missing')).not.toThrow();
  });

  it('does not focus a minimized window', () => {
    const a = open('a');
    open('b');
    wm.minimize(a);
    wm.focus(a);
    expect(wm.focused?.id).not.toBe(a);
  });
});

describe('close', () => {
  it('removes the window', () => {
    const a = open('a');
    wm.close(a);
    expect(wm.get(a)).toBeUndefined();
  });

  it('passes focus to the next window down the stack', () => {
    const a = open('a');
    const b = open('b');
    wm.close(b);
    expect(wm.focused?.id).toBe(a);
  });

  it('reports no focused window once the last one closes', () => {
    wm.close(open('a'));
    expect(wm.focused).toBeNull();
  });

  it('skips minimized windows when reassigning focus', () => {
    const a = open('a');
    const b = open('b');
    const c = open('c');
    wm.minimize(b);
    wm.focus(c);
    wm.close(c);
    expect(wm.focused?.id).toBe(a);
  });
});

describe('minimize and restore', () => {
  it('marks the window minimized', () => {
    const a = open('a');
    wm.minimize(a);
    expect(wm.get(a)?.minimized).toBe(true);
  });

  it('keeps minimized windows out of the focus candidates', () => {
    const a = open('a');
    wm.minimize(a);
    expect(wm.focused).toBeNull();
  });

  it('restores to the top of the stack with focus', () => {
    const a = open('a');
    open('b');
    wm.minimize(a);
    wm.restore(a);
    expect(wm.focused?.id).toBe(a);
    expect(wm.get(a)?.minimized).toBe(false);
  });

  it('preserves geometry across minimize and restore', () => {
    const a = open('a');
    wm.setRect(a, { x: 300, y: 200, w: 500, h: 400 });
    wm.minimize(a);
    wm.restore(a);
    expect(wm.get(a)?.rect).toEqual({ x: 300, y: 200, w: 500, h: 400 });
  });
});

describe('setRect', () => {
  it('clamps the title bar back under the menu bar', () => {
    const a = open('a');
    wm.setRect(a, { x: 100, y: -500, w: 400, h: 300 });
    expect(wm.get(a)!.rect.y).toBe(22);
  });
});

describe('subscribe', () => {
  it('notifies on open', () => {
    let n = 0;
    wm.subscribe(() => n++);
    open();
    expect(n).toBe(1);
  });

  it('stops notifying after unsubscribe', () => {
    let n = 0;
    wm.subscribe(() => n++)();
    open();
    expect(n).toBe(0);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/WindowManager.test.ts`
Expected: FAIL — cannot resolve `./WindowManager`.

- [ ] **Step 3: Implement `src/system/WindowManager.ts`**

```ts
import { cascadePosition, clampToDesktop } from './geometry';
import type { Rect, Size } from './geometry';

export interface ManagedWindow {
  id: string;
  appId: string;
  title: string;
  rect: Rect;
  minSize: Size;
  minimized: boolean;
}

export interface OpenOptions {
  appId: string;
  title: string;
  size: Size;
  minSize: Size;
}

interface ManagerOptions {
  desktop: Size;
  menuBarHeight: number;
}

export class WindowManager {
  private windows = new Map<string, ManagedWindow>();
  private order: string[] = [];
  private subscribers = new Set<() => void>();
  private seq = 0;
  private opened = 0;

  constructor(private opts: ManagerOptions) {}

  get stack(): ManagedWindow[] {
    return this.order.map((id) => this.windows.get(id)!);
  }

  get focused(): ManagedWindow | null {
    for (let i = this.order.length - 1; i >= 0; i--) {
      const w = this.windows.get(this.order[i]!)!;
      if (!w.minimized) return w;
    }
    return null;
  }

  get(id: string): ManagedWindow | undefined {
    return this.windows.get(id);
  }

  setDesktop(desktop: Size): void {
    this.opts = { ...this.opts, desktop };
    for (const w of this.windows.values()) {
      w.rect = clampToDesktop(w.rect, desktop, this.opts.menuBarHeight);
    }
    this.emit();
  }

  open(o: OpenOptions): string {
    const id = `win-${++this.seq}`;
    const pos = cascadePosition(this.opened++, o.size, this.opts.desktop, this.opts.menuBarHeight);
    const rect = clampToDesktop(
      { ...pos, w: o.size.w, h: o.size.h },
      this.opts.desktop,
      this.opts.menuBarHeight,
    );
    this.windows.set(id, {
      id,
      appId: o.appId,
      title: o.title,
      rect,
      minSize: o.minSize,
      minimized: false,
    });
    this.order.push(id);
    this.emit();
    return id;
  }

  close(id: string): void {
    if (!this.windows.delete(id)) return;
    this.order = this.order.filter((x) => x !== id);
    this.emit();
  }

  focus(id: string): void {
    const w = this.windows.get(id);
    if (!w || w.minimized) return;
    if (this.order.at(-1) === id) return;
    this.order = this.order.filter((x) => x !== id);
    this.order.push(id);
    this.emit();
  }

  minimize(id: string): void {
    const w = this.windows.get(id);
    if (!w || w.minimized) return;
    w.minimized = true;
    this.emit();
  }

  restore(id: string): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.minimized = false;
    this.order = this.order.filter((x) => x !== id);
    this.order.push(id);
    this.emit();
  }

  setRect(id: string, rect: Rect): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.rect = clampToDesktop(rect, this.opts.desktop, this.opts.menuBarHeight);
    this.emit();
  }

  setTitle(id: string, title: string): void {
    const w = this.windows.get(id);
    if (!w) return;
    w.title = title;
    this.emit();
  }

  subscribe(fn: () => void): () => void {
    this.subscribers.add(fn);
    return () => this.subscribers.delete(fn);
  }

  private emit(): void {
    for (const fn of this.subscribers) fn();
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/system/WindowManager.test.ts`
Expected: PASS, 18 tests.

- [ ] **Step 5: Commit**

```bash
git add src/system/WindowManager.ts src/system/WindowManager.test.ts
git commit -m "feat: WindowManager with z-order, focus and minimize"
```

---

### Task 6: Aqua design tokens and pinstripes

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/aqua.css`
- Modify: `src/main.ts`

- [ ] **Step 1: Write `src/styles/tokens.css`**

```css
:root {
  --font-ui: "Lucida Grande", "Lucida Sans Unicode", "Lucida Sans", Geneva, Verdana, sans-serif;
  --menubar-height: 22px;
  --titlebar-height: 22px;
  --window-radius: 7px;
  --aqua-blue: #3f6595;
  --aqua-highlight: #7fa8d4;
  --window-border: #656565;
  --text: #1a1a1a;
  --text-dim: #555;
  --sep: #c8ccd2;
  --shadow-window: 0 8px 22px rgba(0, 0, 0, 0.45), 0 2px 4px rgba(0, 0, 0, 0.25);
  --pinstripe-light: repeating-linear-gradient(180deg, #fff 0 1px, #f2f4f7 1px 2px);
  --pinstripe-bar: repeating-linear-gradient(180deg, #f7f7f7 0 1px, #e2e2e2 1px 2px);
  --pinstripe-menu: repeating-linear-gradient(180deg, #fbfbfb 0 1px, #eef0f2 1px 2px);
}

:root[data-appearance="graphite"] {
  --aqua-blue: #6b6b6b;
  --aqua-highlight: #a8a8a8;
}
```

- [ ] **Step 2: Write `src/styles/aqua.css`**

```css
* { box-sizing: border-box; }

html, body {
  margin: 0;
  height: 100%;
  overflow: hidden;
  font-family: var(--font-ui);
  font-size: 13px;
  color: var(--text);
  -webkit-font-smoothing: antialiased;
}

#root { height: 100%; }

.desktop {
  position: relative;
  height: 100%;
  overflow: hidden;
  background: radial-gradient(ellipse at 50% 45%, var(--aqua-highlight) 0%, var(--aqua-blue) 55%, #24405f 100%);
}

.window {
  position: absolute;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--window-border);
  border-radius: var(--window-radius) var(--window-radius) 4px 4px;
  background: var(--pinstripe-light);
  box-shadow: var(--shadow-window);
  overflow: hidden;
}

.window[data-focused="false"] { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.28); }
.window[data-minimized="true"] { display: none; }

.window__titlebar {
  height: var(--titlebar-height);
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 7px;
  background: var(--pinstripe-bar);
  border-bottom: 1px solid #979797;
  cursor: default;
  user-select: none;
}

.window[data-focused="false"] .window__titlebar { background: #ededed; }

.window__light {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  padding: 0;
  font: 9px/1 var(--font-ui);
  color: transparent;
  cursor: default;
}

.window__light--close { background: radial-gradient(circle at 35% 30%, #ff9d94, #e0453e); }
.window__light--min   { background: radial-gradient(circle at 35% 30%, #ffdf8a, #e0a02a); }
.window__light--zoom  { background: radial-gradient(circle at 35% 30%, #b6ec8a, #3ea11f); }
.window[data-focused="false"] .window__light { background: #d3d3d3; }
.window__titlebar:hover .window__light { color: rgba(0, 0, 0, 0.6); }
.window__light:focus-visible { outline: 2px solid #1f6feb; outline-offset: 1px; }

.window__title {
  flex: 1;
  text-align: center;
  font-size: 11px;
  font-weight: 500;
  color: #3a3a3a;
  margin-right: 40px;
  pointer-events: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.window[data-focused="false"] .window__title { color: #999; }

.window__body { flex: 1; overflow: auto; padding: 14px; }

.window__grip {
  position: absolute;
  inset: auto 0 0 auto;
  width: 15px;
  height: 15px;
  cursor: nwse-resize;
}

.resize-edge { position: absolute; }
.resize-edge--n  { top: -3px; left: 8px; right: 8px; height: 6px; cursor: ns-resize; }
.resize-edge--s  { bottom: -3px; left: 8px; right: 8px; height: 6px; cursor: ns-resize; }
.resize-edge--e  { right: -3px; top: 8px; bottom: 8px; width: 6px; cursor: ew-resize; }
.resize-edge--w  { left: -3px; top: 8px; bottom: 8px; width: 6px; cursor: ew-resize; }
.resize-edge--ne { top: -3px; right: -3px; width: 11px; height: 11px; cursor: nesw-resize; }
.resize-edge--nw { top: -3px; left: -3px; width: 11px; height: 11px; cursor: nwse-resize; }
.resize-edge--se { bottom: -3px; right: -3px; width: 11px; height: 11px; cursor: nwse-resize; }
.resize-edge--sw { bottom: -3px; left: -3px; width: 11px; height: 11px; cursor: nesw-resize; }

.btn-aqua {
  padding: 3px 16px;
  border: 1px solid #2461ac;
  border-radius: 11px;
  background: linear-gradient(180deg, #8fc3f5, #2b71c9);
  color: #fff;
  font: 12px var(--font-ui);
  cursor: default;
}

.btn-aqua--default { animation: aqua-throb 2s ease-in-out infinite; }

@keyframes aqua-throb {
  0%, 100% { background: linear-gradient(180deg, #8fc3f5, #2b71c9); }
  50%      { background: linear-gradient(180deg, #bcdcfb, #4e90de); }
}

@media (prefers-reduced-motion: reduce) {
  .btn-aqua--default { animation: none; }
  * { transition-duration: 0.001ms !important; }
}
```

- [ ] **Step 3: Import the styles in `src/main.ts`**

Replace the contents of `src/main.ts` with:

```ts
import './styles/tokens.css';
import './styles/aqua.css';

document.querySelector('#root')!.textContent = 'boot';
```

- [ ] **Step 4: Verify it builds**

Run: `npm run build`
Expected: exits 0, CSS emitted into `dist/assets/`.

- [ ] **Step 5: Commit**

```bash
git add src/styles src/main.ts
git commit -m "feat: Aqua design tokens, pinstripes and window chrome styles"
```

---

### Task 7: Window chrome rendering

Renders one window. Reads from `WindowManager`, writes back via manager calls. No geometry maths here — that lives in `geometry.ts`.

**Files:**
- Create: `src/system/Window.ts`
- Test: `src/system/Window.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/system/Window.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { WindowManager } from './WindowManager';
import { createWindowElement } from './Window';

let wm: WindowManager;
let id: string;

beforeEach(() => {
  document.body.innerHTML = '';
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
  id = wm.open({ appId: 'resume', title: 'Résumé', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
});

describe('createWindowElement', () => {
  it('renders the title', () => {
    const el = createWindowElement(wm, id);
    expect(el.querySelector('.window__title')!.textContent).toBe('Résumé');
  });

  it('positions itself from the managed rect', () => {
    const el = createWindowElement(wm, id);
    const r = wm.get(id)!.rect;
    expect(el.style.left).toBe(`${r.x}px`);
    expect(el.style.width).toBe(`${r.w}px`);
  });

  it('exposes the window as a labelled dialog', () => {
    const el = createWindowElement(wm, id);
    expect(el.getAttribute('role')).toBe('dialog');
    const labelledBy = el.getAttribute('aria-labelledby')!;
    expect(el.querySelector(`#${labelledBy}`)).not.toBeNull();
  });

  it('closes the window when the red light is clicked', () => {
    const el = createWindowElement(wm, id);
    el.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(wm.get(id)).toBeUndefined();
  });

  it('minimizes when the yellow light is clicked', () => {
    const el = createWindowElement(wm, id);
    el.querySelector<HTMLButtonElement>('.window__light--min')!.click();
    expect(wm.get(id)!.minimized).toBe(true);
  });

  it('gives the traffic lights accessible names', () => {
    const el = createWindowElement(wm, id);
    expect(el.querySelector('.window__light--close')!.getAttribute('aria-label')).toMatch(/close/i);
    expect(el.querySelector('.window__light--min')!.getAttribute('aria-label')).toMatch(/minimi/i);
    expect(el.querySelector('.window__light--zoom')!.getAttribute('aria-label')).toMatch(/zoom/i);
  });

  it('omits resize handles when the window is not resizable', () => {
    const el = createWindowElement(wm, id, { resizable: false });
    expect(el.querySelectorAll('.resize-edge')).toHaveLength(0);
  });

  it('renders all eight resize handles when resizable', () => {
    const el = createWindowElement(wm, id, { resizable: true });
    expect(el.querySelectorAll('.resize-edge')).toHaveLength(8);
  });

  it('marks the focused window', () => {
    const el = createWindowElement(wm, id);
    expect(el.dataset.focused).toBe('true');
  });

  it('syncs position when the manager rect changes', () => {
    const el = createWindowElement(wm, id);
    wm.setRect(id, { x: 250, y: 150, w: 400, h: 300 });
    expect(el.style.left).toBe('250px');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/Window.test.ts`
Expected: FAIL — cannot resolve `./Window`.

- [ ] **Step 3: Implement `src/system/Window.ts`**

```ts
import type { WindowManager } from './WindowManager';
import type { Edge } from './geometry';
import { attachDrag, attachResize } from './interactions';

const EDGES: Edge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];
let titleSeq = 0;

export interface WindowElementOptions {
  resizable?: boolean;
}

export function createWindowElement(
  wm: WindowManager,
  id: string,
  opts: WindowElementOptions = {},
): HTMLElement {
  const resizable = opts.resizable ?? true;
  const titleId = `win-title-${++titleSeq}`;

  const el = document.createElement('div');
  el.className = 'window';
  el.dataset.windowId = id;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', titleId);
  el.tabIndex = -1;

  const bar = document.createElement('div');
  bar.className = 'window__titlebar';

  const light = (kind: string, label: string, glyph: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.className = `window__light window__light--${kind}`;
    b.setAttribute('aria-label', label);
    b.textContent = glyph;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
    return b;
  };

  bar.append(
    light('close', 'Close window', '×', () => wm.close(id)),
    light('min', 'Minimize window', '−', () => wm.minimize(id)),
    light('zoom', 'Zoom window', '+', () => zoom(wm, id)),
  );

  const title = document.createElement('div');
  title.className = 'window__title';
  title.id = titleId;
  bar.append(title);

  const body = document.createElement('div');
  body.className = 'window__body';

  el.append(bar, body);

  if (resizable) {
    for (const edge of EDGES) {
      const h = document.createElement('div');
      h.className = `resize-edge resize-edge--${edge}`;
      h.dataset.edge = edge;
      el.append(h);
      attachResize(h, wm, id, edge);
    }
  }

  attachDrag(bar, wm, id);
  el.addEventListener('pointerdown', () => wm.focus(id), true);

  const sync = () => {
    const w = wm.get(id);
    if (!w) return;
    el.style.left = `${w.rect.x}px`;
    el.style.top = `${w.rect.y}px`;
    el.style.width = `${w.rect.w}px`;
    el.style.height = `${w.rect.h}px`;
    el.style.zIndex = String(100 + wm.stack.findIndex((s) => s.id === id));
    el.dataset.focused = String(wm.focused?.id === id);
    el.dataset.minimized = String(w.minimized);
    title.textContent = w.title;
  };

  sync();
  const off = wm.subscribe(sync);
  (el as HTMLElement & { destroy?(): void }).destroy = off;

  return el;
}

function zoom(wm: WindowManager, id: string): void {
  const w = wm.get(id);
  if (!w) return;
  const zoomed = w.rect.w > window.innerWidth * 0.8;
  wm.setRect(
    id,
    zoomed
      ? { x: 60, y: 60, w: 640, h: 460 }
      : { x: 20, y: 32, w: window.innerWidth - 40, h: window.innerHeight - 100 },
  );
}

export function getWindowBody(el: HTMLElement): HTMLElement {
  return el.querySelector('.window__body') as HTMLElement;
}
```

- [ ] **Step 4: Run the tests to verify they fail on the missing interactions module**

Run: `npx vitest run src/system/Window.test.ts`
Expected: FAIL — cannot resolve `./interactions`. Task 8 supplies it.

- [ ] **Step 5: Commit the work in progress**

```bash
git add src/system/Window.ts src/system/Window.test.ts
git commit -m "feat: window chrome rendering with traffic lights and ARIA dialog role"
```

---

### Task 8: Drag and resize interactions

**Files:**
- Create: `src/system/interactions.ts`
- Test: `src/system/interactions.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/system/interactions.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { WindowManager } from './WindowManager';
import { attachDrag, attachResize } from './interactions';

let wm: WindowManager;
let id: string;
let handle: HTMLElement;

beforeEach(() => {
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
  id = wm.open({ appId: 'a', title: 'A', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
  wm.setRect(id, { x: 100, y: 100, w: 400, h: 300 });
  handle = document.createElement('div');
  handle.setPointerCapture = vi.fn();
  handle.releasePointerCapture = vi.fn();
  document.body.append(handle);
});

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, bubbles: true, cancelable: true });

describe('attachDrag', () => {
  it('moves the window by the pointer delta', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 260, 240));
    expect(wm.get(id)!.rect).toMatchObject({ x: 160, y: 140 });
  });

  it('ignores movement before pointerdown', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointermove', 900, 900));
    expect(wm.get(id)!.rect).toMatchObject({ x: 100, y: 100 });
  });

  it('stops moving after pointerup', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointerup', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 900, 900));
    expect(wm.get(id)!.rect).toMatchObject({ x: 100, y: 100 });
  });

  it('captures the pointer so the drag survives leaving the handle', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1);
  });

  it('does not preserve size drift across a drag', () => {
    attachDrag(handle, wm, id);
    handle.dispatchEvent(pointer('pointerdown', 200, 200));
    handle.dispatchEvent(pointer('pointermove', 300, 300));
    expect(wm.get(id)!.rect).toMatchObject({ w: 400, h: 300 });
  });
});

describe('attachResize', () => {
  it('grows the window from the south-east handle', () => {
    attachResize(handle, wm, id, 'se');
    handle.dispatchEvent(pointer('pointerdown', 500, 400));
    handle.dispatchEvent(pointer('pointermove', 560, 450));
    expect(wm.get(id)!.rect).toMatchObject({ w: 460, h: 350 });
  });

  it('moves the origin when resizing from the north-west handle', () => {
    attachResize(handle, wm, id, 'nw');
    handle.dispatchEvent(pointer('pointerdown', 100, 100));
    handle.dispatchEvent(pointer('pointermove', 140, 130));
    expect(wm.get(id)!.rect).toMatchObject({ x: 140, y: 130, w: 360, h: 270 });
  });

  it('refuses to shrink below the minimum size', () => {
    attachResize(handle, wm, id, 'se');
    handle.dispatchEvent(pointer('pointerdown', 500, 400));
    handle.dispatchEvent(pointer('pointermove', 0, 0));
    expect(wm.get(id)!.rect).toMatchObject({ w: 200, h: 120 });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/interactions.test.ts`
Expected: FAIL — cannot resolve `./interactions`.

- [ ] **Step 3: Implement `src/system/interactions.ts`**

```ts
import { resizeRect } from './geometry';
import type { Edge, Rect } from './geometry';
import type { WindowManager } from './WindowManager';

function gesture(
  handle: HTMLElement,
  wm: WindowManager,
  id: string,
  apply: (start: Rect, dx: number, dy: number) => Rect,
): void {
  let start: Rect | null = null;
  let originX = 0;
  let originY = 0;

  handle.addEventListener('pointerdown', (e: PointerEvent) => {
    const w = wm.get(id);
    if (!w) return;
    e.preventDefault();
    start = { ...w.rect };
    originX = e.clientX;
    originY = e.clientY;
    handle.setPointerCapture?.(e.pointerId);
    wm.focus(id);
  });

  handle.addEventListener('pointermove', (e: PointerEvent) => {
    if (!start) return;
    wm.setRect(id, apply(start, e.clientX - originX, e.clientY - originY));
  });

  const end = (e: PointerEvent) => {
    if (!start) return;
    start = null;
    handle.releasePointerCapture?.(e.pointerId);
  };

  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
}

export function attachDrag(handle: HTMLElement, wm: WindowManager, id: string): void {
  gesture(handle, wm, id, (start, dx, dy) => ({ ...start, x: start.x + dx, y: start.y + dy }));
}

export function attachResize(handle: HTMLElement, wm: WindowManager, id: string, edge: Edge): void {
  gesture(handle, wm, id, (start, dx, dy) =>
    resizeRect(start, edge, dx, dy, wm.get(id)!.minSize),
  );
}
```

- [ ] **Step 4: Run the interaction tests to verify they pass**

Run: `npx vitest run src/system/interactions.test.ts`
Expected: PASS, 8 tests.

- [ ] **Step 5: Run the window tests, now that `interactions` resolves**

Run: `npx vitest run src/system/Window.test.ts`
Expected: PASS, 10 tests.

- [ ] **Step 6: Commit**

```bash
git add src/system/interactions.ts src/system/interactions.test.ts
git commit -m "feat: pointer-capture drag and eight-edge resize"
```

---

### Task 9: Menu bar

**Files:**
- Create: `src/system/MenuBar.ts`, `src/styles/menubar.css`
- Test: `src/system/MenuBar.test.ts`
- Modify: `src/main.ts` (add the CSS import)

- [ ] **Step 1: Write the failing tests**

`src/system/MenuBar.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { createMenuBar } from './MenuBar';
import { createPrefs } from './prefs';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-08-12T09:41:00'));
});

afterEach(() => vi.useRealTimers());

describe('createMenuBar', () => {
  it('shows the active application name in bold position', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    bar.setActiveApp('Finder');
    expect(bar.el.querySelector('.menubar__app')!.textContent).toBe('Finder');
  });

  it('renders the clock', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.querySelector('.menubar__clock')!.textContent).toMatch(/9:41/);
  });

  it('left-aligns the Apple menu by default, matching 10.0', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.dataset.appleCentered).toBe('false');
  });

  it('centers the Apple logo when the Public Beta preference is on', () => {
    const prefs = createPrefs();
    prefs.set({ centeredAppleMenu: true });
    const bar = createMenuBar({ prefs, onAppleMenu: () => {} });
    expect(bar.el.dataset.appleCentered).toBe('true');
  });

  it('reacts to the preference changing at runtime', () => {
    const prefs = createPrefs();
    const bar = createMenuBar({ prefs, onAppleMenu: () => {} });
    prefs.set({ centeredAppleMenu: true });
    expect(bar.el.dataset.appleCentered).toBe('true');
  });

  it('calls the Apple menu handler on click', () => {
    const onAppleMenu = vi.fn();
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu });
    bar.el.querySelector<HTMLButtonElement>('.menubar__apple')!.click();
    expect(onAppleMenu).toHaveBeenCalled();
  });

  it('exposes itself as a menubar to assistive tech', () => {
    const bar = createMenuBar({ prefs: createPrefs(), onAppleMenu: () => {} });
    expect(bar.el.getAttribute('role')).toBe('menubar');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/MenuBar.test.ts`
Expected: FAIL — cannot resolve `./MenuBar`.

- [ ] **Step 3: Write `src/styles/menubar.css`**

```css
.menubar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--menubar-height);
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 8px;
  background: var(--pinstripe-menu);
  border-bottom: 1px solid #9b9b9b;
  font-size: 11px;
  z-index: 9000;
  user-select: none;
}

.menubar__apple {
  border: none;
  background: none;
  font-size: 14px;
  line-height: 1;
  padding: 0 4px;
  cursor: default;
}

.menubar[data-apple-centered="true"] .menubar__apple {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}

.menubar__app { font-weight: 500; }
.menubar__clock { margin-left: auto; }
.menubar__item { cursor: default; }
.menubar__item:focus-visible,
.menubar__apple:focus-visible { outline: 2px solid #1f6feb; outline-offset: 1px; }
```

- [ ] **Step 4: Implement `src/system/MenuBar.ts`**

```ts
import type { PrefsStore } from './prefs';

export interface MenuBarOptions {
  prefs: PrefsStore;
  onAppleMenu(): void;
}

export interface MenuBar {
  el: HTMLElement;
  setActiveApp(name: string): void;
  destroy(): void;
}

export function createMenuBar(opts: MenuBarOptions): MenuBar {
  const el = document.createElement('div');
  el.className = 'menubar';
  el.setAttribute('role', 'menubar');

  const apple = document.createElement('button');
  apple.className = 'menubar__apple';
  apple.setAttribute('aria-label', 'Apple menu');
  apple.textContent = '';
  apple.addEventListener('click', opts.onAppleMenu);

  const app = document.createElement('span');
  app.className = 'menubar__app';
  app.textContent = 'Finder';

  const clock = document.createElement('span');
  clock.className = 'menubar__clock';

  const items = ['File', 'Edit', 'View', 'Window', 'Help'].map((label) => {
    const s = document.createElement('span');
    s.className = 'menubar__item';
    s.setAttribute('role', 'menuitem');
    s.tabIndex = 0;
    s.textContent = label;
    return s;
  });

  el.append(apple, app, ...items, clock);

  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString([], {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
  };
  tick();
  const timer = setInterval(tick, 10_000);

  const syncPrefs = () => {
    el.dataset.appleCentered = String(opts.prefs.get().centeredAppleMenu);
  };
  syncPrefs();
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    setActiveApp: (name) => { app.textContent = name; },
    destroy() {
      clearInterval(timer);
      offPrefs();
    },
  };
}
```

- [ ] **Step 5: Add the CSS import to `src/main.ts`**

Add below the existing imports:

```ts
import './styles/menubar.css';
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/system/MenuBar.test.ts`
Expected: PASS, 7 tests.

- [ ] **Step 7: Commit**

```bash
git add src/system/MenuBar.ts src/system/MenuBar.test.ts src/styles/menubar.css src/main.ts
git commit -m "feat: Aqua menu bar with clock and Public Beta Apple-logo toggle"
```

---

### Task 10: Dock

**Files:**
- Create: `src/system/Dock.ts`, `src/styles/dock.css`
- Test: `src/system/Dock.test.ts`
- Modify: `src/main.ts` (add the CSS import)

- [ ] **Step 1: Write the failing tests**

`src/system/Dock.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createDock } from './Dock';
import { createRegistry } from '../apps/registry';
import { WindowManager } from './WindowManager';
import { createPrefs } from './prefs';
import type { AppManifest } from '../apps/types';

const app = (id: string, over: Partial<AppManifest> = {}): AppManifest => ({
  id,
  name: id,
  icon: `${id}.png`,
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: async () => ({ mount: () => ({ unmount() {} }) }),
  ...over,
});

let wm: WindowManager;
beforeEach(() => {
  localStorage.clear();
  wm = new WindowManager({ desktop: { w: 1440, h: 900 }, menuBarHeight: 22 });
});

const make = (apps: AppManifest[], onOpen = vi.fn()) => ({
  onOpen,
  dock: createDock({
    registry: createRegistry(apps),
    wm,
    prefs: createPrefs(),
    shell: 'aqua',
    onOpen,
  }),
});

describe('createDock', () => {
  it('renders one tile per dock app', () => {
    const { dock } = make([app('a'), app('b')]);
    expect(dock.el.querySelectorAll('.dock__tile')).toHaveLength(2);
  });

  it('omits apps flagged out of the dock', () => {
    const { dock } = make([app('a'), app('b', { inDock: false })]);
    expect(dock.el.querySelectorAll('.dock__tile')).toHaveLength(1);
  });

  it('calls onOpen with the app id when a tile is clicked', () => {
    const { dock, onOpen } = make([app('resume')]);
    dock.el.querySelector<HTMLButtonElement>('.dock__tile')!.click();
    expect(onOpen).toHaveBeenCalledWith('resume');
  });

  it('shows the running triangle once a window for that app is open', () => {
    const { dock } = make([app('resume')]);
    wm.open({ appId: 'resume', title: 'R', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
    expect(dock.el.querySelector<HTMLElement>('.dock__tile')!.dataset.running).toBe('true');
  });

  it('clears the running triangle when the last window closes', () => {
    const { dock } = make([app('resume')]);
    const id = wm.open({ appId: 'resume', title: 'R', size: { w: 400, h: 300 }, minSize: { w: 200, h: 120 } });
    wm.close(id);
    expect(dock.el.querySelector<HTMLElement>('.dock__tile')!.dataset.running).toBe('false');
  });

  it('names each tile for assistive tech', () => {
    const { dock } = make([app('resume')]);
    expect(dock.el.querySelector('.dock__tile')!.getAttribute('aria-label')).toBe('resume');
  });

  it('reflects the dock position preference', () => {
    const prefs = createPrefs();
    prefs.set({ dockPosition: 'left' });
    const dock = createDock({
      registry: createRegistry([app('a')]),
      wm,
      prefs,
      shell: 'aqua',
      onOpen: vi.fn(),
    });
    expect(dock.el.dataset.position).toBe('left');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/system/Dock.test.ts`
Expected: FAIL — cannot resolve `./Dock`.

- [ ] **Step 3: Write `src/styles/dock.css`**

```css
.dock {
  position: absolute;
  z-index: 8000;
  display: flex;
  align-items: flex-end;
  gap: 7px;
  padding: 5px 9px;
  background: rgba(255, 255, 255, 0.32);
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 8px;
  backdrop-filter: blur(6px);
}

.dock[data-position="bottom"] { bottom: 5px; left: 50%; transform: translateX(-50%); }
.dock[data-position="left"]   { left: 5px; top: 50%; transform: translateY(-50%); flex-direction: column; }
.dock[data-position="right"]  { right: 5px; top: 50%; transform: translateY(-50%); flex-direction: column; }

.dock__tile {
  position: relative;
  width: 44px;
  height: 44px;
  border: none;
  padding: 0;
  background: none;
  cursor: default;
  transition: transform 120ms ease-out;
}

.dock[data-magnification="true"] .dock__tile:hover { transform: scale(1.45) translateY(-6px); }

.dock__tile img { width: 100%; height: 100%; display: block; }

.dock__tile[data-running="true"]::after {
  content: "";
  position: absolute;
  bottom: -4px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 3px solid transparent;
  border-right: 3px solid transparent;
  border-bottom: 4px solid rgba(0, 0, 0, 0.7);
}

.dock__tile:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .dock[data-magnification="true"] .dock__tile:hover { transform: none; }
}
```

- [ ] **Step 4: Implement `src/system/Dock.ts`**

```ts
import type { Registry } from '../apps/registry';
import type { ShellId } from '../apps/types';
import type { WindowManager } from './WindowManager';
import type { PrefsStore } from './prefs';

export interface DockOptions {
  registry: Registry;
  wm: WindowManager;
  prefs: PrefsStore;
  shell: ShellId;
  onOpen(appId: string): void;
}

export interface Dock {
  el: HTMLElement;
  destroy(): void;
}

export function createDock(opts: DockOptions): Dock {
  const el = document.createElement('div');
  el.className = 'dock';

  const tiles = opts.registry.dockApps(opts.shell).map((manifest) => {
    const tile = document.createElement('button');
    tile.className = 'dock__tile';
    tile.dataset.appId = manifest.id;
    tile.setAttribute('aria-label', manifest.name);

    const img = document.createElement('img');
    img.src = manifest.icon;
    img.alt = '';
    tile.append(img);

    tile.addEventListener('click', () => opts.onOpen(manifest.id));
    el.append(tile);
    return tile;
  });

  const syncRunning = () => {
    const running = new Set(opts.wm.stack.map((w) => w.appId));
    for (const tile of tiles) {
      tile.dataset.running = String(running.has(tile.dataset.appId!));
    }
  };

  const syncPrefs = () => {
    const p = opts.prefs.get();
    el.dataset.position = p.dockPosition;
    el.dataset.magnification = String(p.dockMagnification);
  };

  syncRunning();
  syncPrefs();
  const offWm = opts.wm.subscribe(syncRunning);
  const offPrefs = opts.prefs.subscribe(syncPrefs);

  return {
    el,
    destroy() {
      offWm();
      offPrefs();
    },
  };
}
```

- [ ] **Step 5: Add the CSS import to `src/main.ts`**

```ts
import './styles/dock.css';
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/system/Dock.test.ts`
Expected: PASS, 7 tests.

- [ ] **Step 7: Commit**

```bash
git add src/system/Dock.ts src/system/Dock.test.ts src/styles/dock.css src/main.ts
git commit -m "feat: Dock with running indicators, magnification and position preference"
```

---

### Task 11: Aqua shell

Wires manager, menu bar, Dock and app mounting into a bootable desktop.

**Files:**
- Create: `src/shells/aqua/AquaShell.ts`
- Test: `src/shells/aqua/AquaShell.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/shells/aqua/AquaShell.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createAquaShell } from './AquaShell';
import { createRegistry } from '../../apps/registry';
import { createPrefs } from '../../system/prefs';
import type { AppManifest } from '../../apps/types';

let mounted = 0;
let unmounted = 0;

const demo: AppManifest = {
  id: 'demo',
  name: 'Demo',
  icon: 'demo.png',
  defaultSize: { w: 400, h: 300 },
  minSize: { w: 200, h: 120 },
  resizable: true,
  shells: ['aqua'],
  inDock: true,
  load: async () => ({
    mount(container: HTMLElement) {
      mounted++;
      container.textContent = 'demo content';
      return { unmount() { unmounted++; } };
    },
  }),
};

let root: HTMLElement;

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="root"></div>';
  root = document.querySelector('#root')!;
  mounted = 0;
  unmounted = 0;
});

const boot = () =>
  createAquaShell({ root, registry: createRegistry([demo]), prefs: createPrefs() });

describe('createAquaShell', () => {
  it('renders desktop, menu bar and dock', () => {
    boot();
    expect(root.querySelector('.desktop')).not.toBeNull();
    expect(root.querySelector('.menubar')).not.toBeNull();
    expect(root.querySelector('.dock')).not.toBeNull();
  });

  it('opens a window and mounts the app into it', async () => {
    const shell = boot();
    await shell.openApp('demo');
    expect(mounted).toBe(1);
    expect(root.querySelector('.window__body')!.textContent).toBe('demo content');
  });

  it('unmounts the app when its window closes', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(unmounted).toBe(1);
    expect(root.querySelector('.window')).toBeNull();
  });

  it('sets the menu bar to the focused app name', async () => {
    const shell = boot();
    await shell.openApp('demo');
    expect(root.querySelector('.menubar__app')!.textContent).toBe('Demo');
  });

  it('returns the menu bar to Finder when the last window closes', async () => {
    const shell = boot();
    await shell.openApp('demo');
    root.querySelector<HTMLButtonElement>('.window__light--close')!.click();
    expect(root.querySelector('.menubar__app')!.textContent).toBe('Finder');
  });

  it('ignores an unknown app id', async () => {
    const shell = boot();
    await expect(shell.openApp('nope')).resolves.toBeUndefined();
    expect(root.querySelector('.window')).toBeNull();
  });

  it('applies the appearance preference to the document', () => {
    const prefs = createPrefs();
    prefs.set({ appearance: 'graphite' });
    createAquaShell({ root, registry: createRegistry([demo]), prefs });
    expect(document.documentElement.dataset.appearance).toBe('graphite');
  });

  it('opens a second window for a second launch', async () => {
    const shell = boot();
    await shell.openApp('demo');
    await shell.openApp('demo');
    expect(root.querySelectorAll('.window')).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/shells/aqua/AquaShell.test.ts`
Expected: FAIL — cannot resolve `./AquaShell`.

- [ ] **Step 3: Implement `src/shells/aqua/AquaShell.ts`**

```ts
import { WindowManager } from '../../system/WindowManager';
import { createWindowElement, getWindowBody } from '../../system/Window';
import { createMenuBar } from '../../system/MenuBar';
import { createDock } from '../../system/Dock';
import type { Registry } from '../../apps/registry';
import type { AppInstance } from '../../apps/types';
import type { PrefsStore } from '../../system/prefs';

const MENU_BAR_HEIGHT = 22;

export interface AquaShellOptions {
  root: HTMLElement;
  registry: Registry;
  prefs: PrefsStore;
}

export interface AquaShell {
  openApp(appId: string): Promise<void>;
  destroy(): void;
}

export function createAquaShell(opts: AquaShellOptions): AquaShell {
  const { root, registry, prefs } = opts;
  root.innerHTML = '';

  const desktop = document.createElement('div');
  desktop.className = 'desktop';

  const wm = new WindowManager({
    desktop: { w: window.innerWidth, h: window.innerHeight },
    menuBarHeight: MENU_BAR_HEIGHT,
  });

  const menuBar = createMenuBar({ prefs, onAppleMenu: () => {} });
  const dock = createDock({
    registry,
    wm,
    prefs,
    shell: 'aqua',
    onOpen: (id) => void openApp(id),
  });

  desktop.append(menuBar.el, dock.el);
  root.append(desktop);

  const instances = new Map<string, { el: HTMLElement; app: AppInstance }>();

  async function openApp(appId: string): Promise<void> {
    const manifest = registry.get(appId);
    if (!manifest) return;

    const id = wm.open({
      appId,
      title: manifest.name,
      size: manifest.defaultSize,
      minSize: manifest.minSize,
    });

    const el = createWindowElement(wm, id, { resizable: manifest.resizable });
    desktop.append(el);

    const mod = await manifest.load();
    const app = mod.mount(getWindowBody(el), {
      openApp: (next) => void openApp(next),
      closeSelf: () => wm.close(id),
    });

    instances.set(id, { el, app });
    el.focus();
  }

  const syncWindows = () => {
    for (const [id, inst] of instances) {
      if (!wm.get(id)) {
        inst.app.unmount();
        (inst.el as HTMLElement & { destroy?(): void }).destroy?.();
        inst.el.remove();
        instances.delete(id);
      }
    }
    const focused = wm.focused;
    const name = focused ? registry.get(focused.appId)?.name : undefined;
    menuBar.setActiveApp(name ?? 'Finder');
  };

  const syncAppearance = () => {
    document.documentElement.dataset.appearance = prefs.get().appearance;
  };

  const onResize = () => wm.setDesktop({ w: window.innerWidth, h: window.innerHeight });

  syncAppearance();
  const offWm = wm.subscribe(syncWindows);
  const offPrefs = prefs.subscribe(syncAppearance);
  window.addEventListener('resize', onResize);

  return {
    openApp,
    destroy() {
      offWm();
      offPrefs();
      window.removeEventListener('resize', onResize);
      menuBar.destroy();
      dock.destroy();
      for (const inst of instances.values()) inst.app.unmount();
      instances.clear();
      root.innerHTML = '';
    },
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/shells/aqua/AquaShell.test.ts`
Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/shells/aqua
git commit -m "feat: Aqua shell wiring manager, menu bar, dock and app mounting"
```

---

### Task 12: Boot the desktop

**Files:**
- Modify: `src/main.ts`
- Create: `src/apps/demo/index.ts`, `src/apps/demo/manifest.ts`, `public/icons/demo.png`

- [ ] **Step 1: Create a placeholder icon**

The demo app needs a real image file so the Dock tile renders. Any 128×128 PNG works; later plans replace it with real Aqua icons.

```bash
mkdir -p public/icons
node -e "const b=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');require('fs').writeFileSync('public/icons/demo.png',b)"
```

- [ ] **Step 2: Write the demo app**

`src/apps/demo/index.ts`:

```ts
import type { AppContext, AppInstance } from '../types';

export function mount(container: HTMLElement, _ctx: AppContext): AppInstance {
  const h = document.createElement('h1');
  h.style.font = '500 18px var(--font-ui)';
  h.style.margin = '0 0 8px';
  h.textContent = 'Rafa Marcén';

  const p = document.createElement('p');
  p.style.color = 'var(--text-dim)';
  p.textContent = 'iOS Developer at adidas — Zaragoza, Spain';

  container.append(h, p);
  return { unmount() { container.innerHTML = ''; } };
}
```

`src/apps/demo/manifest.ts`:

```ts
import type { AppManifest } from '../types';

export const demoManifest: AppManifest = {
  id: 'demo',
  name: 'About Me',
  icon: 'icons/demo.png',
  defaultSize: { w: 420, h: 300 },
  minSize: { w: 280, h: 180 },
  resizable: true,
  shells: ['aqua', 'iphoneos'],
  inDock: true,
  load: () => import('./index'),
};
```

- [ ] **Step 3: Rewrite `src/main.ts`**

```ts
import './styles/tokens.css';
import './styles/aqua.css';
import './styles/menubar.css';
import './styles/dock.css';

import { createAquaShell } from './shells/aqua/AquaShell';
import { createRegistry } from './apps/registry';
import { createPrefs } from './system/prefs';
import { demoManifest } from './apps/demo/manifest';

const root = document.querySelector<HTMLElement>('#root')!;
const registry = createRegistry([demoManifest]);
const prefs = createPrefs();
const shell = createAquaShell({ root, registry, prefs });

void shell.openApp('demo');
```

- [ ] **Step 4: Verify in a browser**

Run: `npm run dev`

Check by hand:
1. Pinstriped menu bar across the top with a left Apple logo and a live clock.
2. A window titled "About Me" showing the name and role.
3. The title bar drags; the window cannot be pushed under the menu bar.
4. All eight edges resize; the window will not shrink past ~280×180.
5. The red light closes the window; the yellow light hides it and the Dock triangle stays lit.
6. The Dock tile shows a black triangle while a window is open.

- [ ] **Step 5: Run the whole suite and the build**

Run: `npm test`
Expected: PASS, 89 tests across 9 files.

Two defects surfaced during this task's browser check and are folded into the tasks above:

1. **Zero-size desktop at boot.** Browsers can report `innerWidth`/`innerHeight` of 0 while
   the first module script runs. `clampToDesktop` then squeezed the window to a negative x,
   and because clamping is lossy the later real resize could not restore it. `WindowManager`
   now refuses degenerate desktop sizes (Task 5), and `AquaShell` observes the desktop
   element with `ResizeObserver` rather than trusting `window.innerWidth` (Task 11).
2. **The Apple logo must be SVG, not text.** U+F8FF is a private-use codepoint that only
   resolves on Apple platforms; on Windows and Linux it renders as a blank box. `MenuBar`
   draws the logo as an inline SVG path (Task 9).

Run: `npm run build`
Expected: exits 0.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: boot the Aqua desktop with a demo app"
```

---

### Task 13: End-to-end smoke test

**Files:**
- Create: `e2e/desktop.spec.ts`, `playwright.config.ts`
- Modify: `package.json`

- [ ] **Step 1: Install Playwright**

```bash
npm install -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Write `playwright.config.ts`**

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
```

- [ ] **Step 3: Write `e2e/desktop.spec.ts`**

```ts
import { test, expect } from '@playwright/test';

test('desktop boots with menu bar, dock and a window', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.menubar')).toBeVisible();
  await expect(page.locator('.dock')).toBeVisible();
  await expect(page.locator('.window')).toBeVisible();
});

test('a window can be dragged', async ({ page }) => {
  await page.goto('/');
  const win = page.locator('.window');
  const before = await win.boundingBox();
  await page.locator('.window__titlebar').hover();
  await page.mouse.down();
  await page.mouse.move((before!.x) + 160, (before!.y) + 120, { steps: 10 });
  await page.mouse.up();
  const after = await win.boundingBox();
  expect(after!.x).toBeGreaterThan(before!.x);
});

test('the close light removes the window', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await expect(page.locator('.window')).toHaveCount(0);
});

test('a dock tile reopens the app', async ({ page }) => {
  await page.goto('/');
  await page.locator('.window__light--close').click();
  await page.locator('.dock__tile').click();
  await expect(page.locator('.window')).toHaveCount(1);
});
```

- [ ] **Step 4: Add the script to `package.json`**

```json
"test:e2e": "playwright test"
```

- [ ] **Step 5: Run the end-to-end tests**

Run: `npm run test:e2e`
Expected: PASS, 6 tests.

These tests earned their place immediately. They caught a bug all 10 window-chrome unit
tests missed: `attachDrag` called `preventDefault()` on `pointerdown`, and because the
traffic lights sit inside the title bar, that suppressed the compatibility `click` event —
**the close, minimize and zoom buttons were dead in a real browser.** jsdom's `.click()`
synthesizes a click directly and never runs the real event sequence, so the unit tests
passed against broken code. The gesture handler now ignores pointerdowns that originate on
a `button` (Task 8), and two unit tests pin the behaviour so it cannot regress.

Watch for two API traps when writing these: Playwright's `boundingBox()` returns
`width`/`height` (not `w`/`h`), and a drag must be measured from the grab point, not the
window origin — computing the target from the origin drags the opposite way.

- [ ] **Step 6: Commit**

```bash
git add e2e playwright.config.ts package.json package-lock.json
git commit -m "test: Playwright smoke tests for boot, drag, close and relaunch"
```

---

## Done when

- `npm test` passes — 85 unit tests across geometry, prefs, registry, WindowManager, Window, interactions, MenuBar, Dock and AquaShell.
- `npm run test:e2e` passes — 4 browser tests.
- `npm run build` exits 0.
- `npm run dev` shows a draggable, resizable, closable Aqua window on a pinstriped desktop with a working Dock and a live menu-bar clock.

## What this plan deliberately leaves out

Handled by later plans, against the interfaces defined here:

| Plan | Contents |
| --- | --- |
| 2 | Core CV apps — `content/cv.ts`, About, Résumé, Projects, Contact, Preview, Finder, build-time PDF generation |
| 3 | iPhone OS 1.0 shell — Springboard, status bar, nav bars, slide-to-unlock |
| 4 | Extra apps — Terminal, Safari, System Preferences, iTunes |
| 5 | Games — Chess, Minesweeper, Doom |

Also deferred: genie minimize animation, desktop icons and marquee selection, Finder column
view, real Aqua icon artwork, and the GitHub Pages deploy workflow.

**One spec requirement is deferred without a home yet:** the spec's accessibility section
requires `Cmd/Ctrl+\`` to cycle windows and arrow-key navigation of the Dock and menu bar.
That is system-layer work, not app work, so it does not belong in Plans 2–5. Add it as a
Task 14 here once the shell is running and there is more than one window to cycle between.
