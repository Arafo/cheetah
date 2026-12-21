import { icons, placeIcons, documentIcons } from '../../ui/icons';
import { cv } from '../../content/cv';
import { sortedProjects } from '../../content/projects';

export type Kind = 'folder' | 'app' | 'document' | 'volume';

/** Something on the disk. */
export interface Item {
  id: string;
  name: string;
  kind: Kind;
  icon: string;
  modified: string;
  /** What opening it starts, for an application or a document. */
  appId?: string;
  size?: string;
  children?: Item[];
  detail?: string;
}

export const KINDS: Record<Kind, string> = {
  app: 'Application',
  folder: 'Folder',
  document: 'Document',
  volume: 'Volume',
};

const app = (id: string, name: string, icon: string, size: string): Item =>
  ({ id: `a-${id}`, name, kind: 'app', icon, appId: id, size, modified: '5/1/01, 3:21 PM' });
const folder = (id: string, name: string, icon: string, children: Item[]): Item =>
  ({ id, name, kind: 'folder', icon, children, modified: '5/8/01, 5:11 PM' });

const byName = (a: Item, b: Item) => a.name.localeCompare(b.name);

const applications = folder('applications', 'Applications', placeIcons.applications, [
  app('resume', 'Résumé', icons.resume, '2.4 MB'),
  app('projects', 'Projects', icons.projects, '1.8 MB'),
  app('contact', 'Contact', icons.contact, '900 KB'),
  app('preview', 'Preview', icons.preview, '3.1 MB'),
  app('safari', 'Safari', icons.safari, '4.6 MB'),
  app('terminal', 'Terminal', icons.terminal, '1.1 MB'),
  app('itunes', 'iTunes', icons.itunes, '5.2 MB'),
  app('doom', 'Doom', icons.doom, '6.8 MB'),
  app('palabro', 'Palabro', icons.palabro, '1.3 MB'),
  app('sysprefs', 'System Preferences', icons.sysprefs, '2.0 MB'),
].sort(byName));

const documents = folder('documents', 'Documents', placeIcons.documents, [
  {
    id: 'd-about',
    name: 'about.txt',
    kind: 'document',
    icon: documentIcons.text,
    size: '2 KB',
    modified: '10/12/26, 9:41 AM',
    detail: cv.bio[0] ?? '',
  },
  {
    id: 'd-cv',
    name: cv.pdfPath,
    kind: 'document',
    icon: documentIcons.pdf,
    appId: 'preview',
    size: '60 KB',
    modified: '10/12/26, 9:41 AM',
    detail: 'A PDF résumé, generated at build time from the same data this site renders.',
  },
]);

const projects = folder('projects', 'Projects', placeIcons.folder, sortedProjects().map((p) => ({
  id: `p-${p.id}`,
  name: p.name,
  kind: 'folder' as const,
  icon: placeIcons.folder,
  modified: '10/12/26, 9:41 AM',
  detail: p.description,
})));

const home = folder('home', 'rafa', placeIcons.home, [documents, projects]);

const disk: Item = {
  id: 'disk',
  name: 'Macintosh HD',
  kind: 'volume',
  icon: placeIcons.disk,
  modified: '5/8/01, 5:11 PM',
  children: [applications, folder('users', 'Users', placeIcons.folder, [home])],
};

const network: Item = { id: 'network', name: 'Network', kind: 'volume', icon: placeIcons.network, modified: '--', children: [] };

export const COMPUTER: Item = {
  id: 'computer',
  name: "rafa's Computer",
  kind: 'folder',
  icon: placeIcons.computer,
  modified: '--',
  children: [disk, network],
};

const favorites = folder('favorites', 'Favorites', placeIcons.folder, [documents, projects]);
const trash = folder('trash', 'Trash', placeIcons.trash, []);

/** Every place a menu, the toolbar or another app can name, with the way down to it. */
export const PLACES: Record<string, Item[]> = {
  computer: [COMPUTER],
  disk: [COMPUTER, disk],
  network: [COMPUTER, network],
  applications: [COMPUTER, disk, applications],
  home: [COMPUTER, disk, disk.children![1]!, home],
  documents: [COMPUTER, disk, disk.children![1]!, home, documents],
  projects: [COMPUTER, disk, disk.children![1]!, home, projects],
  favorites: [favorites],
  trash: [trash],
};

/** `/Applications`, `~/Documents`: what Go To Folder understands. */
export function placeAt(path: string): Item[] | null {
  const clean = path.trim().replace(/^~/, '/Users/rafa').replace(/\/+$/, '');
  let at = [COMPUTER, disk];
  for (const part of clean.split('/').filter(Boolean)) {
    const next = at.at(-1)!.children?.find((c) => c.name.toLowerCase() === part.toLowerCase());
    if (!next?.children) return null;
    at = [...at, next];
  }
  return at;
}
