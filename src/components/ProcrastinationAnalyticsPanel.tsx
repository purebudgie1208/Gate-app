import React from 'react';
import { useCheckInStore } from '../store/checkInStore';
import { analyzeProcrastination, getDerailmentLabel } from '../core/domain/checkIn';
import type { ProcrastinationAnalytics } from '../core/types/checkIn';

const ProcrastinationAnalyticsPanel: React.FC = () => {
  const checkIns = useCheckInStore((s) => s.checkIns);
  const analytics: ProcrastinationAnalytics = analyzeProcrastination(checkIns);

  if (!analytics.hasSufficientData) {
    const remaining = 7 - analytics.totalCheckIns;
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">📊</span>
          <h2 className="text-sm font-bold tracking-wider text-gray-400 uppercase">
            Procrastination Analytics
          </h2>
        </div>
        <div className="text-center py-8 space-y-3">
          <div className="text-4xl">🔒</div>
          <p className="text-gray-400 text-sm">
            Need <span className="text-amber-400 font-bold">{remaining} more check-in{remaining !== 1 ? 's' : ''}</span> to surface patterns.
          </p>
          <p className="text-gray-600 text-xs">
            {analytics.totalCheckIns}/7 daily check-ins recorded
          </p>
          {/* Progress bar */}
          <div className="max-w-xs mx-auto bg-gray-800 rounded-full h-2 overflow-hidden">
            <div
              className="bg-amber-500/60 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (analytics.totalCheckIns / 7) * 100)}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // No missed tasks at all
  const hasMissedData = analytics.derailmentBreakdown.length > 0;

  if (!hasMissedData) {
    return (
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-xl">📊</span>
          <h2 className="text-sm font-bold tracking-wider text-gray-400 uppercase">
            Procrastination Analytics
          </h2>
          <span className="text-xs text-gray-600 font-mono">{analytics.totalCheckIns} check-ins</span>
        </div>
        <div className="text-center py-8 space-y-3">
          <div className="text-4xl">🎯</div>
          <p className="text-green-400 font-bold">Perfect track record!</p>
          <p className="text-gray-500 text-sm">No missed tasks recorded across {analytics.totalCheckIns} check-ins.</p>
        </div>
      </div>
    );
  }

  // Find max count for scaling the bar chart
  const maxCount = Math.max(...analytics.derailmentBreakdown.map((d) => d.count), 1);

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">📊</span>
          <h2 className="text-sm font-bold tracking-wider text-gray-400 uppercase">
            Procrastination Analytics
          </h2>
        </div>
        <span className="text-xs text-gray-600 font-mono">
          {analytics.totalCheckIns} check-ins analyzed
        </span>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Most Common Derailment */}
        {analytics.mostCommonDerailment && (
          <MetricCard
            label="Top Derailment"
            value={getDerailmentLabel(analytics.mostCommonDerailment.reason)}
            sub={`${analytics.mostCommonDerailment.pct}% of misses`}
            color="text-red-400"
            borderColor="border-red-500/30"
          />
        )}

        {/* Average Lost Time */}
        <MetricCard
          label="Avg Lost / Week"
          value={`${analytics.averageLostHoursPerWeek}h`}
          sub="hours wasted"
          color="text-amber-400"
          borderColor="border-amber-500/30"
        />

        {/* Most Dangerous Transition */}
        {analytics.mostDangerousTransition && (
          <MetricCard
            label="Danger Transition"
            value={analytics.mostDangerousTransition}
            sub="most common derail path"
            color="text-red-400"
            borderColor="border-red-500/30"
            smallValue
          />
        )}

        {/* Most Postponed Category */}
        {analytics.mostPostponedCategory && (
          <MetricCard
            label="Most Postponed"
            value={analytics.mostPostponedCategory.category}
            sub={`${analytics.mostPostponedCategory.count} times`}
            color="text-amber-400"
            borderColor="border-amber-500/30"
          />
        )}
      </div>

      {/* Derailment Breakdown Bar Chart */}
      <div className="space-y-3">
        <h3 className="text-xs text-gray-500 uppercase tracking-wider font-bold">
          Derailment Breakdown
        </h3>
        <div className="space-y-2">
          {analytics.derailmentBreakdown.map((entry) => {
            const pct = (entry.count / maxCount) * 100;
            return (
              <div key={entry.reason} className="space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">{entry.label}</span>
                  <span className="text-gray-500 font-mono">
                    {entry.count}× · {entry.totalLostHours}h lost
                  </span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${pct}%`,
                      background: getBarGradient(entry.count, maxCount),
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Average Backlog */}
      <div className="bg-gray-800/40 rounded-xl p-4 border border-gray-700/40 flex justify-between items-center">
        <span className="text-xs text-gray-500 uppercase tracking-wider">Avg Backlog Generated / Week</span>
        <span className={`text-lg font-bold font-mono ${analytics.averageBacklogPerWeek > 3 ? 'text-red-400' : analytics.averageBacklogPerWeek > 1 ? 'text-amber-400' : 'text-green-400'}`}>
          {analytics.averageBacklogPerWeek}h
        </span>
      </div>
    </div>
  );
};

// ─── Sub-components ────────────────────────────────────────────────────────────

interface MetricCardProps {
  label: string;
  value: string;
  sub: string;
  color: string;
  borderColor: string;
  smallValue?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, sub, color, borderColor, smallValue }) => (
  <div className={`bg-gray-800/40 rounded-xl p-3 border ${borderColor}`}>
    <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1.5">{label}</p>
    <p className={`${smallValue ? 'text-xs' : 'text-sm'} font-bold ${color} leading-tight`}>{value}</p>
    <p className="text-[10px] text-gray-600 mt-1">{sub}</p>
  </div>
);

function getBarGradient(count: number, max: number): string {
  const intensity = count / max;
  if (intensity > 0.7) return 'linear-gradient(90deg, #ef4444, #dc2626)';
  if (intensity > 0.4) return 'linear-gradient(90deg, #f59e0b, #d97706)';
  return 'linear-gradient(90deg, #6b7280, #4b5563)';
}

export default ProcrastinationAnalyticsPanel;
