import { describe, it, expect } from 'vitest';
import {
  calculateMovingAverage,
  getTrajectoryAverages,
  getMilestoneSpecs,
  calculateTrajectoryScenario,
  calculateAllTrajectoryScenarios,
  calculateWeeklyDistribution,
  generateTimelineTrajectoryData,
  DEFAULT_EXAM_DATE,
} from '../core/domain/trajectory';
import type { DailyRecord } from '../core/types/trajectory';
import type { StudyCapacitySettings } from '../core/types/settings';

const mockSettings: StudyCapacitySettings = {
  maxSustainableHours: 6,
  collegeHours: 0,
  otherFixedCommitments: 0,
  totalRemainingGateHours: 600,
  minSleepHours: 7,
  gymHours: 2,
};

const createRecord = (date: string, gateHours: number, completedHours: number = gateHours): DailyRecord => ({
  date,
  plannedHours: 6,
  completedHours,
  gateHours,
  utHours: 0,
  codingHours: 0,
  otherHours: 0,
  backlogGenerated: Math.max(0, 6 - completedHours),
  tasksPlannedCount: 4,
  tasksCompletedCount: 3,
});

describe('calculateMovingAverage', () => {
  it('returns hasSufficientData: false when fewer than 3 records exist', () => {
    const resEmpty = calculateMovingAverage([], 7);
    expect(resEmpty.hasSufficientData).toBe(false);
    expect(resEmpty.gateHoursPerDay).toBe(0);

    const resTwo = calculateMovingAverage(
      [createRecord('2026-08-01', 5), createRecord('2026-08-02', 4)],
      7
    );
    expect(resTwo.hasSufficientData).toBe(false);
  });

  it('calculates averages correctly with 3+ records', () => {
    const records: DailyRecord[] = [
      createRecord('2026-08-01', 4, 4),
      createRecord('2026-08-02', 5, 5),
      createRecord('2026-08-03', 6, 6),
    ];
    const res = calculateMovingAverage(records, 7);
    expect(res.hasSufficientData).toBe(true);
    expect(res.daysCount).toBe(3);
    expect(res.gateHoursPerDay).toBe(5);
    expect(res.completedHoursPerDay).toBe(5);
    expect(res.completionRate).toBeCloseTo(5 / 6, 2);
  });

  it('respects window size for 14-day calculation', () => {
    const records: DailyRecord[] = Array.from({ length: 20 }, (_, i) => {
      const day = (i + 1).toString().padStart(2, '0');
      return createRecord(`2026-08-${day}`, 4);
    });

    const res14 = calculateMovingAverage(records, 14);
    expect(res14.daysCount).toBe(14);
  });
});

describe('getTrajectoryAverages', () => {
  it('returns 7-day, 14-day, and 30-day averages', () => {
    const averages = getTrajectoryAverages([]);
    expect(averages).toHaveProperty('sevenDay');
    expect(averages).toHaveProperty('fourteenDay');
    expect(averages).toHaveProperty('thirtyDay');
  });
});

describe('getMilestoneSpecs', () => {
  it('generates chronological milestone points up to exam date', () => {
    const today = '2026-08-17';
    const milestones = getMilestoneSpecs(today, DEFAULT_EXAM_DATE);

    expect(milestones.length).toBeGreaterThan(0);
    expect(milestones[0].name).toBe('Today');
    expect(milestones[0].date).toBe(today);
    expect(milestones[milestones.length - 1].name).toBe('Exam Day');
    expect(milestones[milestones.length - 1].date).toBe(DEFAULT_EXAM_DATE);
  });
});

describe('calculateTrajectoryScenario', () => {
  const today = '2026-08-17';

  it('calculates TARGET_PACE scenario with 0 backlog rate', () => {
    const res = calculateTrajectoryScenario(
      'TARGET_PACE',
      [],
      mockSettings,
      today,
      0,
      DEFAULT_EXAM_DATE
    );

    expect(res.scenario).toBe('TARGET_PACE');
    expect(res.assumedDailyGateHours).toBe(6);
    expect(res.milestones.length).toBeGreaterThan(0);

    const examMilestone = res.finalExamProjection;
    expect(examMilestone.projectedSyllabusCoveragePct).toBe(100);
    expect(examMilestone.isRevisionWindowLost).toBe(false);
  });

  it('calculates CONTINUED_PROCRASTINATION with lost revision window warning', () => {
    const res = calculateTrajectoryScenario(
      'CONTINUED_PROCRASTINATION',
      [],
      { ...mockSettings, totalRemainingGateHours: 1000 },
      today,
      10,
      DEFAULT_EXAM_DATE
    );

    expect(res.scenario).toBe('CONTINUED_PROCRASTINATION');
    expect(res.assumedDailyGateHours).toBeLessThan(mockSettings.maxSustainableHours);
    expect(res.finalExamProjection.isRevisionWindowLost).toBe(true);
  });

  it('calculates RECOVERING scenario properly', () => {
    const res = calculateTrajectoryScenario(
      'RECOVERING',
      [],
      mockSettings,
      today,
      5,
      DEFAULT_EXAM_DATE
    );

    expect(res.scenario).toBe('RECOVERING');
    expect(res.label).toContain('Recovering');
  });
});

describe('calculateAllTrajectoryScenarios', () => {
  const today = '2026-08-17';

  it('calculates all 4 scenarios simultaneously', () => {
    const all = calculateAllTrajectoryScenarios([], mockSettings, today, 0, DEFAULT_EXAM_DATE);
    expect(all).toHaveProperty('TARGET_PACE');
    expect(all).toHaveProperty('CURRENT_PACE');
    expect(all).toHaveProperty('RECOVERING');
    expect(all).toHaveProperty('CONTINUED_PROCRASTINATION');
    expect(all.TARGET_PACE.scenario).toBe('TARGET_PACE');
  });
});

describe('calculateWeeklyDistribution', () => {
  it('computes 168h weekly breakdown accurately', () => {
    const dist = calculateWeeklyDistribution(mockSettings);
    expect(dist.sleepHours).toBe(7 * 7); // 49h
    expect(dist.otherFixedHours).toBe(2 * 7); // 14h gym
    expect(dist.sustainableStudyCap).toBe(6 * 7); // 42h
    expect(dist.freeMarginHours).toBe(168 - (49 + 14 + 42)); // 63h
  });
});

describe('generateTimelineTrajectoryData', () => {
  const today = '2026-08-17';

  it('generates chronological sampled points with zero crossing detection', () => {
    const data = generateTimelineTrajectoryData([], mockSettings, today, 0, DEFAULT_EXAM_DATE);
    expect(data.points.length).toBeGreaterThan(5);
    expect(data.points[0].date).toBe(today);
    expect(data.points[0].daysFromToday).toBe(0);

    // Points should be ascending by day
    for (let i = 1; i < data.points.length; i++) {
      expect(data.points[i].daysFromToday).toBeGreaterThan(data.points[i - 1].daysFromToday);
    }

    expect(data.zeroCrossings).toHaveProperty('TARGET_PACE');
    expect(data.zeroCrossings).toHaveProperty('CONTINUED_PROCRASTINATION');
    expect(data.capacityWorkload.length).toBe(data.points.length);
    expect(data.weeklyDistribution.sleepHours).toBe(49);
  });

  it('detects REVISION WINDOW LOST (crosses zero) for extreme procrastination', () => {
    const procrastData = generateTimelineTrajectoryData(
      [],
      { ...mockSettings, totalRemainingGateHours: 1200 },
      today,
      50,
      DEFAULT_EXAM_DATE
    );

    const procZero = procrastData.zeroCrossings.CONTINUED_PROCRASTINATION;
    expect(procZero.crossesZero).toBe(true);
  });
});

