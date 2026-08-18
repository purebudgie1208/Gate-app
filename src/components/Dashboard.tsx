import { useState } from 'react';
import { useTaskStore } from '../store/taskStore';
import { useSettingsStore } from '../store/settingsStore';
import { useCheckInStore } from '../store/checkInStore';
import { useSubjectStore } from '../store/subjectStore';
import { getTodayYYYYMMDD } from '../core/domain/date';
import { calculateTotalBacklog } from '../core/domain/backlog';
import {
  calculateDailyStudyCapacity,
  calculateRevisionBuffer,
  calculateTotalAvailableGateHours,
  getBufferHealthLabel,
} from '../core/domain/capacity';
import { calculateModelledPreparationRisk } from '../core/domain/risk';
import Countdown from './Countdown';
import TaskManager from './TaskManager';
import BacklogCard from './BacklogCard';
import RevisionBufferCard from './RevisionBufferCard';
import PreparationRiskCard from './PreparationRiskCard';
import ProcrastinationAnalyticsPanel from './ProcrastinationAnalyticsPanel';
import SimulationModal from './modals/SimulationModal';
import SettingsModal from './modals/SettingsModal';
import SubjectTracker from './SubjectTracker';
import FocusMode from './FocusMode';
import DataManagementModal from './modals/DataManagementModal';
import TrajectoryModal from './modals/TrajectoryModal';
import DailyCheckInModal from './modals/DailyCheckInModal';

const GATE_EXAM_DATE = '2027-02-06';

const Dashboard = () => {
  const tasks = useTaskStore((s) => s.tasks);
  const settings = useSettingsStore((s) => s.settings);
  const subjectProgress = useSubjectStore((s) => s.progress);
  const checkIns = useCheckInStore((s) => s.checkIns);
  const today = getTodayYYYYMMDD();

  const [showSim, setShowSim] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSubjects, setShowSubjects] = useState(false);
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [showDataModal, setShowDataModal] = useState(false);
  const [showTrajectoryModal, setShowTrajectoryModal] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);

  const hasCheckedInToday = useCheckInStore((s) => s.hasCheckedInToday());

  // Domain calculations
  const backlog = calculateTotalBacklog(tasks, today);
  const dailyCapacity = calculateDailyStudyCapacity(settings);
  const availableGateHours = calculateTotalAvailableGateHours(tasks, settings, today, GATE_EXAM_DATE);
  const revisionBuffer = calculateRevisionBuffer(availableGateHours, settings.totalRemainingGateHours);
  const bufferLabel = getBufferHealthLabel(revisionBuffer);

  // Modelled Preparation Risk (Stage 12)
  const preparationRisk = calculateModelledPreparationRisk({
    tasks,
    settings,
    subjectProgress,
    checkIns,
    today,
    examDate: GATE_EXAM_DATE,
  });

  // Today's hours
  const todayTasks = tasks.filter((t) => t.date === today);
  const plannedHours = todayTasks.reduce((s, t) => s + t.estimatedHours, 0);
  const completedHours = todayTasks.reduce((s, t) => (t.completed ? s + t.estimatedHours : s), 0);
  const remainingHours = plannedHours - completedHours;

  const bufferColor =
    bufferLabel === 'HEALTHY'
      ? 'text-green-400'
      : bufferLabel === 'WARNING'
      ? 'text-amber-400'
      : 'text-red-400';

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Screen-reader-only live region announcing dynamic status changes */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        Today: {remainingHours.toFixed(1)}h remaining of {plannedHours.toFixed(1)}h planned.
        Backlog: {backlog.toFixed(1)}h.
        Buffer: {revisionBuffer > 0 ? '+' : ''}{revisionBuffer.toFixed(0)}h — {bufferLabel}.
        Risk: {preparationRisk.overallScore.toFixed(0)}/100 {preparationRisk.state}.
      </div>
      {/* HEADER */}
      <header className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            GATE <span className="text-green-400">WAR ROOM</span>
          </h1>
          <p className="text-gray-500 mt-1 text-xs tracking-widest uppercase font-mono">
            Personal Study Consequence Engine · 2027
          </p>
        </div>
        <div className="flex flex-col items-start lg:items-end gap-2 w-full lg:w-auto">
          <Countdown />
          <nav aria-label="App controls" className="flex flex-wrap gap-2 mt-1">
            <button
              id="btn-settings"
              onClick={() => setShowSettings(true)}
              aria-label="Open settings"
              className="px-3 py-1.5 text-xs font-semibold tracking-wider border border-gray-700 rounded-md text-gray-400 hover:border-gray-500 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950"
            >
              ⚙ SETTINGS
            </button>
            <button
              id="btn-subjects"
              onClick={() => setShowSubjects(!showSubjects)}
              aria-label={showSubjects ? 'Hide syllabus tracker' : 'Show syllabus tracker'}
              aria-expanded={showSubjects}
              className="px-3 py-1.5 text-xs font-semibold tracking-wider border border-gray-700 rounded-md text-gray-400 hover:border-gray-500 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950"
            >
              📚 {showSubjects ? 'HIDE SYLLABUS' : 'SYLLABUS'}
            </button>
            <button
              id="btn-backup"
              onClick={() => setShowDataModal(true)}
              aria-label="Open backup and reset data"
              className="px-3 py-1.5 text-xs font-semibold tracking-wider border border-gray-700 rounded-md text-gray-400 hover:border-gray-500 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950"
            >
              💾 BACKUP / RESET
            </button>
          </nav>
        </div>
      </header>

      {/* SITUATION AT A GLANCE — answers the 5 key questions instantly */}
      <div
        aria-live="polite"
        aria-atomic="true"
        aria-label="Current study situation summary"
        className="sr-only"
      >
        {`${remainingHours.toFixed(1)} hours remaining today out of ${plannedHours.toFixed(1)} planned.
          Backlog: ${backlog.toFixed(1)} hours.
          Revision buffer: ${revisionBuffer.toFixed(0)} hours — ${bufferLabel}.
          Preparation risk: ${preparationRisk.overallScore.toFixed(0)} out of 100 — ${preparationRisk.state}.`}
      </div>

      {/* STATS ROW */}
      <section aria-label="Today's study statistics" className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
        <StatCard
          label="Daily Capacity"
          value={`${dailyCapacity.toFixed(1)}h`}
          sub="sustainable study/day"
          color="text-cyan-400"
        />
        <StatCard
          label="Planned Today"
          value={`${plannedHours.toFixed(1)}h`}
          sub={`${completedHours.toFixed(1)}h completed`}
          color="text-white"
        />
        <StatCard
          label="Remaining Today"
          value={`${remainingHours.toFixed(1)}h`}
          sub={remainingHours > 0 ? 'still to complete' : 'all done!'}
          color={remainingHours > 0 ? 'text-amber-400' : 'text-green-400'}
        />
        <StatCard
          label="Revision Buffer"
          value={`${revisionBuffer > 0 ? '+' : ''}${revisionBuffer.toFixed(0)}h`}
          sub={bufferLabel}
          color={bufferColor}
        />
      </section>

      {/* CORE WAR ROOM COMMAND CARDS (DEBT, BUFFER, RISK) */}
      <section aria-label="Key preparation metrics" className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-6">
        <BacklogCard backlogHours={backlog} tasks={tasks} today={today} />
        <RevisionBufferCard
          revisionBuffer={revisionBuffer}
          bufferLabel={bufferLabel}
          availableGateHours={availableGateHours}
          remainingGateWork={settings.totalRemainingGateHours}
        />
        <PreparationRiskCard risk={preparationRisk} />
      </section>

      {/* ACTION BUTTONS */}
      <section aria-label="Quick actions" className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
        <button
          id="btn-consequences"
          onClick={() => setShowSim(true)}
          aria-label="Show consequences of procrastination"
          className="w-full py-3 sm:py-4 rounded-xl font-bold text-xs sm:text-sm tracking-wide border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/60 transition-all duration-200 flex items-center justify-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-gray-950"
        >
          <span aria-hidden="true">⚠</span>
          <span>CONSEQUENCES</span>
        </button>
        <button
          id="btn-protect"
          onClick={() => setShowFocusMode(true)}
          aria-label="Start a focus session now"
          className="w-full py-3 sm:py-4 rounded-xl font-bold text-xs sm:text-sm tracking-wide border border-green-500/40 bg-green-500/10 text-green-400 hover:bg-green-500/20 hover:border-green-500/60 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-lg shadow-green-950/30 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950"
        >
          <span aria-hidden="true">🎯</span>
          <span>START NOW</span>
        </button>
        <button
          id="btn-trajectory"
          onClick={() => setShowTrajectoryModal(true)}
          aria-label="View study trajectory and forecasts"
          className="w-full py-3 sm:py-4 rounded-xl font-bold text-xs sm:text-sm tracking-wide border border-cyan-500/40 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-500/60 transition-all duration-200 flex items-center justify-center gap-1.5 shadow-lg shadow-cyan-950/30 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-offset-2 focus:ring-offset-gray-950"
        >
          <span aria-hidden="true">📈</span>
          <span>TRAJECTORY</span>
        </button>
        <button
          id="btn-checkin"
          onClick={() => setShowCheckIn(true)}
          aria-label={hasCheckedInToday ? 'Daily check-in already submitted' : 'Submit daily check-in — pending'}
          className={`w-full py-3 sm:py-4 rounded-xl font-bold text-xs sm:text-sm tracking-wide border transition-all duration-200 flex items-center justify-center gap-1.5 relative focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-950 ${
            hasCheckedInToday
              ? 'border-gray-700 bg-gray-800/50 text-gray-500 hover:bg-gray-800 hover:text-gray-300 focus:ring-gray-500'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 hover:border-amber-500/60 shadow-lg shadow-amber-950/30 focus:ring-amber-500'
          }`}
        >
          <span aria-hidden="true">📝</span>
          <span>CHECK-IN</span>
          {!hasCheckedInToday && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-3 h-3 bg-amber-500 rounded-full animate-pulse"
            />
          )}
        </button>
      </section>

      {/* TASK MANAGER (STAGE 1) */}
      <TaskManager />

      {/* SUBJECT TRACKER (STAGE 5) */}
      {showSubjects && <SubjectTracker />}

      {/* PROCRASTINATION ANALYTICS (STAGE 9) */}
      <div className="space-y-3">
        <button
          id="btn-analytics"
          onClick={() => setShowAnalytics(!showAnalytics)}
          aria-expanded={showAnalytics}
          aria-controls="analytics-panel"
          className="flex items-center gap-2 text-xs font-semibold tracking-wider text-gray-500 hover:text-gray-300 transition-colors uppercase focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:ring-offset-gray-950 rounded"
        >
          <span aria-hidden="true" className="text-sm">{showAnalytics ? '▼' : '▶'}</span>
          <span aria-hidden="true">📊</span> Procrastination Analytics
        </button>
        {showAnalytics && (
          <div id="analytics-panel">
            <ProcrastinationAnalyticsPanel />
          </div>
        )}
      </div>

      {/* MODALS */}
      {showSim && <SimulationModal onClose={() => setShowSim(false)} />}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showFocusMode && <FocusMode onClose={() => setShowFocusMode(false)} />}
      {showDataModal && <DataManagementModal onClose={() => setShowDataModal(false)} />}
      {showTrajectoryModal && <TrajectoryModal onClose={() => setShowTrajectoryModal(false)} />}
      {showCheckIn && <DailyCheckInModal onClose={() => setShowCheckIn(false)} />}
    </div>
  );
};

interface StatCardProps {
  label: string;
  value: string;
  sub: string;
  color?: string;
}

const StatCard = ({ label, value, sub, color = 'text-white' }: StatCardProps) => (
  <div
    className="bg-gray-900 border border-gray-800 rounded-xl p-4"
    aria-label={`${label}: ${value} — ${sub}`}
  >
    <p className="text-xs text-gray-500 tracking-widest uppercase mb-2">{label}</p>
    <p className={`text-3xl font-bold font-mono ${color}`} aria-hidden="true">{value}</p>
    <p className="text-xs text-gray-600 mt-1" aria-hidden="true">{sub}</p>
  </div>
);

export default Dashboard;
