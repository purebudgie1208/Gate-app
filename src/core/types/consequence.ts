import type { Task, DateYYYYMMDD, TaskCategory } from './data';
import type { StudyCapacitySettings } from './settings';

export interface ConsequenceInput {
  wastedHours: number;
  intendedCategory: TaskCategory;
  tasks: Task[];
  settings: StudyCapacitySettings;
  currentDate: DateYYYYMMDD;
  examDate?: DateYYYYMMDD;
}

export interface ImmediateBacklogImpact {
  initialBacklog: number;
  projectedBacklog: number;
  addedBacklog: number;
}

export interface TomorrowImpact {
  tomorrowCapacity: number;
  tomorrowScheduled: number;
  tomorrowRequired: number;
  overloadHours: number;
  absorptionDeficit: number;
  description: string;
}

export interface SevenDayImpact {
  dailyExtraPaceNeeded: number;
  netDeficitHours: number;
  description: string;
}

export interface ThirtyDayImpact {
  syllabusDaysDelayed: number;
  monthlyLostHours: number;
  description: string;
}

export interface RevisionBufferImpact {
  initialBuffer: number;
  projectedBuffer: number;
  bufferConsumed: number;
  initialStatus: 'HEALTHY' | 'WARNING' | 'INFEASIBLE';
  projectedStatus: 'HEALTHY' | 'WARNING' | 'INFEASIBLE';
  daysBufferLost: number;
  isBufferDepleted: boolean;
}

export interface SyllabusImpact {
  topicsDelayed: number;
  coveragePctDelayed: number;
  delayDays: number;
  description: string;
}

export interface PyqMockImpact {
  pyqsPostponed: number;
  mockTestsDelayed: number;
  description: string;
}

export interface ConsequenceResult {
  wastedHours: number;
  intendedCategory: TaskCategory;
  immediateBacklog: ImmediateBacklogImpact;
  tomorrowImpact: TomorrowImpact;
  sevenDayImpact: SevenDayImpact;
  thirtyDayImpact: ThirtyDayImpact;
  revisionBufferImpact: RevisionBufferImpact;
  syllabusImpact: SyllabusImpact;
  pyqMockImpact: PyqMockImpact;
  summaryStatement: string;
}
