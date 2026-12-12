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

export interface AttentionPose {
  isLesion: boolean;
  spheres: { x: number; y: number; tone: 0 | 1 | 2 }[];
  cueIdx: number;
  focusX: number;
  focusY: number;
  isWaiting: boolean;
  isShifting: boolean;
  isLeftCued: boolean;
  focusText: string;
  outputLabel: 'SELECTED' | 'SHIFTING' | 'DELAYED';
  priorityText: string;
  noteText: string;
}

export interface Neglect16Pose {
  cursorX: number;
  cursorY: number;
  cursorVisible: boolean;
  scanPathPoints: [number, number][];
  markedIndices: number[];
  missedRevealOpacity: number;
  markedCount: number;
  totalCount: number;
  phaseText: string;
  outcomeText: string;
  showHemianopiaField: boolean;
}

export interface BlindsightMotionPose {
  stimOpacity: number;
  motionDir: 1 | -1;
  dotOffsets: { cx: number; cy: number }[];
  showBlindField: boolean;
  mainRouteBroken: boolean;
  pulse1Progress: number;
  pulse2Progress: number;
  pulseVisible: boolean;
  awarenessText: string;
  responseText: string;
  noteText: string;
}

export interface MotorActionPose {
  rightX: number;
  rightY: number;
  rightRot: number;
  leftX: number;
  leftY: number;
  leftRot: number;
  buttonClosed: number;
  ringR: number;
  ringOpacity: number;
  ringColor: string;
  trailROpacity: number;
  trailLOpacity: number;
  rightLabel: string;
  leftLabel: string;
  phaseText: string;
  outcomeText: string;
  variant: 'normal' | 'callosal' | 'frontal' | 'posterior';
  graspHeld: boolean;
  levitationOffsetY: number;
}

export interface SimulationPose {
  conditionId: ConditionId;
  telemetry: TelemetryFrame;
  // Opening / Attention
  spotlightX: number;
  unexpectedStimulusX: number;
  unexpectedDetected: boolean;
  attention: AttentionPose;
  // Neglect vs Hemianopia
  scanAngleRad: number; // negative = left space, positive = right space
  plateItemsCancelled: [boolean, boolean, boolean, boolean, boolean, boolean]; // 0..2 left, 3..5 right
  hemianopiaVeilOpacity: number;
  neglect16: Neglect16Pose;
  // Blindsight
  movingTargetX: number;
  movingTargetY: number;
  forcedChoicePointerX: number;
  forcedChoicePointerY: number;
  v1SignalStrength: number;
  lgnHmtBypassStrength: number;
  blindsightMotion: BlindsightMotionPose;
  // Alien Hand
  rightHandPos: [number, number, number];
  leftHandPos: [number, number, number];
  rightHandCurl: number;
  leftHandCurl: number;
  buttonStates: [boolean, boolean, boolean];
  graspObjectHeld: boolean;
  motorAction: MotorActionPose;
}

interface CurveSample {
  pct: number;
  sensory: number;
  routing: number;
  awareness: number;
  agency: number;
}

const SAMPLES: CurveSample[] = referenceCurves.samples;

// Exact 16 coordinates from neuroscience_motion_demo.html (8 plate: 4 left, 4 right; 8 paper: 4 left, 4 right)
export const NEGLECT_TARGET_COORDS: [number, number, 0 | 1][] = [
  [122, 151, 0],
  [110, 193, 0],
  [122, 235, 0],
  [145, 256, 0],
  [198, 151, 1],
  [210, 193, 1],
  [198, 235, 1],
  [175, 256, 1],
  [331, 148, 0],
  [355, 177, 0],
  [331, 221, 0],
  [355, 258, 0],
  [449, 148, 1],
  [425, 177, 1],
  [449, 221, 1],
  [425, 258, 1],
];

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

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(x: number): number {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
}

export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildAttentionPose(conditionId: ConditionId, t01: number): AttentionPose {
  const s = t01 * 8;
  const lesion = conditionId === 'parietal-disengagement' || conditionId === 'inattentional-blindness';
  const spheres: { x: number; y: number; tone: 0 | 1 | 2 }[] = [];
  for (let i = 0; i < 6; i++) {
    spheres.push({
      x: 77 + i * 77 + Math.sin(s * 0.8 + i * 1.7) * 17,
      y: 170 + (i % 2) * 45 + Math.cos(s * 0.9 + i) * 9,
      tone: (i % 3) as 0 | 1 | 2,
    });
  }

  let left: boolean;
  let waiting: boolean;
  let f: number;

  if (lesion) {
    left = s >= 1.6 && s < 6.6;
    waiting = left && s < 5.0;
    if (s < 5.0) {
      f = 0;
    } else if (s < 6.6) {
      // Sluggish partial disengagement toward midline only — fails to capture left target
      f = smoothstep((s - 5.0) / 1.4) * 0.42;
    } else {
      // Snaps back rightward
      f = 0.42 * (1 - smoothstep((s - 6.6) / 0.55));
    }
  } else {
    left = s >= 2 && s < 6;
    waiting = left && s < 2.25;
    if (s < 2) {
      f = 0;
    } else if (s < 6) {
      f = smoothstep((s - 2.25) / 0.55);
    } else {
      f = 1 - smoothstep((s - 6) / 0.55);
    }
  }

  const idx = left ? 1 : 4;
  const rightAnchor = spheres[4];
  const leftTarget = spheres[1];
  const focusX = mix(rightAnchor.x, leftTarget.x, f);
  const focusY = mix(rightAnchor.y, leftTarget.y, f) + 16;
  const isShifting = lesion ? left && !waiting : !waiting && f > 0.02 && f < 0.98;

  const focusText = lesion
    ? waiting
      ? 'STUCK ON RIGHT · LEFT CUE IGNORED'
      : left
        ? 'SLUGGISH PARTIAL DRIFT (FAILS TO CAPTURE LEFT)'
        : 'ANCHORED TO RIGHT HEMIFIELD'
    : waiting
      ? 'CUED LEFT · DISENGAGING RIGHT'
      : isShifting
        ? 'SHIFTING ATTENTION'
        : left
          ? 'LEFT TARGET PRIORITIZED'
          : 'RIGHT TARGET PRIORITIZED';

  const outputLabel: 'SELECTED' | 'SHIFTING' | 'DELAYED' =
    lesion && left ? (waiting ? 'DELAYED' : 'SHIFTING') : isShifting || waiting ? 'SHIFTING' : 'SELECTED';

  const priorityText = lesion
    ? waiting
      ? 'Locked rightward'
      : left
        ? 'Partial midline drift'
        : 'Right hemifield bias'
    : isShifting || waiting
      ? 'Reorienting cleanly'
      : left
        ? 'Left target selected'
        : 'Right target selected';

  const noteText = lesion
    ? waiting
      ? 'Left target is cued (pulsing white ring), yet right-parietal damage traps attention on the right.'
      : 'Sluggish disengagement stalls near midline without capturing the left target.'
    : 'Normal selective attention: the spotlight shifts briskly to whichever side is cued.';

  return {
    isLesion: lesion,
    spheres,
    cueIdx: idx,
    focusX,
    focusY,
    isWaiting: waiting,
    isShifting,
    isLeftCued: left,
    focusText,
    outputLabel,
    priorityText,
    noteText,
  };
}

function buildNeglect16Pose(conditionId: ConditionId, t01: number): Neglect16Pose {
  const t = t01 * 10;
  const lesion = conditionId === 'hemispatial-neglect';
  const hemianopia = conditionId === 'homonymous-hemianopia';
  const order = lesion
    ? [4, 5, 6, 7, 12, 13, 14, 15]
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

  const scanT = clamp01((t - 0.7) / 6.8) * order.length;
  const count = Math.min(order.length, Math.floor(scanT));
  const idx = Math.min(order.length - 1, count);
  const next = NEGLECT_TARGET_COORDS[order[idx]];
  const prev = idx === 0 ? next : NEGLECT_TARGET_COORDS[order[idx - 1]];
  const f = smoothstep(scanT - count);
  const cursorX = mix(prev[0], next[0], f);
  const cursorY = mix(prev[1], next[1], f);
  const cursorVisible = t > 0.7 && t < 7.7;

  const markedIndices = order.slice(0, count);
  const scanPathPoints: [number, number][] = markedIndices.map((i) => [
    NEGLECT_TARGET_COORDS[i][0],
    NEGLECT_TARGET_COORDS[i][1],
  ]);
  if (cursorVisible) scanPathPoints.push([cursorX, cursorY]);

  const missedRevealOpacity = lesion && t > 7.7 ? smoothstep((t - 7.7) / 0.55) : 0;

  const phaseText =
    t < 0.7
      ? '01 / Both tasks contain targets on the left and right.'
      : t < 7.7
        ? lesion
          ? '02 / Attention favors the right half of each task; left targets are not marked.'
          : hemianopia
            ? '02 / Despite left field loss, active scanning visits targets on both sides.'
            : '02 / Attention visits targets on both sides.'
        : lesion
          ? '03 / The reveal highlights the targets omitted on the left.'
          : '03 / All targets on both sides have been marked.';

  const outcomeText = lesion
    ? 'Illustrative left-sided omissions within each task, despite targets being physically present.'
    : hemianopia
      ? 'Left hemianopic field cut present, yet intact attention networks compensate across both halves.'
      : 'Targets on both sides are attended and marked.';

  return {
    cursorX,
    cursorY,
    cursorVisible,
    scanPathPoints,
    markedIndices,
    missedRevealOpacity,
    markedCount: markedIndices.length,
    totalCount: 16,
    phaseText,
    outcomeText,
    showHemianopiaField: hemianopia,
  };
}

function buildBlindsightMotionPose(
  conditionId: ConditionId,
  t01: number,
  cycleIndex: number,
): BlindsightMotionPose {
  const s = t01 * 7;
  const lesion = conditionId === 'blindsight';
  const shown = s > 1 && s < 4.5;
  const dir: 1 | -1 = cycleIndex % 2 === 1 ? -1 : 1;
  const stimOpacity = shown ? smoothstep((s - 1) * 4) : 0;

  const dotOffsets: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 18; i++) {
    const cx = (((i * 37 + s * 40 * dir) % 66) + 66) % 66 - 33;
    const cy = ((i * 23) % 62) - 31;
    dotOffsets.push({ cx, cy });
  }

  const pulseF = clamp01((s - 1.4) / 1.6);
  const pulse1Progress = pulseF * (lesion ? 0.56 : 1);
  const pulse2Progress = pulseF;
  const pulseVisible = s > 1.4 && s < 3.4;

  const response = s >= 4.5;
  const awarenessText = response
    ? lesion
      ? 'Not reported'
      : 'Motion seen'
    : 'Awaiting stimulus';
  const responseText = response
    ? lesion
      ? `Direction guessed ${dir === 1 ? '→' : '←'}`
      : 'Direction identified'
    : 'Awaiting response';

  const noteText =
    s < 1
      ? 'Maintain central fixation. A motion stimulus will appear in the left field.'
      : shown
        ? 'Moving dots are visible in the external stimulus view; reported awareness is modeled separately.'
        : response
          ? lesion
            ? 'Example blindsight trial: a direction response can occur without reported visual awareness. Not every trial or patient shows this.'
            : 'With an intact visual pathway, motion can be consciously reported.'
          : 'Stimulus ends.';

  return {
    stimOpacity,
    motionDir: dir,
    dotOffsets,
    showBlindField: lesion,
    mainRouteBroken: lesion,
    pulse1Progress,
    pulse2Progress,
    pulseVisible,
    awarenessText,
    responseText,
    noteText,
  };
}

function buildMotorActionPose(conditionId: ConditionId, t01: number): MotorActionPose {
  const t = t01 * 8;
  if (conditionId === 'alien-hand-frontal') {
    const reach = smoothstep((t - 0.5) / 1.2);
    const hold = t > 1.8;
    const rightX = mix(63, 165, reach);
    const rightY = mix(251, 185, reach);
    const leftX = 497;
    const leftY = 251;
    return {
      rightX,
      rightY,
      rightRot: mix(-15, 10, reach),
      leftX,
      leftY,
      leftRot: -15,
      buttonClosed: 0,
      ringR: hold ? 22 + 8 * Math.sin(t * 3) : 20,
      ringOpacity: hold ? 0.75 : 0,
      ringColor: '#ff777d',
      trailROpacity: reach * 0.65,
      trailLOpacity: 0,
      rightLabel: t < 0.6 ? 'Ready' : hold ? 'Forced Grasp' : 'Reaching',
      leftLabel: 'Resting',
      phaseText:
        t < 0.6
          ? '01 / Hand rests near an environmental object.'
          : hold
            ? '02 / Affected hand locks onto the object with difficulty releasing.'
            : '02 / Reflexive grasp reaches automatically.',
      outcomeText:
        'Frontal variant: medial frontal / SMA disruption disinhibits involuntary grasping and groping.',
      variant: 'frontal',
      graspHeld: hold,
      levitationOffsetY: 0,
    };
  }

  if (conditionId === 'alien-hand-posterior') {
    const lift = smoothstep((t - 0.6) / 2.2) * (1 - smoothstep((t - 6.2) / 1.4));
    const levitationOffsetY = lift * 95;
    return {
      rightX: 63,
      rightY: 251,
      rightRot: -15,
      leftX: 497 - lift * 38,
      leftY: 251 - levitationOffsetY,
      leftRot: mix(-15, 18, lift),
      buttonClosed: 0,
      ringR: 22,
      ringOpacity: lift * 0.6,
      ringColor: '#ff777d',
      trailROpacity: 0,
      trailLOpacity: lift * 0.75,
      rightLabel: 'Resting',
      leftLabel: lift > 0.25 ? 'Levitating' : 'Ready',
      phaseText:
        lift < 0.2
          ? '01 / Both upper limbs begin in a resting posture.'
          : '02 / Left limb drifts upward involuntarily with altered limb ownership.',
      outcomeText:
        'Posterior variant: parietal lesion disrupts proprioceptive integration and sense of limb ownership.',
      variant: 'posterior',
      graspHeld: false,
      levitationOffsetY,
    };
  }

  const lesion = conditionId === 'alien-hand-callosal';
  const r = smoothstep((t - 0.55) / 1.0) * (1 - smoothstep((t - 2.25) / 0.8));
  const l = lesion
    ? smoothstep((t - 3.0) / 1.0) * (1 - smoothstep((t - 5.0) / 0.9))
    : smoothstep((t - 0.45) / 1.1) * (1 - smoothstep((t - 2.35) / 0.8));

  const rightX = mix(63, 151, r);
  const rightY = mix(251, 166, r) - Math.sin(r * Math.PI) * 12;
  const leftX = mix(497, 409, l);
  const leftY = mix(251, 166, l) - Math.sin(l * Math.PI) * 12;
  const buttonClosed = smoothstep((t - 1.7) / 0.45) * (lesion ? 1 - smoothstep((t - 4.25) / 0.45) : 1);

  const hit =
    t < 3.5
      ? Math.max(0, 1 - Math.abs(t - 2.02) / 0.65)
      : lesion
        ? Math.max(0, 1 - Math.abs(t - 4.55) / 0.65)
        : 0;

  const rightLabel =
    t < 0.5 ? 'Ready' : t < 2.3 ? 'Fastening' : t < 3.2 ? 'Releasing' : 'Resting';
  const leftLabel = lesion
    ? t < 3
      ? 'Ready'
      : t < 4.9
        ? 'Unfastening'
        : 'Releasing'
    : t < 0.5
      ? 'Ready'
      : t < 2.5
        ? 'Stabilizing'
        : 'Resting';

  const phaseText =
    t < 0.55
      ? '01 / Both hands prepare for a buttoning task.'
      : t < 2.3
        ? '02 / The right hand moves in and fastens the button.'
        : t < 3.0
          ? '03 / The button is fastened.'
          : lesion
            ? t < 4.9
              ? '04 / The left hand reverses the action.'
              : '05 / The task remains incomplete despite purposeful movement.'
            : '04 / The hands cooperate and the button stays fastened.';

  const outcomeText = lesion
    ? 'One hand may undo the purposeful action of the other.'
    : 'The hands coordinate to complete the action.';

  return {
    rightX,
    rightY,
    rightRot: mix(-15, 7, r),
    leftX,
    leftY,
    leftRot: mix(-15, 7, l),
    buttonClosed,
    ringR: 18 + (1 - hit) * 16,
    ringOpacity: hit,
    ringColor: t > 3.5 && lesion ? '#ff777d' : '#67e4d2',
    trailROpacity: r * 0.65,
    trailLOpacity: l * 0.65,
    rightLabel,
    leftLabel,
    phaseText,
    outcomeText,
    variant: lesion ? 'callosal' : 'normal',
    graspHeld: false,
    levitationOffsetY: 0,
  };
}

export function evaluateSimulation(
  conditionId: ConditionId,
  progress01: number,
  cycleIndex = 0,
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

  let spotlightX = Math.sin(t * Math.PI * 2) * 0.75;
  const unexpectedStimulusX = -1.1 + t * 2.2;
  let unexpectedDetected = t > 0.35 && t < 0.65;

  let scanAngleRad = Math.sin(t * Math.PI * 2) * 0.75;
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
      const reachPhase = Math.sin(t * Math.PI * 6) * 0.08;
      rightHandPos = [0.18, 0.06 + Math.abs(reachPhase), (t - 0.5) * 0.45];
      leftHandPos = [-0.18, 0.06 + Math.abs(reachPhase), (t - 0.5) * 0.45];
      rightHandCurl = 0.45 + 0.2 * Math.sin(t * Math.PI * 6);
      leftHandCurl = 0.45 + 0.2 * Math.sin(t * Math.PI * 6);
      break;
    }

    case 'inattentional-blindness': {
      spotlightX = 0.55 + Math.sin(t * Math.PI * 6) * 0.18;
      unexpectedDetected = false;
      routing = base.routing * 0.72;
      awareness = base.awareness * 0.26;
      leftDetection = 0.5;
      forcedChoice = 0.62;
      break;
    }

    case 'parietal-disengagement': {
      spotlightX = t >= 0.25 && t < 0.55 ? 0.58 : Math.sin(t * Math.PI * 2) * 0.65;
      unexpectedDetected = t >= 0.58 && t < 0.75;
      routing = base.routing * 0.48;
      awareness = base.awareness * 0.42;
      leftDetection = 0.45;
      forcedChoice = 0.8;
      break;
    }

    case 'hemispatial-neglect': {
      scanAngleRad = 0.22 + 0.52 * (0.5 + 0.5 * Math.sin(t * Math.PI * 4));
      plateItemsCancelled = [false, false, false, t >= 0.24, t >= 0.48, t >= 0.72];
      routing = base.routing * 0.35;
      awareness = base.awareness * 0.24;
      leftDetection = 0.18;
      forcedChoice = 0.84;
      break;
    }

    case 'homonymous-hemianopia': {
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
      hemianopiaVeilOpacity = 0.82;
      v1SignalStrength = 0.06;
      lgnHmtBypassStrength = 0.92;
      forcedChoicePointerX = movingTargetX + Math.sin(t * Math.PI * 10) * 0.06;
      forcedChoicePointerY = movingTargetY + Math.cos(t * Math.PI * 10) * 0.06;
      routing = base.routing * 0.78;
      awareness = base.awareness * 0.05;
      leftDetection = 0.12;
      forcedChoice = 0.82;
      break;
    }

    case 'alien-hand-callosal': {
      const zTarget = -0.25 + (t % 0.33) * 1.5;
      rightHandPos = [0.16, 0.08 + Math.sin(t * Math.PI * 6) * 0.05, zTarget];
      leftHandPos = [-0.14, 0.11 + Math.cos(t * Math.PI * 6) * 0.06, zTarget - 0.08];
      rightHandCurl = 0.65;
      leftHandCurl = 0.75;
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
    attention: buildAttentionPose(conditionId, t),
    scanAngleRad,
    plateItemsCancelled,
    hemianopiaVeilOpacity,
    neglect16: buildNeglect16Pose(conditionId, t),
    movingTargetX,
    movingTargetY,
    forcedChoicePointerX,
    forcedChoicePointerY,
    v1SignalStrength,
    lgnHmtBypassStrength,
    blindsightMotion: buildBlindsightMotionPose(conditionId, t, cycleIndex),
    rightHandPos,
    leftHandPos,
    rightHandCurl,
    leftHandCurl,
    buttonStates,
    graspObjectHeld,
    motorAction: buildMotorActionPose(conditionId, t),
  };
}
