import type { TaskCategory } from '../types/data';
import type {
  DailyCheckIn,
  DerailmentReason,
  DerailmentBreakdownEntry,
  ProcrastinationAnalytics,
} from '../types/checkIn';

const MIN_CHECKINS_FOR_ANALYTICS = 7;

// ─── Human-readable labels for derailment reasons ──────────────────────────────
const DERAILMENT_LABELS: Record<DerailmentReason, string> = {
  YOUTUBE_TV: 'YouTube / TV',
  PHONE_SOCIAL_MEDIA: 'Phone / Social Media',
  COLLEGE: 'College',
  GYM: 'Gym',
  FATIGUE: 'Fatigue',
  UNDERESTIMATED_TASK: 'Underestimated Task',
  UNEXPECTED_EVENT: 'Unexpected Event',
  OTHER: 'Other',
};

export function getDerailmentLabel(reason: DerailmentReason): string {
  return DERAILMENT_LABELS[reason] ?? reason;
}

// ─── Category labels ───────────────────────────────────────────────────────────
const CATEGORY_LABELS: Record<TaskCategory, string> = {
  GATE: 'GATE',
  UT: 'UT',
  CODING: 'Coding',
  OTHER: 'Other',
};

function getCategoryLabel(cat: TaskCategory): string {
  return CATEGORY_LABELS[cat] ?? cat;
}

// ─── Core analytics function ───────────────────────────────────────────────────

/**
 * Analyzes procrastination patterns from daily check-in records.
 * Returns hasSufficientData: false when fewer than 7 check-ins exist.
 * Per spec: "Do not infer patterns from insufficient data."
 */
export function analyzeProcrastination(checkIns: DailyCheckIn[]): ProcrastinationAnalytics {
  const totalCheckIns = checkIns.length;

  const emptyResult: ProcrastinationAnalytics = {
    hasSufficientData: false,
    totalCheckIns,
    mostCommonDerailment: null,
    averageLostHoursPerWeek: 0,
    mostDangerousTransition: null,
    mostPostponedCategory: null,
    averageBacklogPerWeek: 0,
    derailmentBreakdown: [],
  };

  if (totalCheckIns < MIN_CHECKINS_FOR_ANALYTICS) {
    return emptyResult;
  }

  // Collect all missed task records across all check-ins
  const allMissed = checkIns.flatMap((ci) => ci.missedTasks);

  if (allMissed.length === 0) {
    return {
      ...emptyResult,
      hasSufficientData: true,
      totalCheckIns,
    };
  }

  // ── Derailment breakdown ──────────────────────────────────────────────────
  const reasonCounts: Record<string, { count: number; totalHours: number }> = {};
  for (const m of allMissed) {
    if (!reasonCounts[m.reason]) {
      reasonCounts[m.reason] = { count: 0, totalHours: 0 };
    }
    reasonCounts[m.reason].count += 1;
    reasonCounts[m.reason].totalHours += m.estimatedHours;
  }

  const derailmentBreakdown: DerailmentBreakdownEntry[] = Object.entries(reasonCounts)
    .map(([reason, data]) => ({
      reason: reason as DerailmentReason,
      label: getDerailmentLabel(reason as DerailmentReason),
      count: data.count,
      totalLostHours: Number(data.totalHours.toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  // ── Most common derailment ────────────────────────────────────────────────
  const topDerailment = derailmentBreakdown[0] ?? null;
  const mostCommonDerailment = topDerailment
    ? {
        reason: topDerailment.reason,
        count: topDerailment.count,
        pct: Number(((topDerailment.count / allMissed.length) * 100).toFixed(1)),
      }
    : null;

  // ── Average lost hours per week ───────────────────────────────────────────
  const totalLostHours = allMissed.reduce((sum, m) => sum + m.estimatedHours, 0);
  const spanWeeks = Math.max(1, totalCheckIns / 7);
  const averageLostHoursPerWeek = Number((totalLostHours / spanWeeks).toFixed(1));

  // ── Most frequently postponed category ────────────────────────────────────
  const categoryCounts: Partial<Record<TaskCategory, number>> = {};
  for (const m of allMissed) {
    categoryCounts[m.category] = (categoryCounts[m.category] ?? 0) + 1;
  }
  const sortedCategories = Object.entries(categoryCounts).sort(
    ([, a], [, b]) => (b as number) - (a as number)
  );
  const mostPostponedCategory = sortedCategories.length > 0
    ? { category: sortedCategories[0][0] as TaskCategory, count: sortedCategories[0][1] as number }
    : null;

  // ── Most dangerous transition ─────────────────────────────────────────────
  // Approximation: the most common (category, reason) pair
  // Represented as "GATE → YouTube/TV"
  const transitionCounts: Record<string, { cat: TaskCategory; reason: DerailmentReason; count: number }> = {};
  for (const m of allMissed) {
    const key = `${m.category}::${m.reason}`;
    if (!transitionCounts[key]) {
      transitionCounts[key] = { cat: m.category, reason: m.reason, count: 0 };
    }
    transitionCounts[key].count += 1;
  }
  const sortedTransitions = Object.values(transitionCounts).sort((a, b) => b.count - a.count);
  const topTransition = sortedTransitions[0] ?? null;
  const mostDangerousTransition = topTransition
    ? `${getCategoryLabel(topTransition.cat)} → ${getDerailmentLabel(topTransition.reason)}`
    : null;

  // ── Average backlog per week ──────────────────────────────────────────────
  // Backlog = total missed task hours across all check-ins, averaged per week
  const totalBacklogHours = allMissed.reduce((sum, m) => sum + m.estimatedHours, 0);
  const averageBacklogPerWeek = Number((totalBacklogHours / spanWeeks).toFixed(1));

  return {
    hasSufficientData: true,
    totalCheckIns,
    mostCommonDerailment,
    averageLostHoursPerWeek,
    mostDangerousTransition,
    mostPostponedCategory,
    averageBacklogPerWeek,
    derailmentBreakdown,
  };
}
