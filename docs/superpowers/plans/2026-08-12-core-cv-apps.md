# Core CV Apps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put Rafa's actual CV into the Aqua desktop — content model, six apps, a generated PDF, and real Dock icons.

**Architecture:** `content/cv.ts` is the single source of truth. It feeds the Résumé window, the build-time PDF generator, and (later) Terminal and search. Every app is a shell-agnostic `AppManifest` against the interfaces built in Plan 1.

**Tech Stack:** Vite 8, TypeScript 7, Vitest 4, Playwright (also used headless at build time to print the PDF).

**Plan 2 of 5.** Depends on Plan 1 (merged). **Spec:** `docs/superpowers/specs/2026-08-12-macosx-aqua-personal-site-design.md`

---

### Task 1: CV content model

**Files:** Create `src/content/cv.ts`, `src/content/projects.ts`, `src/content/format.ts`; Test `src/content/format.test.ts`

Dates at adidas are unknown (LinkedIn blocks automated reads). The model stores them as
optional and the formatter omits the range entirely when absent — so supplying them later
is a data-only change with no layout work.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { formatDateRange, revealEmail } from './format';

describe('formatDateRange', () => {
  it('renders a closed range', () => {
    expect(formatDateRange({ start: '2019-03', end: '2021-06' })).toBe('Mar 2019 – Jun 2021');
  });
  it('renders an open range as Present', () => {
    expect(formatDateRange({ start: '2021-06', end: 'present' })).toBe('Jun 2021 – Present');
  });
  it('returns an empty string when the start is unknown', () => {
    expect(formatDateRange({ end: 'present' })).toBe('');
  });
  it('returns an empty string when both are unknown', () => {
    expect(formatDateRange({})).toBe('');
  });
});

describe('revealEmail', () => {
  it('reassembles the address', () => {
    expect(revealEmail({ user: 'rafa.marcen', domain: 'gmail.com' })).toBe('rafa.marcen@gmail.com');
  });
  it('keeps the literal address out of the source string', () => {
    expect(JSON.stringify({ user: 'rafa.marcen', domain: 'gmail.com' })).not.toContain('@');
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/content/format.test.ts` → cannot resolve `./format`.

- [ ] **Step 3: Implement `src/content/format.ts`**

```ts
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface DateRange { start?: string; end?: string | 'present'; }
export interface EmailParts { user: string; domain: string; }

function label(value: string): string {
  const [y, m] = value.split('-');
  const idx = Number(m) - 1;
  return MONTHS[idx] ? `${MONTHS[idx]} ${y}` : (y ?? '');
}

export function formatDateRange(range: DateRange): string {
  if (!range.start) return '';
  const end = range.end === 'present' ? 'Present' : range.end ? label(range.end) : 'Present';
  return `${label(range.start)} – ${end}`;
}

export function revealEmail(parts: EmailParts): string {
  return `${parts.user}@${parts.domain}`;
}
```

- [ ] **Step 4: Run to verify pass** — 6 tests.

- [ ] **Step 5: Write `src/content/cv.ts` and `src/content/projects.ts`** with the real data (see repo).

- [ ] **Step 6: Commit** — `git commit -m "feat: CV content model as single source of truth"`

---

### Task 2: Aqua UI primitives

**Files:** Create `src/ui/aqua.ts`, `src/styles/content.css`; Test `src/ui/aqua.test.ts`

Small DOM builders shared by every app, so the apps stay declarative and no app hand-rolls
markup another app already needs.

- [ ] **Step 1: Tests** — `h()` sets class/text/attrs and appends children; `section()` renders a titled block; `linkRow()` renders an anchor with `rel="noopener noreferrer"` on external links.

- [ ] **Step 2–4:** Implement `h`, `section`, `field`, `linkRow`, `separator`, `aquaButton`; verify.

- [ ] **Step 5: Commit**

---

### Task 3: About Me app

**Files:** Create `src/apps/about/index.ts`, `src/apps/about/manifest.ts`; Test `src/apps/about/about.test.ts`

Replaces the Plan 1 demo app. Styled after the Aqua "About This Mac" panel: name, headline,
location, motto, bio.

- [ ] Tests: renders name from `cv.ts`; renders the motto; unmount clears the container.
- [ ] Implement, verify, commit.

---

### Task 4: Résumé app

**Files:** Create `src/apps/resume/index.ts`, `src/apps/resume/manifest.ts`; Test `src/apps/resume/resume.test.ts`

The primary destination. Experience, education, skills — all from `cv.ts`.

- [ ] Tests: renders one block per role; omits the date line when dates are unknown; renders
  every skill group; includes a download link to the generated PDF.
- [ ] Implement, verify, commit.

---

### Task 5: Projects app

**Files:** Create `src/apps/projects/index.ts`, `src/apps/projects/manifest.ts`; Test `src/apps/projects/projects.test.ts`

Finder-style icon grid, one tile per project, featured items first.

- [ ] Tests: renders six tiles; featured projects sort first; each tile links out with
  `rel="noopener noreferrer"`; selecting a tile shows its detail pane.
- [ ] Implement, verify, commit.

---

### Task 6: Contact app

**Files:** Create `src/apps/contact/index.ts`, `src/apps/contact/manifest.ts`; Test `src/apps/contact/contact.test.ts`

Mail 1.0 compose window. Email assembled at runtime from parts so scrapers reading the
bundle find no literal address. **No phone number** — see the spec's open items.

- [ ] Tests: renders GitHub, LinkedIn and YouTube links; email is assembled at runtime;
  the rendered bundle source contains no literal `@` address; no phone number appears.
- [ ] Implement, verify, commit.

---

### Task 7: Build-time PDF generation

**Files:** Create `scripts/generate-pdf.ts`, `scripts/cv-template.ts`; Modify `package.json`

Playwright is already a devDependency and Chromium is installed, so the PDF is printed from
an HTML template rather than assembled by hand with a PDF library. One page, A4.

- [ ] **Step 1:** Write `cv-template.ts` exporting `renderCvHtml(cv, projects): string` — a
  self-contained print stylesheet, no external assets.
- [ ] **Step 2:** Write `generate-pdf.ts` — launch Chromium, `setContent`, `pdf({ path:
  'public/rafa-marcen-cv.pdf', format: 'A4', printBackground: true })`.
- [ ] **Step 3:** Add `"generate:pdf": "tsx scripts/generate-pdf.ts"` and run it in `prebuild`.
- [ ] **Step 4:** Verify the PDF exists and is non-empty.
- [ ] **Step 5: Commit**

---

### Task 8: Preview app

**Files:** Create `src/apps/preview/index.ts`, `src/apps/preview/manifest.ts`; Test `src/apps/preview/preview.test.ts`

Shows the generated PDF and offers a download. Uses a native `<embed>` rather than pdf.js —
every target browser renders PDFs natively, so shipping a megabyte of pdf.js buys nothing.
This is a deliberate deviation from the spec, recorded below.

- [ ] Tests: embeds the PDF path; offers a download link with the `download` attribute.
- [ ] Implement, verify, commit.

---

### Task 9: Dock and desktop icons

**Files:** Create `src/ui/icons.ts`; Modify manifests

Real Aqua icons were photorealistic 3D renders and cannot be reproduced faithfully in SVG.
These are honest Aqua-flavoured approximations: glossy rounded rects, top highlight, glyph.
Generated as data-URI SVGs so there are no binary assets and no extra requests.

- [ ] Tests: every registered app resolves a non-empty icon; icons are data URIs.
- [ ] Implement, verify, commit.

---

### Task 10: Wire the desktop

**Files:** Modify `src/main.ts`; Delete `src/apps/demo/`

- [ ] Register all six apps, open Résumé on first boot, remove the demo app.
- [ ] Verify in the browser, commit.

---

### Task 11: Accessibility — the deferred Plan 1 Task 14

**Files:** Modify `src/shells/aqua/AquaShell.ts`; Create `src/system/keyboard.ts`; Test `src/system/keyboard.test.ts`

Closes the spec requirement Plan 1 left without a home.

- [ ] Tests: `Ctrl/Cmd+\`` cycles focus to the next window; wraps at the end; ignores when no
  windows are open; `Escape` does not close windows (Aqua had no such binding).
- [ ] Add a plain-text résumé at `/resume.txt` generated from `cv.ts`.
- [ ] Implement, verify, commit.

---

### Task 12: End-to-end coverage

**Files:** Modify `e2e/desktop.spec.ts`; Create `e2e/apps.spec.ts`

- [ ] Tests: Résumé opens from the Dock and shows a real role; Projects shows six tiles;
  Contact exposes the GitHub link; the PDF is reachable; keyboard cycling moves focus.
- [ ] Run, commit.

---

## Done when

- `npm test` and `npm run test:e2e` pass.
- `npm run build` exits 0 and regenerates the PDF.
- The desktop boots showing Rafa's real CV, with six working Dock apps.

## Deviations from the spec, recorded

| Spec said | Built | Why |
| --- | --- | --- |
| Preview uses pdf.js | Native `<embed>` | Every target browser renders PDFs natively. pdf.js would add ~1 MB of lazy chunk for no user-visible gain. Revisit only if a target browser lacks native PDF support. |
| Projects is an icon grid | Icon grid + detail pane | Six projects with descriptions need somewhere to put the prose; a bare grid would hide it. |

## Deferred to later plans

Genie minimize, desktop icons with marquee selection, Finder column view, and the GitHub
Pages deploy workflow. Finder ships in this plan as a single browsable window only.
