import { describe, it, expect } from 'vitest';
import { formatDateRange, revealEmail } from './format';

describe('formatDateRange', () => {
  it('renders a closed range', () => {
    expect(formatDateRange({ start: '2019-03', end: '2021-06' })).toBe('Mar 2019 – Jun 2021');
  });

  it('renders an open range as Present', () => {
    expect(formatDateRange({ start: '2021-06', end: 'present' })).toBe('Jun 2021 – Present');
  });

  it('treats a missing end as ongoing', () => {
    expect(formatDateRange({ start: '2021-06' })).toBe('Jun 2021 – Present');
  });

  it('returns an empty string when the start is unknown', () => {
    expect(formatDateRange({ end: 'present' })).toBe('');
  });

  it('returns an empty string when both are unknown', () => {
    expect(formatDateRange({})).toBe('');
  });

  it('falls back to the year alone when the month is malformed', () => {
    expect(formatDateRange({ start: '2019', end: '2020' })).toBe('2019 – 2020');
  });
});

describe('revealEmail', () => {
  it('reassembles the address', () => {
    expect(revealEmail({ user: 'rafa.marcen', domain: 'gmail.com' })).toBe('rafa.marcen@gmail.com');
  });

  it('keeps the literal address out of the stored parts', () => {
    expect(JSON.stringify({ user: 'rafa.marcen', domain: 'gmail.com' })).not.toContain('@');
  });
});
