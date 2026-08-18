import React, { useState, useEffect } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import { useSubjectStore } from '../../store/subjectStore';
import type { StudyCapacitySettings } from '../../core/types/settings';
import { useModalFocusTrap } from './useModalFocusTrap';

interface SettingsModalProps {
  onClose: () => void;
}

const SettingsModal = ({ onClose }: SettingsModalProps) => {
  const { settings, updateSettings } = useSettingsStore();
  const { getOverallStats } = useSubjectStore();
  const syllabusStats = getOverallStats();
  const containerRef = useModalFocusTrap(onClose);

  const [form, setForm] = useState<StudyCapacitySettings>(settings);
  const [useSyllabusSync, setUseSyllabusSync] = useState<boolean>(
    settings.useSyllabusSync ?? true
  );

  useEffect(() => {
    setForm(settings);
    setUseSyllabusSync(settings.useSyllabusSync ?? true);
  }, [settings]);

  const update = (key: keyof StudyCapacitySettings, value: number) =>
    setForm((prev) => ({ ...prev, [key]: Math.max(0, value) }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedForm: StudyCapacitySettings = {
      ...form,
      useSyllabusSync,
      totalRemainingGateHours: useSyllabusSync
        ? syllabusStats.remainingHours
        : form.totalRemainingGateHours,
    };
    updateSettings(updatedForm);
    onClose();
  };

  const Field = ({
    id,
    label,
    fieldKey,
    step = 0.5,
    hint,
  }: {
    id: string;
    label: string;
    fieldKey: keyof StudyCapacitySettings;
    step?: number;
    hint?: string;
  }) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-300">{label}</label>
      {hint && <p className="text-xs text-gray-600 mb-1" id={`${id}-hint`}>{hint}</p>}
      <input
        type="number"
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={typeof form[fieldKey] === 'number' ? (form[fieldKey] as number) : 0}
        onChange={(e) => update(fieldKey, parseFloat(e.target.value) || 0)}
        className="mt-1 block w-full bg-gray-800 border border-gray-700 rounded-lg py-2 px-3 text-white text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono"
        step={step}
        min={0}
      />
    </div>
  );

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-lg relative max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close settings"
          className="absolute top-4 right-4 text-gray-500 hover:text-white text-xl leading-none transition-colors w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          ✕
        </button>
        <h2 id="settings-modal-title" className="text-xl font-bold mb-1 text-white">Study Settings</h2>
        <p className="text-xs text-gray-500 mb-6">Configure your daily capacity and GATE syllabus remaining workload.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Daily Capacity */}
          <div className="border-t border-gray-800 pt-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Daily Capacity</p>
            <div className="grid grid-cols-2 gap-4">
              <Field id="maxSustainableHours" label="Max Sustainable Study Hours" fieldKey="maxSustainableHours" hint="Default: 6h/day" />
              <Field id="collegeHours" label="College Hours/Day" fieldKey="collegeHours" />
              <Field id="otherFixedCommitments" label="Other Commitments (h/day)" fieldKey="otherFixedCommitments" />
              <Field id="gymHours" label="Gym (h/day)" fieldKey="gymHours" />
              <Field id="minSleepHours" label="Min Sleep (h/night)" fieldKey="minSleepHours" hint="Never below 7h" />
            </div>
          </div>

          {/* GATE Workload Estimate */}
          <div className="border-t border-gray-800 pt-4 space-y-3">
            <div className="flex justify-between items-center">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                GATE Workload Estimate
              </p>
              <button
                type="button"
                onClick={() => setUseSyllabusSync(!useSyllabusSync)}
                className="text-xs text-cyan-400 hover:underline focus:outline-none focus:ring-1 focus:ring-cyan-500 rounded"
              >
                {useSyllabusSync ? 'Switch to Manual Override' : '← Auto-Sync with Syllabus'}
              </button>
            </div>

            {useSyllabusSync ? (
              <div className="bg-gray-800/80 border border-cyan-500/30 rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-400">Total Remaining Work</span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                    ● Synced with Syllabus
                  </span>
                </div>
                <p className="text-2xl font-black font-mono text-white">
                  {syllabusStats.remainingHours} <span className="text-sm font-normal text-gray-400">hours</span>
                </p>
                <div className="text-xs text-gray-400 pt-1 border-t border-gray-700/60 flex justify-between">
                  <span>Syllabus breakdown:</span>
                  <span className="font-mono text-gray-300">
                    {syllabusStats.totalHours}h total − {syllabusStats.completedHours}h completed = {syllabusStats.remainingHours}h left
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <Field
                  id="totalRemainingGateHours"
                  label="Total Remaining GATE Syllabus (hours)"
                  fieldKey="totalRemainingGateHours"
                  step={10}
                  hint="Manual override (syllabus auto-sync disabled)"
                />
                <p className="text-xs text-amber-400 italic">
                  ⚠ Custom override active. Syllabus topic completions will not auto-adjust this number.
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-bold bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors shadow-lg shadow-green-950/40 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SettingsModal;
