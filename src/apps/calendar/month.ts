export interface Day {
  date: Date;
  /** False for the greyed days that belong to the months either side. */
  inMonth: boolean;
}

/** Whole weeks, Sunday first, covering the month `date` falls in. */
export function monthGrid(date: Date): Day[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const lead = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  const cells = Math.ceil((lead + length) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => {
    const day = new Date(year, month, 1 - lead + i);
    return { date: day, inMonth: day.getMonth() === month };
  });
}

export const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
