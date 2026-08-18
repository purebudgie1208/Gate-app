interface RevisionBufferCardProps {
  revisionBuffer: number;
  bufferLabel: 'HEALTHY' | 'WARNING' | 'INFEASIBLE';
  availableGateHours: number;
  remainingGateWork: number;
}

const RevisionBufferCard = ({
  revisionBuffer,
  bufferLabel,
  availableGateHours,
  remainingGateWork,
}: RevisionBufferCardProps) => {
  const isHealthy = bufferLabel === 'HEALTHY';
  const isWarning = bufferLabel === 'WARNING';
  const isInfeasible = bufferLabel === 'INFEASIBLE';

  const borderColor = isHealthy ? 'border-green-500/40' : isWarning ? 'border-amber-500/40' : 'border-red-500/40';
  const bgColor = isHealthy ? 'bg-green-500/5' : isWarning ? 'bg-amber-500/5' : 'bg-red-500/5';
  const valueColor = isHealthy ? 'text-green-400' : isWarning ? 'text-amber-400' : 'text-red-400';
  const badgeBg = isHealthy ? 'bg-green-500/20 text-green-400' : isWarning ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400';
  const barColor = isHealthy ? 'bg-green-500' : isWarning ? 'bg-amber-500' : 'bg-red-500';
  const statusIcon = isHealthy ? '✓ HEALTHY' : isWarning ? '⚠ WARNING' : '✗ INFEASIBLE';

  const coveragePct = remainingGateWork > 0
    ? Math.min(100, (availableGateHours / remainingGateWork) * 100)
    : 100;

  return (
    <div
      className={`rounded-xl border p-5 ${borderColor} ${bgColor}`}
      aria-label={`Revision buffer: ${revisionBuffer > 0 ? '+' : ''}${revisionBuffer.toFixed(0)} hours — ${bufferLabel}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase">Revision Buffer</p>
          <p className={`text-4xl font-bold font-mono mt-1 ${valueColor}`} aria-hidden="true">
            {revisionBuffer > 0 ? '+' : ''}{revisionBuffer.toFixed(0)}h
          </p>
          <p className="text-xs text-gray-600 mt-1">available minus required GATE hours</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${badgeBg}`} aria-hidden="true">
          {statusIcon}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm text-gray-400">
          <span>Available GATE time</span>
          <span className="font-mono">{availableGateHours.toFixed(0)}h</span>
        </div>
        <div className="flex justify-between text-sm text-gray-400">
          <span>Remaining GATE work</span>
          <span className="font-mono">{remainingGateWork.toFixed(0)}h</span>
        </div>
        <div
          className="w-full bg-gray-800 rounded-full h-2 mt-2"
          role="progressbar"
          aria-valuenow={Math.round(coveragePct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Available time covers ${coveragePct.toFixed(1)}% of remaining GATE work`}
        >
          <div
            className={`h-2 rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${coveragePct}%` }}
          />
        </div>
        <p className="text-xs text-gray-600">Coverage: {coveragePct.toFixed(1)}%</p>
      </div>

      {isInfeasible && (
        <div className="mt-4 pt-4 border-t border-red-500/20">
          <p className="text-xs text-red-400">
            ⚡ PLAN INFEASIBLE — you don't have enough time for the remaining syllabus at your current capacity. Adjust settings or reduce remaining hours estimate.
          </p>
        </div>
      )}

      <p className="text-xs text-gray-700 mt-4 italic">
        This is a planning model, not a prediction of your actual GATE rank.
      </p>
    </div>
  );
};

export default RevisionBufferCard;
