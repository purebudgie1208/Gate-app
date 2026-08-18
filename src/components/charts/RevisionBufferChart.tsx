import React, { useState } from 'react';
import type {
  TrajectoryPoint,
  TrajectoryScenarioType,
  ZeroCrossingInfo,
} from '../../core/types/trajectory';

interface RevisionBufferChartProps {
  points: TrajectoryPoint[];
  zeroCrossings: Record<TrajectoryScenarioType, ZeroCrossingInfo>;
  selectedScenario: TrajectoryScenarioType;
  onSelectScenario: (scenario: TrajectoryScenarioType) => void;
}

const SCENARIOS: {
  type: TrajectoryScenarioType;
  label: string;
  color: string;
  stroke: string;
  bgBadge: string;
}[] = [
  {
    type: 'TARGET_PACE',
    label: '🎯 Target Pace',
    color: '#10b981',
    stroke: 'stroke-emerald-400',
    bgBadge: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
  },
  {
    type: 'CURRENT_PACE',
    label: '📊 Current Pace',
    color: '#06b6d4',
    stroke: 'stroke-cyan-400',
    bgBadge: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300',
  },
  {
    type: 'RECOVERING',
    label: '📈 Recovering',
    color: '#818cf8',
    stroke: 'stroke-indigo-400',
    bgBadge: 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300',
  },
  {
    type: 'CONTINUED_PROCRASTINATION',
    label: '⚠ Procrastination',
    color: '#f43f5e',
    stroke: 'stroke-rose-400',
    bgBadge: 'bg-rose-500/20 border-rose-500/40 text-rose-300',
  },
];

export const RevisionBufferChart: React.FC<RevisionBufferChartProps> = ({
  points,
  zeroCrossings,
  selectedScenario,
  onSelectScenario,
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [visibleScenarios, setVisibleScenarios] = useState<Record<TrajectoryScenarioType, boolean>>({
    TARGET_PACE: true,
    CURRENT_PACE: true,
    RECOVERING: true,
    CONTINUED_PROCRASTINATION: true,
  });

  const toggleScenario = (s: TrajectoryScenarioType) => {
    setVisibleScenarios((prev) => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (activeCount === 1 && prev[s]) return prev; // Keep at least one active
      return { ...prev, [s]: !prev[s] };
    });
  };

  if (!points || points.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500 bg-gray-950/50 rounded-xl border border-gray-800">
        No trajectory points calculated.
      </div>
    );
  }

  // Chart dimensions & padding
  const width = 800;
  const height = 360;
  const padLeft = 65;
  const padRight = 35;
  const padTop = 30;
  const padBottom = 50;

  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;

  const maxDays = points[points.length - 1].daysFromToday || 1;

  // Find min and max buffer values across all points and scenarios
  let minVal = 0;
  let maxVal = 50;
  points.forEach((p) => {
    SCENARIOS.forEach((s) => {
      const val = p.bufferByScenario[s.type];
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;
    });
  });

  // Give generous bounds and round to nearest 50
  const yMin = Math.floor((minVal - 30) / 50) * 50;
  const yMax = Math.ceil((maxVal + 30) / 50) * 50;
  const yRange = yMax - yMin || 1;

  // Scale helpers
  const getX = (days: number) => padLeft + (days / maxDays) * chartWidth;
  const getY = (val: number) => padTop + chartHeight - ((val - yMin) / yRange) * chartHeight;

  const zeroY = getY(0);

  // Generate SVG path for a scenario
  const getScenarioPath = (scenarioType: TrajectoryScenarioType) => {
    return points
      .map((p, idx) => {
        const x = getX(p.daysFromToday);
        const y = getY(p.bufferByScenario[scenarioType]);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  // Y-axis grid tick values
  const yTicks: number[] = [];
  const tickStep = yRange > 600 ? 150 : yRange > 300 ? 100 : 50;
  for (let v = yMin; v <= yMax; v += tickStep) {
    yTicks.push(v);
  }

  // X-axis milestone markers
  const milestonePoints = points.filter((p) => p.isMilestone || p.daysFromToday === 0 || p.daysFromToday === maxDays);

  const activeHoverPoint = hoverIndex !== null ? points[hoverIndex] : null;

  return (
    <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-5 shadow-2xl">
      {/* HEADER & LEGEND CONTROLS */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-4 pb-3 border-b border-gray-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
              Primary Metric
            </span>
            <h3 className="text-lg font-black text-white tracking-wide">
              REVISION BUFFER OVER TIME
            </h3>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            Projected buffer reserve (surplus study hours after full syllabus completion) to Exam Day.
          </p>
        </div>

        {/* SCENARIO TOGGLES */}
        <div className="flex flex-wrap items-center gap-2">
          {SCENARIOS.map((s) => {
            const isVisible = visibleScenarios[s.type];
            const isHighlighted = selectedScenario === s.type;
            const crosses = zeroCrossings[s.type]?.crossesZero;

            return (
              <button
                key={s.type}
                onClick={() => {
                  toggleScenario(s.type);
                  onSelectScenario(s.type);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
                  isVisible
                    ? isHighlighted
                      ? `${s.bgBadge} ring-2 ring-white/30 shadow-md`
                      : `${s.bgBadge} opacity-90 hover:opacity-100`
                    : 'border-gray-800 bg-gray-800/40 text-gray-500 hover:text-gray-400'
                }`}
                title={crosses ? 'Zero threshold crossed: Revision Window Lost' : 'On track'}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full inline-block"
                  style={{ backgroundColor: isVisible ? s.color : '#4b5563' }}
                />
                <span>{s.label}</span>
                {crosses && isVisible && (
                  <span className="text-[9px] px-1 rounded bg-red-500/30 text-red-300 font-mono">
                    LOST
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ZERO CROSSING ALERTS BANNER */}
      {zeroCrossings.CONTINUED_PROCRASTINATION?.crossesZero && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-base text-red-400">⚠</span>
            <span className="text-red-300 font-semibold">
              <strong className="text-red-200">REVISION WINDOW LOST:</strong> Under continued procrastination,
              your revision buffer is completely exhausted by{' '}
              <span className="underline font-mono font-bold text-red-200">
                {zeroCrossings.CONTINUED_PROCRASTINATION.crossingDate || 'Day 0'}
              </span>
              {' '}(
              {zeroCrossings.CONTINUED_PROCRASTINATION.daysUntilLost === 0
                ? 'Immediate Deficit'
                : `+${zeroCrossings.CONTINUED_PROCRASTINATION.daysUntilLost} days from today`}
              ).
            </span>
          </div>
          <span className="px-2 py-0.5 rounded bg-red-500/30 text-red-200 font-mono text-[10px] uppercase font-bold tracking-wider">
            Critical Risk
          </span>
        </div>
      )}

      {/* SVG CHART CONTAINER */}
      <div className="relative w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none overflow-visible"
        >
          <defs>
            {/* Gradients */}
            <linearGradient id="bufferSurplusGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="bufferDeficitGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.0" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* BACKGROUND SURPLUS / DEFICIT REGION TINTS */}
          {zeroY > padTop && zeroY < height - padBottom && (
            <>
              {/* Positive surplus zone */}
              <rect
                x={padLeft}
                y={padTop}
                width={chartWidth}
                height={Math.max(0, zeroY - padTop)}
                fill="url(#bufferSurplusGradient)"
              />
              {/* Negative deficit zone */}
              <rect
                x={padLeft}
                y={zeroY}
                width={chartWidth}
                height={Math.max(0, height - padBottom - zeroY)}
                fill="url(#bufferDeficitGradient)"
              />
            </>
          )}

          {/* Y-AXIS GRID LINES & LABELS */}
          {yTicks.map((tickVal) => {
            const y = getY(tickVal);
            const isZero = tickVal === 0;
            return (
              <g key={tickVal}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={isZero ? '#ef4444' : '#374151'}
                  strokeWidth={isZero ? 1.5 : 0.75}
                  strokeDasharray={isZero ? '4,4' : '2,2'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill={isZero ? '#f87171' : '#9ca3af'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight={isZero ? 'bold' : 'normal'}
                >
                  {tickVal > 0 ? `+${tickVal}h` : `${tickVal}h`}
                </text>
              </g>
            );
          })}

          {/* ZERO BASELINE THRESHOLD CALLOUT */}
          {zeroY >= padTop && zeroY <= height - padBottom && (
            <g transform={`translate(${width - padRight - 110}, ${zeroY - 6})`}>
              <rect
                x="0"
                y="-10"
                width="110"
                height="16"
                rx="4"
                fill="#7f1d1d"
                fillOpacity="0.85"
                stroke="#ef4444"
                strokeWidth="0.8"
              />
              <text
                x="55"
                y="1"
                textAnchor="middle"
                fill="#fecaca"
                fontSize="8.5"
                fontFamily="sans-serif"
                fontWeight="bold"
              >
                0h BUFFER THRESHOLD
              </text>
            </g>
          )}

          {/* X-AXIS TICKS & LABELS */}
          {milestonePoints.map((p) => {
            const x = getX(p.daysFromToday);
            return (
              <g key={p.date}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={height - padBottom}
                  stroke="#374151"
                  strokeWidth="0.5"
                  strokeDasharray="2,2"
                />
                <circle cx={x} cy={height - padBottom} r="2" fill="#6b7280" />
                <text
                  x={x}
                  y={height - padBottom + 16}
                  textAnchor="middle"
                  fill="#9ca3af"
                  fontSize="9.5"
                  fontFamily="monospace"
                  fontWeight={p.isMilestone ? 'bold' : 'normal'}
                >
                  {p.label}
                </text>
                <text
                  x={x}
                  y={height - padBottom + 28}
                  textAnchor="middle"
                  fill="#6b7280"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {p.daysFromToday === 0 ? 'Today' : `+${p.daysFromToday}d`}
                </text>
              </g>
            );
          })}

          {/* SCENARIO CURVES */}
          {SCENARIOS.map((s) => {
            if (!visibleScenarios[s.type]) return null;
            const isSelected = selectedScenario === s.type;
            const d = getScenarioPath(s.type);

            return (
              <g key={s.type}>
                <path
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={isSelected ? 3.5 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={isSelected ? 1 : 0.75}
                  className="transition-all duration-200"
                />
                {/* Node points on milestones */}
                {milestonePoints.map((p) => {
                  const cx = getX(p.daysFromToday);
                  const cy = getY(p.bufferByScenario[s.type]);
                  const isLost = p.bufferByScenario[s.type] <= 0;
                  return (
                    <circle
                      key={`${s.type}-${p.date}`}
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 4 : 3}
                      fill={isLost ? '#ef4444' : s.color}
                      stroke="#111827"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* HOVER INTERACTION OVERLAY BARS */}
          {points.map((p, idx) => {
            const x = getX(p.daysFromToday);
            const colWidth = chartWidth / points.length;
            return (
              <rect
                key={`hover-${p.date}`}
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

          {/* HOVER CROSSHAIR & POINTS */}
          {activeHoverPoint && (
            <g>
              <line
                x1={getX(activeHoverPoint.daysFromToday)}
                y1={padTop}
                x2={getX(activeHoverPoint.daysFromToday)}
                y2={height - padBottom}
                stroke="#94a3b8"
                strokeWidth="1"
                strokeDasharray="3,3"
              />
              {SCENARIOS.map((s) => {
                if (!visibleScenarios[s.type]) return null;
                const hx = getX(activeHoverPoint.daysFromToday);
                const hy = getY(activeHoverPoint.bufferByScenario[s.type]);
                return (
                  <circle
                    key={`hover-dot-${s.type}`}
                    cx={hx}
                    cy={hy}
                    r="6"
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="shadow-lg"
                  />
                );
              })}
            </g>
          )}
        </svg>
      </div>

      {/* DYNAMIC HOVER TOOLTIP BAR */}
      {activeHoverPoint ? (
        <div className="mt-3 p-3 bg-gray-950/90 border border-gray-700/80 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-mono text-cyan-400 font-bold">{activeHoverPoint.label}</span>
            <span className="text-gray-400 ml-2">
              ({activeHoverPoint.date} · {activeHoverPoint.daysFromToday === 0 ? 'Today' : `+${activeHoverPoint.daysFromToday} days`})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {SCENARIOS.map((s) => {
              if (!visibleScenarios[s.type]) return null;
              const val = activeHoverPoint.bufferByScenario[s.type];
              const isLost = val <= 0;
              return (
                <div key={s.type} className="flex items-center gap-1.5 font-mono">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-gray-300">{s.label.split(' ')[1]}:</span>
                  <span className={`font-bold ${isLost ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {val > 0 ? `+${val.toFixed(0)}h` : `${val.toFixed(0)}h`}
                  </span>
                  {isLost && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 font-sans font-bold">
                      LOST
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-3 py-2 px-3 text-center text-xs text-gray-500 font-mono italic">
          Hover over timeline points to inspect projected buffer hours across all 4 scenarios.
        </div>
      )}
    </div>
  );
};

export default RevisionBufferChart;
