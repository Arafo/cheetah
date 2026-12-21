import type { Prefs } from '../../system/prefs';

const pad = (n: number) => String(n).padStart(2, '0');

/** "7:05" and "AM", or "19:05" and nothing in 24-hour time. */
export function clockParts(date: Date, prefs: Pick<Prefs, 'ios24Hour'>): { time: string; suffix: string } {
  const hours = date.getHours();
  const mins = pad(date.getMinutes());
  if (prefs.ios24Hour) return { time: `${pad(hours)}:${mins}`, suffix: '' };
  return { time: `${hours % 12 || 12}:${mins}`, suffix: hours < 12 ? 'AM' : 'PM' };
}

export function clockText(date: Date, prefs: Pick<Prefs, 'ios24Hour'>): string {
  const { time, suffix } = clockParts(date, prefs);
  return suffix ? `${time} ${suffix}` : time;
}

/** Calls back now and at the top of every minute, so clocks turn over together. */
export function everyMinute(fn: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const tick = () => {
    fn();
    timer = setTimeout(tick, 60_000 - (Date.now() % 60_000) + 20);
  };
  tick();
  return () => clearTimeout(timer);
}
