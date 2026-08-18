import { useState } from 'react';
import { useTaskStore } from '../../store/taskStore';
import { useSettingsStore } from '../../store/settingsStore';
import { getTodayYYYYMMDD } from '../../core/domain/date';
import { simulateConsequences, getScenarioLabel } from '../../core/domain/simulation';
import type { SimulationResult, SimulationScenario } from '../../core/types/simulation';
import ConsequenceCalculator from '../ConsequenceCalculator';
import { useModalFocusTrap } from './useModalFocusTrap';

interface SimulationModalProps {
  onClose: () => void;
}

type ModalTab = 'CALCULATOR' | 'SCENARIOS';

const SCENARIOS: SimulationScenario[] = [
  'PROTECT_TODAY',
  'SKIP_1_DAY',
  'SKIP_3_DAYS',
  'SKIP_7_DAYS',
  'SKIP_14_DAYS',
];

const SimulationModal = ({ onClose }: SimulationModalProps) => {
  const tasks = useTaskStore((s) => s.tasks);
  const settings = useSettingsStore((s) => s.settings);
  const today = getTodayYYYYMMDD();

  const [activeTab, setActiveTab] = useState<ModalTab>('CALCULATOR');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [activeScenario, setActiveScenario] = useState<SimulationScenario | null>(null);
  const containerRef = useModalFocusTrap(onClose);

  const run = (scenario: SimulationScenario) => {
    setActiveScenario(scenario);
    setResult(simulateConsequences({ tasks, settings, currentDate: today }, scenario));
  };

  const fmt = (n: number, signed = false) =>
    `${signed && n > 0 ? '+' : ''}${n.toFixed(1)}h`;

  const changeColor = (n: number, invertGood = false) => {
    if (n === 0) return 'text-gray-400';
    const good = invertGood ? n < 0 : n > 0;
    return good ? 'text-green-400' : 'text-red-400';
  };

  return (
    <div
      className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="simulation-modal-title"
        className="bg-gray-900 border border-gray-700/80 rounded-2xl p-6 w-full max-w-3xl relative max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close consequence engine"
          className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          ✕
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <span aria-hidden="true" className="p-2 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-lg">
            ⚠
          </span>
          <div>
            <h2 id="simulation-modal-title" className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Consequence &amp; Fallout Engine
            </h2>
            <p className="text-xs text-gray-400">
              Measure the true opportunity cost and future workload created by procrastination.
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-800 mb-6 gap-2" role="tablist">
          <button
            role="tab"
            aria-selected={activeTab === 'CALCULATOR'}
            onClick={() => setActiveTab('CALCULATOR')}
            className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-all border-b-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
              activeTab === 'CALCULATOR'
                ? 'border-red-500 text-red-400 bg-red-500/5'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            ⚡ "If I Waste X Hours" Calculator
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'SCENARIOS'}
            onClick={() => setActiveTab('SCENARIOS')}
            className={`pb-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-all border-b-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
              activeTab === 'SCENARIOS'
                ? 'border-red-500 text-red-400 bg-red-500/5'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            📅 Multi-Day Skip Simulator
          </button>
        </div>

        {/* Tab 1: Stage 10 Consequence Calculator */}
        {activeTab === 'CALCULATOR' && <ConsequenceCalculator />}

        {/* Tab 2: Stage 4 Multi-Day Skip Simulator */}
        {activeTab === 'SCENARIOS' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-300 mb-1">
                Select Macro Skip Scenario
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Simulate what happens if you protect today or skip blocks of consecutive study days.
              </p>

              {/* Scenario Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {SCENARIOS.map((s) => {
                  const isProtect = s === 'PROTECT_TODAY';
                  const isActive = activeScenario === s;
                  return (
                    <button
                      key={s}
                      id={`sim-btn-${s}`}
                      onClick={() => run(s)}
                      aria-pressed={isActive}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all duration-150 border focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 ${
                        isActive
                          ? isProtect
                            ? 'border-green-500 bg-green-500/30 text-green-300 shadow-md shadow-green-950/40 focus:ring-green-500'
                            : 'border-red-500 bg-red-500/30 text-red-300 shadow-md shadow-red-950/40 focus:ring-red-500'
                          : isProtect
                          ? 'border-green-500/30 bg-green-500/10 text-green-400 hover:bg-green-500/20 focus:ring-green-500'
                          : 'border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 focus:ring-red-500'
                      }`}
                    >
                      {getScenarioLabel(s)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scenario Results */}
            {result && (
              <div className="bg-gray-800/80 border border-gray-700 rounded-xl p-5 space-y-4 shadow-lg">
                <h3 className="font-bold text-base text-white">{result.description}</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Backlog */}
                  <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Backlog</p>
                    <p className="font-mono text-sm text-white">
                      {fmt(result.initialBacklog)} → <span className="font-bold">{fmt(result.projectedBacklog)}</span>
                    </p>
                    <p className={`text-sm font-bold mt-1 ${changeColor(result.backlogChange, true)}`}>
                      {fmt(result.backlogChange, true)}
                    </p>
                  </div>

                  {/* Revision Buffer */}
                  <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
                    <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Revision Buffer</p>
                    <p className="font-mono text-sm text-white">
                      {fmt(result.initialRevisionBuffer)} → <span className="font-bold">{fmt(result.projectedRevisionBuffer)}</span>
                    </p>
                    <p className={`text-sm font-bold mt-1 ${changeColor(result.revisionBufferChange)}`}>
                      {fmt(result.revisionBufferChange, true)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-gray-400 italic">
                  This is a projection based on your configured assumptions. Not a prediction of your GATE rank.
                </p>
              </div>
            )}

            {!result && (
              <div className="text-center py-10 bg-gray-800/30 rounded-xl border border-gray-800/60 text-gray-500">
                <p className="text-3xl mb-2" aria-hidden="true">📊</p>
                <p className="text-xs uppercase tracking-wider font-mono">Select a scenario above to simulate impact</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SimulationModal;

