import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DailyCheckIn } from '../core/types/checkIn';
import type { DateYYYYMMDD } from '../core/types/data';
import { getTodayYYYYMMDD } from '../core/domain/date';
import { useDailyRecordStore } from './dailyRecordStore';

interface CheckInState {
  checkIns: DailyCheckIn[];
  submitCheckIn: (checkIn: DailyCheckIn) => void;
  getCheckInForDate: (date: DateYYYYMMDD) => DailyCheckIn | undefined;
  hasCheckedInToday: () => boolean;
}

export const useCheckInStore = create<CheckInState>()(
  persist(
    (set, get) => ({
      checkIns: [],

      submitCheckIn: (newCheckIn) => {
        set((state) => {
          // Upsert by date — replace if same date already exists
          const filtered = state.checkIns.filter((ci) => ci.date !== newCheckIn.date);
          return { checkIns: [...filtered, newCheckIn] };
        });

        // Sync hours into the daily record store for trajectory tracking
        const dailyRecordStore = useDailyRecordStore.getState();
        const existingRecord = dailyRecordStore.getRecordForDate(newCheckIn.date);

        // Overwrite the record for this date with check-in data
        dailyRecordStore.recordDay({
          date: newCheckIn.date,
          plannedHours: existingRecord?.plannedHours ?? 0,
          completedHours: newCheckIn.gateHours + newCheckIn.utHours + newCheckIn.codingHours + newCheckIn.otherHours,
          gateHours: newCheckIn.gateHours,
          utHours: newCheckIn.utHours,
          codingHours: newCheckIn.codingHours,
          otherHours: newCheckIn.otherHours,
          backlogGenerated: newCheckIn.missedTasks.reduce((sum, m) => sum + m.estimatedHours, 0),
          tasksPlannedCount: newCheckIn.tasksPlanned,
          tasksCompletedCount: newCheckIn.tasksCompleted,
        });
      },

      getCheckInForDate: (date) => {
        return get().checkIns.find((ci) => ci.date === date);
      },

      hasCheckedInToday: () => {
        const today = getTodayYYYYMMDD();
        return get().checkIns.some((ci) => ci.date === today);
      },
    }),
    { name: 'gate-war-room-checkins' }
  )
);
