import './styles/tokens.css';
import './styles/aqua.css';
import './styles/menubar.css';
import './styles/dock.css';
import './styles/content.css';

import { createAquaShell } from './shells/aqua/AquaShell';
import { createRegistry } from './apps/registry';
import { createPrefs } from './system/prefs';
import { coreApps } from './apps/manifests';

const root = document.querySelector<HTMLElement>('#root')!;
const registry = createRegistry(coreApps);
const prefs = createPrefs();
const shell = createAquaShell({ root, registry, prefs });

// The résumé is the reason anyone is here — open it rather than making them hunt.
void shell.openApp('resume');
