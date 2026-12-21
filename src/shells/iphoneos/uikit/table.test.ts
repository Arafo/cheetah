import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { groupedTable } from './table';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const rowOf = (chevron: boolean) => groupedTable([{ cells: [{ label: 'About', chevron, onTap: () => undefined }] }]).querySelector<HTMLElement>('.ios-cell')!;

it('keeps a row that leads somewhere lit from the lifted finger on', () => {
  const row = rowOf(true);
  row.dispatchEvent(new Event('pointerup'));
  expect(row.dataset.selected).toBe('true');
  row.click();
  vi.advanceTimersByTime(1000);
  expect(row.dataset.selected).toBe('true');
});

it('lets go of a row whose press never became a tap', () => {
  const row = rowOf(true);
  row.dispatchEvent(new Event('pointerup'));
  vi.advanceTimersByTime(1000);
  expect(row.dataset.selected).toBeUndefined();
});

it('does not hold a row that leads nowhere', () => {
  const row = rowOf(false);
  row.dispatchEvent(new Event('pointerup'));
  expect(row.dataset.selected).toBeUndefined();
});
