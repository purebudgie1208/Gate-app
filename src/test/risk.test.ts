import { describe, it, expect } from 'vitest';
import {
  calculateModelledPreparationRisk,
  getRiskState,
  DEFAULT_RISK_WEIGHTS,
  RISK_DISCLAIMER,
} from '../core/domain/risk';
import type { Task } from '../core/types/data';
import type { StudyCapacitySettings } from '../core/types/settings';
import type { SubjectProgress } from '../core/types/subjects';
import type { DailyCheckIn } from '../core/types/checkIn';

describe('Modelled Preparation Risk Engine (Stage 12)', () => {
  const mockSettings: StudyCapacitySettings = {
    maxSustainableHours: 8,
    collegeHours: 0,
    otherFixedCommitments: 0,
    minSleepHours: 7,
    gymHours: 1,
    totalRemainingGateHours: 500,
  };

  const today = '2026-08-17';
  const examDate = '2027-02-06'; // ~173 days away

  it('should verify risk weights sum to 1.00 (100%)', () => {
    const sum =
      DEFAULT_RISK_WEIGHTS.revisionBuffer +
      DEFAULT_RISK_WEIGHTS.syllabusCoverage +
      DEFAULT_RISK_WEIGHTS.backlogSchedule +
      DEFAULT_RISK_WEIGHTS.pyqPractice +
      DEFAULT_RISK_WEIGHTS.mockReadiness;
    expect(sum).toBeCloseTo(1.0, 5);
    expect(DEFAULT_RISK_WEIGHTS.revisionBuffer).toBe(0.3);
    expect(DEFAULT_RISK_WEIGHTS.syllabusCoverage).toBe(0.25);
    expect(DEFAULT_RISK_WEIGHTS.backlogSchedule).toBe(0.2);
    expect(DEFAULT_RISK_WEIGHTS.pyqPractice).toBe(0.15);
    expect(DEFAULT_RISK_WEIGHTS.mockReadiness).toBe(0.1);
  });

  it('should correctly classify risk states based on thresholds', () => {
    expect(getRiskState(0)).toBe('LOW');
    expect(getRiskState(24.9)).toBe('LOW');
    expect(getRiskState(25)).toBe('MODERATE');
    expect(getRiskState(49.9)).toBe('MODERATE');
    expect(getRiskState(50)).toBe('HIGH');
    expect(getRiskState(74.9)).toBe('HIGH');
    expect(getRiskState(75)).toBe('CRITICAL');
    expect(getRiskState(100)).toBe('CRITICAL');
  });

  it('should calculate low risk when buffer is ample, coverage is high, and backlog is zero', () => {
    // Overdue tasks = 0
    const tasks: Task[] = [];
    const highProgress: Record<string, SubjectProgress> = {
      os: {
        subjectId: 'os',
        coverage: 95,
        pyqProgress: 90,
        revisionStatus: 'REVISED_ONCE',
        topicProgress: {},
        useManualOverride: true,
      },
      algo: {
        subjectId: 'algo',
        coverage: 90,
        pyqProgress: 85,
        revisionStatus: 'REVISED_ONCE',
        topicProgress: {},
        useManualOverride: true,
      },
    };

    const risk = calculateModelledPreparationRisk({
      tasks,
      settings: { ...mockSettings, totalRemainingGateHours: 100 }, // Low remaining workload -> huge buffer
      subjectProgress: highProgress,
      today,
      examDate,
    });

    expect(risk.overallScore).toBeLessThan(25);
    expect(risk.state).toBe('LOW');
    expect(risk.components.revision_buffer.status).toBe('LOW');
    expect(risk.disclaimer).toBe(RISK_DISCLAIMER);
  });

  it('should calculate critical risk when backlog is severe, syllabus is untouched, and buffer is in deficit', () => {
    // 50 hours of overdue tasks
    const tasks: Task[] = [
      {
        id: 't1',
        name: 'Overdue task 1',
        date: '2026-08-10',
        estimatedHours: 20,
        completed: false,
        category: 'GATE',
      },
      {
        id: 't2',
        name: 'Overdue task 2',
        date: '2026-08-11',
        estimatedHours: 20,
        completed: false,
        category: 'GATE',
      },
    ];

    const lowProgress: Record<string, SubjectProgress> = {
      os: {
        subjectId: 'os',
        coverage: 0,
        pyqProgress: 0,
        revisionStatus: 'NOT_STARTED',
        topicProgress: {},
        useManualOverride: true,
      },
    };

    const risk = calculateModelledPreparationRisk({
      tasks,
      settings: { ...mockSettings, totalRemainingGateHours: 2000 }, // huge workload -> negative buffer
      subjectProgress: lowProgress,
      today,
      examDate,
    });

    expect(risk.overallScore).toBeGreaterThanOrEqual(75);
    expect(risk.state).toBe('CRITICAL');
    expect(risk.components.backlog_schedule.rawScore).toBeGreaterThanOrEqual(80);
    expect(risk.components.syllabus_coverage.rawScore).toBe(100);
    expect(risk.mitigationAdvices.length).toBeGreaterThan(0);
  });

  it('should identify the top risk driver correctly', () => {
    // Backlog is 0, buffer is healthy, but PYQs are completely missing
    const tasks: Task[] = [];
    const progress: Record<string, SubjectProgress> = {
      ds: {
        subjectId: 'ds',
        coverage: 80,
        pyqProgress: 0, // 0% PYQ
        revisionStatus: 'NOT_STARTED',
        topicProgress: {},
        useManualOverride: true,
      },
    };

    const risk = calculateModelledPreparationRisk({
      tasks,
      settings: { ...mockSettings, totalRemainingGateHours: 150 },
      subjectProgress: progress,
      today,
      examDate,
    });

    // PYQ or Syllabus will be significant, let's verify top driver is defined and valid
    expect(risk.topDriver).toBeDefined();
    expect(risk.topDriver.weightedScore).toBeGreaterThan(0);
  });

  it('should integrate behavioral slippage insight when check-in history indicates high derailment', () => {
    const checkIns: DailyCheckIn[] = [
      {
        date: '2026-08-14',
        gateHours: 1,
        utHours: 0,
        codingHours: 0,
        otherHours: 0,
        tasksPlanned: 4,
        tasksCompleted: 1,
        submittedAt: '2026-08-14T22:00:00Z',
        missedTasks: [
          { taskId: 'm1', taskName: 'Missed OS', category: 'GATE', estimatedHours: 2, reason: 'YOUTUBE_TV' },
          { taskId: 'm2', taskName: 'Missed Algo', category: 'GATE', estimatedHours: 2, reason: 'YOUTUBE_TV' },
        ],
      },
      {
        date: '2026-08-15',
        gateHours: 0,
        utHours: 0,
        codingHours: 0,
        otherHours: 0,
        tasksPlanned: 3,
        tasksCompleted: 0,
        submittedAt: '2026-08-15T22:00:00Z',
        missedTasks: [
          { taskId: 'm3', taskName: 'Missed CN', category: 'GATE', estimatedHours: 3, reason: 'YOUTUBE_TV' },
        ],
      },
      {
        date: '2026-08-16',
        gateHours: 2,
        utHours: 0,
        codingHours: 0,
        otherHours: 0,
        tasksPlanned: 3,
        tasksCompleted: 1,
        submittedAt: '2026-08-16T22:00:00Z',
        missedTasks: [
          { taskId: 'm4', taskName: 'Missed DBMS', category: 'GATE', estimatedHours: 2, reason: 'PHONE_SOCIAL_MEDIA' },
        ],
      },
    ];

    const risk = calculateModelledPreparationRisk({
      tasks: [],
      settings: mockSettings,
      subjectProgress: {},
      checkIns,
      today,
      examDate,
    });

    expect(risk.behavioralInsight).toBeDefined();
    expect(risk.behavioralInsight?.hasSlippageEvidence).toBe(true);
    expect(risk.behavioralInsight?.topDerailmentReason).toBe('YouTube / TV');
    expect(risk.behavioralInsight?.insightMessage).toContain('YouTube / TV');
  });
});
