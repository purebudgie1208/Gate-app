import { describe, it, expect } from 'vitest';
import { calculateWastedHoursConsequences } from '../core/domain/consequence';
import type { Task } from '../core/types/data';
import type { StudyCapacitySettings } from '../core/types/settings';

const defaultSettings: StudyCapacitySettings = {
  maxSustainableHours: 6,
  collegeHours: 0,
  otherFixedCommitments: 0,
  totalRemainingGateHours: 1000,
  minSleepHours: 7,
  gymHours: 2,
};

const defaultTasks: Task[] = [
  { id: '1', name: 'GATE DSA Lecture 1', category: 'GATE', estimatedHours: 1, date: '2026-08-17', completed: false },
  { id: '2', name: 'GATE DSA Lecture 2', category: 'GATE', estimatedHours: 1, date: '2026-08-17', completed: false },
  { id: '3', name: 'Tomorrow College Work', category: 'UT', estimatedHours: 3, date: '2026-08-18', completed: false },
];

describe('Consequence Calculator Domain (calculateWastedHoursConsequences)', () => {
  it('handles 0 hours wasted without adding debt or consuming buffer', () => {
    const result = calculateWastedHoursConsequences({
      wastedHours: 0,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    expect(result.wastedHours).toBe(0);
    expect(result.immediateBacklog.addedBacklog).toBe(0);
    expect(result.revisionBufferImpact.bufferConsumed).toBe(0);
    expect(result.sevenDayImpact.dailyExtraPaceNeeded).toBe(0);
    expect(result.pyqMockImpact.pyqsPostponed).toBe(0);
  });

  it('correctly computes immediate backlog and buffer loss for 2h wasted GATE study', () => {
    const result = calculateWastedHoursConsequences({
      wastedHours: 2,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    expect(result.wastedHours).toBe(2);
    expect(result.immediateBacklog.addedBacklog).toBe(2);
    expect(result.revisionBufferImpact.bufferConsumed).toBe(2);
    expect(result.revisionBufferImpact.projectedBuffer).toBe(
      result.revisionBufferImpact.initialBuffer - 2
    );
    expect(result.pyqMockImpact.pyqsPostponed).toBe(20);
    expect(result.syllabusImpact.topicsDelayed).toBe(1.3);
  });

  it('correctly models tomorrow impact and overload when tomorrow has scheduled tasks', () => {
    // Tomorrow (2026-08-18) already has 3h scheduled. Daily capacity = 6h.
    // If 4h is wasted today, tomorrow required = 3h + 4h = 7h.
    // Overload = 7h - 6h = 1h above capacity limit.
    const result = calculateWastedHoursConsequences({
      wastedHours: 4,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    expect(result.tomorrowImpact.tomorrowScheduled).toBe(3);
    expect(result.tomorrowImpact.tomorrowRequired).toBe(7);
    expect(result.tomorrowImpact.overloadHours).toBe(1);
    expect(result.tomorrowImpact.description).toContain('creating a 1h overload');
  });

  it('calculates 7-day extra pace and 30-day schedule drift', () => {
    const result = calculateWastedHoursConsequences({
      wastedHours: 3.5,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    // 3.5 / 7 = 0.5h/day extra for 7 days
    expect(result.sevenDayImpact.dailyExtraPaceNeeded).toBe(0.5);
    expect(result.sevenDayImpact.netDeficitHours).toBe(3.5);
    // 3.5 / 6h daily capacity = 0.6 days drift
    expect(result.thirtyDayImpact.syllabusDaysDelayed).toBe(0.6);
  });

  it('handles non-GATE category displacement impact (UT / CODING / OTHER)', () => {
    const result = calculateWastedHoursConsequences({
      wastedHours: 3,
      intendedCategory: 'UT',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    expect(result.intendedCategory).toBe('UT');
    expect(result.syllabusImpact.description).toContain('Unfinished UT work');
    expect(result.pyqMockImpact.description).toContain('Compresses the final problem-solving window');
    expect(result.revisionBufferImpact.bufferConsumed).toBe(3);
  });

  it('detects buffer depletion when wasted hours exceed remaining buffer', () => {
    const tightSettings: StudyCapacitySettings = {
      ...defaultSettings,
      totalRemainingGateHours: 2000, // extremely high required work to make buffer negative
    };

    const result = calculateWastedHoursConsequences({
      wastedHours: 5,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: tightSettings,
      currentDate: '2026-08-17',
    });

    expect(result.revisionBufferImpact.isBufferDepleted).toBe(true);
    expect(result.revisionBufferImpact.projectedStatus).toBe('INFEASIBLE');
  });

  it('does not mutate input tasks or settings', () => {
    const tasksClone = JSON.parse(JSON.stringify(defaultTasks));
    const settingsClone = JSON.parse(JSON.stringify(defaultSettings));

    calculateWastedHoursConsequences({
      wastedHours: 4,
      intendedCategory: 'GATE',
      tasks: defaultTasks,
      settings: defaultSettings,
      currentDate: '2026-08-17',
    });

    expect(defaultTasks).toEqual(tasksClone);
    expect(defaultSettings).toEqual(settingsClone);
  });
});
