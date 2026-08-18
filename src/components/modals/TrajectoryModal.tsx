import { useState } from 'react';
import { useTaskStore } from '../../store/taskStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useDailyRecordStore } from '../../store/dailyRecordStore';
import { getTodayYYYYMMDD } from '../../core/domain/date';
import { calculateTotalBacklog } from '../../core/domain/backlog';
import {
  getTrajectoryAverages,
  generateTimelineTrajectoryData,
  DEFAULT_EXAM_DATE,
  SCENARIO_TYPES,
} from '../../core/domain/trajectory';
import type { TrajectoryScenarioType } from '../../core/types/trajectory';
import RevisionBufferChart from '../charts/RevisionBufferChart';
import SyllabusCoverageChart from '../charts/SyllabusCoverageChart';
import BacklogTrajectoryChart from '../charts/BacklogTrajectoryChart';
import CapacityVsWorkloadChart from '../charts/CapacityVsWorkloadChart';
import WeeklyHoursChart from '../charts/WeeklyHoursChart';
import { useModalFocusTrap } from './useModalFocusTrap';

interface TrajectoryModalProps {
  onClose: () => void;
}

type ChartTab =
  | 'REVISION_BUFFER'
  | 'SYLLABUS_COVERAGE'
  | 'BACKLOG_TRAJECTORY'
  | 'CAPACITY_WORKLOAD'
  | 'WEEKLY_HOURS';

const TABS: { id: ChartTab; label: string; icon: string }[] = [
  { id: 'REVISION_BUFFER', label: 'Revision Buffer', icon: '📈' },
  { id: 'SYLLABUS_COVERAGE', label: 'Syllabus Coverage', icon: '📚' },
  { id: 'BACKLOG_TRAJECTORY', label: 'Backlog / Debt', icon: '⏳' },
  { id: 'CAPACITY_WORKLOAD', label: 'Capacity vs. Workload', icon: '⚖' },
  { id: 'WEEKLY_HOURS', label: 'Weekly Breakdown', icon: '📊' },
];

const TrajectoryModal = ({ onClose }: TrajectoryModalProps) => {
  const tasks = useTaskStore((s) => s.tasks);
  const settings = useSettingsStore((s) => s.settings);
  const records = useDailyRecordStore((s) => s.records);
  const today = getTodayYYYYMMDD();

  const [activeTab, setActiveTab] = useState<ChartTab>('REVISION_BUFFER');
  const [selectedScenario, setSelectedScenario] = useState<TrajectoryScenarioType>('TARGET_PACE');
  const containerRef = useModalFocusTrap(onClose);

  // Domain calculations
  const currentBacklog = calculateTotalBacklog(tasks, today);
  const averages = getTrajectoryAverages(records);
  const timelineData = generateTimelineTrajectoryData(
    records,
    settings,
    today,
    currentBacklog,
    DEFAULT_EXAM_DATE
  );

  const scenarioResult = timelineData.scenarios[selectedScenario];

  return (
    <div
      className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="trajectory-modal-title"
        className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-6xl relative max-h-[92vh] overflow-y-auto shadow-2xl space-y-6"
      >
        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          aria-label="Close trajectory modal"
          className="absolute top-4 right-4 text-gray-500 hover:text-white text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
        >
          ✕
        </button>

        {/* HEADER */}
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              STAGE 8 // TRAJECTORY VISUALIZATION
            </span>
          </div>
          <h2 id="trajectory-modal-title" className="text-2xl md:text-3xl font-black text-white mt-1">
            Preparation Trajectory &amp; Revision Forecast
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-mono">
            Deterministic multi-scenario forecasting from Today to GATE 2027 (Feb 6, 2027)
          </p>
        </div>

        {/* MOVING AVERAGES STUDY PACE */}
        <div className="bg-gray-800/60 border border-gray-700/80 rounded-xl p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
            Recorded Study Pace (Moving Averages)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <AverageCard label="7-Day Moving Avg" data={averages.sevenDay} />
            <AverageCard label="14-Day Moving Avg" data={averages.fourteenDay} />
            <AverageCard label="30-Day Moving Avg" data={averages.thirtyDay} />
          </div>
        </div>

        {/* CHART TAB SELECTOR */}
        <div>
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-800 pb-2">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-pressed={activeTab === tab.id}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border focus:outline-none focus:ring-2 focus:ring-cyan-500 ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-md shadow-cyan-950/40'
                      : 'bg-gray-850 border-gray-800 text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ACTIVE VISUALIZATION PANEL */}
        <div>
          {activeTab === 'REVISION_BUFFER' && (
            <RevisionBufferChart
              points={timelineData.points}
              zeroCrossings={timelineData.zeroCrossings}
              selectedScenario={selectedScenario}
              onSelectScenario={setSelectedScenario}
            />
          )}

          {activeTab === 'SYLLABUS_COVERAGE' && (
            <SyllabusCoverageChart
              points={timelineData.points}
              selectedScenario={selectedScenario}
              onSelectScenario={setSelectedScenario}
            />
          )}

          {activeTab === 'BACKLOG_TRAJECTORY' && (
            <BacklogTrajectoryChart
              points={timelineData.points}
              selectedScenario={selectedScenario}
              onSelectScenario={setSelectedScenario}
            />
          )}

          {activeTab === 'CAPACITY_WORKLOAD' && (
            <CapacityVsWorkloadChart metrics={timelineData.capacityWorkload} />
          )}

          {activeTab === 'WEEKLY_HOURS' && (
            <WeeklyHoursChart distribution={timelineData.weeklyDistribution} />
          )}
        </div>

        {/* SCENARIO SUMMARY & MILESTONES TABLE */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 pb-3 border-b border-gray-800">
            <div>
              <p className="text-xs text-gray-400 font-mono uppercase">Scenario Milestones</p>
              <h3 className="text-base font-bold text-white mt-0.5">{scenarioResult.label}</h3>
              <p className="text-xs text-gray-400 mt-0.5">{scenarioResult.description}</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {SCENARIO_TYPES.map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedScenario(s)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all border ${
                    selectedScenario === s
                      ? 'bg-white/10 text-white border-white/30'
                      : 'bg-gray-800/40 text-gray-500 border-gray-800 hover:text-gray-300'
                  }`}
                >
                  {s === 'TARGET_PACE' && 'Target'}
                  {s === 'CURRENT_PACE' && 'Current'}
                  {s === 'RECOVERING' && 'Recovery'}
                  {s === 'CONTINUED_PROCRASTINATION' && 'Procrastination'}
                </button>
              ))}
            </div>
          </div>

          {/* TABLE */}
          <div className="border border-gray-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-gray-800/90 text-gray-400 uppercase tracking-wider border-b border-gray-700">
                  <tr>
                    <th className="py-3 px-4">Milestone</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Timeline</th>
                    <th className="py-3 px-4">GATE Hours</th>
                    <th className="py-3 px-4">Syllabus %</th>
                    <th className="py-3 px-4">Debt / Backlog</th>
                    <th className="py-3 px-4">Revision Buffer</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 bg-gray-900/60">
                  {scenarioResult.milestones.map((m, idx) => {
                    const isLost = m.isRevisionWindowLost;
                    const isFinal = idx === scenarioResult.milestones.length - 1;

                    return (
                      <tr
                        key={m.milestoneName}
                        className={`transition-colors ${
                          isFinal
                            ? 'bg-gray-800/40 font-bold'
                            : isLost
                            ? 'bg-red-500/5 hover:bg-red-500/10'
                            : 'hover:bg-gray-800/30'
                        }`}
                      >
                        <td className="py-3 px-4 font-sans font-bold text-white flex items-center gap-2">
                          {isFinal && '🏁 '}
                          {m.milestoneName}
                        </td>
                        <td className="py-3 px-4 text-gray-300">{m.targetDate}</td>
                        <td className="py-3 px-4 text-gray-400">
                          {m.daysFromToday === 0 ? 'Today' : `+${m.daysFromToday}d`}
                        </td>
                        <td className="py-3 px-4 text-cyan-400 font-bold">
                          {m.projectedGateHoursCompleted.toFixed(0)}h
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={
                              m.projectedSyllabusCoveragePct >= 90
                                ? 'text-green-400'
                                : m.projectedSyllabusCoveragePct >= 60
                                ? 'text-amber-400'
                                : 'text-red-400'
                            }
                          >
                            {m.projectedSyllabusCoveragePct.toFixed(0)}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-red-400 font-semibold">
                          {m.projectedBacklogHours > 0 ? `${m.projectedBacklogHours.toFixed(1)}h` : '0h'}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-bold ${
                              m.projectedRevisionBufferHours > 50
                                ? 'text-green-400'
                                : m.projectedRevisionBufferHours > 0
                                ? 'text-amber-400'
                                : 'text-red-400'
                            }`}
                          >
                            {m.projectedRevisionBufferHours > 0 ? '+' : ''}
                            {m.projectedRevisionBufferHours.toFixed(0)}h
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {isLost ? (
                            <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30 text-[10px] font-bold">
                              REVISION WINDOW LOST
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-green-500/20 text-green-400 border border-green-500/30 text-[10px] font-bold">
                              ON TRACK
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* FOOTER DISCLAIMER */}
        <p className="text-xs text-gray-500 italic text-center">
          "This is a planning and consequence projection model, not a guarantee or prediction of your actual GATE rank."
        </p>
      </div>
    </div>
  );
};

const AverageCard = ({
  label,
  data,
}: {
  label: string;
  data: {
    hasSufficientData: boolean;
    gateHoursPerDay: number;
    completedHoursPerDay: number;
    completionRate: number;
    backlogGeneratedPerDay: number;
  };
}) => {
  if (!data.hasSufficientData) {
    return (
      <div className="bg-gray-900/80 border border-gray-800 rounded-lg p-3">
        <p className="text-xs text-gray-400 font-semibold mb-1">{label}</p>
        <p className="text-xs text-amber-400/90 font-mono">Insufficient historical data</p>
        <p className="text-[10px] text-gray-600 mt-1">
          Requires at least 3 daily study logs. Trends calibrate as you log study days.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/80 border border-gray-800 rounded-lg p-3">
      <p className="text-xs text-gray-400 font-semibold mb-1">{label}</p>
      <div className="flex justify-between items-baseline">
        <span className="text-xl font-bold font-mono text-cyan-400">
          {data.gateHoursPerDay}h
        </span>
        <span className="text-xs text-gray-400 font-mono">
          {(data.completionRate * 100).toFixed(0)}% completion
        </span>
      </div>
      <p className="text-[10px] text-gray-500 mt-1">
        Avg completed: {data.completedHoursPerDay}h/day · Missed: +{data.backlogGeneratedPerDay}h/day
      </p>
    </div>
  );
};

export default TrajectoryModal;

