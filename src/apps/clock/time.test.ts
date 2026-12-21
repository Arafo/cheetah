import { describe, it, expect } from 'vitest';
import { formatCountdown, formatStopwatch, relativeDay, timeIn } from './time';

describe('clock', () => {
  it('formats the stopwatch in tenths', () => {
    expect(formatStopwatch(0)).toBe('00:00.0');
    expect(formatStopwatch(61_790)).toBe('01:01.7');
    expect(formatStopwatch(3_600_000)).toBe('1:00:00.0');
  });

  it('counts down without skipping the first second', () => {
    expect(formatCountdown(60_000)).toBe('1:00');
    expect(formatCountdown(59_001)).toBe('1:00');
    expect(formatCountdown(898_000)).toBe('14:58');
    expect(formatCountdown(3_661_000)).toBe('1:01:01');
  });

  it('reads the time in another zone, across midnight', () => {
    const now = new Date('2026-12-21T23:30:00Z');
    const madrid = timeIn('Europe/Madrid', now);
    const la = timeIn('America/Los_Angeles', now);
    expect([madrid.getHours(), la.getHours()]).toEqual([0, 15]);
    expect(relativeDay(madrid, la)).toBe('Tomorrow');
    expect(relativeDay(la, madrid)).toBe('Yesterday');
    expect(relativeDay(la, la)).toBe('Today');
  });
});
