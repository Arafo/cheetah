/**
 * Gives the jsdom environment a working `localStorage`.
 *
 * Node 25 defines a global `localStorage` of its own, and it wins over the one
 * jsdom installs — `window.localStorage` and `globalThis.localStorage` resolve to
 * the same object either way, since under vitest's jsdom environment the window
 * *is* the global. Started without a valid `--localstorage-file`, Node's getter
 * hands back a bare object carrying none of the Storage methods, so every test
 * touching preferences died on `localStorage.clear is not a function`.
 *
 * Pointing the global back at jsdom is not an option — there is nothing left to
 * point at. So this installs a small in-memory Storage instead. The behaviour the
 * code depends on is `getItem`/`setItem` returning strings and `null` for absent
 * keys, which this reproduces exactly; `clear`, `removeItem`, `key` and `length`
 * are here because the tests and the Storage contract expect them.
 *
 * It is per-worker and in-memory, so files cannot leak state into each other the
 * way a file-backed store shared between workers would.
 */
class MemoryStorage implements Storage {
  #map = new Map<string, string>();

  get length(): number {
    return this.#map.size;
  }

  key(index: number): string | null {
    return [...this.#map.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.#map.get(String(key)) ?? null;
  }

  setItem(key: string, value: string): void {
    this.#map.set(String(key), String(value));
  }

  removeItem(key: string): void {
    this.#map.delete(String(key));
  }

  clear(): void {
    this.#map.clear();
  }
}

for (const name of ['localStorage', 'sessionStorage'] as const) {
  const existing = globalThis[name] as Partial<Storage> | undefined;
  if (typeof existing?.clear === 'function') continue;
  Object.defineProperty(globalThis, name, {
    value: new MemoryStorage(),
    configurable: true,
    writable: true,
  });
}
