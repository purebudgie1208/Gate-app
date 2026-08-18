import type { Task, DateYYYYMMDD } from './data';
import type { StudyCapacitySettings } from './settings';

export type SimulationScenario =
  | 'SKIP_1_DAY'
  | 'SKIP_3_DAYS'
  | 'SKIP_7_DAYS'
  | 'SKIP_14_DAYS'
  | 'PROTECT_TODAY';

export interface AppStateSnapshot {
  tasks: Task[];
  settings: StudyCapacitySettings;
  currentDate: DateYYYYMMDD;
}

export interface SimulationResult {
  scenario: SimulationScenario;
  description: string;
  initialBacklog: number;
  projectedBacklog: number;
  backlogChange: number;
  initialRevisionBuffer: number;
  projectedRevisionBuffer: number;
  revisionBufferChange: number;
}
