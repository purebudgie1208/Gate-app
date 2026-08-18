import { describe, it, expect } from 'vitest';
import { calculateTotalBacklog, calculateCategoryBacklog } from '../core/domain/backlog';
import type { Task } from '../core/types/data';

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: '1',
  name: 'Test Task',
  category: 'GATE',
  estimatedHours: 2,
  date: '2026-08-01',
  completed: false,
  ...overrides,
});

describe('calculateTotalBacklog', () => {
  it('returns 0 when there are no tasks', () => {
    expect(calculateTotalBacklog([], '2026-08-10')).toBe(0);
  });

  it('returns 0 when all tasks are completed', () => {
    const tasks = [makeTask({ completed: true, date: '2026-08-01' })];
    expect(calculateTotalBacklog(tasks, '2026-08-10')).toBe(0);
  });

  it('returns 0 for tasks scheduled today (not yet overdue)', () => {
    const tasks = [makeTask({ date: '2026-08-10' })];
    expect(calculateTotalBacklog(tasks, '2026-08-10')).toBe(0);
  });

  it('returns hours for overdue uncompleted tasks', () => {
    const tasks = [
      makeTask({ date: '2026-08-01', estimatedHours: 2 }),
      makeTask({ date: '2026-08-05', estimatedHours: 3 }),
    ];
    expect(calculateTotalBacklog(tasks, '2026-08-10')).toBe(5);
  });

  it('does not count future tasks', () => {
    const tasks = [makeTask({ date: '2026-08-15', estimatedHours: 2 })];
    expect(calculateTotalBacklog(tasks, '2026-08-10')).toBe(0);
  });

  it('does not count completed overdue tasks', () => {
    const tasks = [
      makeTask({ date: '2026-08-01', completed: true, estimatedHours: 5 }),
    ];
    expect(calculateTotalBacklog(tasks, '2026-08-10')).toBe(0);
  });
});

describe('calculateCategoryBacklog', () => {
  it('filters by category correctly', () => {
    const tasks = [
      makeTask({ category: 'GATE', estimatedHours: 3, date: '2026-08-01' }),
      makeTask({ category: 'UT', estimatedHours: 2, date: '2026-08-01' }),
    ];
    expect(calculateCategoryBacklog(tasks, '2026-08-10', 'GATE')).toBe(3);
    expect(calculateCategoryBacklog(tasks, '2026-08-10', 'UT')).toBe(2);
    expect(calculateCategoryBacklog(tasks, '2026-08-10', 'CODING')).toBe(0);
  });
});
