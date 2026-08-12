import { describe, it, expect } from 'vitest';
import { h, section, field, linkRow, aquaButton } from './aqua';

describe('h', () => {
  it('sets a class name', () => {
    expect(h('div', { className: 'x' }).className).toBe('x');
  });

  it('sets text content', () => {
    expect(h('p', { text: 'hello' }).textContent).toBe('hello');
  });

  it('sets arbitrary attributes', () => {
    expect(h('div', { attrs: { 'data-k': 'v' } }).getAttribute('data-k')).toBe('v');
  });

  it('appends children', () => {
    const el = h('div', {}, [h('span'), h('span')]);
    expect(el.children).toHaveLength(2);
  });

  it('escapes text rather than parsing it as markup', () => {
    expect(h('p', { text: '<b>x</b>' }).querySelector('b')).toBeNull();
  });
});

describe('section', () => {
  it('renders the title', () => {
    expect(section('Experience', []).querySelector('h2')!.textContent).toBe('Experience');
  });

  it('renders its body content', () => {
    const el = section('Experience', [h('p', { text: 'role' })]);
    expect(el.textContent).toContain('role');
  });
});

describe('field', () => {
  it('pairs a label with a value', () => {
    const el = field('Location', 'Zaragoza');
    expect(el.textContent).toContain('Location');
    expect(el.textContent).toContain('Zaragoza');
  });
});

describe('linkRow', () => {
  it('renders an anchor to the href', () => {
    expect(linkRow('GitHub', 'https://github.com/arafo', 'arafo').querySelector('a')!.getAttribute('href'))
      .toBe('https://github.com/arafo');
  });

  it('hardens external links against tab-nabbing', () => {
    const a = linkRow('GitHub', 'https://github.com/arafo', 'arafo').querySelector('a')!;
    expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    expect(a.getAttribute('target')).toBe('_blank');
  });
});

describe('aquaButton', () => {
  it('fires its handler on click', () => {
    let hits = 0;
    aquaButton('Go', () => hits++).click();
    expect(hits).toBe(1);
  });

  it('marks the default button so it throbs', () => {
    expect(aquaButton('Go', () => {}, { isDefault: true }).className).toContain('btn-aqua--default');
  });
});
