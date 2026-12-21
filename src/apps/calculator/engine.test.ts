import { describe, it, expect } from 'vitest';
import { createCalculator, formatNumber } from './engine';
import type { Key } from './engine';

const run = (keys: string) => {
  const calc = createCalculator();
  let state = calc.state();
  for (const key of keys.split(' ')) state = calc.press(key as Key);
  return state;
};

describe('calculator', () => {
  it.each([
    ['7 + 8 =', '15'],
    ['2 + 3 × 4 =', '20'],
    ['5 + × 3 =', '15'],
    ['1 ÷ 3 =', '0.33333333'],
    ['0 . 1 + 0 . 2 =', '0.3'],
    ['2 × 3 = = ', '18'],
    ['1 2 3 4 5 6 7 8 9 0', '123,456,789'],
    ['9 ÷ 0 =', 'Error'],
    ['1 . 0', '1.0'],
    ['5 + 3 c 4 =', '9'],
    ['5 + 3 c c', '0'],
  ])('%s shows %s', (keys, shown) => {
    expect(run(keys.trim()).display).toBe(shown);
  });

  it('marks the operator that is waiting', () => {
    expect(run('5 ×').pending).toBe('×');
    expect(run('5 × 2 =').pending).toBeNull();
  });

  it('remembers, recalls, and forgets on a second recall', () => {
    expect(run('5 m+ 3 m+ mr').display).toBe('8');
    expect(run('5 m+ 2 m- mr').display).toBe('3');
    expect(run('5 m+ mr mr').memory).toBe(0);
  });

  it('starts afresh when a digit follows the result', () => {
    expect(run('2 + 2 = 7').display).toBe('7');
  });
});

describe('formatNumber', () => {
  it('switches to an exponent past nine digits', () => {
    expect(formatNumber(1.5e12)).toBe('1.5e12');
    expect(formatNumber(-1234.5)).toBe('-1,234.5');
  });
});
