import React, { useState } from 'react';
import type { ModelledPreparationRisk } from '../core/types/risk';

interface PreparationRiskCardProps {
  risk: ModelledPreparationRisk;
}

export const PreparationRiskCard: React.FC<PreparationRiskCardProps> = ({ risk }) => {
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'LOW':
        return {
          bg: 'bg-emerald-500/10',
          border: 'border-emerald-500/30',
          text: 'text-emerald-400',
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40',
        };
      case 'MODERATE':
        return {
          bg: 'bg-amber-500/10',
          border: 'border-amber-500/30',
          text: 'text-amber-400',
          bar: 'bg-amber-500',
          badge: 'bg-amber-950/60 text-amber-300 border-amber-500/40',
        };
      case 'HIGH':
        return {
          bg: 'bg-orange-500/10',
          border: 'border-orange-500/30',
          text: 'text-orange-400',
          bar: 'bg-orange-500',
          badge: 'bg-orange-950/60 text-orange-300 border-orange-500/40',
        };
      case 'CRITICAL':
      default:
        return {
          bg: 'bg-rose-500/10',
          border: 'border-rose-500/30',
          text: 'text-rose-400',
          bar: 'bg-rose-500',
          badge: 'bg-rose-950/60 text-rose-300 border-rose-500/40',
        };
    }
  };

  const statusStyle = getStatusColor(risk.state);
  const componentList = Object.values(risk.components);

  return (
    <div className={`rounded-xl border p-5 ${statusStyle.bg} ${statusStyle.border} flex flex-col justify-between relative overflow-hidden`}>
      {/* Background glow accent */}
      <div className={`absolute -right-12 -top-12 w-44 h-44 rounded-full blur-3xl opacity-20 ${statusStyle.bar}`} />

      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-lg">🛡</span>
            <div>
              <h3 className="text-xs font-bold tracking-widest uppercase text-gray-400">
                Modelled Preparation Risk
              </h3>
              <p className="text-[10px] text-gray-500 font-mono">0–100 Objective Planning Score</p>
            </div>
          </div>
          <span className={`px-2.5 py-0.5 text-xs font-black uppercase rounded-full border ${statusStyle.badge}`}>
            {risk.state}
          </span>
        </div>

        {/* Score & Main Gauge */}
        <div className="flex items-baseline gap-3 my-2">
          <div className={`text-4xl font-black font-mono tracking-tight ${statusStyle.text}`}>
            {risk.overallScore.toFixed(0)}
            <span className="text-lg font-normal text-gray-500 font-sans">/100</span>
          </div>
          <div className="text-xs text-gray-400 flex-1">
            <div className="flex justify-between items-center text-[11px] mb-1">
              <span className="text-gray-400">Top Vulnerability:</span>
              <span className="font-semibold text-white truncate max-w-[140px] text-right">
                {risk.topDriver.label}
              </span>
            </div>
            <div className="w-full bg-gray-900 rounded-full h-2 overflow-hidden flex border border-gray-800">
              {componentList.map((comp) => {
                const compStyle = getStatusColor(comp.status);
                const widthPercent = (comp.weightedScore / Math.max(1, risk.overallScore)) * 100;
                return (
                  <div
                    key={comp.id}
                    className={`h-full ${compStyle.bar} transition-all duration-300`}
                    style={{ width: `${Math.max(2, widthPercent)}%` }}
                    title={`${comp.label}: ${comp.rawScore.toFixed(0)}/100 (${(comp.weight * 100).toFixed(0)}% wt)`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Component breakdown summary chips */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-4 pt-3 border-t border-gray-800/80 text-[11px]">
          {componentList.map((comp) => {
            const compStyle = getStatusColor(comp.status);
            return (
              <div key={comp.id} className="bg-gray-900/70 border border-gray-800/70 rounded-lg p-2 flex flex-col justify-between">
                <div className="flex items-center justify-between text-gray-400">
                  <span className="text-[10px] uppercase tracking-wider truncate mr-1">{comp.label.split(' ')[0]}</span>
                  <span className="text-[9px] text-gray-500 font-mono">{(comp.weight * 100).toFixed(0)}%</span>
                </div>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="text-xs font-mono font-bold text-white">{comp.metricValue}</span>
                  <span className={`text-[10px] font-semibold ${compStyle.text}`}>
                    +{comp.weightedScore.toFixed(1)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Behavioral Insight Banner (Stage 12 Refinement) */}
        {risk.behavioralInsight?.hasSlippageEvidence && (
          <div className="mt-3 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-300">
            <span className="text-sm">⚠️</span>
            <div>
              <p className="font-semibold text-[11px] uppercase tracking-wider">Behavioral Slippage Alert</p>
              <p className="text-[11px] text-amber-200/90 mt-0.5">{risk.behavioralInsight.insightMessage}</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-between text-xs">
        <button
          id="btn-risk-details"
          onClick={() => setShowDetailsModal(true)}
          className="text-cyan-400 hover:text-cyan-300 underline underline-offset-4 text-xs font-medium transition-colors"
        >
          🔍 How is this calculated?
        </button>
        <span className="text-[10px] text-gray-500 italic max-w-[200px] text-right truncate">
          {risk.disclaimer}
        </span>
      </div>

      {/* DETAILED EXPLANATION MODAL */}
      {showDetailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 text-white shadow-2xl space-y-5">
            <div className="flex justify-between items-center pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <span className="text-xl">🛡</span>
                <div>
                  <h2 className="text-lg font-bold text-white">Modelled Preparation Risk Engine</h2>
                  <p className="text-xs text-gray-400 font-mono">Stage 12 Refined Architecture</p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-white text-xl p-1"
              >
                ✕
              </button>
            </div>

            {/* Disclaimer Callout */}
            <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-blue-300 flex items-start gap-2.5">
              <span className="text-base">ℹ</span>
              <div>
                <p className="font-bold uppercase tracking-wider text-[11px]">Strict Planning Model</p>
                <p className="mt-0.5 text-blue-200/90 leading-relaxed">
                  {risk.disclaimer} This 0–100 score reflects structural vulnerabilities in your current timeline, syllabus coverage, backlog accumulation, and practice volume so you can take preventative action before revision time expires.
                </p>
              </div>
            </div>

            {/* Score Summary */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-gray-950 border border-gray-800">
              <div>
                <span className="text-xs text-gray-400 uppercase tracking-widest">Total Risk Score</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className={`text-3xl font-black font-mono ${statusStyle.text}`}>{risk.overallScore.toFixed(1)}</span>
                  <span className="text-xs text-gray-500">/ 100</span>
                  <span className={`ml-2 px-2 py-0.5 text-xs font-bold rounded-full border ${statusStyle.badge}`}>
                    {risk.state} RISK
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-gray-400">
                <span className="text-gray-500">Highest Risk Contributor:</span>
                <p className="text-white font-bold">{risk.topDriver.label}</p>
                <p className={`font-mono text-xs ${getStatusColor(risk.topDriver.status).text}`}>
                  +{risk.topDriver.weightedScore.toFixed(1)} pts
                </p>
              </div>
            </div>

            {/* Transparent Component Table */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5">
                Transparent Component Weighting & Breakdown
              </h4>
              <div className="space-y-2.5">
                {componentList.map((comp) => {
                  const compStyle = getStatusColor(comp.status);
                  return (
                    <div key={comp.id} className="p-3 rounded-xl bg-gray-950/80 border border-gray-800/80 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-white">{comp.label}</span>
                          <span className="text-[10px] text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800/40 font-mono">
                            {(comp.weight * 100).toFixed(0)}% Weight
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="text-gray-400">{comp.rawScore.toFixed(0)}/100 raw</span>
                          <span className="text-gray-600">→</span>
                          <span className={`font-bold ${compStyle.text}`}>+{comp.weightedScore.toFixed(1)} pts</span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 leading-relaxed">{comp.explanation}</p>
                      <div className="flex items-center justify-between text-[11px] pt-1 text-gray-500">
                        <span>Current Metric: <strong className="text-gray-300 font-mono">{comp.metricValue}</strong></span>
                        <span className={`font-semibold ${compStyle.text}`}>{comp.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actionable Recommendations */}
            {risk.mitigationAdvices.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 flex items-center gap-1.5">
                  <span>⚡</span> High-Impact Actions to Lower Risk
                </h4>
                <div className="space-y-2">
                  {risk.mitigationAdvices.map((advice) => (
                    <div key={advice.id} className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">✓</span>
                        <span className="text-gray-200">{advice.action}</span>
                      </div>
                      <span className="text-emerald-400 font-mono font-bold text-right shrink-0">
                        -{advice.expectedRiskReduction} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-gray-800 flex justify-end">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-xs font-bold transition-colors"
              >
                Close Breakdown
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PreparationRiskCard;
