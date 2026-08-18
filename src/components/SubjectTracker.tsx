import { useState, useMemo } from 'react';
import { useSubjectStore } from '../store/subjectStore';
import SubjectProgressModal from './modals/SubjectProgressModal';
import { TOTAL_GATE_HOURS } from '../core/data/gate2027Syllabus';

const RevisionStatusBadge: Record<string, string> = {
  NOT_STARTED: 'bg-gray-800 text-gray-500 border-gray-700',
  IN_PROGRESS: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  REVISED_ONCE: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
  REVISED_TWICE: 'bg-green-500/10 text-green-400 border-green-500/30',
};

const RevisionStatusLabel: Record<string, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  REVISED_ONCE: 'Revised ×1',
  REVISED_TWICE: 'Revised ×2',
};

const SubjectTracker = () => {
  const { subjects, progress, getOverallStats } = useSubjectStore();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const stats = getOverallStats();

  // Filter subjects or topics by search query
  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.shortCode.toLowerCase().includes(q) ||
        s.topics.some(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            (t.subCategory?.toLowerCase().includes(q) ?? false),
        ),
    );
  }, [subjects, searchQuery]);

  // Sort: highest hours first (PDS 154h → DBMS 110h → ...)
  const sortedSubjects = useMemo(
    () => [...filteredSubjects].sort((a, b) => b.estimatedTotalHours - a.estimatedTotalHours),
    [filteredSubjects],
  );

  const completedPct = stats.totalHours > 0
    ? (stats.completedHours / stats.totalHours) * 100
    : 0;

  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800">
      {/* ── Summary Banner ───────────────────────────────────────────────── */}
      <div className="p-5 border-b border-gray-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight">GATE 2027 CS Syllabus</h2>
            <p className="text-xs text-gray-500 mt-0.5">Click a subject to track topics • {stats.totalHours}h total</p>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap gap-4 sm:gap-5 text-left sm:text-right">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Coverage</p>
              <p className="text-2xl font-bold font-mono text-cyan-400">{stats.weightedCoverage}%</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">PYQ</p>
              <p className="text-2xl font-bold font-mono text-amber-400">{stats.weightedPYQ}%</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Done</p>
              <p className="text-2xl font-bold font-mono text-green-400">{stats.completedHours}h</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Remaining</p>
              <p className="text-2xl font-bold font-mono text-red-400">{stats.remainingHours}h</p>
            </div>
          </div>
        </div>

        {/* Overall progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Overall Syllabus Progress</span>
            <span className="font-mono">{completedPct.toFixed(1)}%</span>
          </div>
          <div
            className="w-full bg-gray-800 rounded-full h-2"
            role="progressbar"
            aria-valuenow={Math.round(completedPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Overall syllabus progress: ${completedPct.toFixed(1)}%`}
          >
            <div
              className="h-2 rounded-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-500"
              style={{ width: `${completedPct}%` }}
            />
          </div>
          <p className="text-xs text-gray-600 mt-1">{stats.subjectsCompleted} / {subjects.length} subjects fully covered</p>
        </div>

        {/* Search bar */}
        <div className="mt-4 relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">🔍</span>
          <input
            id="syllabus-search"
            type="text"
            placeholder="Search topics… e.g. 'CIDR', 'B+ trees', 'pipelining', 'LU decomposition'"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-4 py-2 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-cyan-600 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 text-lg leading-none"
            >
              ×
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="text-xs text-gray-600 mt-2">
            {filteredSubjects.length === 0
              ? 'No subjects matched.'
              : `Showing ${filteredSubjects.length} subject${filteredSubjects.length > 1 ? 's' : ''} matching "${searchQuery}"`}
          </p>
        )}
      </div>

      {/* ── Subject Grid ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
        {sortedSubjects.map((subject) => {
          const p = progress[subject.id];
          if (!p) return null;

          const topicEntries = Object.values(p.topicProgress ?? {});
          const totalTopics = subject.topics.length;
          const theoryDone = topicEntries.filter((t) => t.theoryCompleted).length;
          const pyqDone = topicEntries.filter((t) => t.pyqCompleted).length;

          // Highlight matched topics in search
          const matchedTopics = searchQuery.trim()
            ? subject.topics.filter(
                (t) =>
                  t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  (t.subCategory?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false),
              )
            : [];

          return (
            <button
              key={subject.id}
              id={`subject-btn-${subject.id}`}
              onClick={() => setSelectedSubjectId(subject.id)}
              className="text-left bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-cyan-700/50 rounded-xl p-4 transition-all duration-200 group"
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-xs font-mono bg-gray-700 text-gray-400 px-1.5 py-0.5 rounded">
                      §{subject.sectionNumber}
                    </span>
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {subject.shortCode}
                    </span>
                  </div>
                  <p className="font-semibold text-sm text-white truncate group-hover:text-cyan-300 transition-colors">
                    {subject.name}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-lg font-bold font-mono text-cyan-400 leading-none">{subject.estimatedTotalHours}h</p>
                  <p className="text-xs text-gray-600 mt-0.5">{TOTAL_GATE_HOURS > 0 ? ((subject.estimatedTotalHours / TOTAL_GATE_HOURS) * 100).toFixed(0) : 0}% of total</p>
                </div>
              </div>

              {/* Revision status badge */}
              <span className={`inline-block text-xs px-2 py-0.5 rounded-full border mb-3 ${RevisionStatusBadge[p.revisionStatus]}`}>
                {RevisionStatusLabel[p.revisionStatus]}
              </span>

              {/* Topic checklist progress */}
              <div className="flex gap-3 text-xs text-gray-500 mb-3">
                <span>📝 Theory: <strong className="text-gray-300">{theoryDone}/{totalTopics}</strong></span>
                <span>📋 PYQ: <strong className="text-gray-300">{pyqDone}/{totalTopics}</strong></span>
              </div>

              {/* Coverage bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Coverage</span>
                  <span className="font-mono text-cyan-400">{p.coverage}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-cyan-500 transition-all duration-300"
                    role="progressbar"
                    aria-valuenow={p.coverage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${subject.name} coverage: ${p.coverage}%`}
                    style={{ width: `${p.coverage}%` }}
                  />
                </div>

                {/* PYQ bar */}
                <div className="flex justify-between text-xs text-gray-500">
                  <span>PYQ</span>
                  <span className="font-mono text-amber-400">{p.pyqProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-1.5">
                  <div
                    className="h-1.5 rounded-full bg-amber-500 transition-all duration-300"
                    role="progressbar"
                    aria-valuenow={p.pyqProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${subject.name} PYQ progress: ${p.pyqProgress}%`}
                    style={{ width: `${p.pyqProgress}%` }}
                  />
                </div>
              </div>

              {/* Show matched topics in search mode */}
              {matchedTopics.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <p className="text-xs text-gray-500 mb-1">Matched topics:</p>
                  <ul className="space-y-0.5">
                    {matchedTopics.slice(0, 3).map((t) => (
                      <li key={t.id} className="text-xs text-cyan-300 truncate">• {t.name}</li>
                    ))}
                    {matchedTopics.length > 3 && (
                      <li className="text-xs text-gray-500">+{matchedTopics.length - 3} more</li>
                    )}
                  </ul>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Modal */}
      {selectedSubjectId && (
        <SubjectProgressModal
          subjectId={selectedSubjectId}
          onClose={() => setSelectedSubjectId(null)}
        />
      )}
    </div>
  );
};

export default SubjectTracker;
