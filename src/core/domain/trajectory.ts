import type { DateYYYYMMDD } from '../types/data';
import type { StudyCapacitySettings } from '../types/settings';
import type {
  DailyRecord,
  MovingAverageMetrics,
  TrajectoryAverages,
  TrajectoryScenarioType,
  TrajectoryScenarioResult,
  MilestoneProjection,
  TrajectoryPoint,
  ZeroCrossingInfo,
  CapacityWorkloadMetric,
  WeeklyStudyDistribution,
  TrajectoryTimelineData,
} from '../types/trajectory';
import { addDays, daysBetween, isBefore, parseYYYYMMDD } from './date';
import { calculateDailyStudyCapacity } from './capacity';

export const DEFAULT_EXAM_DATE: DateYYYYMMDD = '2027-02-06';

/**
 * Calculates moving average metrics over the past N days from recorded daily history.
 */
export function calculateMovingAverage(
  records: DailyRecord[],
  windowDays: number,
): MovingAverageMetrics {
  // Sort records descending by date
  const sorted = [...records].sort(
    (a, b) => parseYYYYMMDD(b.date).getTime() - parseYYYYMMDD(a.date).getTime()
  );

  const windowRecords = sorted.slice(0, windowDays);
  const count = windowRecords.length;

  if (count < 3) {
    return {
      daysCount: count,
      hasSufficientData: false,
      plannedHoursPerDay: 0,
      completedHoursPerDay: 0,
      completionRate: 0,
      gateHoursPerDay: 0,
      backlogGeneratedPerDay: 0,
    };
  }

  const totals = windowRecords.reduce(
    (acc, r) => {
      acc.planned += r.plannedHours;
      acc.completed += r.completedHours;
      acc.gate += r.gateHours;
      acc.backlog += r.backlogGenerated;
      return acc;
    },
    { planned: 0, completed: 0, gate: 0, backlog: 0 }
  );

  const plannedPerDay = totals.planned / count;
  const completedPerDay = totals.completed / count;
  const completionRate = totals.planned > 0 ? Math.min(1, totals.completed / totals.planned) : 0;
  const gatePerDay = totals.gate / count;
  const backlogPerDay = totals.backlog / count;

  return {
    daysCount: count,
    hasSufficientData: true,
    plannedHoursPerDay: Number(plannedPerDay.toFixed(2)),
    completedHoursPerDay: Number(completedPerDay.toFixed(2)),
    completionRate: Number(completionRate.toFixed(2)),
    gateHoursPerDay: Number(gatePerDay.toFixed(2)),
    backlogGeneratedPerDay: Number(backlogPerDay.toFixed(2)),
  };
}

/**
 * Computes 7-day, 14-day, and 30-day moving averages.
 */
export function getTrajectoryAverages(records: DailyRecord[]): TrajectoryAverages {
  return {
    sevenDay: calculateMovingAverage(records, 7),
    fourteenDay: calculateMovingAverage(records, 14),
    thirtyDay: calculateMovingAverage(records, 30),
  };
}

interface MilestoneSpec {
  name: string;
  date: DateYYYYMMDD;
}

/**
 * Generates canonical timeline milestones from today up to the exam date.
 */
export function getMilestoneSpecs(
  today: DateYYYYMMDD,
  examDate: DateYYYYMMDD = DEFAULT_EXAM_DATE
): MilestoneSpec[] {
  const candidates: MilestoneSpec[] = [
    { name: 'Today', date: today },
    { name: '+30 Days', date: addDays(today, 30) },
    { name: '+60 Days', date: addDays(today, 60) },
    { name: '+90 Days', date: addDays(today, 90) },
    { name: '+120 Days', date: addDays(today, 120) },
    { name: '30 Days to GATE', date: addDays(examDate, -30) },
    { name: '14 Days to GATE', date: addDays(examDate, -14) },
    { name: '7 Days to GATE', date: addDays(examDate, -7) },
    { name: 'Exam Day', date: examDate },
  ];

  // Filter out dates that are before today or after examDate
  const filtered = candidates.filter((m) => {
    const isPast = isBefore(m.date, today);
    const isAfterExam = isBefore(examDate, m.date);
    return !isPast && !isAfterExam;
  });

  // Remove duplicates and sort by date ascending
  const uniqueMap = new Map<string, MilestoneSpec>();
  for (const m of filtered) {
    if (!uniqueMap.has(m.date)) {
      uniqueMap.set(m.date, m);
    }
  }

  return Array.from(uniqueMap.values()).sort(
    (a, b) => parseYYYYMMDD(a.date).getTime() - parseYYYYMMDD(b.date).getTime()
  );
}

export const SCENARIO_TYPES: TrajectoryScenarioType[] = [
  'TARGET_PACE',
  'CURRENT_PACE',
  'RECOVERING',
  'CONTINUED_PROCRASTINATION',
];

/**
 * Pure calculation function that projects future milestones for a given scenario.
 */
export function calculateTrajectoryScenario(
  scenario: TrajectoryScenarioType,
  records: DailyRecord[],
  settings: StudyCapacitySettings,
  today: DateYYYYMMDD,
  currentBacklog: number,
  examDate: DateYYYYMMDD = DEFAULT_EXAM_DATE
): TrajectoryScenarioResult {
  const targetDailyCapacity = calculateDailyStudyCapacity(settings);
  const avg = calculateMovingAverage(records, 14);

  let assumedDailyGateHours = 0;
  let dailyBacklogRate = 0;
  let label = '';
  let description = '';

  switch (scenario) {
    case 'TARGET_PACE':
      assumedDailyGateHours = targetDailyCapacity;
      dailyBacklogRate = 0;
      label = '🎯 Target Pace';
      description = `Assuming full sustainable capacity of ${targetDailyCapacity.toFixed(1)}h/day without missed work.`;
      break;

    case 'CURRENT_PACE':
      assumedDailyGateHours = avg.hasSufficientData
        ? avg.gateHoursPerDay
        : Math.max(1, targetDailyCapacity * 0.6);
      dailyBacklogRate = avg.hasSufficientData ? avg.backlogGeneratedPerDay : 0.5;
      label = '📊 Current Pace';
      description = avg.hasSufficientData
        ? `Extrapolating your 14-day recorded average of ${avg.gateHoursPerDay}h/day.`
        : `Initial model assuming ~60% target pace (${assumedDailyGateHours.toFixed(1)}h/day) until more data is recorded.`;
      break;

    case 'RECOVERING': {
      const startingPace = avg.hasSufficientData ? avg.gateHoursPerDay : targetDailyCapacity * 0.5;
      assumedDailyGateHours = Number(((startingPace + targetDailyCapacity) / 2).toFixed(2));
      dailyBacklogRate = 0.2;
      label = '📈 Recovering';
      description = `Progressive ramp-up from ${startingPace.toFixed(1)}h/day to ${targetDailyCapacity.toFixed(1)}h/day.`;
      break;
    }

    case 'CONTINUED_PROCRASTINATION':
      assumedDailyGateHours = Math.max(0.5, targetDailyCapacity * 0.4);
      dailyBacklogRate = 1.5;
      label = '⚠ Continued Procrastination';
      description = `Severe procrastination scenario: only ${assumedDailyGateHours.toFixed(1)}h/day completed with compounding backlog.`;
      break;
  }

  const milestoneSpecs = getMilestoneSpecs(today, examDate);
  const totalDaysToExam = Math.max(1, daysBetween(today, examDate));
  const totalRequiredGateHours = settings.totalRemainingGateHours;
  const totalAvailableGateHoursEntirePeriod = assumedDailyGateHours * totalDaysToExam;
  const totalOverallRevisionBuffer = Number(
    (totalAvailableGateHoursEntirePeriod - totalRequiredGateHours).toFixed(1)
  );

  const milestones: MilestoneProjection[] = milestoneSpecs.map((spec) => {
    const daysFromToday = daysBetween(today, spec.date);
    const cumulativeHoursDone = assumedDailyGateHours * daysFromToday;

    const projectedGateHoursCompleted = Math.min(
      totalRequiredGateHours,
      Number(cumulativeHoursDone.toFixed(1))
    );

    const projectedSyllabusCoveragePct = totalRequiredGateHours > 0
      ? Math.min(100, Number(((cumulativeHoursDone / totalRequiredGateHours) * 100).toFixed(1)))
      : 100;

    const projectedBacklogHours = Math.max(
      0,
      Number((currentBacklog + dailyBacklogRate * daysFromToday).toFixed(1))
    );

    const projectedRevisionBufferHours = totalOverallRevisionBuffer;
    const isRevisionWindowLost = projectedRevisionBufferHours <= 0;

    return {
      milestoneName: spec.name,
      targetDate: spec.date,
      daysFromToday,
      projectedGateHoursCompleted,
      projectedSyllabusCoveragePct,
      projectedBacklogHours,
      projectedRevisionBufferHours,
      isRevisionWindowLost,
    };
  });

  const finalExamProjection = milestones[milestones.length - 1] || {
    milestoneName: 'Exam Day',
    targetDate: examDate,
    daysFromToday: totalDaysToExam,
    projectedGateHoursCompleted: Math.min(totalRequiredGateHours, assumedDailyGateHours * totalDaysToExam),
    projectedSyllabusCoveragePct: Math.min(100, ((assumedDailyGateHours * totalDaysToExam) / totalRequiredGateHours) * 100),
    projectedBacklogHours: 0,
    projectedRevisionBufferHours: totalOverallRevisionBuffer,
    isRevisionWindowLost: totalOverallRevisionBuffer <= 0,
  };

  return {
    scenario,
    label,
    description,
    assumedDailyGateHours,
    milestones,
    finalExamProjection,
  };
}


/**
 * Calculates all 4 trajectory scenarios simultaneously.
 */
export function calculateAllTrajectoryScenarios(
  records: DailyRecord[],
  settings: StudyCapacitySettings,
  today: DateYYYYMMDD,
  currentBacklog: number,
  examDate: DateYYYYMMDD = DEFAULT_EXAM_DATE
): Record<TrajectoryScenarioType, TrajectoryScenarioResult> {
  const result: Partial<Record<TrajectoryScenarioType, TrajectoryScenarioResult>> = {};
  for (const s of SCENARIO_TYPES) {
    result[s] = calculateTrajectoryScenario(s, records, settings, today, currentBacklog, examDate);
  }
  return result as Record<TrajectoryScenarioType, TrajectoryScenarioResult>;
}

/**
 * Computes the weekly time breakdown in hours.
 */
export function calculateWeeklyDistribution(settings: StudyCapacitySettings): WeeklyStudyDistribution {
  const sleepHours = settings.minSleepHours * 7;
  const otherFixedHours = (settings.collegeHours + settings.gymHours + settings.otherFixedCommitments) * 7;
  const sustainableStudyCap = settings.maxSustainableHours * 7;
  const gateHours = sustainableStudyCap;
  const utHours = Number((settings.collegeHours * 2).toFixed(1));
  const codingHours = Number((settings.otherFixedCommitments * 2).toFixed(1));
  const usedHours = sleepHours + otherFixedHours + sustainableStudyCap;
  const freeMarginHours = Math.max(0, Number((168 - usedHours).toFixed(1)));

  return {
    gateHours,
    utHours,
    codingHours,
    otherFixedHours,
    sleepHours,
    sustainableStudyCap,
    freeMarginHours,
  };
}

/**
 * Evaluates effective daily study pace at day offset `t` for a given scenario.
 */
export function getDailyPaceAtDay(
  scenario: TrajectoryScenarioType,
  t: number,
  targetCapacity: number,
  avgGateHours: number
): number {
  switch (scenario) {
    case 'TARGET_PACE':
      return targetCapacity;
    case 'CURRENT_PACE':
      return avgGateHours;
    case 'RECOVERING': {
      const startPace = Math.min(targetCapacity, Math.max(1, avgGateHours * 0.8));
      const progress = Math.min(1, t / 45); // ramp up over 45 days
      return Number((startPace + (targetCapacity - startPace) * progress).toFixed(2));
    }
    case 'CONTINUED_PROCRASTINATION':
      return Number(Math.max(0.5, targetCapacity * 0.35).toFixed(2));
  }
}

/**
 * Evaluates cumulative study hours completed from day 0 to day `t`.
 */
function getCumulativeHoursDone(
  scenario: TrajectoryScenarioType,
  t: number,
  targetCapacity: number,
  avgGateHours: number
): number {
  switch (scenario) {
    case 'TARGET_PACE':
      return targetCapacity * t;
    case 'CURRENT_PACE':
      return avgGateHours * t;
    case 'RECOVERING': {
      const startPace = Math.min(targetCapacity, Math.max(1, avgGateHours * 0.8));
      if (t <= 45) {
        // Average pace during ramp-up
        const currentPace = startPace + (targetCapacity - startPace) * (t / 45);
        return ((startPace + currentPace) / 2) * t;
      }
      const initialPart = ((startPace + targetCapacity) / 2) * 45;
      return initialPart + targetCapacity * (t - 45);
    }
    case 'CONTINUED_PROCRASTINATION':
      return Math.max(0.5, targetCapacity * 0.35) * t;
  }
}

/**
 * Generates the complete timeline dataset with sampling and zero crossing detection for Stage 8.
 */
export function generateTimelineTrajectoryData(
  records: DailyRecord[],
  settings: StudyCapacitySettings,
  today: DateYYYYMMDD,
  currentBacklog: number,
  examDate: DateYYYYMMDD = DEFAULT_EXAM_DATE
): TrajectoryTimelineData {
  const targetDailyCapacity = calculateDailyStudyCapacity(settings);
  const avg = calculateMovingAverage(records, 14);
  const currentAvgGateHours = avg.hasSufficientData
    ? avg.gateHoursPerDay
    : Math.max(1, targetDailyCapacity * 0.6);

  const totalDays = Math.max(1, daysBetween(today, examDate));
  const totalRequiredGateHours = settings.totalRemainingGateHours;
  const milestoneSpecs = getMilestoneSpecs(today, examDate);
  const milestoneDaysSet = new Set(milestoneSpecs.map((m) => daysBetween(today, m.date)));

  // Generate sample day offsets: every 7 days + exact milestone days
  const sampleDayOffsets: number[] = [];
  const step = totalDays > 120 ? 10 : totalDays > 60 ? 7 : 4;

  for (let d = 0; d <= totalDays; d += step) {
    sampleDayOffsets.push(d);
  }
  for (const mDay of milestoneDaysSet) {
    if (!sampleDayOffsets.includes(mDay)) {
      sampleDayOffsets.push(mDay);
    }
  }
  sampleDayOffsets.sort((a, b) => a - b);

  const points: TrajectoryPoint[] = sampleDayOffsets.map((t) => {
    const date = addDays(today, t);
    const dRem = Math.max(0, totalDays - t);
    const isMilestone = milestoneDaysSet.has(t);
    const milestoneMatch = milestoneSpecs.find((m) => daysBetween(today, m.date) === t);
    const label = milestoneMatch ? milestoneMatch.name : `Day ${t}`;

    const bufferByScenario: Record<TrajectoryScenarioType, number> = {
      TARGET_PACE: 0,
      CURRENT_PACE: 0,
      RECOVERING: 0,
      CONTINUED_PROCRASTINATION: 0,
    };
    const syllabusCoverageByScenario: Record<TrajectoryScenarioType, number> = {
      TARGET_PACE: 0,
      CURRENT_PACE: 0,
      RECOVERING: 0,
      CONTINUED_PROCRASTINATION: 0,
    };
    const backlogByScenario: Record<TrajectoryScenarioType, number> = {
      TARGET_PACE: 0,
      CURRENT_PACE: 0,
      RECOVERING: 0,
      CONTINUED_PROCRASTINATION: 0,
    };
    const requiredDailyPaceByScenario: Record<TrajectoryScenarioType, number> = {
      TARGET_PACE: 0,
      CURRENT_PACE: 0,
      RECOVERING: 0,
      CONTINUED_PROCRASTINATION: 0,
    };

    for (const scenario of SCENARIO_TYPES) {
      const cumDone = getCumulativeHoursDone(scenario, t, targetDailyCapacity, currentAvgGateHours);
      const totalDoneAtExam = getCumulativeHoursDone(scenario, totalDays, targetDailyCapacity, currentAvgGateHours);
      const totalRemainingWorkAtT = Math.max(0, totalRequiredGateHours - cumDone);
      const remainingCapacityFromT = totalDoneAtExam - cumDone;

      // Backlog projection
      let bl = 0;
      if (scenario === 'TARGET_PACE') {
        bl = Math.max(0, Number((currentBacklog - t * 0.2).toFixed(1)));
      } else if (scenario === 'CURRENT_PACE') {
        const blRate = avg.hasSufficientData ? avg.backlogGeneratedPerDay : 0.5;
        bl = Number((currentBacklog + blRate * t).toFixed(1));
      } else if (scenario === 'RECOVERING') {
        bl = Math.max(0, Number((currentBacklog + Math.sin(t / 10) * 2).toFixed(1)));
      } else {
        bl = Number((currentBacklog + 1.5 * t).toFixed(1));
      }
      backlogByScenario[scenario] = bl;

      // Revision buffer at milestone T
      const buffer = Number((remainingCapacityFromT - totalRemainingWorkAtT - bl).toFixed(1));
      bufferByScenario[scenario] = buffer;

      // Syllabus Coverage
      const cov = totalRequiredGateHours > 0
        ? Math.min(100, Number(((cumDone / totalRequiredGateHours) * 100).toFixed(1)))
        : 100;
      syllabusCoverageByScenario[scenario] = cov;

      // Required Daily Pace to finish remaining work
      const reqPace = dRem > 0 ? Number((totalRemainingWorkAtT / dRem).toFixed(2)) : 0;
      requiredDailyPaceByScenario[scenario] = reqPace;
    }

    return {
      date,
      daysFromToday: t,
      label,
      isMilestone,
      bufferByScenario,
      syllabusCoverageByScenario,
      backlogByScenario,
      requiredDailyPaceByScenario,
    };
  });

  // Zero Crossing Detection
  const zeroCrossings: Record<TrajectoryScenarioType, ZeroCrossingInfo> = {
    TARGET_PACE: {
      scenario: 'TARGET_PACE',
      label: '🎯 Target Pace',
      crossesZero: false,
      initialBuffer: points[0]?.bufferByScenario.TARGET_PACE ?? 0,
      finalBuffer: points[points.length - 1]?.bufferByScenario.TARGET_PACE ?? 0,
    },
    CURRENT_PACE: {
      scenario: 'CURRENT_PACE',
      label: '📊 Current Pace',
      crossesZero: false,
      initialBuffer: points[0]?.bufferByScenario.CURRENT_PACE ?? 0,
      finalBuffer: points[points.length - 1]?.bufferByScenario.CURRENT_PACE ?? 0,
    },
    RECOVERING: {
      scenario: 'RECOVERING',
      label: '📈 Recovering',
      crossesZero: false,
      initialBuffer: points[0]?.bufferByScenario.RECOVERING ?? 0,
      finalBuffer: points[points.length - 1]?.bufferByScenario.RECOVERING ?? 0,
    },
    CONTINUED_PROCRASTINATION: {
      scenario: 'CONTINUED_PROCRASTINATION',
      label: '⚠ Procrastination',
      crossesZero: false,
      initialBuffer: points[0]?.bufferByScenario.CONTINUED_PROCRASTINATION ?? 0,
      finalBuffer: points[points.length - 1]?.bufferByScenario.CONTINUED_PROCRASTINATION ?? 0,
    },
  };

  for (const s of SCENARIO_TYPES) {
    const initialBuf = points[0]?.bufferByScenario[s] ?? 0;
    const finalBuf = points[points.length - 1]?.bufferByScenario[s] ?? 0;

    let crossedPoint: TrajectoryPoint | undefined = undefined;
    for (const pt of points) {
      if (pt.bufferByScenario[s] <= 0) {
        crossedPoint = pt;
        break;
      }
    }

    const crosses = crossedPoint !== undefined || finalBuf <= 0;
    zeroCrossings[s] = {
      scenario: s,
      label: zeroCrossings[s].label,
      crossesZero: crosses,
      crossingDate: crossedPoint?.date,
      daysUntilLost: crossedPoint ? crossedPoint.daysFromToday : 0,
      initialBuffer: initialBuf,
      finalBuffer: finalBuf,
    };
  }

  // Capacity vs Workload Metrics
  const capacityWorkload: CapacityWorkloadMetric[] = points.map((p) => ({
    date: p.date,
    daysFromToday: p.daysFromToday,
    availableDailyCapacity: targetDailyCapacity,
    requiredDailyRateTarget: p.requiredDailyPaceByScenario.TARGET_PACE,
    requiredDailyRateCurrent: p.requiredDailyPaceByScenario.CURRENT_PACE,
    requiredDailyRateProcrastination: p.requiredDailyPaceByScenario.CONTINUED_PROCRASTINATION,
  }));

  const scenarios = calculateAllTrajectoryScenarios(
    records,
    settings,
    today,
    currentBacklog,
    examDate
  );

  const weeklyDistribution = calculateWeeklyDistribution(settings);

  return {
    points,
    zeroCrossings,
    capacityWorkload,
    weeklyDistribution,
    scenarios,
  };
}

