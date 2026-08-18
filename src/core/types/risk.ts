export type RiskComponentId =
  | 'revision_buffer'
  | 'syllabus_coverage'
  | 'backlog_schedule'
  | 'pyq_practice'
  | 'mock_readiness';

export type RiskState = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';

export interface RiskComponent {
  id: RiskComponentId;
  label: string;
  weight: number; // e.g. 0.30 (30%)
  rawScore: number; // 0 to 100 (100 = maximum risk)
  weightedScore: number; // rawScore * weight
  status: RiskState;
  explanation: string;
  metricValue: string; // e.g. "+120h buffer", "42% covered", "3.5h backlog"
}

export interface RiskWeights {
  revisionBuffer: number; // Default 0.30 (30%)
  syllabusCoverage: number; // Default 0.25 (25%)
  backlogSchedule: number; // Default 0.20 (20%)
  pyqPractice: number; // Default 0.15 (15%)
  mockReadiness: number; // Default 0.10 (10%)
}

export interface RiskMitigationAdvice {
  id: string;
  targetComponent: RiskComponentId;
  priority: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  action: string;
  expectedRiskReduction: number; // in risk points e.g. -8.5
}

export interface BehavioralSlippageInsight {
  hasSlippageEvidence: boolean;
  derailmentRate: number; // 0 to 1
  topDerailmentReason?: string;
  averageLostHoursPerWeek: number;
  insightMessage: string;
}

export interface ModelledPreparationRisk {
  overallScore: number; // 0 to 100
  state: RiskState;
  components: Record<RiskComponentId, RiskComponent>;
  weights: RiskWeights;
  topDriver: RiskComponent;
  mitigationAdvices: RiskMitigationAdvice[];
  behavioralInsight?: BehavioralSlippageInsight;
  calculatedAt: string;
  disclaimer: string;
}
