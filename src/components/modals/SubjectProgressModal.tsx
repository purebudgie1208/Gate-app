import { useState } from 'react';
import { useSubjectStore } from '../../store/subjectStore';
import type { SubjectProgress } from '../../core/types/subjects';
import { useModalFocusTrap } from './useModalFocusTrap';

interface SubjectProgressModalProps {
  subjectId: string;
  onClose: () => void;
}

type ModalTab = 'checklist' | 'manual' | 'revision';

const REVISION_OPTIONS: SubjectProgress['revisionStatus'][] = [
  'NOT_STARTED',
  'IN_PROGRESS',
  'REVISED_ONCE',
  'REVISED_TWICE',
];

const REVISION_LABELS: Record<SubjectProgress['revisionStatus'], string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  REVISED_ONCE: 'Revised ×1',
  REVISED_TWICE: 'Revised ×2',
};

const REVISION_COLORS: Record<SubjectProgress['revisionStatus'], string> = {
  NOT_STARTED: 'border-gray-700 bg-gray-800 text-gray-500 hover:text-gray-300',
  IN_PROGRESS: 'border-amber-500 bg-amber-500/20 text-amber-400',
  REVISED_ONCE: 'border-cyan-500 bg-cyan-500/20 text-cyan-400',
  REVISED_TWICE: 'border-green-500 bg-green-500/20 text-green-400',
};

const SubjectProgressModal = ({ subjectId, onClose }: SubjectProgressModalProps) => {
  const { subjects, progress, updateProgress, toggleTopic, resetSubjectProgress } = useSubjectStore();
  const subject = subjects.find((s) => s.id === subjectId);
  const p = progress[subjectId];

  const [activeTab, setActiveTab] = useState<ModalTab>('checklist');
  const [manualCoverage, setManualCoverage] = useState(p?.coverage ?? 0);
  const [manualPyq, setManualPyq] = useState(p?.pyqProgress ?? 0);
  const containerRef = useModalFocusTrap(onClose);

  if (!subject || !p) return null;

  // Group topics by subCategory
  const groupedTopics = subject.topics.reduce<Record<string, typeof subject.topics>>((acc, topic) => {
    const cat = topic.subCategory ?? 'General';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(topic);
    return acc;
  }, {});

  const totalTopics = subject.topics.length;
  const theoryDone = Object.values(p.topicProgress ?? {}).filter((t) => t.theoryCompleted).length;
  const pyqDone = Object.values(p.topicProgress ?? {}).filter((t) => t.pyqCompleted).length;
  const notesDone = Object.values(p.topicProgress ?? {}).filter((t) => t.notesReady).length;

  const handleManualSave = () => {
    updateProgress(subjectId, {
      coverage: manualCoverage,
      pyqProgress: manualPyq,
      useManualOverride: true,
    });
    onClose();
  };

  const handleRevisionChange = (status: SubjectProgress['revisionStatus']) => {
    updateProgress(subjectId, { revisionStatus: status });
  };

  const handleSyncFromChecklist = () => {
    updateProgress(subjectId, { useManualOverride: false });
    // Re-derive: trigger a dummy toggle to re-calculate (store handles derivation on toggle)
    // Actually just flip useManualOverride — store will use topicProgress on next toggle
    const theoryPct = totalTopics > 0 ? Math.round((theoryDone / totalTopics) * 100) : 0;
    const pyqPct = totalTopics > 0 ? Math.round((pyqDone / totalTopics) * 100) : 0;
    updateProgress(subjectId, {
      coverage: theoryPct,
      pyqProgress: pyqPct,
      useManualOverride: false,
    });
  };

  const tabs: { id: ModalTab; label: string; icon: string }[] = [
    { id: 'checklist', label: 'Topic Checklist', icon: '✅' },
    { id: 'manual', label: 'Quick Sliders', icon: '🎚️' },
    { id: 'revision', label: 'Revision Status', icon: '📌' },
  ];

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="subject-modal-title"
        className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col relative"
      >
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="p-6 border-b border-gray-800 shrink-0">
          <button
            onClick={onClose}
            aria-label={`Close ${subject.name} progress modal`}
            className="absolute top-4 right-4 text-gray-500 hover:text-white text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            ✕
          </button>

          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded border border-gray-700">
                  §{subject.sectionNumber}
                </span>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{subject.shortCode}</span>
              </div>
              <h2 id="subject-modal-title" className="text-xl font-bold">{subject.name}</h2>
              <p className="text-xs text-gray-500 mt-0.5">{subject.estimatedTotalHours}h study target · {totalTopics} official topics</p>
            </div>

            {/* Topic completion summary */}
            <div className="shrink-0 text-right text-xs space-y-1">
              <div><span className="text-gray-500">Theory: </span><span className="font-mono font-bold text-cyan-400">{theoryDone}/{totalTopics}</span></div>
              <div><span className="text-gray-500">PYQ: </span><span className="font-mono font-bold text-amber-400">{pyqDone}/{totalTopics}</span></div>
              <div><span className="text-gray-500">Notes: </span><span className="font-mono font-bold text-purple-400">{notesDone}/{totalTopics}</span></div>
            </div>
          </div>

          {/* Progress bars */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Coverage</span><span className="font-mono text-cyan-400">{p.coverage}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-cyan-500 transition-all" style={{ width: `${p.coverage}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>PYQ</span><span className="font-mono text-amber-400">{p.pyqProgress}%</span>
              </div>
              <div className="w-full bg-gray-800 rounded-full h-1.5">
                <div className="h-1.5 rounded-full bg-amber-500 transition-all" style={{ width: `${p.pyqProgress}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs ────────────────────────────────────────────────────────── */}
        <div className="flex border-b border-gray-800 shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={`flex-1 py-3 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:ring-inset ${
                activeTab === tab.id
                  ? 'text-cyan-400 border-b-2 border-cyan-500 bg-cyan-500/5'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ── Tab Content ─────────────────────────────────────────────────── */}
        <div className="overflow-y-auto flex-1">
          {/* CHECKLIST TAB */}
          {activeTab === 'checklist' && (
            <div className="p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs text-gray-500">
                  {p.useManualOverride
                    ? '⚠️ Manual override active — checklist updates do not affect Coverage/PYQ %'
                    : '✅ Coverage/PYQ auto-derived from topic checks below'}
                </p>
                {p.useManualOverride && (
                  <button
                    onClick={handleSyncFromChecklist}
                    className="text-xs text-cyan-400 hover:text-cyan-300 underline"
                  >
                    Sync from checklist
                  </button>
                )}
              </div>

              <div className="space-y-6">
                {Object.entries(groupedTopics).map(([category, topics]) => (
                  <div key={category}>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-1">
                      {category}
                    </h3>
                    <div className="space-y-2">
                      {topics.map((topic) => {
                        const tp = p.topicProgress[topic.id];
                        return (
                          <div
                            key={topic.id}
                            className="bg-gray-800/60 border border-gray-700/50 rounded-lg px-4 py-3"
                          >
                            <p className="text-sm text-gray-200 mb-2">{topic.name}</p>
                            <div className="flex gap-4">
                              {/* Theory checkbox */}
                              <label className="flex items-center gap-2 cursor-pointer group/check">
                                <input
                                  type="checkbox"
                                  checked={tp?.theoryCompleted ?? false}
                                  onChange={() => toggleTopic(subjectId, topic.id, 'theoryCompleted')}
                                  className="w-4 h-4 accent-cyan-500 cursor-pointer"
                                />
                                <span className={`text-xs transition-colors ${tp?.theoryCompleted ? 'text-cyan-400' : 'text-gray-500 group-hover/check:text-gray-300'}`}>
                                  Theory
                                </span>
                              </label>
                              {/* PYQ checkbox */}
                              <label className="flex items-center gap-2 cursor-pointer group/check">
                                <input
                                  type="checkbox"
                                  checked={tp?.pyqCompleted ?? false}
                                  onChange={() => toggleTopic(subjectId, topic.id, 'pyqCompleted')}
                                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                                />
                                <span className={`text-xs transition-colors ${tp?.pyqCompleted ? 'text-amber-400' : 'text-gray-500 group-hover/check:text-gray-300'}`}>
                                  PYQ
                                </span>
                              </label>
                              {/* Notes checkbox */}
                              <label className="flex items-center gap-2 cursor-pointer group/check">
                                <input
                                  type="checkbox"
                                  checked={tp?.notesReady ?? false}
                                  onChange={() => toggleTopic(subjectId, topic.id, 'notesReady')}
                                  className="w-4 h-4 accent-purple-500 cursor-pointer"
                                />
                                <span className={`text-xs transition-colors ${tp?.notesReady ? 'text-purple-400' : 'text-gray-500 group-hover/check:text-gray-300'}`}>
                                  Notes
                                </span>
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MANUAL SLIDERS TAB */}
          {activeTab === 'manual' && (
            <div className="p-6 space-y-6">
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                <p className="text-xs text-amber-400">
                  ⚠️ Manual sliders override the auto-calculated values from the topic checklist.
                  Use when you prefer rough estimates over per-topic tracking.
                </p>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-2">
                  <label htmlFor="manual-coverage-slider" className="text-gray-300">Coverage %</label>
                  <span className="font-mono font-bold text-cyan-400">{manualCoverage}%</span>
                </div>
                <input
                  id="manual-coverage-slider"
                  type="range" min={0} max={100} step={5}
                  value={manualCoverage}
                  onChange={(e) => setManualCoverage(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-cyan-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-sm mb-2">
                  <label htmlFor="manual-pyq-slider" className="text-gray-300">PYQ Completion %</label>
                  <span className="font-mono font-bold text-amber-400">{manualPyq}%</span>
                </div>
                <input
                  id="manual-pyq-slider"
                  type="range" min={0} max={100} step={5}
                  value={manualPyq}
                  onChange={(e) => setManualPyq(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800">
                  Cancel
                </button>
                <button onClick={handleManualSave} className="px-4 py-2 text-sm font-bold bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg">
                  Save & Override
                </button>
              </div>
            </div>
          )}

          {/* REVISION STATUS TAB */}
          {activeTab === 'revision' && (
            <div className="p-6">
              <p className="text-sm text-gray-300 mb-4">Select revision stage for <strong>{subject.name}</strong>:</p>
              <div className="grid grid-cols-2 gap-3">
                {REVISION_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => handleRevisionChange(opt)}
                    className={`py-4 px-4 rounded-xl text-sm font-semibold border transition-colors text-left ${
                      p.revisionStatus === opt
                        ? REVISION_COLORS[opt]
                        : 'border-gray-700 bg-gray-800 text-gray-500 hover:text-gray-300'
                    }`}
                  >
                    {REVISION_LABELS[opt]}
                    {p.revisionStatus === opt && <span className="ml-2">✓</span>}
                  </button>
                ))}
              </div>

              <div className="mt-8 pt-6 border-t border-gray-800">
                <p className="text-xs text-gray-500 mb-3">Danger Zone</p>
                <button
                  onClick={() => {
                    resetSubjectProgress(subjectId);
                    onClose();
                  }}
                  className="text-xs text-red-500 hover:text-red-400 border border-red-900 hover:border-red-700 px-3 py-2 rounded-lg transition-colors"
                >
                  Reset All Progress for {subject.shortCode}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectProgressModal;
