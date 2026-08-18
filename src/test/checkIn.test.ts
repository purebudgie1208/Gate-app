import { describe, it, expect } from 'vitest';
import { analyzeProcrastination, getDerailmentLabel } from '../core/domain/checkIn';
import type { DailyCheckIn } from '../core/types/checkIn';

// ─── Helper: create a minimal check-in ──────────────────────────────────────────
function makeCheckIn(
  date: string,
  missedTasks: DailyCheckIn['missedTasks'] = [],
  overrides: Partial<DailyCheckIn> = {}
): DailyCheckIn {
  return {
    date,
    gateHours: 3,
    utHours: 1,
    codingHours: 1,
    otherHours: 0,
    tasksPlanned: 5,
    tasksCompleted: 5 - missedTasks.length,
    missedTasks,
    submittedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeMissed(
  taskName: string,
  category: 'GATE' | 'UT' | 'CODING' | 'OTHER',
  reason: DailyCheckIn['missedTasks'][0]['reason'],
  estimatedHours = 1
) {
  return {
    taskId: `task-${taskName}`,
    taskName,
    category,
    estimatedHours,
    reason,
  };
}

describe('getDerailmentLabel', () => {
  it('returns human-readable labels for all reasons', () => {
    expect(getDerailmentLabel('YOUTUBE_TV')).toBe('YouTube / TV');
    expect(getDerailmentLabel('PHONE_SOCIAL_MEDIA')).toBe('Phone / Social Media');
    expect(getDerailmentLabel('COLLEGE')).toBe('College');
    expect(getDerailmentLabel('GYM')).toBe('Gym');
    expect(getDerailmentLabel('FATIGUE')).toBe('Fatigue');
    expect(getDerailmentLabel('UNDERESTIMATED_TASK')).toBe('Underestimated Task');
    expect(getDerailmentLabel('UNEXPECTED_EVENT')).toBe('Unexpected Event');
    expect(getDerailmentLabel('OTHER')).toBe('Other');
  });
});

describe('analyzeProcrastination', () => {
  it('returns hasSufficientData: false for empty array', () => {
    const result = analyzeProcrastination([]);
    expect(result.hasSufficientData).toBe(false);
    expect(result.totalCheckIns).toBe(0);
  });

  it('returns hasSufficientData: false when fewer than 7 check-ins', () => {
    const checkIns = Array.from({ length: 6 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`)
    );
    const result = analyzeProcrastination(checkIns);
    expect(result.hasSufficientData).toBe(false);
    expect(result.totalCheckIns).toBe(6);
  });

  it('returns hasSufficientData: true with exactly 7 check-ins', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed('task1', 'GATE', 'YOUTUBE_TV'),
      ])
    );
    const result = analyzeProcrastination(checkIns);
    expect(result.hasSufficientData).toBe(true);
    expect(result.totalCheckIns).toBe(7);
  });

  it('returns hasSufficientData true but null metrics when no missed tasks exist', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`)
    );
    const result = analyzeProcrastination(checkIns);
    expect(result.hasSufficientData).toBe(true);
    expect(result.mostCommonDerailment).toBeNull();
    expect(result.mostPostponedCategory).toBeNull();
    expect(result.mostDangerousTransition).toBeNull();
    expect(result.derailmentBreakdown).toHaveLength(0);
  });

  it('identifies the most common derailment reason', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) => {
      const reasons: DailyCheckIn['missedTasks'][0]['reason'][] = [
        'YOUTUBE_TV', 'YOUTUBE_TV', 'YOUTUBE_TV',
        'PHONE_SOCIAL_MEDIA', 'PHONE_SOCIAL_MEDIA',
        'FATIGUE',
        'OTHER',
      ];
      return makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed(`task-${i}`, 'GATE', reasons[i]),
      ]);
    });

    const result = analyzeProcrastination(checkIns);
    expect(result.mostCommonDerailment).not.toBeNull();
    expect(result.mostCommonDerailment!.reason).toBe('YOUTUBE_TV');
    expect(result.mostCommonDerailment!.count).toBe(3);
  });

  it('calculates average lost hours per week', () => {
    // 7 check-ins, each with 1 missed task of 2 hours = 14 hours total over ~1 week
    const checkIns = Array.from({ length: 7 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed(`task-${i}`, 'GATE', 'FATIGUE', 2),
      ])
    );

    const result = analyzeProcrastination(checkIns);
    expect(result.averageLostHoursPerWeek).toBe(14); // 14 total / (7/7 = 1 week)
  });

  it('identifies the most postponed category', () => {
    const checkIns: DailyCheckIn[] = [];
    // 5 GATE misses, 2 UT misses
    for (let i = 0; i < 5; i++) {
      checkIns.push(
        makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
          makeMissed(`gate-${i}`, 'GATE', 'YOUTUBE_TV'),
        ])
      );
    }
    for (let i = 5; i < 7; i++) {
      checkIns.push(
        makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
          makeMissed(`ut-${i}`, 'UT', 'COLLEGE'),
        ])
      );
    }

    const result = analyzeProcrastination(checkIns);
    expect(result.mostPostponedCategory).not.toBeNull();
    expect(result.mostPostponedCategory!.category).toBe('GATE');
    expect(result.mostPostponedCategory!.count).toBe(5);
  });

  it('computes the most dangerous transition', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed(`task-${i}`, 'GATE', 'YOUTUBE_TV'),
      ])
    );

    const result = analyzeProcrastination(checkIns);
    expect(result.mostDangerousTransition).toBe('GATE → YouTube / TV');
  });

  it('builds a sorted derailment breakdown', () => {
    const checkIns: DailyCheckIn[] = [];
    // 3x YOUTUBE_TV, 2x FATIGUE, 1x COLLEGE, 1x OTHER
    const reasons: DailyCheckIn['missedTasks'][0]['reason'][] = [
      'YOUTUBE_TV', 'YOUTUBE_TV', 'YOUTUBE_TV',
      'FATIGUE', 'FATIGUE',
      'COLLEGE',
      'OTHER',
    ];
    for (let i = 0; i < 7; i++) {
      checkIns.push(
        makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
          makeMissed(`task-${i}`, 'GATE', reasons[i], 1.5),
        ])
      );
    }

    const result = analyzeProcrastination(checkIns);
    expect(result.derailmentBreakdown).toHaveLength(4);
    // Sorted by count descending
    expect(result.derailmentBreakdown[0].reason).toBe('YOUTUBE_TV');
    expect(result.derailmentBreakdown[0].count).toBe(3);
    expect(result.derailmentBreakdown[0].totalLostHours).toBe(4.5);
    expect(result.derailmentBreakdown[1].reason).toBe('FATIGUE');
    expect(result.derailmentBreakdown[1].count).toBe(2);
  });

  it('handles all reasons being equally common', () => {
    // 8 check-ins — one miss per reason, only first 7 reasons used (padded 8th with no miss)
    const reasons: DailyCheckIn['missedTasks'][0]['reason'][] = [
      'YOUTUBE_TV', 'PHONE_SOCIAL_MEDIA', 'COLLEGE', 'GYM',
      'FATIGUE', 'UNDERESTIMATED_TASK', 'UNEXPECTED_EVENT',
    ];
    const checkIns = reasons.map((reason, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed(`task-${i}`, 'GATE', reason),
      ])
    );

    const result = analyzeProcrastination(checkIns);
    expect(result.hasSufficientData).toBe(true);
    // All have count 1 — first in sorted order is just whichever comes first
    expect(result.mostCommonDerailment!.count).toBe(1);
    expect(result.derailmentBreakdown.every((d) => d.count === 1)).toBe(true);
  });

  it('handles multiple missed tasks per day', () => {
    const checkIns = Array.from({ length: 7 }, (_, i) =>
      makeCheckIn(`2026-08-${String(i + 1).padStart(2, '0')}`, [
        makeMissed(`gate-${i}`, 'GATE', 'YOUTUBE_TV', 1),
        makeMissed(`ut-${i}`, 'UT', 'FATIGUE', 0.5),
      ])
    );

    const result = analyzeProcrastination(checkIns);
    // 7 YOUTUBE_TV + 7 FATIGUE = 14 total missed tasks
    expect(result.derailmentBreakdown.find((d) => d.reason === 'YOUTUBE_TV')?.count).toBe(7);
    expect(result.derailmentBreakdown.find((d) => d.reason === 'FATIGUE')?.count).toBe(7);
    // Total lost = 7*1 + 7*0.5 = 10.5h over 1 week
    expect(result.averageLostHoursPerWeek).toBe(10.5);
  });
});
