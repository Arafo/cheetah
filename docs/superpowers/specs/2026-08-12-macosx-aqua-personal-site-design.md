# Mac OS X 10.0 personal site — design

**Date:** 2026-08-12
**Owner:** Rafa Marcén
**Status:** Approved (pending spec review)

## Purpose

A personal site that presents Rafa Marcén's CV, projects and contact details inside a
faithful recreation of the Mac OS X 10.0 "Cheetah" Aqua desktop, with an iPhone OS 1.0
Springboard as the mobile experience.

The site has two jobs, in this order:

1. A recruiter or collaborator can find the CV, read it, download a PDF, and make contact —
   without fighting the interface.
2. It is memorable enough that engineers share it.

Job 1 constrains job 2. Where the novelty gets in the way of reading a CV, the CV wins.

## Success criteria

- Résumé content is reachable in one interaction from a cold load, on desktop and mobile.
- A real, current PDF is downloadable.
- Initial payload (JS + CSS + critical assets, excluding wallpaper) stays under **300 KB**
  compressed. Doom, pdf.js and the chess engine never load unless opened.
- Window drag and resize hold 60 fps on a 2019-class laptop.
- Every window's content is reachable by keyboard and readable by a screen reader
  (see Accessibility).
- The site builds to static files and deploys to GitHub Pages.

## Non-goals

- Not a real OS. No filesystem persistence beyond `localStorage` preferences, no process
  model, no multi-user anything.
- The browser app does not browse the real web (see Safari below).
- No CMS, no backend, no analytics beyond what the host provides.

---

## Architecture

### The core decision: shell-agnostic apps

The project renders two complete interfaces — Aqua and iPhone OS. Building each app twice
would double the work and guarantee drift. Instead:

**An app knows nothing about the shell it runs in.** It exports a manifest and a mount
function. The shell decides whether that content becomes a floating window with pinstriped
chrome or a full-screen view under a blue gradient nav bar.

```ts
interface AppManifest {
  id: string;
  name: string;
  icon: IconSet;              // aqua 128px, springboard 57px rounded
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  resizable: boolean;
  menus?: MenuDefinition[];   // Aqua menu bar; ignored by the iPhone shell
  shells: ('aqua' | 'iphoneos')[];  // Terminal is aqua-only
  mount(container: HTMLElement, ctx: AppContext): AppInstance;
}

interface AppInstance {
  unmount(): void;
  onResize?(w: number, h: number): void;
}
```

`AppContext` gives the app the things it may not reach for directly: CV content, a
`openApp(id)` function, and the preferences store. Apps never touch `WindowManager`,
`document.body`, or each other.

**Why this holds:** if an app can only talk to its own container and `AppContext`, then
adding a third shell later costs one shell, not thirteen app rewrites.

### Directory layout

```
src/
  system/
    WindowManager.ts    open windows, z-order stack, focus, cascade placement
    Window.ts           chrome, drag, resize, minimize, zoom, close
    Dock.ts             icons, magnification, running triangles, minimized thumbs
    MenuBar.ts          menus swapped on focus change, clock, Apple menu
    Desktop.ts          wallpaper, desktop icons, marquee selection
    prefs.ts            localStorage-backed preference store
  shells/
    aqua/               desktop shell — composes system/*
    iphoneos/           Springboard, status bar, nav bars, zoom transitions
  apps/
    about/ resume/ projects/ contact/ preview/ finder/
    safari/ terminal/ sysprefs/ itunes/ chess/ minesweeper/ doom/
  content/
    cv.ts               SINGLE SOURCE OF TRUTH — typed CV data
    projects.ts         project list, links, descriptions
  build/
    generate-pdf.ts     renders cv.ts -> HTML template -> PDF at build time
docs/superpowers/specs/
```

### Content flow

`content/cv.ts` is the only place CV facts live. It feeds:

- the Résumé window
- the build-time PDF generator
- `cat resume.txt` in Terminal
- the Sherlock/search index

Editing a job title in one file updates all four. No content is duplicated in markup.

### Window manager

The only genuinely hard component, and the only one with meaningful unit tests.

Responsibilities: z-order stack; focus (focus change drives the menu bar swap); cascade
placement for new windows; drag; resize from all eight edges; minimize to Dock and restore;
zoom; close.

Implementation notes:
- Pointer Events with `setPointerCapture` — handles mouse, touch and pen in one path.
- During drag/resize, mutate `transform` only; commit geometry to layout on pointer-up.
- Z-order is an array; focus is `stack[stack.length - 1]`. No `z-index` arithmetic scattered
  through CSS.
- Window geometry is clamped so a title bar can never be dragged fully off-screen.

### Lazy loading

Every heavy app is a dynamic `import()` behind its Dock icon:

| App | Weight | Loaded when |
| --- | --- | --- |
| Doom (WASM + shareware WAD) | several MB | opened |
| Preview (pdf.js) | ~1 MB | opened |
| Chess (engine) | ~100 KB | opened |
| iTunes (audio) | varies | opened |

The Dock shows the period-accurate bouncing icon while the chunk loads, which turns a
loading state into a joke that fits.

---

## Apps

### Core

| App | Content |
| --- | --- |
| **About Me** | Bio, photo, the "Fail. Clean. Run." line, Zaragoza. Styled as the Aqua "About This Mac" panel. |
| **Résumé** | Full CV from `cv.ts`: experience, education, skills. The primary destination. |
| **Projects** | Icon grid, Finder-style, one icon per project. Double-click opens detail. All six ship (see Content). |
| **Contact** | Mail 1.0 compose window. Email, GitHub, LinkedIn, YouTube. Address obfuscated against scrapers. |
| **Preview** | The generated CV PDF, with a working download. |
| **Finder** | Desktop icons, one browsable window, column view. |

### Extras

| App | Notes |
| --- | --- |
| **Safari 1.0** | Brushed metal. Browses *local* content only — project pages, blog links, an about page. Real sites cannot be framed (`X-Frame-Options`/CSP), so external links open in a real new tab instead. This limitation is surfaced in-app as a period-accurate "cannot open the page" sheet for anything off-site. |
| **Terminal** | `whoami`, `ls`, `cat resume.txt`, `open <app>`, `help`, plus easter eggs. Reads from `cv.ts`. Aqua shell only — iPhone OS 1.0 had no Terminal. |
| **System Preferences** | Genuinely functional: wallpaper picker, Dock position + magnification, Blue vs Graphite appearance, and an "Apple menu: centered (Public Beta)" toggle. Persists to `localStorage`. |
| **iTunes 1.0** | Brushed metal player, small playlist. Decorative. |
| **Chess** | Period-accurate — Chess.app shipped with 10.0. Playable vs. a lightweight engine. |
| **Minesweeper** | Hand-built, Aqua-styled. No external assets. |
| **Doom** | Prebuilt WASM port + the freely redistributable shareware `DOOM1.WAD`, self-hosted. Heaviest item in the project. |

---

## iPhone OS 1.0 shell

Activates below **768 px** viewport width, or on any coarse-pointer device
(`pointer: coarse`) regardless of width — a tablet gets the Springboard, not a desktop it
cannot drag. A System Preferences override forces either shell for testing.

- Slide-to-unlock on first load only; skipped on subsequent visits.
- Status bar: grey gradient, carrier, time, battery.
- Springboard: 4×4 glossy rounded-rect icon grid, page dots, four-icon Dock.
- App open uses the zoom transition; Home button returns to Springboard.
- Nav bars: blue gradient, back chevron, title.
- Period-accurate omissions: no folders, no multitasking, no App Store, no Terminal.

Apps map across by their `shells` field. Anything aqua-only is simply absent from the
Springboard.

---

## Fidelity

### Building

Pinstripes on menu bar, title bars and window backgrounds · traffic lights showing ×/−/+
only on hover · the ~2 s pulsing default button · gel scrollbars with paired arrows · genie
minimize · Dock magnification and black running-triangles · heavy Aqua drop shadows ·
Finder column view · Lucida Grande with a documented fallback stack.

### Corrections to common misconceptions

- The **centered Apple logo** is Public Beta (Kodiak, 2000), not 10.0. Cheetah moved it back
  to the left as a functional menu. Default is the accurate left-aligned menu; centered is
  an opt-in toggle.
- **No Finder sidebar** — that arrived in 10.3 Panther.

### Deliberate anachronisms

Documented so they read as choices, not errors:

- **Safari 1.0** — 2003, two years after Cheetah. Chosen for recognizability.
- **Doom** — 1993, DOS. Never a Mac OS X app.
- **iPhone OS 1.0** — 2007. The mobile easter egg.

---

## Accessibility

The novelty must not lock anyone out.

- Every window is a focus trap with a visible focus ring; `Cmd/Ctrl+\`` cycles windows.
- Windows are `role="dialog"` with `aria-labelledby` on the title.
- All content is real DOM text — nothing rendered to canvas except games.
- Dock and menu bar are keyboard-navigable with arrow keys.
- `prefers-reduced-motion` disables genie, bounce, magnification and zoom transitions.
- A "plain text résumé" link exists at a stable URL for anyone who wants the CV without the
  interface.

## Testing

- **Vitest** on window-manager logic: z-order after focus, focus transfer on close,
  geometry clamping, minimize/restore round-trips, cascade placement.
- **Playwright** on a small set of real interactions: open a window, drag it, minimize and
  restore it, download the PDF, boot the iPhone OS shell at a mobile viewport.
- Pixel chrome is **not** unit-tested. It is verified by eye.

## Build & deploy

Vite + TypeScript, no runtime framework. Static output to GitHub Pages alongside the
existing `arafo.github.io`.

The *initial* payload has zero third-party runtime dependencies — the shells, window manager
and core apps are hand-written. Third-party code (pdf.js, the Doom WASM port, the chess
engine) exists only inside lazy chunks and never counts against the 300 KB budget.

Nothing ships until the whole thing is done — Rafa chose a single release over staged ones.
Internally the work still proceeds in dependency order (window manager → shells → core apps
→ extras → games), so the build is always in a demonstrable state; that ordering is a
planning concern, not a release schedule.

The PDF is generated at build time: `cv.ts` → HTML template → headless-browser print. The
generator is a devDependency; nothing ships to the client.

---

## Content

Sourced from `me.sh/profile/rafa-marcen` and `arafo.github.io`.

**Identity:** Rafael "Rafa" Marcén · iOS Developer at adidas · Zaragoza, Spain ·
Computer Science, University of Zaragoza · "Fail. Clean. Run."

**Experience at adidas:** Mobile Intern (IT Young Talent Program) → Mobile Trainee →
iOS Junior Software Developer → iOS Developer.

**Projects — all six ship:** Card Flip · Syncopia · Photon Mapping · Ray Tracer ·
DynaBlaster · Steam Idle. The graphics work (Photon Mapping, Ray Tracer) is the strongest
signal for engineering audiences and gets prominent placement in the grid.

**Contact:** rafa.marcen@gmail.com · github.com/arafo · linkedin.com/in/rafamarcen ·
youtube.com/user/rafazgz93

### Open items

| Item | Status | Assumption used until resolved |
| --- | --- | --- |
| Role dates at adidas | **TODO** — LinkedIn blocks automated reads (HTTP 999). Rafa to supply. | Résumé renders roles in order without dates; the layout reserves space so adding them is a data-only change. |
| Phone number `+34 658 188 788` | **Unresolved.** Public on arafo.github.io; Rafa approved "contact" before this was found. | **Excluded.** Privacy-preserving default, trivially reversible — one line in `cv.ts`. |
| iTunes playlist | Not specified. | Placeholder track list. |
| Bio photo | Not supplied. | Aqua generic-user icon. |
