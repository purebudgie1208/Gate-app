import React, { useState } from 'react';
import type { CapacityWorkloadMetric } from '../../core/types/trajectory';

interface CapacityVsWorkloadChartProps {
  metrics: CapacityWorkloadMetric[];
}

export const CapacityVsWorkloadChart: React.FC<CapacityVsWorkloadChartProps> = ({ metrics }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!metrics || metrics.length === 0) return null;

  const width = 800;
  const height = 320;
  const padLeft = 60;
  const padRight = 35;
  const padTop = 30;
  const padBottom = 50;

  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;
  const maxDays = metrics[metrics.length - 1].daysFromToday || 1;

  let maxRate = 8;
  metrics.forEach((m) => {
    if (m.availableDailyCapacity > maxRate) maxRate = m.availableDailyCapacity;
    if (m.requiredDailyRateTarget > maxRate) maxRate = m.requiredDailyRateTarget;
    if (m.requiredDailyRateProcrastination > maxRate) maxRate = m.requiredDailyRateProcrastination;
  });

  const yMax = Math.ceil(maxRate + 2);
  const getX = (days: number) => padLeft + (days / maxDays) * chartWidth;
  const getY = (val: number) => padTop + chartHeight - (val / yMax) * chartHeight;

  const capacityY = getY(metrics[0]?.availableDailyCapacity ?? 5);

  const getPath = (key: 'requiredDailyRateTarget' | 'requiredDailyRateCurrent' | 'requiredDailyRateProcrastination') => {
    return metrics
      .map((m, idx) => {
        const x = getX(m.daysFromToday);
        const y = getY(m[key]);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const yTicks = [0, 2, 4, 6, 8, 10, 12, 14].filter((v) => v <= yMax);
  const milestoneMetrics = metrics.filter((_, idx) => idx % 3 === 0 || idx === metrics.length - 1);
  const activeMetric = hoverIndex !== null ? metrics[hoverIndex] : null;

  return (
    <div className="bg-gray-900/90 border border-gray-800 rounded-2xl p-5 shadow-2xl">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 mb-4 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
              Workload Feasibility
            </span>
            <h3 className="text-lg font-black text-white tracking-wide">
              CAPACITY VS. REQUIRED WORKLOAD
            </h3>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">
            Compares your sustainable daily capacity limit against the required study pace to finish syllabus on time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block border-b-2 border-emerald-400" />
            <span className="text-gray-300">Daily Capacity Limit</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" />
            <span className="text-gray-300">Req. Rate (Current)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
            <span className="text-gray-300">Req. Rate (Procrastinating)</span>
          </div>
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
                  {tick}h/d
                </text>
              </g>
            );
          })}

          {/* SUSTAINABLE CAPACITY CEILING LINE */}
          <line
            x1={padLeft}
            y1={capacityY}
            x2={width - padRight}
            y2={capacityY}
            stroke="#10b981"
            strokeWidth="2"
            strokeDasharray="6,4"
          />
          <g transform={`translate(${padLeft + 10}, ${capacityY - 6})`}>
            <text x="0" y="0" fill="#34d399" fontSize="9" fontFamily="monospace" fontWeight="bold">
              SUSTAINABLE CAPACITY CEILING ({metrics[0]?.availableDailyCapacity.toFixed(1)}h/day)
            </text>
          </g>

          {/* X-GRID */}
          {milestoneMetrics.map((p) => {
            const x = getX(p.daysFromToday);
            return (
              <g key={p.date}>
                <line x1={x} y1={padTop} x2={x} y2={height - padBottom} stroke="#374151" strokeWidth="0.5" strokeDasharray="2,2" />
                <text x={x} y={height - padBottom + 16} textAnchor="middle" fill="#9ca3af" fontSize="9.5" fontFamily="monospace">
                  {p.daysFromToday === 0 ? 'Today' : `+${p.daysFromToday}d`}
                </text>
              </g>
            );
          })}

          {/* CURVES */}
          <path d={getPath('requiredDailyRateTarget')} fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="3,3" opacity="0.8" />
          <path d={getPath('requiredDailyRateCurrent')} fill="none" stroke="#06b6d4" strokeWidth="2.5" strokeLinecap="round" />
          <path d={getPath('requiredDailyRateProcrastination')} fill="none" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />

          {/* HOVER BARS */}
          {metrics.map((p, idx) => {
            const x = getX(p.daysFromToday);
            const colWidth = chartWidth / metrics.length;
            return (
              <rect
                key={`h-cw-${p.date}`}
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

          {activeMetric && (
            <line
              x1={getX(activeMetric.daysFromToday)}
              y1={padTop}
              x2={getX(activeMetric.daysFromToday)}
              y2={height - padBottom}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="3,3"
            />
          )}
        </svg>
      </div>

      {/* TOOLTIP */}
      {activeMetric ? (
        <div className="mt-3 p-3 bg-gray-950/90 border border-gray-700/80 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-mono text-cyan-400 font-bold">{activeMetric.date}</span>
            <span className="text-gray-400 ml-2">
              ({activeMetric.daysFromToday === 0 ? 'Today' : `+${activeMetric.daysFromToday} days`})
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <div className="text-emerald-400">
              Cap: {activeMetric.availableDailyCapacity.toFixed(1)}h/d
            </div>
            <div className="text-cyan-400">
              Req (Current): {activeMetric.requiredDailyRateCurrent.toFixed(1)}h/d
            </div>
            <div className="text-rose-400 font-bold">
              Req (Procrastinating): {activeMetric.requiredDailyRateProcrastination.toFixed(1)}h/d
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 py-2 px-3 text-center text-xs text-gray-500 font-mono italic">
          Hover over timeline points to see how procrastination makes required daily study impossible.
        </div>
      )}
    </div>
  );
};

export default CapacityVsWorkloadChart;
