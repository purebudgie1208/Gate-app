import type { Task, DateYYYYMMDD } from '../types/data';
import type { StudyCapacitySettings } from '../types/settings';
import type { AppStateSnapshot, SimulationResult, SimulationScenario } from '../types/simulation';
import { calculateTotalBacklog } from './backlog';
import { calculateTotalAvailableGateHours, calculateRevisionBuffer } from './capacity';
import { parseYYYYMMDD, formatDateYYYYMMDD } from './date';

const GATE_EXAM_DATE_STR: DateYYYYMMDD = '2027-02-06';

/** Deep-clones the task array so simulations cannot mutate live state. */
function cloneTasks(tasks: Task[]): Task[] {
  return tasks.map((task) => ({ ...task }));
}

/**
 * Simulates the consequences of a given scenario on the application state.
 * NEVER mutates the original snapshot — always operates on a deep-cloned copy.
 */
export function simulateConsequences(
  snapshot: AppStateSnapshot,
  scenario: SimulationScenario,
): SimulationResult {
  const { tasks: initialTasks, settings, currentDate } = snapshot;

  const initialBacklog = calculateTotalBacklog(initialTasks, currentDate);
  const initialAvailableGateHours = calculateTotalAvailableGateHours(
    initialTasks,
    settings,
    currentDate,
    GATE_EXAM_DATE_STR,
  );
  const initialRevisionBuffer = calculateRevisionBuffer(
    initialAvailableGateHours,
    settings.totalRemainingGateHours,
  );

  let projectedTasks: Task[] = cloneTasks(initialTasks);
  let projectedCurrentDate: DateYYYYMMDD = currentDate;
  let description = '';

  switch (scenario) {
    case 'PROTECT_TODAY': {
      description = 'If you complete all tasks today:';
      projectedTasks = projectedTasks.map((task) =>
        task.date === currentDate && !task.completed ? { ...task, completed: true } : task,
      );
      break;
    }
    case 'SKIP_1_DAY': {
      description = 'If you skip 1 day of study:';
      const next = new Date(parseYYYYMMDD(currentDate));
      next.setDate(next.getDate() + 1);
      projectedCurrentDate = formatDateYYYYMMDD(next);
      break;
    }
    case 'SKIP_3_DAYS':
    case 'SKIP_7_DAYS':
    case 'SKIP_14_DAYS': {
      const daysToSkip = parseInt(scenario.split('_')[1]);
      description = `If you skip ${daysToSkip} days of study:`;
      const skipEnd = new Date(parseYYYYMMDD(currentDate));
      skipEnd.setDate(skipEnd.getDate() + daysToSkip - 1);
      const skipEndStr = formatDateYYYYMMDD(skipEnd);
      projectedTasks = projectedTasks.map((task) =>
        !task.completed && parseYYYYMMDD(task.date) <= parseYYYYMMDD(skipEndStr)
          ? { ...task }
          : task,
      );
      const newCurrent = new Date(parseYYYYMMDD(currentDate));
      newCurrent.setDate(newCurrent.getDate() + daysToSkip);
      projectedCurrentDate = formatDateYYYYMMDD(newCurrent);
      break;
    }
    default: {
      description = 'Unknown scenario';
    }
  }

  const projectedBacklog = calculateTotalBacklog(projectedTasks, projectedCurrentDate);
  const projectedAvailableGateHours = calculateTotalAvailableGateHours(
    projectedTasks,
    settings,
    projectedCurrentDate,
    GATE_EXAM_DATE_STR,
  );
  const projectedRevisionBuffer = calculateRevisionBuffer(
    projectedAvailableGateHours,
    settings.totalRemainingGateHours,
  );

  return {
    scenario,
    description,
    initialBacklog,
    projectedBacklog,
    backlogChange: projectedBacklog - initialBacklog,
    initialRevisionBuffer,
    projectedRevisionBuffer,
    revisionBufferChange: projectedRevisionBuffer - initialRevisionBuffer,
  };
}

/** Returns a human-readable label for a simulation scenario. */
export function getScenarioLabel(scenario: SimulationScenario): string {
  const labels: Record<SimulationScenario, string> = {
    PROTECT_TODAY: '✅ Protect Today',
    SKIP_1_DAY: 'Skip 1 Day',
    SKIP_3_DAYS: 'Skip 3 Days',
    SKIP_7_DAYS: 'Skip 7 Days',
    SKIP_14_DAYS: 'Skip 14 Days',
  };
  return labels[scenario];
}

// Re-export for convenience
export type { AppStateSnapshot, SimulationResult, SimulationScenario, StudyCapacitySettings };
