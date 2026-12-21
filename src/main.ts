import './styles/tokens.css';
import './styles/aqua.css';
import './styles/menubar.css';
import './styles/menu.css';
import './styles/dock.css';
import './styles/dialogs.css';
import './styles/content.css';
import './styles/finder.css';
import './styles/sysprefs.css';
import './styles/iphoneos.css';
import './styles/iphoneos-apps.css';
import './styles/extras.css';
import './styles/games.css';

import { createAquaShell } from './shells/aqua/AquaShell';
import { createIPhoneOSShell } from './shells/iphoneos/IPhoneOSShell';
import { chooseShell, currentConditions } from './shells/chooseShell';
import { createRegistry } from './apps/registry';
import { createPrefs } from './system/prefs';
import { coreApps } from './apps/manifests';
import type { ShellId } from './apps/types';

const root = document.querySelector<HTMLElement>('#root')!;
const registry = createRegistry(coreApps);
const prefs = createPrefs();

let active: ShellId | null = null;
let teardown: (() => void) | null = null;

function mountShell(shell: ShellId): void {
  if (shell === active) return;
  teardown?.();
  active = shell;

  if (shell === 'aqua') {
    const aqua = createAquaShell({ root, registry, prefs });
    teardown = aqua.destroy;
    // The résumé is the reason anyone is here - open it rather than making them hunt.
    void aqua.openApp('resume');
  } else {
    const ios = createIPhoneOSShell({ root, registry, prefs });
    teardown = ios.destroy;
  }
}

function evaluate(): void {
  mountShell(chooseShell(currentConditions(prefs.get().shellOverride)));
}

evaluate();

// Only rebuilds when the choice actually changes - resizing within a shell is a no-op.
window.addEventListener('resize', evaluate);
prefs.subscribe(evaluate);
