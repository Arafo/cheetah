import { describe, it, expect } from 'vitest';
import { runCommand, COMMANDS } from './commands';

describe('runCommand', () => {
  it('returns nothing for empty input', () => {
    expect(runCommand('').lines).toEqual([]);
  });

  it('ignores surrounding whitespace', () => {
    expect(runCommand('   whoami   ').lines[0]).toBe('arafo');
  });

  it('is case insensitive', () => {
    expect(runCommand('WHOAMI').lines[0]).toBe('arafo');
  });

  it('lists every command in help', () => {
    const out = runCommand('help').lines.join('\n');
    for (const name of Object.keys(COMMANDS)) {
      expect(out).toContain(name);
    }
  });

  it('lists the filesystem entries', () => {
    const out = runCommand('ls').lines.join(' ');
    expect(out).toContain('resume.txt');
    expect(out).toContain('projects');
  });

  it('prints the résumé from the content model', () => {
    const out = runCommand('cat resume.txt').lines.join('\n');
    expect(out).toContain('Rafael Marcén');
    expect(out).toContain('adidas');
  });

  it('reports a missing file', () => {
    expect(runCommand('cat nope.txt').lines[0]).toMatch(/no such file/i);
  });

  it('requires an argument for cat', () => {
    expect(runCommand('cat').lines[0]).toMatch(/usage/i);
  });

  it('lists projects with their links', () => {
    const out = runCommand('projects').lines.join('\n');
    expect(out).toContain('Photon Mapping');
    expect(out).toContain('github.com');
  });

  it('returns an open action for a known app', () => {
    expect(runCommand('open projects').action).toEqual({ type: 'open', appId: 'projects' });
  });

  it('refuses to open an unknown app', () => {
    const result = runCommand('open nonsense');
    expect(result.action).toBeUndefined();
    expect(result.lines[0]).toMatch(/cannot open/i);
  });

  it('returns a clear action', () => {
    expect(runCommand('clear').action).toEqual({ type: 'clear' });
  });

  it('echoes its arguments', () => {
    expect(runCommand('echo hello there').lines[0]).toBe('hello there');
  });

  it('reports unknown commands the way a shell does', () => {
    expect(runCommand('frobnicate').lines[0]).toMatch(/command not found/i);
  });

  it('declines sudo', () => {
    expect(runCommand('sudo rm -rf /').lines[0]).toMatch(/not in the sudoers|nice try/i);
  });

  it('prints contact details', () => {
    expect(runCommand('contact').lines.join('\n')).toContain('rafa.marcen@gmail.com');
  });

  it('never leaks a phone number', () => {
    for (const name of Object.keys(COMMANDS)) {
      expect(runCommand(name).lines.join('\n')).not.toMatch(/\+34\s?\d/);
    }
  });
});
