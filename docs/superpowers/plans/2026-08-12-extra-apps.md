# Extra Apps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Terminal, Safari 1.0, System Preferences and iTunes 1.0 — the apps that make the desktop feel inhabited rather than staged.

**Architecture:** All four are `AppManifest`s against the Plan 1 interfaces. The Terminal's command evaluation is a pure function returning output lines plus an optional action, so the interesting logic is unit-testable without a DOM.

**Tech Stack:** Vite 8, TypeScript 7, Vitest 4, Playwright.

**Plan 4 of 5.** Depends on Plans 1–3 (merged). **Spec:** `docs/superpowers/specs/2026-08-12-macosx-aqua-personal-site-design.md`

---

### Task 1: Terminal command engine

**Files:** Create `src/apps/terminal/commands.ts`; Test `src/apps/terminal/commands.test.ts`

Pure evaluation: `runCommand(input) -> { lines, action? }`. No DOM, no state outside the
returned value. Reads from `cv.ts` so `cat resume.txt` can never contradict the Résumé window.

- [ ] Tests: `help` lists commands; `whoami` returns the handle; `ls` lists entries;
  `cat resume.txt` includes real CV content; `open projects` returns an open action;
  `clear` returns a clear action; unknown commands report `command not found`; empty input
  returns nothing; arguments are parsed; commands are case-insensitive; `sudo` is refused.
- [ ] Implement, verify, commit.

---

### Task 2: Terminal app

**Files:** Create `src/apps/terminal/index.ts`, `src/styles/terminal.css`; Test in `apps.test.ts`

Aqua-only — iPhone OS 1.0 had no Terminal. Command history on arrow keys.

- [ ] Tests: typing a command and pressing Enter prints output; history recalls the previous
  command; `clear` empties the scrollback.
- [ ] Implement, verify, commit.

---

### Task 3: System Preferences

**Files:** Create `src/apps/sysprefs/index.ts`; Test in `apps.test.ts`

Genuinely functional, writing through to `prefs`: appearance (Blue/Graphite), Dock position,
Dock magnification, the centered-Apple-menu Public Beta toggle, and the shell override.

- [ ] Tests: each control reflects current prefs and writes on change; the appearance toggle
  updates the document attribute.
- [ ] Implement, verify, commit.

---

### Task 4: Safari 1.0

**Files:** Create `src/apps/safari/index.ts`, `src/styles/safari.css`; Test in `apps.test.ts`

Brushed metal. Browses local pages only — a home page, a projects page, and the plain-text
résumé. External URLs open in a real tab, because nearly every site blocks framing.

- [ ] Tests: renders the toolbar and address bar; navigating a local path swaps content;
  an external URL is surfaced as a link rather than framed; back returns to the previous page.
- [ ] Implement, verify, commit.

---

### Task 5: iTunes 1.0

**Files:** Create `src/apps/itunes/index.ts`, `src/styles/itunes.css`; Test in `apps.test.ts`

Brushed metal, a track list, and transport controls. Decorative — no audio ships, so the
player simulates playback with a timer rather than pretending to stream files that do not exist.

- [ ] Tests: renders the playlist; selecting a track updates the display; play toggles to pause.
- [ ] Implement, verify, commit.

---

### Task 6: Register and verify

**Files:** Modify `src/apps/manifests.ts`; Create `e2e/extras.spec.ts`

- [ ] Register all four; Terminal aqua-only.
- [ ] e2e: Terminal runs `whoami`; System Preferences switches to Graphite and it sticks.
- [ ] Verify in browser, commit.

## Done when

- `npm test` and `npm run test:e2e` pass; ten Dock apps; the iPhone OS grid is no longer sparse.
