import { describe, it, expect } from 'vitest';
import { calculateDailyStudyCapacity, calculateRevisionBuffer, getBufferHealthLabel } from '../core/domain/capacity';
import type { StudyCapacitySettings } from '../core/types/settings';

const defaultSettings: StudyCapacitySettings = {
  maxSustainableHours: 6,
  collegeHours: 0,
  otherFixedCommitments: 0,
  totalRemainingGateHours: 1000,
  minSleepHours: 7,
  gymHours: 2,
};

describe('calculateDailyStudyCapacity', () => {
  it('returns maxSustainableHours when no commitments', () => {
    expect(calculateDailyStudyCapacity(defaultSettings)).toBe(6);
  });

  it('subtracts collegeHours and otherFixedCommitments', () => {
    const s = { ...defaultSettings, collegeHours: 2, otherFixedCommitments: 1 };
    expect(calculateDailyStudyCapacity(s)).toBe(3);
  });

  it('never returns negative capacity', () => {
    const s = { ...defaultSettings, collegeHours: 10 };
    expect(calculateDailyStudyCapacity(s)).toBe(0);
  });
});

describe('calculateRevisionBuffer', () => {
  it('returns positive buffer when available > required', () => {
    expect(calculateRevisionBuffer(500, 300)).toBe(200);
  });
  it('returns 0 when available equals required', () => {
    expect(calculateRevisionBuffer(300, 300)).toBe(0);
  });
  it('returns negative when available < required', () => {
    expect(calculateRevisionBuffer(200, 500)).toBe(-300);
  });
});

describe('getBufferHealthLabel', () => {
  it('returns HEALTHY for large positive buffer', () => {
    expect(getBufferHealthLabel(100)).toBe('HEALTHY');
  });
  it('returns WARNING for small positive buffer', () => {
    expect(getBufferHealthLabel(20)).toBe('WARNING');
    expect(getBufferHealthLabel(0)).toBe('WARNING');
  });
  it('returns INFEASIBLE for negative buffer', () => {
    expect(getBufferHealthLabel(-1)).toBe('INFEASIBLE');
    expect(getBufferHealthLabel(-500)).toBe('INFEASIBLE');
  });
});
