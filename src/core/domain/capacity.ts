import type { Task, DateYYYYMMDD } from '../types/data';
import type { StudyCapacitySettings } from '../types/settings';
import { parseYYYYMMDD, formatDateYYYYMMDD } from './date';

/**
 * Calculates the user's daily available study capacity in hours.
 * Based on max sustainable hours minus fixed non-study commitments.
 */
export function calculateDailyStudyCapacity(settings: StudyCapacitySettings): number {
  const available =
    settings.maxSustainableHours - settings.collegeHours - settings.otherFixedCommitments;
  return Math.max(0, available);
}

/**
 * Calculates the total hours available for GATE preparation between startDate and endDate (exclusive).
 * Each day's GATE capacity = daily capacity minus non-GATE task hours scheduled for that day.
 */
export function calculateTotalAvailableGateHours(
  tasks: Task[],
  settings: StudyCapacitySettings,
  startDate: DateYYYYMMDD,
  endDate: DateYYYYMMDD,
): number {
  const dailyCapacity = calculateDailyStudyCapacity(settings);

  // Build a lookup of non-GATE task hours by date
  const nonGateByDate: Record<string, number> = {};
  for (const task of tasks) {
    if (task.category !== 'GATE') {
      nonGateByDate[task.date] = (nonGateByDate[task.date] ?? 0) + task.estimatedHours;
    }
  }

  let totalGateHours = 0;
  const current = parseYYYYMMDD(startDate);
  const final = parseYYYYMMDD(endDate);

  while (current < final) {
    const dateStr = formatDateYYYYMMDD(current);
    const nonGateHours = nonGateByDate[dateStr] ?? 0;
    totalGateHours += Math.max(0, dailyCapacity - nonGateHours);
    current.setDate(current.getDate() + 1);
  }

  return totalGateHours;
}

/**
 * Calculates the revision buffer:
 * Available GATE hours before exam minus estimated remaining required GATE work.
 * Positive = healthy buffer. Negative = plan infeasible.
 */
export function calculateRevisionBuffer(
  availableGateHours: number,
  remainingGateWork: number,
): number {
  return availableGateHours - remainingGateWork;
}

/**
 * Returns a human-readable health label for a revision buffer value.
 */
export function getBufferHealthLabel(buffer: number): 'HEALTHY' | 'WARNING' | 'INFEASIBLE' {
  if (buffer > 40) return 'HEALTHY';
  if (buffer >= 0) return 'WARNING';
  return 'INFEASIBLE';
}
