import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DailyRecord } from '../core/types/trajectory';
import type { DateYYYYMMDD } from '../core/types/data';
import { getTodayYYYYMMDD } from '../core/domain/date';

interface DailyRecordState {
  records: DailyRecord[];
  recordDay: (record: DailyRecord) => void;
  getRecordForDate: (date: DateYYYYMMDD) => DailyRecord | undefined;
  upsertTodayStudy: (params: {
    gateHoursDelta?: number;
    utHoursDelta?: number;
    codingHoursDelta?: number;
    otherHoursDelta?: number;
    completedHoursDelta?: number;
  }) => void;
}

export const useDailyRecordStore = create<DailyRecordState>()(
  persist(
    (set, get) => ({
      records: [],

      recordDay: (newRecord) =>
        set((state) => {
          const filtered = state.records.filter((r) => r.date !== newRecord.date);
          return { records: [...filtered, newRecord] };
        }),

      getRecordForDate: (date) => {
        return get().records.find((r) => r.date === date);
      },

      upsertTodayStudy: ({
        gateHoursDelta = 0,
        utHoursDelta = 0,
        codingHoursDelta = 0,
        otherHoursDelta = 0,
        completedHoursDelta = 0,
      }) => {
        const today = getTodayYYYYMMDD();
        set((state) => {
          const existing = state.records.find((r) => r.date === today);
          const current: DailyRecord = existing || {
            date: today,
            plannedHours: 0,
            completedHours: 0,
            gateHours: 0,
            utHours: 0,
            codingHours: 0,
            otherHours: 0,
            backlogGenerated: 0,
            tasksPlannedCount: 0,
            tasksCompletedCount: 0,
          };

          const updated: DailyRecord = {
            ...current,
            gateHours: Math.max(0, current.gateHours + gateHoursDelta),
            utHours: Math.max(0, current.utHours + utHoursDelta),
            codingHours: Math.max(0, current.codingHours + codingHoursDelta),
            otherHours: Math.max(0, current.otherHours + otherHoursDelta),
            completedHours: Math.max(0, current.completedHours + completedHoursDelta),
          };

          const remainingRecords = state.records.filter((r) => r.date !== today);
          return { records: [...remainingRecords, updated] };
        });
      },
    }),
    { name: 'gate-war-room-daily-records' }
  )
);
