/**
 * The arithmetic behind the keys: a chain calculator, left to right, no
 * precedence, which is what the 1.x one was.
 */
export type Operator = '+' | '-' | '×' | '÷';
export type Key = `${number}` | '.' | Operator | '=' | 'c' | 'm+' | 'm-' | 'mr';

export interface CalculatorState {
  display: string;
  pending: Operator | null;
  memory: number;
}

const MAX_DIGITS = 9;

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Error';
  const magnitude = Math.abs(n);
  if (magnitude !== 0 && (magnitude >= 1e9 || magnitude < 1e-8)) {
    return n.toExponential(4).replace(/\.?0+e/, 'e').replace('e+', 'e');
  }
  const whole = Math.trunc(magnitude).toString().length;
  const text = String(Number(n.toFixed(Math.max(0, MAX_DIGITS - whole))));
  return text.includes('e') ? n.toFixed(8).replace(/0+$/, '') : group(text);
}

/** Thousands separators, leaving a half-typed fraction exactly as typed. */
export function group(text: string): string {
  const [whole = '0', fraction] = text.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

const apply = (a: number, op: Operator, b: number): number =>
  op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;

export function createCalculator() {
  let entry: string | null = null;
  let accumulator = 0;
  let pending: Operator | null = null;
  /** Repeats when = is pressed again. */
  let last: { op: Operator; value: number } | null = null;
  let memory = 0;
  /** `mr` pressed twice in a row clears the memory. */
  let recalled = false;

  const value = () => (entry === null ? accumulator : Number(entry));

  function press(key: Key): CalculatorState {
    const wasRecalled = recalled;
    recalled = false;
    if (/^\d$/.test(key)) {
      const digits = (entry ?? '').replace(/\D/g, '').length;
      if (entry === null || entry === '0') entry = key;
      else if (digits < MAX_DIGITS) entry += key;
    } else if (key === '.') {
      if (entry === null) entry = '0.';
      else if (!entry.includes('.')) entry += '.';
    } else if (key === 'c') {
      // The first press clears what you typed, the next one the whole sum.
      if (entry !== null && entry !== '0' && pending) entry = '0';
      else {
        entry = null;
        accumulator = 0;
        pending = null;
        last = null;
      }
    } else if (key === '=') {
      if (pending) {
        last = { op: pending, value: value() };
        accumulator = apply(accumulator, last.op, last.value);
      } else if (last) accumulator = apply(value(), last.op, last.value);
      else accumulator = value();
      entry = null;
      pending = null;
    } else if (key === 'm+' || key === 'm-') {
      memory += key === 'm+' ? value() : -value();
      accumulator = pending ? accumulator : value();
      if (!pending) entry = null;
    } else if (key === 'mr') {
      if (wasRecalled) memory = 0;
      else {
        entry = String(memory);
        recalled = true;
      }
    } else {
      const op = key as Operator;
      // Changing your mind about the operator must not apply the old one.
      if (pending && entry !== null) accumulator = apply(accumulator, pending, value());
      else if (!pending) accumulator = value();
      pending = op;
      entry = null;
    }
    return state();
  }

  const state = (): CalculatorState => ({
    display: entry === null || /e/.test(entry) ? formatNumber(value()) : group(entry),
    pending,
    memory,
  });

  return { press, state };
}
