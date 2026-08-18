import { describe, it, expect } from 'vitest';
import { formatDateYYYYMMDD, getTodayYYYYMMDD, parseYYYYMMDD, addDays, daysBetween, isBefore } from '../core/domain/date';

describe('formatDateYYYYMMDD', () => {
  it('formats a specific date correctly', () => {
    const date = new Date('2027-02-06T00:00:00');
    expect(formatDateYYYYMMDD(date)).toBe('2027-02-06');
  });

  it('pads month and day with leading zeros', () => {
    const date = new Date('2026-01-09T00:00:00');
    expect(formatDateYYYYMMDD(date)).toBe('2026-01-09');
  });
});

describe('getTodayYYYYMMDD', () => {
  it('returns a string in YYYY-MM-DD format', () => {
    const today = getTodayYYYYMMDD();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('parseYYYYMMDD', () => {
  it('parses a date string to a Date object at local midnight', () => {
    const date = parseYYYYMMDD('2026-08-17');
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(7); // 0-indexed
    expect(date.getDate()).toBe(17);
    expect(date.getHours()).toBe(0);
    expect(date.getMinutes()).toBe(0);
  });
});

describe('addDays', () => {
  it('adds days to a date string correctly', () => {
    expect(addDays('2026-08-17', 3)).toBe('2026-08-20');
    expect(addDays('2026-12-30', 5)).toBe('2027-01-04');
  });
});

describe('daysBetween', () => {
  it('calculates positive days correctly', () => {
    expect(daysBetween('2026-08-01', '2026-08-11')).toBe(10);
  });
  it('returns 0 for same date', () => {
    expect(daysBetween('2026-08-01', '2026-08-01')).toBe(0);
  });
  it('returns negative when B < A', () => {
    expect(daysBetween('2026-08-11', '2026-08-01')).toBe(-10);
  });
});

describe('isBefore', () => {
  it('returns true when A is before B', () => {
    expect(isBefore('2026-08-01', '2026-08-02')).toBe(true);
  });
  it('returns false when same date', () => {
    expect(isBefore('2026-08-01', '2026-08-01')).toBe(false);
  });
  it('returns false when A is after B', () => {
    expect(isBefore('2026-08-02', '2026-08-01')).toBe(false);
  });
});
