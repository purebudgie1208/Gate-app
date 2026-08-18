import React, { useState, useEffect, useRef } from 'react';
import { useTaskStore } from '../store/taskStore';
import { getTodayYYYYMMDD } from '../core/domain/date';

interface FocusModeProps {
  onClose: () => void;
}

const TIMER_PRESETS = [25, 40, 50, 60, 90];

const FocusMode: React.FC<FocusModeProps> = ({ onClose }) => {
  const { tasks, updateTask } = useTaskStore();
  const today = getTodayYYYYMMDD();

  const uncompletedTasks = tasks.filter((t) => t.date === today && !t.completed);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(uncompletedTasks[0]?.id ?? '');
  const currentTask = tasks.find((t) => t.id === selectedTaskId) ?? uncompletedTasks[0];

  const [selectedDuration, setSelectedDuration] = useState<number>(50);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(50 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef<number>(0);

  const handlePresetChange = (mins: number) => {
    if (!isRunning) {
      setSelectedDuration(mins);
      setTimeLeftSeconds(mins * 60);
    }
  };

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setTimeLeftSeconds((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setIsRunning(false);
            setIsCompleted(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRunning]);

  useEffect(() => {
    if (!isCompleted) return;
    if (currentTask) {
      const studiedHours = Math.max(0.1, Number((elapsedRef.current / 3600).toFixed(2)));
      updateTask({ ...currentTask, completed: true, actualTime: (currentTask.actualTime ?? 0) + studiedHours });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCompleted]);

  const handleManualComplete = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsRunning(false);
    setIsCompleted(true);
  };

  const handleAbandonRequest = () => {
    if (isRunning) {
      setIsRunning(false);
      setShowAbandonConfirm(true);
    } else {
      onClose();
    }
  };

  const handleAbandonConfirm = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    onClose();
  };

  const formatTime = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const totalDurationSeconds = selectedDuration * 60;
  const progressPercent = Math.min(100, ((totalDurationSeconds - timeLeftSeconds) / totalDurationSeconds) * 100);
  const preventedWorkloadHours = currentTask ? currentTask.estimatedHours : selectedDuration / 60;

  if (isCompleted) {
    return (
      <div className="fixed inset-0 bg-gray-950 flex flex-col items-center justify-center z-50 p-6">
        <div className="max-w-md w-full bg-gray-900 border border-green-500/50 rounded-2xl p-8 text-center space-y-6 shadow-2xl">
          <div className="inline-flex p-4 rounded-full bg-green-500/20 text-green-400 text-5xl" aria-hidden="true">🎯</div>
          <h2 className="text-3xl font-black tracking-wider text-green-400 uppercase">MISSION COMPLETE</h2>
          <div className="bg-gray-800/80 rounded-xl p-4 border border-gray-700">
            <p className="text-gray-400 text-sm">Task Completed</p>
            <p className="text-lg font-bold text-white mt-1">{currentTask?.name ?? 'Study Session'}</p>
            <p className="text-xs text-cyan-400 mt-1 uppercase font-mono tracking-wider">{currentTask?.category ?? 'GATE'}</p>
          </div>
          <p className="text-lg text-gray-200 font-mono">
            🔥 <span className="text-green-400 font-bold">{preventedWorkloadHours.toFixed(1)} hours</span> of future workload prevented.
          </p>
          <p className="text-xs text-gray-500 italic">Backlog, revision buffer, and projections updated.</p>
          <button
            onClick={onClose}
            className="w-full py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-all shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950"
          >
            RETURN TO COMMAND CENTRE
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-950 text-gray-100 flex flex-col justify-between z-50 p-6 md:p-12 overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center max-w-4xl mx-auto w-full border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <span className="text-xs tracking-widest font-mono uppercase text-gray-400">FOCUS MODE // WAR ROOM</span>
        </div>
        <button
          onClick={handleAbandonRequest}
          aria-label="Abandon focus session"
          className="text-xs font-semibold uppercase tracking-wider text-gray-500 hover:text-red-400 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 rounded px-2 py-1"
        >
          ✕ Abandon
        </button>
      </div>

      {showAbandonConfirm && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="abandon-title" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="bg-gray-900 border border-red-500/40 rounded-2xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl">
            <h2 id="abandon-title" className="text-lg font-bold text-red-400">Abandon Session?</h2>
            <p className="text-sm text-gray-400">Progress will not be recorded. Resume or complete to save your time.</p>
            <div className="flex gap-3 justify-center pt-2">
              <button autoFocus onClick={() => { setShowAbandonConfirm(false); setIsRunning(true); }} className="px-5 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-bold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-green-500">▶ Resume</button>
              <button onClick={handleAbandonConfirm} className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-red-500">Abandon</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-2xl mx-auto w-full my-auto text-center space-y-8 py-8">
        {currentTask ? (
          <div className="space-y-3">
            <span className="inline-block px-3 py-1 bg-green-500/20 text-green-400 border border-green-500/30 text-xs font-bold rounded-full uppercase tracking-wider">
              {currentTask.category} · {currentTask.estimatedHours}h TARGET
            </span>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">{currentTask.name}</h1>
            {uncompletedTasks.length > 1 && !isRunning && (
              <div className="pt-2">
                <label htmlFor="task-switcher" className="sr-only">Switch active task</label>
                <select id="task-switcher" value={selectedTaskId} onChange={(e) => setSelectedTaskId(e.target.value)} className="bg-gray-900 border border-gray-700 text-gray-300 text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-green-500">
                  {uncompletedTasks.map((t) => (<option key={t.id} value={t.id}>{t.name} ({t.estimatedHours}h)</option>))}
                </select>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-300">Free Focus Session</h2>
            <p className="text-sm text-gray-500">No pending tasks for today.</p>
          </div>
        )}

        <div className="py-4">
          <div role="timer" aria-live="assertive" aria-label={`Time remaining: ${formatTime(timeLeftSeconds)}`} className="text-7xl md:text-9xl font-black font-mono tracking-tight text-white select-none">
            {formatTime(timeLeftSeconds)}
          </div>
          <div role="progressbar" aria-valuenow={Math.round(progressPercent)} aria-valuemin={0} aria-valuemax={100} aria-label={`Session progress: ${Math.round(progressPercent)}%`} className="max-w-md mx-auto mt-6 bg-gray-900 rounded-full h-2 overflow-hidden border border-gray-800">
            <div className="bg-green-500 h-full transition-all duration-1000 ease-linear rounded-full" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="text-xs text-gray-500 mt-2 font-mono" aria-hidden="true">{progressPercent.toFixed(0)}% elapsed</p>
        </div>

        {!isRunning && (
          <div role="group" aria-label="Session duration presets" className="flex flex-wrap justify-center gap-2 pt-2">
            {TIMER_PRESETS.map((mins) => (
              <button key={mins} onClick={() => handlePresetChange(mins)} aria-pressed={selectedDuration === mins} className={`px-4 py-2 rounded-lg text-xs font-mono font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 ${selectedDuration === mins ? 'bg-green-600 text-white' : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'}`}>
                {mins}m
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-center items-center gap-4 pt-4">
          {!isRunning ? (
            <button onClick={() => setIsRunning(true)} className="px-8 py-4 bg-green-600 hover:bg-green-500 text-white font-black text-lg tracking-wider rounded-xl shadow-lg transition-all uppercase focus:outline-none focus:ring-2 focus:ring-green-500">▶ Start Mission</button>
          ) : (
            <>
              <button onClick={() => setIsRunning(false)} className="px-6 py-3.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition-all text-sm uppercase focus:outline-none focus:ring-2 focus:ring-amber-500">⏸ Pause</button>
              <button onClick={handleManualComplete} className="px-6 py-3.5 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl transition-all text-sm uppercase shadow-lg focus:outline-none focus:ring-2 focus:ring-green-500">✓ Complete</button>
            </>
          )}
        </div>
      </div>

      <div className="max-w-md mx-auto text-center border-t border-gray-900 pt-4">
        <p className="text-xs text-gray-600">Procrastination is borrowing time from your future self at 100% interest.</p>
      </div>
    </div>
  );
};

export default FocusMode;