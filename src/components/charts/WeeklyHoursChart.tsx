import React from 'react';
import type { WeeklyStudyDistribution } from '../../core/types/trajectory';

interface WeeklyHoursChartProps {
  distribution: WeeklyStudyDistribution;
}

export const WeeklyHoursChart: React.FC<WeeklyHoursChartProps> = ({ distribution }) => {
  const total = 168; // hours in a week

  const segments = [
    {
      label: 'GATE Core Study',
      hours: distribution.gateHours,
      pct: (distribution.gateHours / total) * 100,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
      borderColor: 'border-emerald-500/40',
      sub: `${(distribution.gateHours / 7).toFixed(1)}h/day sustainable target`,
    },
    {
      label: 'Sleep & Recovery',
      hours: distribution.sleepHours,
      pct: (distribution.sleepHours / total) * 100,
      color: 'bg-indigo-500',
      textColor: 'text-indigo-400',
      borderColor: 'border-indigo-500/40',
      sub: `${(distribution.sleepHours / 7).toFixed(1)}h/night essential rest`,
    },
    {
      label: 'Fixed Commitments',
      hours: distribution.otherFixedHours,
      pct: (distribution.otherFixedHours / total) * 100,
      color: 'bg-amber-500',
      textColor: 'text-amber-400',
      borderColor: 'border-amber-500/40',
      sub: 'College, Gym & Mandatory duties',
    },
    {
      label: 'Buffer / Flex Margin',
      hours: distribution.freeMarginHours,
      pct: (distribution.freeMarginHours / total) * 100,
      color: 'bg-cyan-500',
      textColor: 'text-cyan-400',
      borderColor: 'border-cyan-500/40',
      sub: 'Buffer margin for life variance',
    },
  ];

  return (
    <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-5 shadow-2xl space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
            168-Hour Time Budget
          </span>
          <h3 className="text-lg font-black text-white tracking-wide">
            WEEKLY STUDY HOURS &amp; CAPACITY BREAKDOWN
          </h3>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">
          Deterministic weekly time budget ensuring your study capacity is physically sustainable without burnout.
        </p>
      </div>

      {/* HORIZONTAL STACKED BAR */}
      <div>
        <div className="flex justify-between text-xs font-mono text-gray-400 mb-2">
          <span>Weekly Time Utilization</span>
          <span>168 Hours Total</span>
        </div>
        <div className="w-full h-8 bg-gray-950 rounded-xl overflow-hidden flex border border-gray-700/80 p-0.5 gap-0.5 shadow-inner">
          {segments.map((s) => (
            <div
              key={s.label}
              className={`${s.color} h-full first:rounded-l-lg last:rounded-r-lg transition-all duration-300 relative group flex items-center justify-center`}
              style={{ width: `${s.pct}%` }}
              title={`${s.label}: ${s.hours}h (${s.pct.toFixed(1)}%)`}
            >
              {s.pct > 8 && (
                <span className="text-[10px] font-bold text-gray-950 font-mono select-none truncate px-1">
                  {s.hours}h
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {segments.map((s) => (
          <div
            key={s.label}
            className={`bg-gray-950/80 border ${s.borderColor} rounded-xl p-4 flex flex-col justify-between`}
          >
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{s.label}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className={`text-2xl font-black font-mono ${s.textColor}`}>{s.hours}h</span>
                <span className="text-xs text-gray-500 font-mono">/ week ({s.pct.toFixed(0)}%)</span>
              </div>
            </div>
            <p className="text-[11px] text-gray-500 mt-2 font-mono">{s.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WeeklyHoursChart;
