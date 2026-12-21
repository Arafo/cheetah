export interface City {
  zone: string;
  name: string;
}

export const CITIES: City[] = [
  { zone: 'America/Los_Angeles', name: 'Cupertino' },
  { zone: 'Europe/Madrid', name: 'Zaragoza' },
  { zone: 'Europe/Berlin', name: 'Herzogenaurach' },
  { zone: 'Europe/London', name: 'London' },
  { zone: 'America/New_York', name: 'New York' },
  { zone: 'America/Sao_Paulo', name: 'São Paulo' },
  { zone: 'Asia/Dubai', name: 'Dubai' },
  { zone: 'Asia/Shanghai', name: 'Shanghai' },
  { zone: 'Asia/Tokyo', name: 'Tokyo' },
  { zone: 'Australia/Sydney', name: 'Sydney' },
];

/** The wall clock somewhere else, as a Date whose local fields read that time. */
export function timeIn(zone: string, now = new Date()): Date {
  return new Date(now.toLocaleString('en-US', { timeZone: zone }));
}

export function relativeDay(there: Date, here: Date): string {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = Math.round((day(there) - day(here)) / 86_400_000);
  return diff === 0 ? 'Today' : diff > 0 ? 'Tomorrow' : 'Yesterday';
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "00:01.7", and "1:00:01.7" once there are hours. */
export function formatStopwatch(ms: number): string {
  const tenths = Math.floor(ms / 100);
  const s = Math.floor(tenths / 10);
  const hours = Math.floor(s / 3600);
  const rest = `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}.${tenths % 10}`;
  return hours ? `${hours}:${rest}` : rest;
}

/** Rounded up, so a one-minute timer starts at 1:00 and not at 0:59. */
export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(s / 3600);
  const rest = `${hours ? pad(Math.floor((s % 3600) / 60)) : Math.floor(s / 60)}:${pad(s % 60)}`;
  return hours ? `${hours}:${rest}` : rest;
}
