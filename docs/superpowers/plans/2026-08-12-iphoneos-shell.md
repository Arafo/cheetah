# iPhone OS 1.0 Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A complete iPhone OS 1.0 Springboard as the mobile experience, driving the same apps the Aqua desktop already runs.

**Architecture:** `IPhoneOSShell` consumes the identical `Registry` and `AppManifest` interfaces as `AquaShell`. No app is modified. A `chooseShell()` function picks the shell at boot from viewport width and pointer type.

**Tech Stack:** Vite 8, TypeScript 7, Vitest 4, Playwright.

**Plan 3 of 5.** Depends on Plans 1 and 2 (merged). **Spec:** `docs/superpowers/specs/2026-08-12-macosx-aqua-personal-site-design.md`

---

### Task 1: Shell selection

**Files:** Create `src/shells/chooseShell.ts`; Test `src/shells/chooseShell.test.ts`

Spec rule: iPhone OS below 768 px, or on any coarse-pointer device regardless of width.
A preference override forces either shell for testing.

- [ ] Tests: narrow viewport → `iphoneos`; wide + fine pointer → `aqua`; wide + coarse
  pointer → `iphoneos`; explicit override wins over both.
- [ ] Implement, verify, commit.

---

### Task 2: iPhone OS chrome styles

**Files:** Create `src/styles/iphoneos.css`

Status bar, Springboard grid, glossy icons, nav bars, slide-to-unlock. Period-accurate:
no folders, no multitasking, no App Store.

- [ ] Write the stylesheet, commit.

---

### Task 3: Status bar and lock screen

**Files:** Create `src/shells/iphoneos/StatusBar.ts`, `src/shells/iphoneos/LockScreen.ts`;
Test `src/shells/iphoneos/lock.test.ts`

- [ ] Tests: status bar shows a clock; lock screen resolves on slide; it is skipped when
  `prefs.hasBooted` is already true.
- [ ] Implement, verify, commit.

---

### Task 4: Springboard

**Files:** Create `src/shells/iphoneos/Springboard.ts`; Test `src/shells/iphoneos/springboard.test.ts`

- [ ] Tests: renders one icon per app registered for `iphoneos`; excludes Finder; tapping an
  icon invokes the open callback; icons carry accessible names.
- [ ] Implement, verify, commit.

---

### Task 5: The shell

**Files:** Create `src/shells/iphoneos/IPhoneOSShell.ts`; Test `src/shells/iphoneos/IPhoneOSShell.test.ts`

One app visible at a time, full-screen under a nav bar with a back chevron. Home returns to
the Springboard and unmounts the app.

- [ ] Tests: renders status bar and Springboard on boot; opening an app mounts it full
  screen; the nav bar shows the app name; Home unmounts and returns to Springboard; an
  unknown app id is ignored; `destroy()` unmounts everything.
- [ ] Implement, verify, commit.

---

### Task 6: Boot integration

**Files:** Modify `src/main.ts`

- [ ] Pick the shell via `chooseShell()`; re-evaluate on viewport change only when it would
  cross the boundary.
- [ ] Verify both shells in the browser, commit.

---

### Task 7: End-to-end

**Files:** Create `e2e/mobile.spec.ts`

- [ ] Tests at a 375×812 viewport: Springboard renders; tapping Résumé shows the CV; Home
  returns; the desktop shell does not appear.
- [ ] Run, commit.

---

## Known issue: a sparse home screen

With only five apps registered for `iphoneos`, the Dock takes four and the grid is left
holding one lonely icon. Functionally correct, visually unfinished.

Deliberately not papered over. Duplicating apps across Dock and grid would be inauthentic
(iPhone OS moved apps into the Dock rather than copying them), and shrinking the Dock just
moves the sparseness around. Plans 4 and 5 add Safari, System Preferences, iTunes, Chess,
Minesweeper and Doom — six or more grid icons — which fills the page properly. Revisit only
if those plans change scope.

## Done when

- `npm test` and `npm run test:e2e` pass, including a mobile-viewport project.
- A 375 px viewport boots the Springboard; a 1280 px viewport boots Aqua.
- No app file was modified to support the second shell.
