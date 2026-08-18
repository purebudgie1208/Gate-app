/** The canonical `YYYY-MM-DD` string format for dates. */
export type DateYYYYMMDD = string;

export type TaskCategory = 'GATE' | 'UT' | 'CODING' | 'OTHER';

export interface Task {
  id: string;
  name: string;
  category: TaskCategory;
  estimatedHours: number;
  date: DateYYYYMMDD;
  deadline?: DateYYYYMMDD;
  priority?: number;
  completed: boolean;
  actualTime?: number;
  notes?: string;
  subjectId?: string; // for GATE tasks: links to a GATE subject
}

/** The root object for the entire application state persisted in LocalStorage. */
export interface AppData {
  schemaVersion: 1;
  tasks: Task[];
}
