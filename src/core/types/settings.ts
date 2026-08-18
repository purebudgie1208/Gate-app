/**
 * User-configurable settings for calculating study capacity and other metrics.
 */
export interface StudyCapacitySettings {
  maxSustainableHours: number;
  collegeHours: number;
  otherFixedCommitments: number;
  totalRemainingGateHours: number;
  minSleepHours: number;
  gymHours: number;
  useSyllabusSync?: boolean;
}

