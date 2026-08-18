import React, { useState } from 'react';
import type {
  TrajectoryPoint,
  TrajectoryScenarioType,
} from '../../core/types/trajectory';

interface BacklogTrajectoryChartProps {
  points: TrajectoryPoint[];
  selectedScenario: TrajectoryScenarioType;
  onSelectScenario: (scenario: TrajectoryScenarioType) => void;
}

const SCENARIOS: {
  type: TrajectoryScenarioType;
  label: string;
  color: string;
}[] = [
  { type: 'TARGET_PACE', label: '🎯 Target Pace', color: '#10b981' },
  { type: 'CURRENT_PACE', label: '📊 Current Pace', color: '#06b6d4' },
  { type: 'RECOVERING', label: '📈 Recovering', color: '#818cf8' },
  { type: 'CONTINUED_PROCRASTINATION', label: '⚠ Procrastination', color: '#f43f5e' },
];

export const BacklogTrajectoryChart: React.FC<BacklogTrajectoryChartProps> = ({
  points,
  selectedScenario,
  onSelectScenario,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!points || points.length === 0) return null;

  const width = 800;
  const height = 320;
  const padLeft = 60;
  const padRight = 35;
  const padTop = 30;
  const padBottom = 50;

  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;
  const maxDays = points[points.length - 1].daysFromToday || 1;

  let maxBacklog = 20;
  points.forEach((p) => {
    SCENARIOS.forEach((s) => {
      const val = p.backlogByScenario[s.type];
      if (val > maxBacklog) maxBacklog = val;
    });
  });

  const yMax = Math.ceil((maxBacklog + 10) / 20) * 20;
  const getX = (days: number) => padLeft + (days / maxDays) * chartWidth;
  const getY = (bl: number) => padTop + chartHeight - (bl / yMax) * chartHeight;

  const getPath = (scenario: TrajectoryScenarioType) => {
    return points
      .map((p, idx) => {
        const x = getX(p.daysFromToday);
        const y = getY(p.backlogByScenario[scenario]);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const yTicks: number[] = [];
  const step = yMax > 150 ? 50 : yMax > 60 ? 20 : 10;
  for (let v = 0; v <= yMax; v += step) {
    yTicks.push(v);
  }

  const milestonePoints = points.filter((p) => p.isMilestone || p.daysFromToday === 0 || p.daysFromToday === maxDays);
  const activePoint = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-5 shadow-2xl">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 mb-4 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-red-500/20 text-red-400 border border-red-500/30">
              Study Debt Accumulation
            </span>
            <h3 className="text-lg font-black text-white tracking-wide">
              BACKLOG / DEBT TRAJECTORY
            </h3>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            Projected compounding study debt under missed hours vs steady debt clearance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIOS.map((s) => {
            const isSelected = selectedScenario === s.type;
            return (
              <button
                key={s.type}
                onClick={() => onSelectScenario(s.type)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                  isSelected
                    ? 'border-white/40 bg-gray-800 text-white ring-2 ring-white/20'
                    : 'border-gray-800 bg-gray-900/60 text-gray-400 hover:text-white'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none overflow-visible">
          {/* Y-GRID */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#374151" strokeWidth="0.75" strokeDasharray="2,2" />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" fill="#9ca3af" fontSize="10" fontFamily="monospace">
                  {tick}h
                </text>
              </g>
            );
          })}

          {/* X-GRID */}
          {milestonePoints.map((p) => {
            const x = getX(p.daysFromToday);
            return (
              <g key={p.date}>
                <line x1={x} y1={padTop} x2={x} y2={height - padBottom} stroke="#374151" strokeWidth="0.5" strokeDasharray="2,2" />
                <text x={x} y={height - padBottom + 16} textAnchor="middle" fill="#9ca3af" fontSize="9.5" fontFamily="monospace">
                  {p.label}
                </text>
                <text x={x} y={height - padBottom + 28} textAnchor="middle" fill="#6b7280" fontSize="8" fontFamily="monospace">
                  {p.daysFromToday === 0 ? 'Today' : `+${p.daysFromToday}d`}
                </text>
              </g>
            );
          })}

          {/* SCENARIO LINES */}
          {SCENARIOS.map((s) => {
            const isSelected = selectedScenario === s.type;
            const d = getPath(s.type);

            return (
              <g key={s.type}>
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={isSelected ? 3.5 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isSelected ? 1 : 0.65}
                />
                {milestonePoints.map((p) => (
                  <circle
                    key={`${s.type}-${p.date}`}
                    cx={getX(p.daysFromToday)}
                    cy={getY(p.backlogByScenario[s.type])}
                    r={isSelected ? 4 : 2.5}
                    fill={s.color}
                    stroke="#111827"
                    strokeWidth="1.5"
                  />
                ))}
              </g>
            );
          })}

          {/* HOVER BARS */}
          {points.map((p, idx) => {
            const x = getX(p.daysFromToday);
            const colWidth = chartWidth / points.length;
            return (
              <rect
                key={`h-bl-${p.date}`}
                x={x - colWidth / 2}
                y={padTop}
                width={colWidth}
                height={chartHeight}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
                className="cursor-crosshair"
              />
            );
          })}

          {activePoint && (
            <line
              x1={getX(activePoint.daysFromToday)}
              y1={padTop}
              x2={getX(activePoint.daysFromToday)}
              y2={height - padBottom}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
          )}
        </svg>
      </div>

      {/* TOOLTIP */}
      {activePoint ? (
        <div className="mt-3 p-3 bg-gray-950/90 border border-gray-700/80 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-mono text-cyan-400 font-bold">{activePoint.label}</span>
            <span className="text-gray-400 ml-2">({activePoint.date})</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {SCENARIOS.map((s) => {
              const val = activePoint.backlogByScenario[s.type];
              return (
                <div key={s.type} className="flex items-center gap-1.5 font-mono">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-gray-300">{s.label.split(' ')[1]}:</span>
                  <span className={`font-bold ${val > 20 ? 'text-red-400' : val > 0 ? 'text-amber-400' : 'text-green-400'}`}>
                    {val.toFixed(1)}h debt
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-3 py-2 px-3 text-center text-xs text-gray-500 font-mono italic">
          Hover over timeline points to inspect backlog debt compounding.
        </div>
      )}
    </div>
  );
};

export default BacklogTrajectoryChart;
