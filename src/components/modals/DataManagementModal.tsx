import React, { useState, useEffect } from 'react';
import {
  exportAllData,
  validateAndImportData,
  resetAllData,
  hasSafetySnapshot,
  getSafetySnapshotMetadata,
  restoreSafetySnapshot,
  CURRENT_SCHEMA_VERSION,
  type ValidationReport,
} from '../../core/domain/persistence';
import { useModalFocusTrap } from './useModalFocusTrap';

interface DataManagementModalProps {
  onClose: () => void;
}

const DataManagementModal: React.FC<DataManagementModalProps> = ({ onClose }) => {
  const [importJson, setImportJson] = useState('');
  const [report, setReport] = useState<ValidationReport | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [snapshotMeta, setSnapshotMeta] = useState<{ exportedAt: string; taskCount: number } | null>(null);
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const containerRef = useModalFocusTrap(onClose);

  useEffect(() => {
    setHasSnapshot(hasSafetySnapshot());
    setSnapshotMeta(getSafetySnapshotMetadata());
  }, []);

  const handleExport = () => {
    const jsonStr = exportAllData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gate-war-room-backup-v${CURRENT_SCHEMA_VERSION}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setReport({
      success: true,
      message: `Complete Schema v${CURRENT_SCHEMA_VERSION} backup generated with metadata & checksums.`,
      warnings: [],
    });
  };

  const handleImport = () => {
    if (!importJson.trim()) {
      setReport({
        success: false,
        message: 'Please paste or upload backup JSON data first.',
        warnings: [],
      });
      return;
    }

    const res = validateAndImportData(importJson);
    setReport(res);

    if (res.success) {
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    }
  };

  const handleRestoreSnapshot = () => {
    const res = restoreSafetySnapshot();
    setReport(res);
    if (res.success) {
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setImportJson(content);
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    resetAllData(true); // Always create safety snapshot before reset
    window.location.reload();
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="data-modal-title"
        className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-xl relative max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <button
          onClick={onClose}
          aria-label="Close data management"
          className="absolute top-4 right-4 text-gray-500 hover:text-white text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          ✕
        </button>

        <div className="flex items-center gap-2 mb-1">
          <span className="text-xl" aria-hidden="true">💾</span>
          <h2 id="data-modal-title" className="text-xl font-bold text-white">Data &amp; Backup Safety Center</h2>
        </div>
        <p className="text-xs text-gray-400 mb-6">
          Schema v{CURRENT_SCHEMA_VERSION} persistence engine with checksums, strict validation, and automatic safety rollback.
        </p>

        {/* Validation Report Banner */}
        {report && (
          <div
            className={`p-3.5 rounded-xl text-xs mb-4 border ${
              report.success
                ? 'bg-green-500/10 border-green-500/30 text-green-300'
                : 'bg-red-500/10 border-red-500/30 text-red-300'
            }`}
          >
            <div className="flex items-center gap-2 font-bold mb-1">
              <span>{report.success ? '✓' : '⚠'}</span>
              <span>{report.message}</span>
            </div>

            {report.restoredStats && (
              <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-green-500/20 text-[11px] text-green-200">
                <span>📋 Tasks: <strong>{report.restoredStats.tasksCount}</strong></span>
                <span>📝 Check-Ins: <strong>{report.restoredStats.checkInsCount}</strong></span>
                <span>📚 Subjects: <strong>{report.restoredStats.subjectsCount}</strong></span>
                <span>📈 Daily Logs: <strong>{report.restoredStats.dailyRecordsCount}</strong></span>
              </div>
            )}

            {report.warnings.length > 0 && (
              <div className="mt-2 text-[11px] text-amber-300 space-y-0.5">
                {report.warnings.map((w, idx) => (
                  <p key={idx}>• {w}</p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Safety Snapshot Rollback Section */}
        {hasSnapshot && (
          <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-4 mb-4 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                <span>🛡</span>
                <span>Safety Snapshot Available</span>
              </div>
              <p className="text-[11px] text-indigo-200/80 mt-0.5">
                Taken on {new Date(snapshotMeta?.exportedAt || '').toLocaleString()} ({snapshotMeta?.taskCount || 0} tasks)
              </p>
            </div>
            <button
              onClick={handleRestoreSnapshot}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg transition-colors whitespace-nowrap"
            >
              ↩ Rollback Snapshot
            </button>
          </div>
        )}

        {/* Export Section */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 mb-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-gray-200">Export Complete Backup</h3>
            <span className="text-[10px] bg-cyan-950 text-cyan-400 px-2 py-0.5 rounded border border-cyan-800 font-mono">
              v{CURRENT_SCHEMA_VERSION} Full Payload
            </span>
          </div>
          <p className="text-xs text-gray-400 mb-3 leading-relaxed">
            Downloads all tasks, capacity settings, subject topic checklists, trajectory history, and daily check-ins with metadata &amp; integrity checksums.
          </p>
          <button
            onClick={handleExport}
            className="w-full py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            ⬇ Download Full Backup JSON
          </button>
        </div>

        {/* Import Section */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 mb-4">
          <h3 className="text-sm font-bold text-gray-200 mb-1">Restore from Backup</h3>
          <p className="text-xs text-gray-400 mb-3">
            Upload or paste JSON data. A safety snapshot is automatically created before any data is replaced.
          </p>
          <input
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="block w-full text-xs text-gray-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-gray-700 file:text-gray-200 hover:file:bg-gray-600 mb-3 cursor-pointer"
          />
          <textarea
            rows={3}
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder="Or paste backup JSON content here..."
            className="w-full bg-gray-900 border border-gray-700 rounded-lg p-2 text-xs font-mono text-gray-300 focus:outline-none focus:ring-1 focus:ring-green-500 mb-3"
          />
          <button
            onClick={handleImport}
            className="w-full py-2 bg-green-600 hover:bg-green-500 text-white font-semibold text-xs rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            ✓ Validate &amp; Restore Data
          </button>
        </div>

        {/* Danger Zone */}
        <div className="border border-red-500/30 bg-red-500/5 rounded-xl p-4">
          <h3 className="text-sm font-bold text-red-400 mb-1">Danger Zone</h3>
          <p className="text-xs text-gray-400 mb-3">
            Reset all data back to factory state. A safety snapshot is preserved so you can rollback if needed.
          </p>
          {!showResetConfirm ? (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="py-2 px-3 border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-semibold rounded-lg transition-colors"
            >
              Reset All Data...
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-red-400 font-bold">
                Are you sure? This will clear all current active tasks and study logs.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="py-1.5 px-3 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-lg transition-colors"
                >
                  Yes, Reset Everything
                </button>
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="py-1.5 px-3 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataManagementModal;
