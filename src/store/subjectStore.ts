import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Subject, SubjectProgress, TopicProgress } from '../core/types/subjects';
import { GATE2027_SYLLABUS, TOTAL_GATE_HOURS } from '../core/data/gate2027Syllabus';
import { useSettingsStore } from './settingsStore';

export interface SyllabusStats {
  totalHours: number;
  completedHours: number;
  remainingHours: number;
  weightedCoverage: number;   // 0–100 weighted by subject hours
  weightedPYQ: number;        // 0–100 weighted by subject hours
  subjectsCompleted: number;  // subjects with coverage === 100
}

export function calculateSyllabusStats(
  subjects: Subject[],
  progress: Record<string, SubjectProgress>
): SyllabusStats {
  let weightedCoverageSum = 0;
  let weightedPYQSum = 0;
  let completedHours = 0;
  let subjectsCompleted = 0;

  for (const subj of subjects) {
    const p = progress[subj.id];
    if (!p) continue;
    const h = subj.estimatedTotalHours;
    weightedCoverageSum += p.coverage * h;
    weightedPYQSum += p.pyqProgress * h;
    completedHours += (p.coverage / 100) * h;
    if (p.coverage >= 100) subjectsCompleted++;
  }

  const totalHours = TOTAL_GATE_HOURS;
  return {
    totalHours,
    completedHours: Math.round(completedHours),
    remainingHours: Math.round(totalHours - completedHours),
    weightedCoverage: totalHours > 0 ? Math.round(weightedCoverageSum / totalHours) : 0,
    weightedPYQ: totalHours > 0 ? Math.round(weightedPYQSum / totalHours) : 0,
    subjectsCompleted,
  };
}

function syncRemainingHoursToSettings(subjects: Subject[], progress: Record<string, SubjectProgress>) {
  try {
    const settingsState = useSettingsStore.getState();
    if (settingsState?.settings?.useSyllabusSync !== false) {
      const stats = calculateSyllabusStats(subjects, progress);
      settingsState.updateSettings({ totalRemainingGateHours: stats.remainingHours });
    }
  } catch {
    // Ignore during isolated test setups
  }
}

interface SubjectState {
  subjects: Subject[];
  progress: Record<string, SubjectProgress>;

  // Actions
  updateProgress: (subjectId: string, newProgress: Partial<Pick<SubjectProgress, 'coverage' | 'pyqProgress' | 'revisionStatus' | 'useManualOverride'>>) => void;
  toggleTopic: (subjectId: string, topicId: string, field: 'theoryCompleted' | 'pyqCompleted' | 'notesReady') => void;
  resetSubjectProgress: (subjectId: string) => void;

  // Derived
  getOverallStats: () => SyllabusStats;
  getEffectiveCoverage: (subjectId: string) => number;
  getEffectivePYQ: (subjectId: string) => number;
}

// ─── Helper: build initial topic progress for a subject ────────────────────
function buildInitialTopicProgress(subject: Subject): Record<string, TopicProgress> {
  return subject.topics.reduce<Record<string, TopicProgress>>((acc, topic) => {
    acc[topic.id] = {
      topicId: topic.id,
      theoryCompleted: false,
      pyqCompleted: false,
      notesReady: false,
    };
    return acc;
  }, {});
}

// ─── Helper: build initial progress record for all subjects ────────────────
function buildInitialProgress(): Record<string, SubjectProgress> {
  return GATE2027_SYLLABUS.reduce<Record<string, SubjectProgress>>((acc, subject) => {
    acc[subject.id] = {
      subjectId: subject.id,
      coverage: 0,
      pyqProgress: 0,
      revisionStatus: 'NOT_STARTED',
      topicProgress: buildInitialTopicProgress(subject),
      useManualOverride: false,
    };
    return acc;
  }, {});
}

// ─── Helper: derive coverage from topic checklist ─────────────────────────
function deriveCoverageFromTopics(topicProgress: Record<string, TopicProgress>, totalTopics: number): number {
  if (totalTopics === 0) return 0;
  const completed = Object.values(topicProgress).filter((t) => t.theoryCompleted).length;
  return Math.round((completed / totalTopics) * 100);
}

function derivePYQFromTopics(topicProgress: Record<string, TopicProgress>, totalTopics: number): number {
  if (totalTopics === 0) return 0;
  const completed = Object.values(topicProgress).filter((t) => t.pyqCompleted).length;
  return Math.round((completed / totalTopics) * 100);
}

export const useSubjectStore = create<SubjectState>()(
  persist(
    (set, get) => ({
      subjects: GATE2027_SYLLABUS as Subject[],
      progress: buildInitialProgress(),

      // ── updateProgress: manual slider / status override ──────────────────
      updateProgress: (subjectId, newProgress) =>
        set((state) => {
          const current = state.progress[subjectId];
          if (!current) return state;
          const nextProgress = {
            ...state.progress,
            [subjectId]: { ...current, ...newProgress },
          };
          syncRemainingHoursToSettings(state.subjects, nextProgress);
          return { progress: nextProgress };
        }),

      // ── toggleTopic: flip a topic checkbox ────────────────────────────────
      toggleTopic: (subjectId, topicId, field) =>
        set((state) => {
          const current = state.progress[subjectId];
          if (!current) return state;

          const updatedTopicProgress: Record<string, TopicProgress> = {
            ...current.topicProgress,
            [topicId]: {
              ...current.topicProgress[topicId],
              [field]: !current.topicProgress[topicId]?.[field],
            },
          };

          // Auto-derive coverage/pyq when not in manual override mode
          const subject = state.subjects.find((s) => s.id === subjectId);
          const totalTopics = subject?.topics.length ?? 0;
          const derivedCoverage = current.useManualOverride
            ? current.coverage
            : deriveCoverageFromTopics(updatedTopicProgress, totalTopics);
          const derivedPYQ = current.useManualOverride
            ? current.pyqProgress
            : derivePYQFromTopics(updatedTopicProgress, totalTopics);

          const nextProgress = {
            ...state.progress,
            [subjectId]: {
              ...current,
              topicProgress: updatedTopicProgress,
              coverage: derivedCoverage,
              pyqProgress: derivedPYQ,
            },
          };
          syncRemainingHoursToSettings(state.subjects, nextProgress);
          return { progress: nextProgress };
        }),

      // ── resetSubjectProgress ──────────────────────────────────────────────
      resetSubjectProgress: (subjectId) =>
        set((state) => {
          const subject = state.subjects.find((s) => s.id === subjectId);
          if (!subject) return state;
          const nextProgress: Record<string, SubjectProgress> = {
            ...state.progress,
            [subjectId]: {
              subjectId,
              coverage: 0,
              pyqProgress: 0,
              revisionStatus: 'NOT_STARTED' as const,
              topicProgress: buildInitialTopicProgress(subject),
              useManualOverride: false,
            },
          };
          syncRemainingHoursToSettings(state.subjects, nextProgress);
          return { progress: nextProgress };
        }),

      // ── getOverallStats ───────────────────────────────────────────────────
      getOverallStats: () => {
        const { subjects, progress } = get();
        return calculateSyllabusStats(subjects, progress);
      },

      // ── helpers ───────────────────────────────────────────────────────────
      getEffectiveCoverage: (subjectId) => {
        const p = get().progress[subjectId];
        return p?.coverage ?? 0;
      },
      getEffectivePYQ: (subjectId) => {
        const p = get().progress[subjectId];
        return p?.pyqProgress ?? 0;
      },
    }),

    {
      name: 'gate-war-room-subjects',
      // Merge saved progress with any new subjects/topics from syllabus
      merge: (persisted: unknown, current: SubjectState): SubjectState => {
        const saved = persisted as Partial<SubjectState>;
        if (!saved?.progress) return current;

        // Merge: preserve saved progress but ensure new topics are added
        const mergedProgress = { ...current.progress };
        for (const subjectId of Object.keys(mergedProgress)) {
          const savedP = saved.progress[subjectId];
          if (savedP) {
            mergedProgress[subjectId] = {
              ...mergedProgress[subjectId],
              ...savedP,
              // Ensure new topics added to syllabus are included
              topicProgress: {
                ...mergedProgress[subjectId].topicProgress,
                ...savedP.topicProgress,
              },
            };
          }
        }
        return { ...current, progress: mergedProgress };
      },
    },
  ),
);
