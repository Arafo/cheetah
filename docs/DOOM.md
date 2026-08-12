# Enabling Doom

Doom is wired up but not bundled. Running it needs two third-party binaries that
are not vendored in this repo:

| File | What it is |
| --- | --- |
| `public/doom/doom.js` | The port's loader script |
| `public/doom/doom.wasm` | The compiled engine |
| `public/doom/doom1.wad` | The shareware episode's data |

`src/apps/doom/index.ts` probes for `doom.js` on open. If it is missing the window
explains what to add; if it is present, the app imports it and calls its default
export with `{ canvas, wad }`.

## Why they are not committed

Fetching several megabytes of executable third-party code and committing it to your
repository is a decision for you, not something to do automatically. Pick a port,
read its licence, verify the download, then add the files.

## Licensing

id Software's shareware licence permits redistributing the **unmodified shareware
episode** (`DOOM1.WAD`). The registered episodes and `DOOM2.WAD` are **not**
redistributable — do not commit those. Ports vary in licence (many are GPL, which
carries source-availability obligations); check whichever you choose.

## Adapting a port

If your port exposes a different entry shape, adjust the `DoomModule` interface and
the call in `src/apps/doom/index.ts`. That file is the only place that touches it.
