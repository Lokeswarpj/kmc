import referenceCurves from '../data/referenceCurves.json';
import type { ConditionId } from '../data/types';

export interface TelemetryFrame {
  progress01: number;
  sensory: number;
  routing: number;
  awareness: number;
  agency: number;
  leftDetection: number;
  forcedChoice: number;
  conflictScore: number;
}

export interface SimulationPose {
  conditionId: ConditionId;
  telemetry: TelemetryFrame;
  // Opening / Attention
  spotlightX: number;
  unexpectedStimulusX: number;
  unexpectedDetected: boolean;
  // Neglect vs Hemianopia
  scanAngleRad: number; // negative = left space, positive = right space
  plateItemsCancelled: [boolean, boolean, boolean, boolean, boolean, boolean]; // 0..2 left, 3..5 right
  hemianopiaVeilOpacity: number;
  // Blindsight
  movingTargetX: number;
  movingTargetY: number;
  forcedChoicePointerX: number;
  forcedChoicePointerY: number;
  v1SignalStrength: number;
  lgnHmtBypassStrength: number;
  // Alien Hand
  rightHandPos: [number, number, number];
  leftHandPos: [number, number, number];
  rightHandCurl: number;
  leftHandCurl: number;
  buttonStates: [boolean, boolean, boolean];
  graspObjectHeld: boolean;
}

interface CurveSample {
  pct: number;
  sensory: number;
  routing: number;
  awareness: number;
  agency: number;
}

const SAMPLES: CurveSample[] = referenceCurves.samples;

function sampleBaseline(progress01: number): {
  sensory: number;
  routing: number;
  awareness: number;
  agency: number;
} {
  const p = ((progress01 % 1) + 1) % 1;
  const idxFloat = p * (SAMPLES.length - 1);
  const i0 = Math.floor(idxFloat);
  const i1 = Math.min(SAMPLES.length - 1, i0 + 1);
  const frac = idxFloat - i0;
  const a = SAMPLES[i0];
  const b = SAMPLES[i1];
  return {
    sensory: a.sensory + (b.sensory - a.sensory) * frac,
    routing: a.routing + (b.routing - a.routing) * frac,
    awareness: a.awareness + (b.awareness - a.awareness) * frac,
    agency: a.agency + (b.agency - a.agency) * frac,
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function evaluateSimulation(
  conditionId: ConditionId,
  progress01: number,
): SimulationPose {
  const t = ((progress01 % 1) + 1) % 1;
  const base = sampleBaseline(t);

  let sensory = base.sensory;
  let routing = base.routing;
  let awareness = base.awareness;
  let agency = base.agency;
  let leftDetection = 1.0;
  let forcedChoice = 1.0;
  let conflictScore = 0.0;

  // Defaults
  let spotlightX = Math.sin(t * Math.PI * 2) * 0.75;
  const unexpectedStimulusX = -1.1 + t * 2.2;
  let unexpectedDetected = t > 0.35 && t < 0.65;

  let scanAngleRad = Math.sin(t * Math.PI * 2) * 0.75; // sweeps -0.75 (left) to +0.75 (right)
  let plateItemsCancelled: [boolean, boolean, boolean, boolean, boolean, boolean] = [
    t >= 0.22,
    t >= 0.34,
    t >= 0.46,
    t >= 0.58,
    t >= 0.7,
    t >= 0.82,
  ];
  let hemianopiaVeilOpacity = 0;

  const movingTargetX = -0.65 + Math.sin(t * Math.PI * 2) * 0.28;
  const movingTargetY = Math.cos(t * Math.PI * 4) * 0.26;
  let forcedChoicePointerX = movingTargetX;
  let forcedChoicePointerY = movingTargetY;
  let v1SignalStrength = 1.0;
  let lgnHmtBypassStrength = 0.5;

  let rightHandPos: [number, number, number] = [0.42, 0.05, 0.12];
  let leftHandPos: [number, number, number] = [-0.42, 0.05, 0.12];
  let rightHandCurl = 0.2;
  let leftHandCurl = 0.2;
  let buttonStates: [boolean, boolean, boolean] = [t > 0.25, t > 0.5, t > 0.75];
  let graspObjectHeld = false;

  switch (conditionId) {
    case 'healthy-baseline': {
      // Cooperative bimanual buttoning
      const reachPhase = Math.sin(t * Math.PI * 6) * 0.08;
      rightHandPos = [0.18, 0.06 + Math.abs(reachPhase), (t - 0.5) * 0.45];
      leftHandPos = [-0.18, 0.06 + Math.abs(reachPhase), (t - 0.5) * 0.45];
      rightHandCurl = 0.45 + 0.2 * Math.sin(t * Math.PI * 6);
      leftHandCurl = 0.45 + 0.2 * Math.sin(t * Math.PI * 6);
      break;
    }

    case 'inattentional-blindness': {
      // High focal load narrows spotlight; unexpected stimulus passes unnoticed
      spotlightX = 0.55 + Math.sin(t * Math.PI * 6) * 0.18;
      unexpectedDetected = false;
      routing = base.routing * 0.72;
      awareness = base.awareness * 0.26;
      leftDetection = 0.5;
      forcedChoice = 0.62;
      break;
    }

    case 'hemispatial-neglect': {
      // Right-hemisphere VAN/DAN disruption: scanning stays locked to right space (> 0)
      scanAngleRad = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * Math.PI * 4));
      plateItemsCancelled = [false, false, false, t >= 0.24, t >= 0.48, t >= 0.72];
      routing = base.routing * 0.35;
      awareness = base.awareness * 0.24;
      leftDetection = 0.18;
      forcedChoice = 0.84;
      break;
    }

    case 'homonymous-hemianopia': {
      // Left V1 field cut, BUT intact DAN/VAN actively scans left to compensate
      hemianopiaVeilOpacity = 0.72;
      scanAngleRad = -0.68 * Math.sin(t * Math.PI * 2);
      plateItemsCancelled = [
        t >= 0.3,
        t >= 0.42,
        t >= 0.54,
        t >= 0.64,
        t >= 0.74,
        t >= 0.86,
      ];
      routing = base.routing * 0.92;
      awareness = base.awareness * 0.55;
      leftDetection = 0.76;
      forcedChoice = 0.5;
      break;
    }

    case 'blindsight': {
      // V1 lesioned (awareness ~4%), LGN->hMT+ intact (forced choice ~82%)
      hemianopiaVeilOpacity = 0.82;
      v1SignalStrength = 0.06;
      lgnHmtBypassStrength = 0.92;
      // Slight deterministic jitter around true target (~82% accuracy)
      forcedChoicePointerX = movingTargetX + Math.sin(t * Math.PI * 10) * 0.06;
      forcedChoicePointerY = movingTargetY + Math.cos(t * Math.PI * 10) * 0.06;
      routing = base.routing * 0.78;
      awareness = base.awareness * 0.05;
      leftDetection = 0.12;
      forcedChoice = 0.82;
      break;
    }

    case 'alien-hand-callosal': {
      // Right hand buttons; left hand follows slightly behind and UNDOES them
      const zTarget = -0.25 + (t % 0.33) * 1.5;
      rightHandPos = [0.16, 0.08 + Math.sin(t * Math.PI * 6) * 0.05, zTarget];
      leftHandPos = [-0.14, 0.11 + Math.cos(t * Math.PI * 6) * 0.06, zTarget - 0.08];
      rightHandCurl = 0.65;
      leftHandCurl = 0.75;
      // Buttons fastened by right hand then undone by left hand
      buttonStates = [
        t >= 0.15 && t < 0.32,
        t >= 0.45 && t < 0.62,
        t >= 0.75 && t < 0.92,
      ];
      agency = base.agency * 0.28;
      conflictScore = 0.88;
      break;
    }

    case 'alien-hand-frontal': {
      // Affected hand involuntarily lunges and locks onto object (forced grasping)
      const lunge = clamp01(t * 2.5);
      rightHandPos = [0.45 - lunge * 0.25, 0.08, 0.05];
      leftHandPos = [-0.45, 0.05, 0.15];
      rightHandCurl = t > 0.2 ? 0.95 : 0.3 + t * 3.0;
      leftHandCurl = 0.15;
      graspObjectHeld = t > 0.22;
      buttonStates = [false, false, false];
      agency = base.agency * 0.32;
      conflictScore = 0.74;
      break;
    }

    case 'alien-hand-posterior': {
      // Affected left hand levitates involuntarily upward with altered ownership
      const lift = 0.08 + 0.52 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2));
      leftHandPos = [-0.36, lift, -0.05 + Math.sin(t * Math.PI * 2) * 0.12];
      rightHandPos = [0.42, 0.05, 0.12];
      leftHandCurl = 0.35 + 0.15 * Math.sin(t * Math.PI * 4);
      rightHandCurl = 0.2;
      buttonStates = [false, false, false];
      agency = base.agency * 0.35;
      conflictScore = 0.65;
      break;
    }
  }

  return {
    conditionId,
    telemetry: {
      progress01: t,
      sensory: clamp01(sensory),
      routing: clamp01(routing),
      awareness: clamp01(awareness),
      agency: clamp01(agency),
      leftDetection,
      forcedChoice,
      conflictScore,
    },
    spotlightX,
    unexpectedStimulusX,
    unexpectedDetected,
    scanAngleRad,
    plateItemsCancelled,
    hemianopiaVeilOpacity,
    movingTargetX,
    movingTargetY,
    forcedChoicePointerX,
    forcedChoicePointerY,
    v1SignalStrength,
    lgnHmtBypassStrength,
    rightHandPos,
    leftHandPos,
    rightHandCurl,
    leftHandCurl,
    buttonStates,
    graspObjectHeld,
  };
}
