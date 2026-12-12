export type ScreenId =
  | 'opening'
  | 'neglect'
  | 'blindsight'
  | 'alien-hand'
  | 'synthesis';

export type RegionId =
  | 'right-tpj-van'
  | 'right-dan'
  | 'primary-visual-v1'
  | 'lgn-thalamus'
  | 'extrastriate-hmt'
  | 'corpus-callosum'
  | 'medial-frontal-sma'
  | 'posterior-parietal';

export type ConditionId =
  | 'healthy-baseline'
  | 'inattentional-blindness'
  | 'parietal-disengagement'
  | 'hemispatial-neglect'
  | 'homonymous-hemianopia'
  | 'blindsight'
  | 'alien-hand-callosal'
  | 'alien-hand-frontal'
  | 'alien-hand-posterior';

export type PhaseId = 'stimulus' | 'routing' | 'awareness' | 'action';

export type TechnologyId =
  | 'cancellation-test'
  | 'visual-field-perimetry'
  | 'forced-choice-testing'
  | 'tractography-fmri'
  | 'bimanual-exam';

export type MechanismStatus = 'lost' | 'underactive' | 'overactive' | 'spared' | 'disconnected';

export type CameraPreset =
  | 'lateral-right'
  | 'lateral-left'
  | 'posterior-occipital'
  | 'superior'
  | 'medial-sagittal'
  | 'anterior';

export interface BrainRegionDef {
  id: RegionId;
  name: string;
  shortLabel: string;
  meshNames: string[];
  fidelityNote: string;
  isDeep: boolean;
  recommendedCamera: CameraPreset;
  role: string;
  dysfunction: string;
  linkedConditions: ConditionId[];
  connectedRegions: RegionId[];
}

export interface ConditionDef {
  id: ConditionId;
  name: string;
  shortLabel: string;
  category: 'conceptual' | 'attention' | 'vision' | 'action' | 'baseline';
  isDisease: boolean;
  affectedRegions: RegionId[];
  sparedRegions: RegionId[];
  recommendedCamera: CameraPreset;
  definingDissociation: string;
  impairedFunction: string;
  preservedFunction: string;
  mechanism: string;
  keyFinding: string;
  bedsideTest: string;
  clinicalNote: string;
  metrics: {
    leftSpaceDetectionPct: number;
    forcedChoiceAccuracyPct: number;
    reportedAwarenessPct: number;
    voluntaryControlPct: number;
  };
  referenceIds: number[];
}

export interface CyclePhaseDef {
  id: PhaseId;
  label: string;
  shortLabel: string;
  startPct: number;
  endPct: number;
  summary: string;
  activeRegions: RegionId[];
  keyEvent: string;
}

export interface TechnologyDef {
  id: TechnologyId;
  name: string;
  shortLabel: string;
  targetSyndrome: ConditionId;
  principle: string;
  signalMeasured: string;
  strength: string;
  limitation: string;
  bedsideTakeaway: string;
  referenceIds: number[];
}

export interface ReferenceDef {
  id: number;
  citation: string;
  shortLabel: string;
}
