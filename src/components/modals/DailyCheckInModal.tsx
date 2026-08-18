import React, { useState, useMemo } from 'react';
import { useTaskStore } from '../../store/taskStore';
import { useCheckInStore } from '../../store/checkInStore';
import { useDailyRecordStore } from '../../store/dailyRecordStore';
import { getTodayYYYYMMDD } from '../../core/domain/date';
import { getDerailmentLabel } from '../../core/domain/checkIn';
import type { DerailmentReason, MissedTaskRecord } from '../../core/types/checkIn';
import { ALL_DERAILMENT_REASONS } from '../../core/types/checkIn';
import type { Task } from '../../core/types/data';
import { useModalFocusTrap } from './useModalFocusTrap';

interface DailyCheckInModalProps {
  onClose: () => void;
}

type Step = 'hours' | 'tasks' | 'summary';

const DailyCheckInModal: React.FC<DailyCheckInModalProps> = ({ onClose }) => {
  const today = getTodayYYYYMMDD();
  const tasks = useTaskStore((s) => s.tasks);
  const todayRecord = useDailyRecordStore((s) => s.getRecordForDate(today));
  const submitCheckIn = useCheckInStore((s) => s.submitCheckIn);
  const existingCheckIn = useCheckInStore((s) => s.getCheckInForDate(today));

  const todayTasks = useMemo(() => tasks.filter((t) => t.date === today), [tasks, today]);
  const completedTasks = todayTasks.filter((t) => t.completed);
  const missedTasks = todayTasks.filter((t) => !t.completed);

  // ── Step state ────────────────────────────────────────────────────────────
  const [step, setStep] = useState<Step>('hours');
  const containerRef = useModalFocusTrap(onClose);

  // ── Hours form ────────────────────────────────────────────────────────────
  const [gateHours, setGateHours] = useState(
    existingCheckIn?.gateHours ?? todayRecord?.gateHours ?? 0
  );
  const [utHours, setUtHours] = useState(
    existingCheckIn?.utHours ?? todayRecord?.utHours ?? 0
  );
  const [codingHours, setCodingHours] = useState(
    existingCheckIn?.codingHours ?? todayRecord?.codingHours ?? 0
  );
  const [otherHours, setOtherHours] = useState(
    existingCheckIn?.otherHours ?? todayRecord?.otherHours ?? 0
  );

  // ── Missed task reasons ───────────────────────────────────────────────────
  const [missedReasons, setMissedReasons] = useState<Record<string, DerailmentReason>>(
    () => {
      if (existingCheckIn) {
        const map: Record<string, DerailmentReason> = {};
        for (const m of existingCheckIn.missedTasks) {
          map[m.taskId] = m.reason;
        }
        return map;
      }
      return {};
    }
  );

  const setReasonForTask = (taskId: string, reason: DerailmentReason) => {
    setMissedReasons((prev) => ({ ...prev, [taskId]: reason }));
  };

  const totalStudyHours = gateHours + utHours + codingHours + otherHours;

  // ── Build final check-in object ───────────────────────────────────────────
  const buildCheckIn = () => {
    const missedRecords: MissedTaskRecord[] = missedTasks.map((t: Task) => ({
      taskId: t.id,
      taskName: t.name,
      category: t.category,
      estimatedHours: t.estimatedHours,
      reason: missedReasons[t.id] ?? 'OTHER',
    }));

    return {
      date: today,
      gateHours,
      utHours,
      codingHours,
      otherHours,
      tasksPlanned: todayTasks.length,
      tasksCompleted: completedTasks.length,
      missedTasks: missedRecords,
      submittedAt: new Date().toISOString(),
    };
  };

  const handleSubmit = () => {
    submitCheckIn(buildCheckIn());
    onClose();
  };

  // Check if all missed tasks have reasons assigned
  const allReasonsAssigned = missedTasks.every((t) => missedReasons[t.id] !== undefined);

  return (
    <div className="fixed inset-0 bg-gray-950/95 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkin-modal-title"
        className="w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" aria-hidden="true" />
            <h2 id="checkin-modal-title" className="text-lg font-bold tracking-wider text-white uppercase">
              Daily Check-In
            </h2>
            <span className="text-xs text-gray-500 font-mono">{today}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close daily check-in"
            className="text-gray-500 hover:text-white transition-colors text-xl w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            ✕
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 px-6 py-3 border-b border-gray-800/50">
          {(['hours', 'tasks', 'summary'] as Step[]).map((s, i) => (
            <React.Fragment key={s}>
              <button
                onClick={() => {
                  if (s === 'hours') setStep(s);
                  if (s === 'tasks' && step !== 'hours') setStep(s);
                  if (s === 'summary' && step === 'summary') setStep(s);
                }}
                className={`text-xs font-bold tracking-wider uppercase px-3 py-1 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  step === s
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    : 'text-gray-600 hover:text-gray-400'
                }`}
              >
                {i + 1}. {s === 'hours' ? 'Hours' : s === 'tasks' ? 'Tasks' : 'Submit'}
              </button>
              {i < 2 && <span className="text-gray-700 text-xs">→</span>}
            </React.Fragment>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* STEP 1: Hours */}
          {step === 'hours' && (
            <div className="space-y-5">
              <p className="text-sm text-gray-400">
                How many hours did you actually study today in each category?
              </p>
              <div className="grid grid-cols-2 gap-4">
                <HoursInput label="GATE Hours" value={gateHours} onChange={setGateHours} color="text-cyan-400" />
                <HoursInput label="UT Hours" value={utHours} onChange={setUtHours} color="text-amber-400" />
                <HoursInput label="Coding Hours" value={codingHours} onChange={setCodingHours} color="text-green-400" />
                <HoursInput label="Other Hours" value={otherHours} onChange={setOtherHours} color="text-gray-400" />
              </div>
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500 uppercase tracking-wider">Total Study Today</span>
                  <span className="text-2xl font-bold font-mono text-white">
                    {totalStudyHours.toFixed(1)}h
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Task Review */}
          {step === 'tasks' && (
            <div className="space-y-5">
              {/* Completed tasks */}
              {completedTasks.length > 0 && (
                <div>
                  <h3 className="text-xs text-green-400 uppercase tracking-wider font-bold mb-3">
                    ✓ Completed ({completedTasks.length})
                  </h3>
                  <div className="space-y-2">
                    {completedTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-3 bg-green-500/5 border border-green-500/20 rounded-lg px-4 py-2.5"
                      >
                        <span className="text-green-400 text-sm">✓</span>
                        <span className="text-sm text-gray-300 flex-1">{t.name}</span>
                        <span className="text-xs text-gray-600 font-mono">{t.estimatedHours}h</span>
                        <span className="text-xs text-green-500/60 uppercase font-mono">{t.category}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Missed tasks */}
              {missedTasks.length > 0 ? (
                <div>
                  <h3 className="text-xs text-red-400 uppercase tracking-wider font-bold mb-3">
                    ✗ Missed ({missedTasks.length}) — Select Reason
                  </h3>
                  <div className="space-y-3">
                    {missedTasks.map((t) => (
                      <div
                        key={t.id}
                        className="bg-red-500/5 border border-red-500/20 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-red-400 text-sm">✗</span>
                          <span className="text-sm text-gray-200 flex-1 font-medium">{t.name}</span>
                          <span className="text-xs text-gray-600 font-mono">{t.estimatedHours}h</span>
                          <span className="text-xs text-red-500/60 uppercase font-mono">{t.category}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ALL_DERAILMENT_REASONS.map((reason) => (
                            <button
                              key={reason}
                              onClick={() => setReasonForTask(t.id, reason)}
                              className={`text-xs px-2.5 py-1.5 rounded-md font-medium transition-all ${
                                missedReasons[t.id] === reason
                                  ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                                  : 'bg-gray-800 text-gray-500 border border-gray-700/50 hover:text-gray-300 hover:border-gray-600'
                              }`}
                            >
                              {getDerailmentLabel(reason)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">🎯</div>
                  <p className="text-green-400 font-bold text-lg">All tasks completed!</p>
                  <p className="text-gray-500 text-sm mt-1">No missed tasks to review.</p>
                </div>
              )}

              {todayTasks.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">📋</div>
                  <p className="text-gray-400 text-sm">No tasks were scheduled for today.</p>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Summary */}
          {step === 'summary' && (
            <div className="space-y-5">
              <p className="text-sm text-gray-400">Review your day before submitting.</p>

              {/* Hours summary */}
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50 space-y-3">
                <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">Study Hours</h3>
                <div className="grid grid-cols-2 gap-3">
                  <SummaryRow label="GATE" value={`${gateHours.toFixed(1)}h`} color="text-cyan-400" />
                  <SummaryRow label="UT" value={`${utHours.toFixed(1)}h`} color="text-amber-400" />
                  <SummaryRow label="Coding" value={`${codingHours.toFixed(1)}h`} color="text-green-400" />
                  <SummaryRow label="Other" value={`${otherHours.toFixed(1)}h`} color="text-gray-400" />
                </div>
                <div className="border-t border-gray-700/50 pt-2 flex justify-between">
                  <span className="text-xs text-gray-500">Total</span>
                  <span className="text-sm font-bold font-mono text-white">{totalStudyHours.toFixed(1)}h</span>
                </div>
              </div>

              {/* Task summary */}
              <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50 space-y-2">
                <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">Tasks</h3>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Planned</span>
                  <span className="text-white font-mono">{todayTasks.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-green-400">Completed</span>
                  <span className="text-white font-mono">{completedTasks.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-red-400">Missed</span>
                  <span className="text-white font-mono">{missedTasks.length}</span>
                </div>
              </div>

              {/* Missed task reasons summary */}
              {missedTasks.length > 0 && (
                <div className="bg-red-500/5 rounded-xl p-4 border border-red-500/20 space-y-2">
                  <h3 className="text-xs text-red-400 uppercase tracking-wider font-bold">Derailment Reasons</h3>
                  {missedTasks.map((t) => (
                    <div key={t.id} className="flex justify-between text-sm">
                      <span className="text-gray-400 truncate mr-4">{t.name}</span>
                      <span className="text-red-300 text-xs font-mono whitespace-nowrap">
                        {getDerailmentLabel(missedReasons[t.id] ?? 'OTHER')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {existingCheckIn && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                  <p className="text-xs text-amber-400">
                    ⚠ You've already checked in today. Submitting will overwrite the previous entry.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800">
          <button
            onClick={step === 'hours' ? onClose : () => setStep(step === 'summary' ? 'tasks' : 'hours')}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 rounded-lg"
          >
            {step === 'hours' ? 'Cancel' : '← Back'}
          </button>
          {step === 'summary' ? (
            <button
              onClick={handleSubmit}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm rounded-lg transition-all shadow-lg uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              ✓ Submit Check-In
            </button>
          ) : (
            <button
              onClick={() => setStep(step === 'hours' ? 'tasks' : 'summary')}
              disabled={step === 'tasks' && missedTasks.length > 0 && !allReasonsAssigned}
              className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-bold text-sm rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Sub-components ─────────────────────────────────────────────────────────────

interface HoursInputProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  color: string;
}

const HoursInput: React.FC<HoursInputProps> = ({ label, value, onChange, color }) => (
  <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50">
    <label className={`text-xs uppercase tracking-wider font-bold ${color} block mb-2`}>
      {label}
    </label>
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(Math.max(0, Number((value - 0.5).toFixed(1))))}
        className="w-8 h-8 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 flex items-center justify-center text-lg font-bold transition-colors"
      >
        −
      </button>
      <input
        type="number"
        min={0}
        max={24}
        step={0.5}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.min(24, Number(e.target.value) || 0)))}
        className="flex-1 bg-gray-900 border border-gray-700 rounded-lg text-center text-white font-mono text-lg py-1.5 focus:outline-none focus:ring-1 focus:ring-amber-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        onClick={() => onChange(Math.min(24, Number((value + 0.5).toFixed(1))))}
        className="w-8 h-8 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 flex items-center justify-center text-lg font-bold transition-colors"
      >
        +
      </button>
    </div>
  </div>
);

interface SummaryRowProps {
  label: string;
  value: string;
  color: string;
}

const SummaryRow: React.FC<SummaryRowProps> = ({ label, value, color }) => (
  <div className="flex justify-between items-center">
    <span className={`text-xs uppercase tracking-wider ${color}`}>{label}</span>
    <span className="text-sm font-mono text-white">{value}</span>
  </div>
);

export default DailyCheckInModal;
