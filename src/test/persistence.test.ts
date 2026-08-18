import { describe, it, expect, beforeEach } from 'vitest';
import {
  exportAllData,
  validateAndImportData,
  resetAllData,
  createSafetySnapshot,
  restoreSafetySnapshot,
  hasSafetySnapshot,
  getSafetySnapshotMetadata,
  computeDataChecksum,
  CURRENT_SCHEMA_VERSION,
  SAFETY_SNAPSHOT_KEY,
} from '../core/domain/persistence';

describe('Advanced Persistence & Backup Engine (Stage 14)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('exports data with Schema v2, metadata, checksum, and all 5 domain stores', () => {
    // Seed sample task and check-in
    localStorage.setItem(
      'gate-war-room-tasks',
      JSON.stringify({
        state: {
          tasks: [
            {
              id: 't-1',
              name: 'Seed Task',
              category: 'GATE',
              estimatedHours: 3,
              date: '2026-08-17',
              completed: false,
            },
          ],
        },
      })
    );

    localStorage.setItem(
      'gate-war-room-checkins',
      JSON.stringify({
        state: {
          checkIns: [
            {
              date: '2026-08-16',
              gateHours: 4,
              utHours: 0,
              codingHours: 1,
              otherHours: 0,
              tasksPlanned: 2,
              tasksCompleted: 2,
              missedTasks: [],
              submittedAt: '2026-08-16T22:00:00Z',
            },
          ],
        },
      })
    );

    const jsonStr = exportAllData();
    const parsed = JSON.parse(jsonStr);

    expect(parsed.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(parsed.appVersion).toBe('1.0.0');
    expect(parsed).toHaveProperty('exportedAt');
    expect(parsed.metadata).toBeDefined();
    expect(parsed.metadata.taskCount).toBe(1);
    expect(parsed.metadata.checkInCount).toBe(1);
    expect(parsed.metadata.checksum).toBeDefined();
    expect(parsed.tasks).toHaveLength(1);
    expect(parsed.checkIns).toHaveLength(1);
  });

  it('computes deterministic checksum for string data', () => {
    const sum1 = computeDataChecksum('test-data-payload-1');
    const sum2 = computeDataChecksum('test-data-payload-1');
    const sum3 = computeDataChecksum('test-data-payload-2');

    expect(sum1).toBe(sum2);
    expect(sum1).not.toBe(sum3);
  });

  it('successfully migrates legacy Schema v1 payloads to Schema v2', () => {
    const legacyV1Payload = {
      schemaVersion: 1,
      exportedAt: '2026-08-10T12:00:00.000Z',
      tasks: [
        {
          id: 'legacy-task-1',
          name: 'Legacy Task',
          category: 'GATE',
          estimatedHours: 2.5,
          date: '2026-08-10',
          completed: true,
        },
      ],
      settings: {
        maxSustainableHours: 8,
        collegeHours: 0,
        otherFixedCommitments: 0,
        totalRemainingGateHours: 500,
        minSleepHours: 7,
        gymHours: 1,
      },
      subjectProgress: {
        os: {
          subjectId: 'os',
          coverage: 50,
          pyqProgress: 30,
          revisionStatus: 'IN_PROGRESS',
          topicProgress: {},
          useManualOverride: true,
        },
      },
    };

    const res = validateAndImportData(JSON.stringify(legacyV1Payload));
    expect(res.success).toBe(true);
    expect(res.warnings).toContain('Migrated payload from Schema v1 to v2 format.');
    expect(res.restoredStats?.tasksCount).toBe(1);
    expect(res.restoredStats?.subjectsCount).toBe(1);

    const savedTasks = JSON.parse(localStorage.getItem('gate-war-room-tasks') || '{}');
    expect(savedTasks.state.tasks[0].name).toBe('Legacy Task');
  });

  it('rejects payload with unsupported future schema version', () => {
    const res = validateAndImportData(
      JSON.stringify({ schemaVersion: 99, tasks: [] })
    );
    expect(res.success).toBe(false);
    expect(res.message).toContain('Unsupported future schema version');
  });

  it('sanitizes malformed data by skipping corrupted items and clamping bounds', () => {
    const malformedPayload = {
      schemaVersion: 2,
      tasks: [
        { id: 'valid-1', name: 'Valid Task', category: 'GATE', estimatedHours: -5, date: '2026-08-17' }, // negative hours should be clamped
        { id: '', name: 'No ID task' }, // should be skipped
        null, // should be skipped
      ],
      subjectProgress: {
        algo: {
          subjectId: 'algo',
          coverage: 150, // should clamp to 100
          pyqProgress: -20, // should clamp to 0
          revisionStatus: 'INVALID_STATUS', // should fallback to NOT_STARTED
          topicProgress: {},
          useManualOverride: true,
        },
      },
    };

    const res = validateAndImportData(JSON.stringify(malformedPayload));
    expect(res.success).toBe(true);
    expect(res.restoredStats?.tasksCount).toBe(1);

    const savedTasks = JSON.parse(localStorage.getItem('gate-war-room-tasks') || '{}');
    expect(savedTasks.state.tasks[0].estimatedHours).toBeGreaterThanOrEqual(0.1);

    const savedSubjects = JSON.parse(localStorage.getItem('gate-war-room-subjects') || '{}');
    expect(savedSubjects.state.progress.algo.coverage).toBe(100);
    expect(savedSubjects.state.progress.algo.pyqProgress).toBe(0);
    expect(savedSubjects.state.progress.algo.revisionStatus).toBe('NOT_STARTED');
  });

  it('creates and restores safety snapshots', () => {
    // 1. Seed initial data
    localStorage.setItem(
      'gate-war-room-tasks',
      JSON.stringify({
        state: {
          tasks: [{ id: 'pre-import-task', name: 'Initial Task', date: '2026-08-17', estimatedHours: 2, category: 'GATE', completed: false }],
        },
      })
    );

    // 2. Create safety snapshot
    createSafetySnapshot();
    expect(hasSafetySnapshot()).toBe(true);

    const meta = getSafetySnapshotMetadata();
    expect(meta).toBeDefined();
    expect(meta?.taskCount).toBe(1);

    // 3. Perform a destructive operation
    resetAllData(false);
    expect(localStorage.getItem('gate-war-room-tasks')).toBeNull();

    // 4. Rollback via restoreSafetySnapshot
    const rollbackRes = restoreSafetySnapshot();
    expect(rollbackRes.success).toBe(true);

    const restoredTasks = JSON.parse(localStorage.getItem('gate-war-room-tasks') || '{}');
    expect(restoredTasks.state.tasks[0].name).toBe('Initial Task');
  });

  it('resets all local storage keys cleanly', () => {
    localStorage.setItem('gate-war-room-tasks', 'test');
    localStorage.setItem('gate-war-room-settings', 'test');
    localStorage.setItem('gate-war-room-subjects', 'test');
    localStorage.setItem('gate-war-room-daily-records', 'test');
    localStorage.setItem('gate-war-room-checkins', 'test');

    resetAllData(true);

    expect(localStorage.getItem('gate-war-room-tasks')).toBeNull();
    expect(localStorage.getItem('gate-war-room-settings')).toBeNull();
    expect(localStorage.getItem('gate-war-room-subjects')).toBeNull();
    expect(localStorage.getItem('gate-war-room-daily-records')).toBeNull();
    expect(localStorage.getItem('gate-war-room-checkins')).toBeNull();
    expect(localStorage.getItem(SAFETY_SNAPSHOT_KEY)).not.toBeNull();
  });
});
