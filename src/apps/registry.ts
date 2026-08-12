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
