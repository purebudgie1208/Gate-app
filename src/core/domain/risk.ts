import type {
  ModelledPreparationRisk,
  RiskComponent,
  RiskComponentId,
  RiskMitigationAdvice,
  RiskState,
  RiskWeights,
  BehavioralSlippageInsight,
} from '../types/risk';
import type { Task } from '../types/data';
import type { StudyCapacitySettings } from '../types/settings';
import type { SubjectProgress } from '../types/subjects';
import type { DailyCheckIn } from '../types/checkIn';
import { calculateTotalBacklog } from './backlog';
import { calculateDailyStudyCapacity, calculateRevisionBuffer, calculateTotalAvailableGateHours } from './capacity';
import { getDerailmentLabel } from './checkIn';

export const DEFAULT_RISK_WEIGHTS: RiskWeights = {
  revisionBuffer: 0.30,
  syllabusCoverage: 0.25,
  backlogSchedule: 0.20,
  pyqPractice: 0.15,
  mockReadiness: 0.10,
};

export const RISK_DISCLAIMER =
  'This is a planning model, not a prediction of your actual GATE rank.';

export function getRiskState(score: number): RiskState {
  if (score < 25) return 'LOW';
  if (score < 50) return 'MODERATE';
  if (score < 75) return 'HIGH';
  return 'CRITICAL';
}

export interface CalculateRiskParams {
  tasks: Task[];
  settings: StudyCapacitySettings;
  subjectProgress: Record<string, SubjectProgress>;
  checkIns?: DailyCheckIn[];
  today: string;
  examDate: string;
  customWeights?: Partial<RiskWeights>;
}

export function calculateModelledPreparationRisk(params: CalculateRiskParams): ModelledPreparationRisk {
  const {
    tasks,
    settings,
    subjectProgress,
    checkIns = [],
    today,
    examDate,
    customWeights,
  } = params;

  const weights: RiskWeights = {
    ...DEFAULT_RISK_WEIGHTS,
    ...customWeights,
  };

  // 1. Core Domain Metrics
  const backlogHours = calculateTotalBacklog(tasks, today);
  const dailyCapacity = calculateDailyStudyCapacity(settings);
  const availableGateHours = calculateTotalAvailableGateHours(tasks, settings, today, examDate);
  const revisionBuffer = calculateRevisionBuffer(availableGateHours, settings.totalRemainingGateHours);

  // 2. Syllabus & PYQ Aggregations
  const progressEntries = Object.values(subjectProgress);
  let overallCoverage = 0;
  let overallPyq = 0;

  if (progressEntries.length > 0) {
    const totalCov = progressEntries.reduce((sum, sp) => sum + (sp.coverage || 0), 0);
    const totalPyq = progressEntries.reduce((sum, sp) => sum + (sp.pyqProgress || 0), 0);
    overallCoverage = totalCov / progressEntries.length;
    overallPyq = totalPyq / progressEntries.length;
  }

  // 3. Calculate Component Raw Scores (0–100, where 100 is maximum risk)

  // 3a. Revision Buffer Risk (30% weight)
  // Healthy buffer (>= 150h) -> 0 risk. Warning (0-150h) -> 0..60. Deficit (< 0h) -> 60..100.
  let bufferRawScore = 0;
  if (revisionBuffer >= 150) {
    bufferRawScore = 0;
  } else if (revisionBuffer >= 0) {
    bufferRawScore = ((150 - revisionBuffer) / 150) * 60;
  } else {
    // Negative buffer is severe risk
    const deficitMagnitude = Math.min(150, Math.abs(revisionBuffer));
    bufferRawScore = 60 + (deficitMagnitude / 150) * 40;
  }
  bufferRawScore = Math.max(0, Math.min(100, bufferRawScore));

  // 3b. Syllabus Coverage Risk (25% weight)
  // 100% coverage = 0 risk, 0% coverage = 100 risk.
  const syllabusRawScore = Math.max(0, Math.min(100, 100 - overallCoverage));

  // 3c. Backlog / Schedule Risk (20% weight)
  // 0h backlog = 0 risk. Backlog >= 2.5 * dailyCapacity = 100 risk.
  const maxAcceptableBacklog = Math.max(1, dailyCapacity * 2.5);
  const backlogRawScore = Math.max(0, Math.min(100, (backlogHours / maxAcceptableBacklog) * 100));

  // 3d. PYQ / Practice Risk (15% weight)
  // 100% PYQ completed = 0 risk, 0% = 100 risk.
  const pyqRawScore = Math.max(0, Math.min(100, 100 - overallPyq));

  // 3e. Mock Readiness Risk (10% weight)
  // Based on combined syllabus mastery and revision progress
  const revisedCount = progressEntries.filter(
    (sp) => sp.revisionStatus === 'REVISED_ONCE' || sp.revisionStatus === 'REVISED_TWICE'
  ).length;
  const revisionRatio = progressEntries.length > 0 ? (revisedCount / progressEntries.length) * 100 : 0;
  const mockPreparedness = (overallCoverage * 0.4) + (overallPyq * 0.4) + (revisionRatio * 0.2);
  const mockRawScore = Math.max(0, Math.min(100, 100 - mockPreparedness));

  // 4. Assemble Components
  const components: Record<RiskComponentId, RiskComponent> = {
    revision_buffer: {
      id: 'revision_buffer',
      label: 'Revision Buffer Margin',
      weight: weights.revisionBuffer,
      rawScore: bufferRawScore,
      weightedScore: bufferRawScore * weights.revisionBuffer,
      status: getRiskState(bufferRawScore),
      metricValue: `${revisionBuffer > 0 ? '+' : ''}${Math.round(revisionBuffer)}h margin`,
      explanation:
        revisionBuffer >= 100
          ? 'Healthy buffer allows comfortable full revision and mock practice.'
          : revisionBuffer >= 0
          ? 'Narrow buffer provides minimal leeway for delays before revision window shrinks.'
          : 'Negative buffer indicates study requirements exceed available capacity before exam.',
    },
    syllabus_coverage: {
      id: 'syllabus_coverage',
      label: 'Syllabus Coverage Pacing',
      weight: weights.syllabusCoverage,
      rawScore: syllabusRawScore,
      weightedScore: syllabusRawScore * weights.syllabusCoverage,
      status: getRiskState(syllabusRawScore),
      metricValue: `${Math.round(overallCoverage)}% covered`,
      explanation:
        overallCoverage >= 80
          ? 'Substantial portion of syllabus completed.'
          : overallCoverage >= 40
          ? 'Moderate syllabus progress; sustained pacing required.'
          : 'High proportion of untouched syllabus creating heavy downstream study load.',
    },
    backlog_schedule: {
      id: 'backlog_schedule',
      label: 'Backlog & Schedule Debt',
      weight: weights.backlogSchedule,
      rawScore: backlogRawScore,
      weightedScore: backlogRawScore * weights.backlogSchedule,
      status: getRiskState(backlogRawScore),
      metricValue: `${backlogHours.toFixed(1)}h debt`,
      explanation:
        backlogHours === 0
          ? 'Zero overdue debt. Schedule is fully aligned.'
          : backlogHours <= dailyCapacity
          ? 'Manageable backlog recoverable within 1–2 focused sessions.'
          : 'Compounded backlog putting imminent pressure on upcoming daily capacity.',
    },
    pyq_practice: {
      id: 'pyq_practice',
      label: 'PYQ & Problem Practice',
      weight: weights.pyqPractice,
      rawScore: pyqRawScore,
      weightedScore: pyqRawScore * weights.pyqPractice,
      status: getRiskState(pyqRawScore),
      metricValue: `${Math.round(overallPyq)}% PYQs solved`,
      explanation:
        overallPyq >= 75
          ? 'Strong problem solving volume across subjects.'
          : overallPyq >= 35
          ? 'Adequate initial practice, but more comprehensive PYQs required.'
          : 'Insufficient PYQ coverage poses major conceptual execution risk in exam.',
    },
    mock_readiness: {
      id: 'mock_readiness',
      label: 'Mock Test Readiness',
      weight: weights.mockReadiness,
      rawScore: mockRawScore,
      weightedScore: mockRawScore * weights.mockReadiness,
      status: getRiskState(mockRawScore),
      metricValue: `${Math.round(mockPreparedness)}% readiness`,
      explanation:
        mockPreparedness >= 70
          ? 'Well-positioned to begin full-length timed mock tests.'
          : mockPreparedness >= 35
          ? 'Partial topic revision completed before full-length testing.'
          : 'Early stage readiness; focus on core syllabus completion before full mocks.',
    },
  };

  // 5. Total Score
  const totalRawSum =
    components.revision_buffer.weightedScore +
    components.syllabus_coverage.weightedScore +
    components.backlog_schedule.weightedScore +
    components.pyq_practice.weightedScore +
    components.mock_readiness.weightedScore;

  const overallScore = Math.max(0, Math.min(100, Math.round(totalRawSum * 10) / 10));
  const state = getRiskState(overallScore);

  // 6. Top Risk Driver
  const componentList = Object.values(components);
  componentList.sort((a, b) => b.weightedScore - a.weightedScore);
  const topDriver = componentList[0];

  // 7. Behavioral Slippage Insight (Stage 12 Refinement)
  let behavioralInsight: BehavioralSlippageInsight | undefined;
  if (checkIns && checkIns.length > 0) {
    const allMissed = checkIns.flatMap((ci) => ci.missedTasks);
    const totalPlanned = checkIns.reduce((sum, ci) => sum + ci.tasksPlanned, 0);
    const totalMissedCount = allMissed.length;
    const totalLostHours = allMissed.reduce((sum, m) => sum + m.estimatedHours, 0);
    
    if (totalPlanned > 0 || allMissed.length > 0) {
      const derailmentRate = totalPlanned > 0 ? totalMissedCount / Math.max(1, totalPlanned) : 0;
      
      // Count top reason
      const reasonMap: Record<string, number> = {};
      for (const m of allMissed) {
        reasonMap[m.reason] = (reasonMap[m.reason] || 0) + 1;
      }
      const sortedReasons = Object.entries(reasonMap).sort((a, b) => b[1] - a[1]);
      const topReasonRaw = sortedReasons[0]?.[0];
      const topReasonLabel = topReasonRaw ? getDerailmentLabel(topReasonRaw as any) : undefined;
      const spanWeeks = Math.max(1, checkIns.length / 7);
      const avgLostPerWeek = totalLostHours / spanWeeks;

      const hasSlippageEvidence = derailmentRate >= 0.25 || allMissed.length >= 2;

      behavioralInsight = {
        hasSlippageEvidence,
        derailmentRate,
        topDerailmentReason: topReasonLabel,
        averageLostHoursPerWeek: Number(avgLostPerWeek.toFixed(1)),
        insightMessage: hasSlippageEvidence
          ? `Recorded check-ins indicate ${(derailmentRate * 100).toFixed(0)}% task slippage. Primary cause: "${topReasonLabel || 'Unknown'}". Lost ~${avgLostPerWeek.toFixed(1)}h/week.`
          : `Consistent execution with low task slippage (${(derailmentRate * 100).toFixed(0)}%). Keep protecting daily slots.`,
      };
    }
  }

  // 8. Actionable Mitigation Advices
  const mitigationAdvices: RiskMitigationAdvice[] = [];

  if (backlogHours > 0) {
    const pointsReduction = Math.min(components.backlog_schedule.weightedScore, backlogRawScore * weights.backlogSchedule);
    mitigationAdvices.push({
      id: 'recover_backlog',
      targetComponent: 'backlog_schedule',
      priority: backlogHours > dailyCapacity ? 'CRITICAL' : 'HIGH',
      action: `Clear ${backlogHours.toFixed(1)}h backlog in high-priority sessions.`,
      expectedRiskReduction: Math.round(pointsReduction * 10) / 10,
    });
  }

  if (revisionBuffer < 60) {
    const targetBuffer = 100;
    const hoursNeeded = Math.max(20, targetBuffer - revisionBuffer);
    mitigationAdvices.push({
      id: 'expand_buffer',
      targetComponent: 'revision_buffer',
      priority: revisionBuffer < 0 ? 'CRITICAL' : 'HIGH',
      action: `Increase daily GATE study by +0.5h to build +${Math.round(hoursNeeded)}h revision buffer.`,
      expectedRiskReduction: Math.round((weights.revisionBuffer * 25) * 10) / 10,
    });
  }

  if (overallPyq < 50) {
    mitigationAdvices.push({
      id: 'solve_pyqs',
      targetComponent: 'pyq_practice',
      priority: overallCoverage > 30 ? 'HIGH' : 'MODERATE',
      action: 'Solve 25+ PYQs for finished topics to reduce practice vulnerability.',
      expectedRiskReduction: Math.round((weights.pyqPractice * 20) * 10) / 10,
    });
  }

  if (overallCoverage < 50) {
    mitigationAdvices.push({
      id: 'cover_syllabus',
      targetComponent: 'syllabus_coverage',
      priority: 'MODERATE',
      action: 'Complete core theoretical foundations for high-weightage subjects.',
      expectedRiskReduction: Math.round((weights.syllabusCoverage * 15) * 10) / 10,
    });
  }

  return {
    overallScore,
    state,
    components,
    weights,
    topDriver,
    mitigationAdvices,
    behavioralInsight,
    calculatedAt: new Date().toISOString(),
    disclaimer: RISK_DISCLAIMER,
  };
}
