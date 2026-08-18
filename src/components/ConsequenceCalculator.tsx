import React, { useState, useMemo } from 'react';
import { useTaskStore } from '../store/taskStore';
import { useSettingsStore } from '../store/settingsStore';
import { getTodayYYYYMMDD } from '../core/domain/date';
import { calculateWastedHoursConsequences } from '../core/domain/consequence';
import type { TaskCategory } from '../core/types/data';

const HOUR_PRESETS = [0.5, 1, 2, 3, 4, 6];
const CATEGORIES: { key: TaskCategory; label: string; icon: string; color: string }[] = [
  { key: 'GATE', label: 'GATE Study', icon: '🎯', color: 'border-cyan-500/40 text-cyan-400 bg-cyan-500/10' },
  { key: 'UT', label: 'College / UT', icon: '🏫', color: 'border-amber-500/40 text-amber-400 bg-amber-500/10' },
  { key: 'CODING', label: 'Coding Course', icon: '💻', color: 'border-green-500/40 text-green-400 bg-green-500/10' },
  { key: 'OTHER', label: 'Other Tasks', icon: '📌', color: 'border-gray-600 text-gray-300 bg-gray-800/40' },
];

export const ConsequenceCalculator: React.FC = () => {
  const tasks = useTaskStore((s) => s.tasks);
  const settings = useSettingsStore((s) => s.settings);
  const today = getTodayYYYYMMDD();

  const [wastedHours, setWastedHours] = useState<number>(2);
  const [intendedCategory, setIntendedCategory] = useState<TaskCategory>('GATE');

  const result = useMemo(() => {
    return calculateWastedHoursConsequences({
      wastedHours,
      intendedCategory,
      tasks,
      settings,
      currentDate: today,
    });
  }, [wastedHours, intendedCategory, tasks, settings, today]);

  const {
    immediateBacklog,
    tomorrowImpact,
    sevenDayImpact,
    thirtyDayImpact,
    revisionBufferImpact,
    syllabusImpact,
    pyqMockImpact,
  } = result;

  return (
    <div className="space-y-6">
      {/* Question Prompt */}
      <div className="bg-gray-900/90 border border-red-500/30 rounded-2xl p-5 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/5 rounded-full blur-2xl pointer-events-none" />
        <p className="text-xs font-mono tracking-widest uppercase text-red-400 font-bold mb-1">
          OPPORTUNITY COST ENGINE
        </p>
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
          "If I waste <span className="text-red-400">{wastedHours}h</span> today, what does it cost?"
        </h2>
        <p className="text-xs text-gray-400 mt-1">
          Calculate the cascading fallout across your schedule, revision buffer, syllabus timeline, and PYQ practice.
        </p>
      </div>

      {/* Interactive Controls Card */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-5">
        {/* Hours Selector */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label htmlFor="hours-slider" className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Hours Wasted Today
            </label>
            <span className="text-2xl font-black font-mono text-red-400">
              {wastedHours} <span className="text-xs text-gray-500 font-normal">hours</span>
            </span>
          </div>

          {/* Slider */}
          <input
            id="hours-slider"
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={wastedHours}
            onChange={(e) => setWastedHours(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-red-500 focus:outline-none"
          />

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-2 mt-3">
            {HOUR_PRESETS.map((h) => (
              <button
                key={h}
                onClick={() => setWastedHours(h)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  wastedHours === h
                    ? 'bg-red-500 text-white shadow-md shadow-red-950/50 scale-105'
                    : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                {h}h
              </button>
            ))}
          </div>
        </div>

        {/* Intended Category Selector */}
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-2">
            Intended Category
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                onClick={() => setIntendedCategory(cat.key)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
                  intendedCategory === cat.key
                    ? `${cat.color} ring-1 ring-white/20 scale-[1.02]`
                    : 'border-gray-800 bg-gray-800/40 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Impact Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Revision Buffer Card */}
        <div className="bg-gray-900 border border-red-500/30 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-bold">
                Revision Buffer Loss
              </span>
              <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-red-500/20 text-red-300 border border-red-500/30">
                -{revisionBufferImpact.bufferConsumed}h
              </span>
            </div>
            <p className="text-2xl font-black font-mono text-white">
              {revisionBufferImpact.initialBuffer > 0 ? '+' : ''}{revisionBufferImpact.initialBuffer}h{' '}
              <span className="text-gray-500 text-lg">→</span>{' '}
              <span className={revisionBufferImpact.projectedBuffer < 0 ? 'text-red-400' : 'text-amber-400'}>
                {revisionBufferImpact.projectedBuffer > 0 ? '+' : ''}{revisionBufferImpact.projectedBuffer}h
              </span>
            </p>
          </div>
          <p className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-800/80">
            Burns <span className="text-white font-bold">{revisionBufferImpact.daysBufferLost} days</span> of your final GATE revision window before the exam.
          </p>
        </div>

        {/* Tomorrow's Overload Card */}
        <div className="bg-gray-900 border border-amber-500/30 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-bold">
                Tomorrow's Workload
              </span>
              <span className={`text-xs px-2 py-0.5 rounded font-mono font-bold ${
                tomorrowImpact.overloadHours > 0
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {tomorrowImpact.overloadHours > 0 ? `+${tomorrowImpact.overloadHours}h Overload` : 'Absorbable'}
              </span>
            </div>
            <p className="text-2xl font-black font-mono text-white">
              {tomorrowImpact.tomorrowRequired}h{' '}
              <span className="text-xs text-gray-500 font-normal">
                required (Cap: {tomorrowImpact.tomorrowCapacity.toFixed(1)}h)
              </span>
            </p>
          </div>
          <p className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-800/80">
            {tomorrowImpact.description}
          </p>
        </div>

        {/* Syllabus & Topic Delay */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-bold">
                Syllabus Timeline Shift
              </span>
              <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                +{syllabusImpact.delayDays} Days
              </span>
            </div>
            <p className="text-2xl font-black font-mono text-white">
              ~{syllabusImpact.topicsDelayed}{' '}
              <span className="text-sm font-normal text-gray-400">topics delayed</span>
            </p>
          </div>
          <p className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-800/80">
            {syllabusImpact.description}
          </p>
        </div>

        {/* PYQs & Mock Tests Postponed */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-bold">
                Practice Window Cost
              </span>
              <span className="text-xs px-2 py-0.5 rounded font-mono font-bold bg-purple-500/10 text-purple-300 border border-purple-500/30">
                ~{pyqMockImpact.pyqsPostponed} PYQs
              </span>
            </div>
            <p className="text-2xl font-black font-mono text-white">
              {pyqMockImpact.pyqsPostponed}{' '}
              <span className="text-sm font-normal text-gray-400">problems postponed</span>
            </p>
          </div>
          <p className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-800/80">
            {pyqMockImpact.description}
          </p>
        </div>
      </div>

      {/* Multi-Horizon Domino Timeline */}
      <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
          <span>⚡</span> Cascading Domino Ripple
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/40">
            <p className="text-red-400 font-bold uppercase mb-1">1. Today</p>
            <p className="text-gray-300 font-mono">+{immediateBacklog.addedBacklog}h study debt created immediately.</p>
          </div>
          <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/40">
            <p className="text-amber-400 font-bold uppercase mb-1">2. Tomorrow</p>
            <p className="text-gray-300 font-mono">
              {tomorrowImpact.overloadHours > 0
                ? `Forces +${tomorrowImpact.overloadHours}h overload into tomorrow.`
                : `Absorbs debt, eating into tomorrow's margin.`}
            </p>
          </div>
          <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/40">
            <p className="text-cyan-400 font-bold uppercase mb-1">3. Next 7 Days</p>
            <p className="text-gray-300 font-mono">+{sevenDayImpact.dailyExtraPaceNeeded}h/day extra required for a full week.</p>
          </div>
          <div className="bg-gray-800/60 rounded-xl p-3 border border-gray-700/40">
            <p className="text-purple-400 font-bold uppercase mb-1">4. 30 Days Out</p>
            <p className="text-gray-300 font-mono">{thirtyDayImpact.description}</p>
          </div>
        </div>
      </div>

      {/* Bottom Summary Callout */}
      <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-xs font-mono text-red-300 flex items-start gap-3">
        <span className="text-base">⚠</span>
        <div>
          <p className="font-bold uppercase tracking-wider text-red-400">Strict Opportunity Cost</p>
          <p className="mt-0.5 text-gray-300">{result.summaryStatement}</p>
        </div>
      </div>
    </div>
  );
};

export default ConsequenceCalculator;
