import type { DateYYYYMMDD, TaskCategory } from './data';

// ─── Derailment Reasons (spec-defined) ─────────────────────────────────────────
export type DerailmentReason =
  | 'YOUTUBE_TV'
  | 'PHONE_SOCIAL_MEDIA'
  | 'COLLEGE'
  | 'GYM'
  | 'FATIGUE'
  | 'UNDERESTIMATED_TASK'
  | 'UNEXPECTED_EVENT'
  | 'OTHER';

export const ALL_DERAILMENT_REASONS: DerailmentReason[] = [
  'YOUTUBE_TV',
  'PHONE_SOCIAL_MEDIA',
  'COLLEGE',
  'GYM',
  'FATIGUE',
  'UNDERESTIMATED_TASK',
  'UNEXPECTED_EVENT',
  'OTHER',
];

// ─── Missed Task Record ────────────────────────────────────────────────────────
export interface MissedTaskRecord {
  taskId: string;
  taskName: string;
  category: TaskCategory;
  estimatedHours: number;
  reason: DerailmentReason;
  notes?: string;
}

// ─── Daily Check-In ────────────────────────────────────────────────────────────
export interface DailyCheckIn {
  date: DateYYYYMMDD;
  gateHours: number;
  utHours: number;
  codingHours: number;
  otherHours: number;
  tasksPlanned: number;
  tasksCompleted: number;
  missedTasks: MissedTaskRecord[];
  submittedAt: string; // ISO timestamp
}

// ─── Analytics Result Types ────────────────────────────────────────────────────
export interface DerailmentBreakdownEntry {
  reason: DerailmentReason;
  label: string;
  count: number;
  totalLostHours: number;
}

export interface ProcrastinationAnalytics {
  hasSufficientData: boolean;       // need ≥7 check-ins
  totalCheckIns: number;
  mostCommonDerailment: { reason: DerailmentReason; count: number; pct: number } | null;
  averageLostHoursPerWeek: number;
  mostDangerousTransition: string | null; // e.g. "GATE → YouTube/TV"
  mostPostponedCategory: { category: TaskCategory; count: number } | null;
  averageBacklogPerWeek: number;
  derailmentBreakdown: DerailmentBreakdownEntry[];
}
