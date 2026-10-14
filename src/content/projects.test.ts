import { describe, it, expect } from 'vitest';
import { projects, sortedProjects } from './projects';

describe('projects', () => {
  it('ships all seven projects', () => {
    expect(projects).toHaveLength(7);
  });

  it('gives every project a working outbound link', () => {
    for (const p of projects) {
      expect(p.href).toMatch(/^https?:\/\//);
    }
  });

  it('uses unique ids', () => {
    expect(new Set(projects.map((p) => p.id)).size).toBe(projects.length);
  });
});

describe('sortedProjects', () => {
  it('puts featured projects first', () => {
    const sorted = sortedProjects();
    const lastFeatured = sorted.findLastIndex((p) => p.featured);
    const firstPlain = sorted.findIndex((p) => !p.featured);
    expect(lastFeatured).toBeLessThan(firstPlain);
  });

  it('leads with the shipped app, then the graphics work', () => {
    expect(sortedProjects().slice(0, 2).map((p) => p.id)).toEqual(['lap-times', 'photon-mapping']);
  });

  it('preserves the original order within each group', () => {
    const plain = sortedProjects().filter((p) => !p.featured).map((p) => p.id);
    expect(plain).toEqual(['syncopia', 'card-flip', 'dynablaster', 'steam-idle']);
  });

  it('does not mutate the source array', () => {
    const before = projects.map((p) => p.id);
    sortedProjects();
    expect(projects.map((p) => p.id)).toEqual(before);
  });
});
