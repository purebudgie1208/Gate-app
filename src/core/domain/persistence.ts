import type { Task } from '../types/data';
import type { StudyCapacitySettings } from '../types/settings';
import type { SubjectProgress } from '../types/subjects';
import type { DailyRecord } from '../types/trajectory';
import type { DailyCheckIn } from '../types/checkIn';

export const CURRENT_SCHEMA_VERSION = 2;
export const APP_VERSION = '1.0.0';
export const SAFETY_SNAPSHOT_KEY = 'gate-war-room-safety-snapshot';

export interface BackupMetadata {
  taskCount: number;
  completedTaskCount: number;
  checkInCount: number;
  dailyRecordCount: number;
  subjectCoveragePercent: number;
  totalBacklogHours: number;
  checksum: string;
}

export interface FullBackupPayload {
  schemaVersion: number;
  appVersion: string;
  exportedAt: string;
  metadata: BackupMetadata;
  tasks: Task[];
  settings: StudyCapacitySettings;
  subjectProgress: Record<string, SubjectProgress>;
  dailyRecords: DailyRecord[];
  checkIns: DailyCheckIn[];
}

export interface ValidationReport {
  success: boolean;
  message: string;
  warnings: string[];
  restoredStats?: {
    tasksCount: number;
    checkInsCount: number;
    subjectsCount: number;
    dailyRecordsCount: number;
  };
}

/**
 * Generates a simple, deterministic numeric checksum from a string.
 */
export function computeDataChecksum(content: string): string {
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

function safeJsonParse(raw: string | null, fallback: any): any {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Collects all current application state across all 5 LocalStorage stores.
 */
export function exportAllData(): string {
  const tasksState = safeJsonParse(localStorage.getItem('gate-war-room-tasks'), { state: { tasks: [] } });
  const settingsState = safeJsonParse(localStorage.getItem('gate-war-room-settings'), { state: { settings: {} } });
  const subjectsState = safeJsonParse(localStorage.getItem('gate-war-room-subjects'), { state: { progress: {} } });
  const recordsState = safeJsonParse(localStorage.getItem('gate-war-room-daily-records'), { state: { records: [] } });
  const checkInsState = safeJsonParse(localStorage.getItem('gate-war-room-checkins'), { state: { checkIns: [] } });

  const tasks: Task[] = tasksState.state?.tasks || [];
  const settings: StudyCapacitySettings = settingsState.state?.settings || {};
  const subjectProgress: Record<string, SubjectProgress> = subjectsState.state?.progress || {};
  const dailyRecords: DailyRecord[] = recordsState.state?.records || [];
  const checkIns: DailyCheckIn[] = checkInsState.state?.checkIns || [];

  // Compute summary metadata
  const completedTaskCount = tasks.filter((t) => t.completed).length;
  const progressEntries = Object.values(subjectProgress);
  const avgCoverage =
    progressEntries.length > 0
      ? progressEntries.reduce((sum, sp) => sum + (sp.coverage || 0), 0) / progressEntries.length
      : 0;

  const coreDataString = JSON.stringify({ tasks, settings, subjectProgress, dailyRecords, checkIns });
  const checksum = computeDataChecksum(coreDataString);

  const backup: FullBackupPayload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    metadata: {
      taskCount: tasks.length,
      completedTaskCount,
      checkInCount: checkIns.length,
      dailyRecordCount: dailyRecords.length,
      subjectCoveragePercent: Number(avgCoverage.toFixed(1)),
      totalBacklogHours: 0,
      checksum,
    },
    tasks,
    settings,
    subjectProgress,
    dailyRecords,
    checkIns,
  };

  return JSON.stringify(backup, null, 2);
}

/**
 * Creates an emergency local safety snapshot prior to destructive operations (reset or import).
 */
export function createSafetySnapshot(): void {
  try {
    const currentData = exportAllData();
    localStorage.setItem(SAFETY_SNAPSHOT_KEY, currentData);
  } catch {
    // Fail-safe if localStorage is unavailable
  }
}

/**
 * Checks if a valid safety snapshot exists in LocalStorage.
 */
export function hasSafetySnapshot(): boolean {
  try {
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    return Boolean(raw && raw.length > 20);
  } catch {
    return false;
  }
}

/**
 * Retrieves metadata about the safety snapshot if available.
 */
export function getSafetySnapshotMetadata(): { exportedAt: string; taskCount: number } | null {
  try {
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      exportedAt: parsed.exportedAt || 'Unknown date',
      taskCount: parsed.metadata?.taskCount ?? (parsed.tasks?.length || 0),
    };
  } catch {
    return null;
  }
}

/**
 * Restores state from the safety snapshot.
 */
export function restoreSafetySnapshot(): ValidationReport {
  try {
    const snapshotRaw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    if (!snapshotRaw) {
      return { success: false, message: 'No safety snapshot found to restore.', warnings: [] };
    }
    return validateAndImportData(snapshotRaw, false); // Don't overwrite safety snapshot with itself
  } catch (err: any) {
    return { success: false, message: `Failed to restore safety snapshot: ${err.message}`, warnings: [] };
  }
}

/**
 * Schema Migration Pipeline: Upgrades legacy schema v1 payloads to schema v2 format.
 */
export function migrateToV2(data: any): FullBackupPayload {
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const settings = data.settings && typeof data.settings === 'object' ? data.settings : {};
  const subjectProgress = data.subjectProgress && typeof data.subjectProgress === 'object' ? data.subjectProgress : {};
  const dailyRecords = Array.isArray(data.dailyRecords) ? data.dailyRecords : [];
  const checkIns = Array.isArray(data.checkIns) ? data.checkIns : [];

  const coreDataString = JSON.stringify({ tasks, settings, subjectProgress, dailyRecords, checkIns });
  const checksum = computeDataChecksum(coreDataString);

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: data.exportedAt || new Date().toISOString(),
    metadata: {
      taskCount: tasks.length,
      completedTaskCount: tasks.filter((t: any) => t.completed).length,
      checkInCount: checkIns.length,
      dailyRecordCount: dailyRecords.length,
      subjectCoveragePercent: 0,
      totalBacklogHours: 0,
      checksum,
    },
    tasks,
    settings,
    subjectProgress,
    dailyRecords,
    checkIns,
  };
}

/**
 * Validates, sanitizes, and imports JSON backup data into LocalStorage.
 * Automatically takes a safety snapshot before modifying state.
 */
export function validateAndImportData(
  jsonString: string,
  autoSnapshot = true
): ValidationReport {
  const warnings: string[] = [];

  try {
    if (!jsonString || typeof jsonString !== 'string' || jsonString.trim().length === 0) {
      return { success: false, message: 'Empty or invalid JSON payload.', warnings: [] };
    }

    let parsed: any;
    try {
      parsed = JSON.parse(jsonString);
    } catch (e: any) {
      return { success: false, message: `Invalid JSON syntax: ${e.message}`, warnings: [] };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { success: false, message: 'Invalid payload: Root must be a JSON object.', warnings: [] };
    }

    if (!parsed.schemaVersion) {
      return { success: false, message: 'Invalid payload: Missing schemaVersion.', warnings: [] };
    }

    if (parsed.schemaVersion > CURRENT_SCHEMA_VERSION) {
      return {
        success: false,
        message: `Unsupported future schema version (${parsed.schemaVersion}). Current app supports up to v${CURRENT_SCHEMA_VERSION}.`,
        warnings: [],
      };
    }

    // Run migration if legacy schema
    let payload: FullBackupPayload;
    if (parsed.schemaVersion === 1) {
      warnings.push('Migrated payload from Schema v1 to v2 format.');
      payload = migrateToV2(parsed);
    } else {
      payload = parsed as FullBackupPayload;
    }

    // 1. Validate & Sanitize Tasks
    if (!Array.isArray(payload.tasks)) {
      return { success: false, message: 'Invalid data format: tasks must be an array.', warnings: [] };
    }

    const sanitizedTasks: Task[] = [];
    for (let i = 0; i < payload.tasks.length; i++) {
      const t = payload.tasks[i];
      if (!t || typeof t !== 'object') {
        warnings.push(`Skipped malformed task at index ${i}.`);
        continue;
      }
      if (!t.id || !t.name || !t.date) {
        warnings.push(`Skipped task "${t.name || 'Untitled'}" missing required fields.`);
        continue;
      }
      sanitizedTasks.push({
        id: String(t.id),
        name: String(t.name),
        date: String(t.date),
        estimatedHours: Math.max(0.1, Number(t.estimatedHours) || 1),
        completed: Boolean(t.completed),
        category: ['GATE', 'UT', 'CODING', 'OTHER'].includes(t.category) ? t.category : 'GATE',
        deadline: t.deadline ? String(t.deadline) : undefined,
        priority: t.priority !== undefined ? Number(t.priority) : undefined,
        actualTime: t.actualTime !== undefined ? Number(t.actualTime) : undefined,
        notes: t.notes ? String(t.notes) : undefined,
        subjectId: t.subjectId ? String(t.subjectId) : undefined,
      });
    }

    // 2. Validate & Sanitize Subject Progress
    const sanitizedSubjects: Record<string, SubjectProgress> = {};
    if (payload.subjectProgress && typeof payload.subjectProgress === 'object') {
      for (const [key, sp] of Object.entries(payload.subjectProgress)) {
        if (!sp || typeof sp !== 'object') continue;
        sanitizedSubjects[key] = {
          subjectId: String(sp.subjectId || key),
          coverage: Math.max(0, Math.min(100, Number(sp.coverage) || 0)),
          pyqProgress: Math.max(0, Math.min(100, Number(sp.pyqProgress) || 0)),
          revisionStatus: ['NOT_STARTED', 'IN_PROGRESS', 'REVISED_ONCE', 'REVISED_TWICE'].includes(
            sp.revisionStatus
          )
            ? sp.revisionStatus
            : 'NOT_STARTED',
          topicProgress: sp.topicProgress && typeof sp.topicProgress === 'object' ? sp.topicProgress : {},
          useManualOverride: Boolean(sp.useManualOverride),
        };
      }
    }

    // 3. Validate & Sanitize Daily Records
    const sanitizedRecords: DailyRecord[] = [];
    if (Array.isArray(payload.dailyRecords)) {
      for (const r of payload.dailyRecords) {
        if (!r || typeof r !== 'object' || !r.date) continue;
        sanitizedRecords.push({
          date: String(r.date),
          plannedHours: Math.max(0, Number(r.plannedHours) || 0),
          completedHours: Math.max(0, Number(r.completedHours) || 0),
          gateHours: Math.max(0, Number(r.gateHours) || 0),
          utHours: Math.max(0, Number(r.utHours) || 0),
          codingHours: Math.max(0, Number(r.codingHours) || 0),
          otherHours: Math.max(0, Number(r.otherHours) || 0),
          backlogGenerated: Math.max(0, Number(r.backlogGenerated) || 0),
          tasksPlannedCount: Math.max(0, Number(r.tasksPlannedCount) || 0),
          tasksCompletedCount: Math.max(0, Number(r.tasksCompletedCount) || 0),
        });
      }
    }

    // 4. Validate & Sanitize Check-Ins
    const sanitizedCheckIns: DailyCheckIn[] = [];
    if (Array.isArray(payload.checkIns)) {
      for (const ci of payload.checkIns) {
        if (!ci || typeof ci !== 'object' || !ci.date) continue;
        sanitizedCheckIns.push({
          date: String(ci.date),
          gateHours: Math.max(0, Number(ci.gateHours) || 0),
          utHours: Math.max(0, Number(ci.utHours) || 0),
          codingHours: Math.max(0, Number(ci.codingHours) || 0),
          otherHours: Math.max(0, Number(ci.otherHours) || 0),
          tasksPlanned: Math.max(0, Number(ci.tasksPlanned) || 0),
          tasksCompleted: Math.max(0, Number(ci.tasksCompleted) || 0),
          missedTasks: Array.isArray(ci.missedTasks) ? ci.missedTasks : [],
          submittedAt: ci.submittedAt ? String(ci.submittedAt) : new Date().toISOString(),
        });
      }
    }

    // 5. Create Safety Snapshot before writing
    if (autoSnapshot) {
      createSafetySnapshot();
    }

    // 6. Write to LocalStorage stores
    localStorage.setItem(
      'gate-war-room-tasks',
      JSON.stringify({ state: { tasks: sanitizedTasks }, version: 0 })
    );

    if (payload.settings && typeof payload.settings === 'object') {
      localStorage.setItem(
        'gate-war-room-settings',
        JSON.stringify({ state: { settings: payload.settings }, version: 0 })
      );
    }

    localStorage.setItem(
      'gate-war-room-subjects',
      JSON.stringify({ state: { progress: sanitizedSubjects }, version: 0 })
    );

    localStorage.setItem(
      'gate-war-room-daily-records',
      JSON.stringify({ state: { records: sanitizedRecords }, version: 0 })
    );

    localStorage.setItem(
      'gate-war-room-checkins',
      JSON.stringify({ state: { checkIns: sanitizedCheckIns }, version: 0 })
    );

    return {
      success: true,
      message: 'Data successfully restored and verified.',
      warnings,
      restoredStats: {
        tasksCount: sanitizedTasks.length,
        checkInsCount: sanitizedCheckIns.length,
        subjectsCount: Object.keys(sanitizedSubjects).length,
        dailyRecordsCount: sanitizedRecords.length,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Failed to restore data: ${err.message}`,
      warnings,
    };
  }
}

/**
 * Resets all application data from LocalStorage after creating a safety snapshot.
 */
export function resetAllData(createSnapshot = true): void {
  if (createSnapshot) {
    createSafetySnapshot();
  }
  localStorage.removeItem('gate-war-room-tasks');
  localStorage.removeItem('gate-war-room-settings');
  localStorage.removeItem('gate-war-room-subjects');
  localStorage.removeItem('gate-war-room-daily-records');
  localStorage.removeItem('gate-war-room-checkins');
}
