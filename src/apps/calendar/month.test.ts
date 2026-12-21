import { describe, it, expect } from 'vitest';
import { monthGrid } from './month';

describe('monthGrid', () => {
  it('matches the captured December 2026', () => {
    const days = monthGrid(new Date(2026, 11, 21));
    expect(days).toHaveLength(35);
    expect(days[0]!.date.getDate()).toBe(29);
    expect(days[0]!.inMonth).toBe(false);
    expect(days[2]!.date.getDate()).toBe(1);
    expect(days.at(-1)!.date.getDate()).toBe(2);
  });

  it('grows to six weeks and shrinks to four', () => {
    expect(monthGrid(new Date(2026, 7, 1))).toHaveLength(42);
    expect(monthGrid(new Date(2026, 1, 1))).toHaveLength(28);
  });
});
