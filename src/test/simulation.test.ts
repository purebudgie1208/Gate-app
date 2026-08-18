import { describe, it, expect } from 'vitest';
import { simulateConsequences } from '../core/domain/simulation';
import type { AppStateSnapshot } from '../core/types/simulation';
import type { Task } from '../core/types/data';
import type { StudyCapacitySettings } from '../core/types/settings';

const settings: StudyCapacitySettings = {
  maxSustainableHours: 6,
  collegeHours: 0,
  otherFixedCommitments: 0,
  totalRemainingGateHours: 500,
  minSleepHours: 7,
  gymHours: 2,
};

const makeTasks = (): Task[] => [
  { id: '1', name: 'Lecture 1', category: 'GATE', estimatedHours: 2, date: '2026-08-17', completed: false },
  { id: '2', name: 'Problem Set', category: 'GATE', estimatedHours: 1, date: '2026-08-17', completed: false },
  { id: '3', name: 'UT Reading', category: 'UT', estimatedHours: 1.5, date: '2026-08-17', completed: false },
];

const makeSnapshot = (tasks = makeTasks()): AppStateSnapshot => ({
  tasks,
  settings,
  currentDate: '2026-08-17',
});

describe('simulateConsequences — immutability', () => {
  it('does not mutate the original tasks array', () => {
    const original = makeTasks();
    const snapshot = makeSnapshot(original);
    simulateConsequences(snapshot, 'SKIP_1_DAY');
    // original tasks should be unchanged
    expect(original[0].completed).toBe(false);
    expect(original.length).toBe(3);
  });

  it('does not mutate the original snapshot object', () => {
    const snapshot = makeSnapshot();
    const originalDate = snapshot.currentDate;
    simulateConsequences(snapshot, 'SKIP_7_DAYS');
    expect(snapshot.currentDate).toBe(originalDate);
  });
});

describe('simulateConsequences — PROTECT_TODAY', () => {
  it('returns lower backlog when today is protected', () => {
    const snapshot = makeSnapshot();
    const result = simulateConsequences(snapshot, 'PROTECT_TODAY');
    expect(result.revisionBufferChange).toBeGreaterThanOrEqual(0);
  });
});

describe('simulateConsequences — SKIP scenarios', () => {
  it('SKIP_1_DAY increases backlog compared to initial', () => {
    const snapshot = makeSnapshot();
    const result = simulateConsequences(snapshot, 'SKIP_1_DAY');
    expect(result.projectedBacklog).toBeGreaterThanOrEqual(result.initialBacklog);
  });

  it('SKIP_14_DAYS increases backlog more than SKIP_1_DAY', () => {
    const snapshot = makeSnapshot();
    const r1 = simulateConsequences(snapshot, 'SKIP_1_DAY');
    const r14 = simulateConsequences(snapshot, 'SKIP_14_DAYS');
    expect(r14.projectedBacklog).toBeGreaterThanOrEqual(r1.projectedBacklog);
  });

  it('revision buffer decreases when skipping days', () => {
    const snapshot = makeSnapshot();
    const result = simulateConsequences(snapshot, 'SKIP_7_DAYS');
    expect(result.revisionBufferChange).toBeLessThanOrEqual(0);
  });
});

describe('simulateConsequences — result shape', () => {
  it('returns all required fields', () => {
    const result = simulateConsequences(makeSnapshot(), 'SKIP_1_DAY');
    expect(result).toHaveProperty('scenario');
    expect(result).toHaveProperty('description');
    expect(result).toHaveProperty('initialBacklog');
    expect(result).toHaveProperty('projectedBacklog');
    expect(result).toHaveProperty('backlogChange');
    expect(result).toHaveProperty('initialRevisionBuffer');
    expect(result).toHaveProperty('projectedRevisionBuffer');
    expect(result).toHaveProperty('revisionBufferChange');
  });

  it('backlogChange equals projected minus initial', () => {
    const result = simulateConsequences(makeSnapshot(), 'SKIP_3_DAYS');
    expect(result.backlogChange).toBeCloseTo(result.projectedBacklog - result.initialBacklog, 5);
  });
});
