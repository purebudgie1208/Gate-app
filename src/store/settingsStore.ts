import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StudyCapacitySettings } from '../core/types/settings';

export interface SettingsState {
  settings: StudyCapacitySettings;
  updateSettings: (newSettings: Partial<StudyCapacitySettings>) => void;
}

const defaultSettings: StudyCapacitySettings = {
  maxSustainableHours: 6,
  collegeHours: 0,
  otherFixedCommitments: 0,
  totalRemainingGateHours: 932,
  minSleepHours: 7,
  gymHours: 2,
  useSyllabusSync: true,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      updateSettings: (newSettings) =>
        set((state) => ({ settings: { ...state.settings, ...newSettings } })),
    }),
    {
      name: 'gate-war-room-settings',
      merge: (persistedState: unknown, currentState: SettingsState): SettingsState => {
        const persisted = persistedState as Partial<SettingsState> | undefined;
        return {
          ...currentState,
          settings: {
            ...defaultSettings,
            ...(persisted?.settings || {}),
            useSyllabusSync: persisted?.settings?.useSyllabusSync ?? true,
          },
        };
      },
    },
  ),
);


