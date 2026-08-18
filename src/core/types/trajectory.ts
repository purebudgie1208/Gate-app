import type { DateYYYYMMDD } from './data';

export interface DailyRecord {
  date: DateYYYYMMDD;
  plannedHours: number;
  completedHours: number;
  gateHours: number;
  utHours: number;
  codingHours: number;
  otherHours: number;
  backlogGenerated: number;
  tasksPlannedCount: number;
  tasksCompletedCount: number;
}

export interface MovingAverageMetrics {
  daysCount: number;
  hasSufficientData: boolean; // requires at least 3 days of records
  plannedHoursPerDay: number;
  completedHoursPerDay: number;
  completionRate: number; // 0 to 1
  gateHoursPerDay: number;
  backlogGeneratedPerDay: number;
}

export interface TrajectoryAverages {
  sevenDay: MovingAverageMetrics;
  fourteenDay: MovingAverageMetrics;
  thirtyDay: MovingAverageMetrics;
}

export type TrajectoryScenarioType =
  | 'CURRENT_PACE'
  | 'TARGET_PACE'
  | 'RECOVERING'
  | 'CONTINUED_PROCRASTINATION';

export interface MilestoneProjection {
  milestoneName: string;
  targetDate: DateYYYYMMDD;
  daysFromToday: number;
  projectedGateHoursCompleted: number;
  projectedSyllabusCoveragePct: number; // 0 to 100
  projectedBacklogHours: number;
  projectedRevisionBufferHours: number;
  isRevisionWindowLost: boolean;
}

export interface TrajectoryScenarioResult {
  scenario: TrajectoryScenarioType;
  label: string;
  description: string;
  assumedDailyGateHours: number;
  milestones: MilestoneProjection[];
  finalExamProjection: MilestoneProjection;
}

export interface TrajectoryPoint {
  date: DateYYYYMMDD;
  daysFromToday: number;
  label: string;
  isMilestone: boolean;
  // Metric values per scenario
  bufferByScenario: Record<TrajectoryScenarioType, number>;
  syllabusCoverageByScenario: Record<TrajectoryScenarioType, number>;
  backlogByScenario: Record<TrajectoryScenarioType, number>;
  requiredDailyPaceByScenario: Record<TrajectoryScenarioType, number>;
}

export interface ZeroCrossingInfo {
  scenario: TrajectoryScenarioType;
  label: string;
  crossesZero: boolean;
  crossingDate?: DateYYYYMMDD;
  daysUntilLost?: number;
  initialBuffer: number;
  finalBuffer: number;
}

export interface CapacityWorkloadMetric {
  date: DateYYYYMMDD;
  daysFromToday: number;
  availableDailyCapacity: number;
  requiredDailyRateTarget: number;
  requiredDailyRateCurrent: number;
  requiredDailyRateProcrastination: number;
}

export interface WeeklyStudyDistribution {
  gateHours: number;
  utHours: number;
  codingHours: number;
  otherFixedHours: number;
  sleepHours: number;
  sustainableStudyCap: number;
  freeMarginHours: number;
}

export interface TrajectoryTimelineData {
  points: TrajectoryPoint[];
  zeroCrossings: Record<TrajectoryScenarioType, ZeroCrossingInfo>;
  capacityWorkload: CapacityWorkloadMetric[];
  weeklyDistribution: WeeklyStudyDistribution;
  scenarios: Record<TrajectoryScenarioType, TrajectoryScenarioResult>;
}

