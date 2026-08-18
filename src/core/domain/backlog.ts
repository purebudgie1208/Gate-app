import type { Task, DateYYYYMMDD } from '../types/data';
import { parseYYYYMMDD } from './date';

/**
 * Calculates the total backlog hours: all uncompleted tasks whose intended date
 * is strictly before the reference date (i.e., overdue tasks).
 */
export function calculateTotalBacklog(tasks: Task[], referenceDate: DateYYYYMMDD): number {
  const refDate = parseYYYYMMDD(referenceDate);
  return tasks.reduce((sum, task) => {
    const taskDate = parseYYYYMMDD(task.date);
    if (!task.completed && taskDate < refDate) {
      return sum + task.estimatedHours;
    }
    return sum;
  }, 0);
}

/**
 * Calculates the backlog for a specific category.
 */
export function calculateCategoryBacklog(
  tasks: Task[],
  referenceDate: DateYYYYMMDD,
  category: Task['category'],
): number {
  const refDate = parseYYYYMMDD(referenceDate);
  return tasks.reduce((sum, task) => {
    const taskDate = parseYYYYMMDD(task.date);
    if (!task.completed && taskDate < refDate && task.category === category) {
      return sum + task.estimatedHours;
    }
    return sum;
  }, 0);
}

/**
 * Returns a backlog breakdown per category.
 */
export function calculateBacklogByCategory(
  tasks: Task[],
  referenceDate: DateYYYYMMDD,
): Record<Task['category'], number> {
  const breakdown: Record<Task['category'], number> = {
    GATE: 0,
    UT: 0,
    CODING: 0,
    OTHER: 0,
  };
  const refDate = parseYYYYMMDD(referenceDate);
  for (const task of tasks) {
    const taskDate = parseYYYYMMDD(task.date);
    if (!task.completed && taskDate < refDate) {
      breakdown[task.category] += task.estimatedHours;
    }
  }
  return breakdown;
}
