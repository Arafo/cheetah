import { cv } from '../../content/cv';
import { sortedProjects } from '../../content/projects';
import { formatDateRange, revealEmail } from '../../content/format';

export type TerminalAction =
  | { type: 'clear' }
  | { type: 'open'; appId: string };

export interface CommandResult {
  lines: string[];
  action?: TerminalAction;
}

const OPENABLE = ['about', 'resume', 'projects', 'contact', 'preview', 'finder', 'safari', 'itunes', 'sysprefs'];

const FILES: Record<string, () => string[]> = {
  'resume.txt': () => [
    cv.name,
    `${cv.headline} — ${cv.location}`,
    '',
    ...cv.roles.flatMap((role) => {
      const dates = formatDateRange(role);
      return [
        `${role.title} @ ${role.company}${dates ? `  (${dates})` : ''}`,
        `  ${role.summary}`,
        '',
      ];
    }),
    'Education',
    ...cv.education.map((e) => `  ${e.qualification} — ${e.institution}`),
    '',
    'Skills',
    ...cv.skills.map((g) => `  ${g.name}: ${g.items.join(', ')}`),
  ],
  'about.txt': () => [cv.name, '', ...cv.bio, '', cv.motto],
  'contact.txt': () => [
    revealEmail(cv.email),
    ...cv.links.map((l) => `${l.label}: ${l.href}`),
  ],
};

const DIRECTORIES = ['projects'];

type Handler = (args: string[]) => CommandResult;

const help = (): CommandResult => ({
  lines: [
    'Available commands:',
    ...Object.entries(COMMANDS).map(([name, meta]) => `  ${name.padEnd(10)} ${meta.summary}`),
  ],
});

interface Command {
  summary: string;
  run: Handler;
}

export const COMMANDS: Record<string, Command> = {
  help: { summary: 'List available commands', run: () => help() },

  whoami: { summary: 'Print the current user', run: () => ({ lines: ['arafo'] }) },

  ls: {
    summary: 'List files',
    run: () => ({ lines: [[...DIRECTORIES.map((d) => `${d}/`), ...Object.keys(FILES)].join('   ')] }),
  },

  cat: {
    summary: 'Print a file',
    run: (args) => {
      const name = args[0];
      if (!name) return { lines: ['usage: cat <file>'] };
      const file = FILES[name];
      if (!file) return { lines: [`cat: ${name}: No such file or directory`] };
      return { lines: file() };
    },
  },

  projects: {
    summary: 'List projects',
    run: () => ({
      lines: sortedProjects().flatMap((p) => [
        `${p.featured ? '*' : ' '} ${p.name}`,
        `    ${p.description}`,
        `    ${p.href}`,
      ]),
    }),
  },

  contact: {
    summary: 'Print contact details',
    run: () => ({ lines: FILES['contact.txt']!() }),
  },

  open: {
    summary: 'Open an application',
    run: (args) => {
      const appId = args[0];
      if (!appId) return { lines: ['usage: open <app>'] };
      if (!OPENABLE.includes(appId)) {
        return { lines: [`open: cannot open '${appId}': no such application`] };
      }
      return { lines: [], action: { type: 'open', appId } };
    },
  },

  date: {
    summary: 'Print the current date',
    run: () => ({ lines: [new Date().toString()] }),
  },

  echo: {
    summary: 'Print its arguments',
    run: (args) => ({ lines: [args.join(' ')] }),
  },

  clear: {
    summary: 'Clear the screen',
    run: () => ({ lines: [], action: { type: 'clear' } }),
  },

  sudo: {
    summary: 'Attempt the impossible',
    run: () => ({ lines: ['arafo is not in the sudoers file. This incident has been reported.'] }),
  },

  uname: {
    summary: 'Print system information',
    run: () => ({ lines: ['Darwin rafa.local 1.3.1 Mac OS X 10.0 (Cheetah) Power Macintosh'] }),
  },
};

export function runCommand(input: string): CommandResult {
  const trimmed = input.trim();
  if (!trimmed) return { lines: [] };

  const [name, ...args] = trimmed.split(/\s+/);
  const command = COMMANDS[name!.toLowerCase()];
  if (!command) return { lines: [`${name}: command not found`] };

  return command.run(args);
}
