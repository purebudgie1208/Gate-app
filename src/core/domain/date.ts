import type { DateYYYYMMDD } from '../types/data';

/**
 * Formats a Date object into the canonical 'YYYY-MM-DD' string.
 * Uses local timezone — never UTC — per the project's date rules.
 */
export function formatDateYYYYMMDD(date: Date): DateYYYYMMDD {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Gets today's date as a canonical 'YYYY-MM-DD' string in local timezone.
 */
export function getTodayYYYYMMDD(): DateYYYYMMDD {
  return formatDateYYYYMMDD(new Date());
}

/**
 * Parses a 'YYYY-MM-DD' string into a Date object at local midnight.
 * Appending T00:00:00 (no Z) ensures local time interpretation, not UTC.
 */
export function parseYYYYMMDD(dateString: DateYYYYMMDD): Date {
  return new Date(`${dateString}T00:00:00`);
}

/**
 * Returns true if dateA is strictly before dateB (both YYYY-MM-DD strings).
 */
export function isBefore(dateA: DateYYYYMMDD, dateB: DateYYYYMMDD): boolean {
  return parseYYYYMMDD(dateA) < parseYYYYMMDD(dateB);
}

/**
 * Adds N calendar days to a YYYY-MM-DD string and returns the new date string.
 */
export function addDays(date: DateYYYYMMDD, days: number): DateYYYYMMDD {
  const d = parseYYYYMMDD(date);
  d.setDate(d.getDate() + days);
  return formatDateYYYYMMDD(d);
}

/**
 * Returns the number of calendar days between two YYYY-MM-DD strings.
 * Returns a positive value when dateB is after dateA.
 */
export function daysBetween(dateA: DateYYYYMMDD, dateB: DateYYYYMMDD): number {
  const msA = parseYYYYMMDD(dateA).getTime();
  const msB = parseYYYYMMDD(dateB).getTime();
  return Math.round((msB - msA) / (1000 * 60 * 60 * 24));
}
