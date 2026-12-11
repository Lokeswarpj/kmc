import referenceCurves from '../data/referenceCurves.json';
import type { ConditionId } from '../data/types';
import { evaluateSimulation, type SimulationPose } from './clipBuilder';

export interface ConditionSummaryMetrics {
  conditionId: ConditionId;
  maxSensory: number;
  maxRouting: number;
  maxAwareness: number;
  maxAgency: number;
  minScanAngleRad: number;
  maxScanAngleRad: number;
  leftCancelledAtEnd: number;
  rightCancelledAtEnd: number;
  forcedChoiceAccuracy: number;
  maxConflictScore: number;
  maxLeftHandY: number;
  maxRightHandCurl: number;
  baselineMatchPct: number;
}

export function measureConditionCycle(conditionId: ConditionId): ConditionSummaryMetrics {
  const poses: SimulationPose[] = [];
  for (let i = 0; i < 100; i++) {
    poses.push(evaluateSimulation(conditionId, i / 100));
  }

  const samples = referenceCurves.samples;
  let baselineMatches = 0;
  for (let i = 0; i < 100; i++) {
    const p = poses[i].telemetry;
    const ref = samples[i];
    const diff =
      Math.abs(p.sensory - ref.sensory) +
      Math.abs(p.routing - ref.routing) +
      Math.abs(p.awareness - ref.awareness) +
      Math.abs(p.agency - ref.agency);
    if (diff < 0.08) baselineMatches++;
  }

  const endPose = poses[95];
  const leftCancelledAtEnd = endPose.plateItemsCancelled.slice(0, 3).filter(Boolean).length;
  const rightCancelledAtEnd = endPose.plateItemsCancelled.slice(3, 6).filter(Boolean).length;

  return {
    conditionId,
    maxSensory: Math.max(...poses.map((p) => p.telemetry.sensory)),
    maxRouting: Math.max(...poses.map((p) => p.telemetry.routing)),
    maxAwareness: Math.max(...poses.map((p) => p.telemetry.awareness)),
    maxAgency: Math.max(...poses.map((p) => p.telemetry.agency)),
    minScanAngleRad: Math.min(...poses.map((p) => p.scanAngleRad)),
    maxScanAngleRad: Math.max(...poses.map((p) => p.scanAngleRad)),
    leftCancelledAtEnd,
    rightCancelledAtEnd,
    forcedChoiceAccuracy: poses[50].telemetry.forcedChoice,
    maxConflictScore: Math.max(...poses.map((p) => p.telemetry.conflictScore)),
    maxLeftHandY: Math.max(...poses.map((p) => p.leftHandPos[1])),
    maxRightHandCurl: Math.max(...poses.map((p) => p.rightHandCurl)),
    baselineMatchPct: baselineMatches,
  };
}
