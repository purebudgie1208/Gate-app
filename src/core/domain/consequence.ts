import type { ConsequenceInput, ConsequenceResult } from '../types/consequence';
import { calculateDailyStudyCapacity, calculateRevisionBuffer, calculateTotalAvailableGateHours, getBufferHealthLabel } from './capacity';
import { calculateTotalBacklog } from './backlog';
import { addDays } from './date';

const DEFAULT_EXAM_DATE = '2027-02-06';

/**
 * Calculates the multi-horizon opportunity cost of wasting X study hours today.
 * Pure calculation function with zero side effects or external mutations.
 * As per specification, does NOT predict rank or marks.
 */
export function calculateWastedHoursConsequences(input: ConsequenceInput): ConsequenceResult {
  const {
    wastedHours: rawWastedHours,
    intendedCategory,
    tasks,
    settings,
    currentDate,
    examDate = DEFAULT_EXAM_DATE,
  } = input;

  const wastedHours = Math.max(0, Number(rawWastedHours.toFixed(2)));
  const dailyCapacity = calculateDailyStudyCapacity(settings);
  const initialBacklog = calculateTotalBacklog(tasks, currentDate);
  const initialAvailableGateHours = calculateTotalAvailableGateHours(
    tasks,
    settings,
    currentDate,
    examDate
  );
  const initialBuffer = calculateRevisionBuffer(
    initialAvailableGateHours,
    settings.totalRemainingGateHours
  );
  const initialStatus = getBufferHealthLabel(initialBuffer);

  // 1. Immediate Backlog Impact
  const addedBacklog = wastedHours;
  const projectedBacklog = Number((initialBacklog + addedBacklog).toFixed(1));

  // 2. Tomorrow Impact
  const tomorrowDate = addDays(currentDate, 1);
  const tomorrowTasks = tasks.filter((t) => t.date === tomorrowDate);
  const tomorrowScheduled = Number(
    tomorrowTasks.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)
  );
  const tomorrowCapacity = dailyCapacity;
  const tomorrowRequired = Number((tomorrowScheduled + wastedHours).toFixed(1));
  const overloadHours = Number(Math.max(0, tomorrowRequired - tomorrowCapacity).toFixed(1));
  const availableAbsorption = Math.max(0, tomorrowCapacity - tomorrowScheduled);
  const absorptionDeficit = Number(Math.max(0, wastedHours - availableAbsorption).toFixed(1));

  const tomorrowDescription =
    overloadHours > 0
      ? `Tomorrow's workload rises to ${tomorrowRequired}h, creating a ${overloadHours}h overload beyond your ${tomorrowCapacity.toFixed(1)}h daily sustainable capacity.`
      : `Tomorrow can absorb this ${wastedHours}h debt within your ${tomorrowCapacity.toFixed(1)}h capacity, leaving ${(tomorrowCapacity - tomorrowRequired).toFixed(1)}h margin.`;

  // 3. Seven-Day Impact
  const dailyExtraPaceNeeded = Number((wastedHours / 7).toFixed(2));
  const netDeficitHours = wastedHours;
  const sevenDayDescription =
    wastedHours > 0
      ? `Requires an extra +${dailyExtraPaceNeeded}h/day for the next 7 consecutive days to recover this deficit without sacrificing buffer.`
      : 'No 7-day pace adjustment required.';

  // 4. Thirty-Day Impact
  const effectivePace = Math.max(1, dailyCapacity);
  const syllabusDaysDelayed = Number((wastedHours / effectivePace).toFixed(1));
  const monthlyLostHours = wastedHours;
  const thirtyDayDescription =
    wastedHours > 0
      ? `Compounds into ~${syllabusDaysDelayed} full study days of schedule drift across the next 30 days.`
      : 'On track with zero 30-day schedule drift.';

  // 5. Revision Buffer Impact
  // Direct for GATE; indirect via displacement for UT/Coding/Other
  const bufferConsumed = wastedHours;
  const projectedBuffer = Number((initialBuffer - bufferConsumed).toFixed(1));
  const projectedStatus = getBufferHealthLabel(projectedBuffer);
  const daysBufferLost = Number((wastedHours / effectivePace).toFixed(1));
  const isBufferDepleted = projectedBuffer <= 0;

  // 6. Syllabus Impact (~1.5h per core topic)
  const topicsDelayed = Number((wastedHours / 1.5).toFixed(1));
  const coveragePctDelayed =
    settings.totalRemainingGateHours > 0
      ? Number(((wastedHours / settings.totalRemainingGateHours) * 100).toFixed(2))
      : 0;
  const delayDays = Number((wastedHours / effectivePace).toFixed(1));

  const syllabusDescription =
    intendedCategory === 'GATE'
      ? `Delays ~${topicsDelayed} GATE lecture/theory topics and shifts your syllabus finish date by ~${delayDays} days.`
      : `Unfinished ${intendedCategory} work will inevitably displace ~${topicsDelayed} GATE topics in future recovery sessions.`;

  // 7. PYQ & Mock Impact (~10 PYQs/h; 5h per Mock Test cycle)
  const pyqsPostponed = Math.round(wastedHours * 10);
  const mockTestsDelayed = Number((wastedHours / 5).toFixed(1));

  const pyqMockDescription =
    intendedCategory === 'GATE'
      ? `Postpones solving ~${pyqsPostponed} previous year questions (PYQs) or ${mockTestsDelayed} full-length mock test preparation cycles.`
      : `Compresses the final problem-solving window, delaying practice on ~${pyqsPostponed} GATE PYQs.`;

  // 8. Factual Summary Statement
  const summaryStatement =
    wastedHours > 0
      ? `Wasting ${wastedHours}h of ${intendedCategory} today immediately consumes ${bufferConsumed}h of revision buffer, creates ${overloadHours > 0 ? `${overloadHours}h tomorrow overload` : `a +${dailyExtraPaceNeeded}h/day 7-day deficit`}, and postpones ~${pyqsPostponed} PYQs.`
      : 'Zero hours wasted — study schedule is fully preserved.';

  return {
    wastedHours,
    intendedCategory,
    immediateBacklog: {
      initialBacklog,
      projectedBacklog,
      addedBacklog,
    },
    tomorrowImpact: {
      tomorrowCapacity,
      tomorrowScheduled,
      tomorrowRequired,
      overloadHours,
      absorptionDeficit,
      description: tomorrowDescription,
    },
    sevenDayImpact: {
      dailyExtraPaceNeeded,
      netDeficitHours,
      description: sevenDayDescription,
    },
    thirtyDayImpact: {
      syllabusDaysDelayed,
      monthlyLostHours,
      description: thirtyDayDescription,
    },
    revisionBufferImpact: {
      initialBuffer,
      projectedBuffer,
      bufferConsumed,
      initialStatus,
      projectedStatus,
      daysBufferLost,
      isBufferDepleted,
    },
    syllabusImpact: {
      topicsDelayed,
      coveragePctDelayed,
      delayDays,
      description: syllabusDescription,
    },
    pyqMockImpact: {
      pyqsPostponed,
      mockTestsDelayed,
      description: pyqMockDescription,
    },
    summaryStatement,
  };
}
