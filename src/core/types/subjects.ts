export interface SyllabusTopic {
  id: string;
  name: string;
  subCategory?: string;
}

export interface TopicProgress {
  topicId: string;
  theoryCompleted: boolean;
  pyqCompleted: boolean;
  notesReady: boolean;
}

export interface Subject {
  id: string;
  sectionNumber: string;
  name: string;
  shortCode: string;
  estimatedTotalHours: number;
  topics: SyllabusTopic[];
}

export interface SubjectProgress {
  subjectId: string;
  coverage: number;      // 0–100 percentage (manual override or auto-derived)
  pyqProgress: number;   // 0–100 percentage (manual override or auto-derived)
  revisionStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'REVISED_ONCE' | 'REVISED_TWICE';
  topicProgress: Record<string, TopicProgress>; // keyed by topicId
  useManualOverride: boolean; // if true, coverage/pyq are manually set; if false, derived from topic checklist
}
