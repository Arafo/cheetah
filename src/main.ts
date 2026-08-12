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
