import type { Task, DateYYYYMMDD } from '../core/types/data';
import { calculateBacklogByCategory } from '../core/domain/backlog';

interface BacklogCardProps {
  backlogHours: number;
  tasks: Task[];
  today: DateYYYYMMDD;
}

const CATEGORY_COLORS: Record<string, string> = {
  GATE: 'bg-green-500',
  UT: 'bg-amber-500',
  CODING: 'bg-cyan-500',
  OTHER: 'bg-gray-500',
};

const BacklogCard = ({ backlogHours, tasks, today }: BacklogCardProps) => {
  const byCategory = calculateBacklogByCategory(tasks, today);
  const hasBacklog = backlogHours > 0;

  return (
    <div
      className={`rounded-xl border p-5 ${hasBacklog ? 'border-red-500/40 bg-red-500/5' : 'border-gray-800 bg-gray-900'}`}
      aria-label={`Study debt: ${backlogHours.toFixed(1)} hours${hasBacklog ? ' of overdue work' : ' — clean slate'}`}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-gray-500 uppercase">Today's Study Debt</p>
          <p className={`text-4xl font-bold font-mono mt-1 ${hasBacklog ? 'text-red-400' : 'text-green-400'}`} aria-hidden="true">
            {backlogHours.toFixed(1)}h
          </p>
          <p className="text-xs text-gray-600 mt-1">
            {hasBacklog ? 'of overdue work carried forward' : 'No backlog — clean slate'}
          </p>
        </div>
        <div
          className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${hasBacklog ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}
          aria-hidden="true"
        >
          {hasBacklog ? '⚠ DEBT' : '✓ CLEAR'}
        </div>
      </div>

      {hasBacklog && (
        <div className="space-y-2">
          <p className="text-xs text-gray-600 uppercase tracking-wider mb-3">Breakdown by category</p>
          {(Object.entries(byCategory) as [string, number][])
            .filter(([, h]) => h > 0)
            .map(([cat, h]) => (
              <div key={cat} className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${CATEGORY_COLORS[cat]}`} aria-hidden="true" />
                <span className="text-sm text-gray-400 flex-1">{cat}</span>
                <span className="text-sm font-mono font-semibold text-white">{h.toFixed(1)}h</span>
              </div>
            ))}
        </div>
      )}

      {hasBacklog && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <p className="text-xs text-gray-600" aria-hidden="true">
            ⚡ Every hour of backlog reduces your available revision time.
          </p>
        </div>
      )}
    </div>
  );
};

export default BacklogCard;
