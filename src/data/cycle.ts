import type { CyclePhaseDef, PhaseId } from './types';

export const CYCLE_PHASES: CyclePhaseDef[] = [
  {
    id: 'stimulus',
    label: '1. Sensory Input',
    shortLabel: 'Input',
    startPct: 0,
    endPct: 25,
    summary: 'Visual and proprioceptive signals enter via retina/LGN and ascending sensory tracts.',
    activeRegions: ['lgn-thalamus'],
    keyEvent: 'Retinal & subcortical relay intact',
  },
  {
    id: 'routing',
    label: '2. Network Routing',
    shortLabel: 'Routing',
    startPct: 25,
    endPct: 50,
    summary: 'Dorsal/ventral attention networks and V1/extrastriate pathways route salience and motion.',
    activeRegions: ['primary-visual-v1', 'extrastriate-hmt', 'right-tpj-van', 'right-dan'],
    keyEvent: 'V1 vs LGN→hMT+ & DAN/VAN gating',
  },
  {
    id: 'awareness',
    label: '3. Conscious Awareness',
    shortLabel: 'Awareness',
    startPct: 50,
    endPct: 75,
    summary: 'Integrated frontoparietal and striate-extrastriate activity yields reportable conscious perception.',
    activeRegions: ['primary-visual-v1', 'right-tpj-van', 'posterior-parietal'],
    keyEvent: 'Reportable conscious experience',
  },
  {
    id: 'action',
    label: '4. Voluntary Action',
    shortLabel: 'Action',
    startPct: 75,
    endPct: 100,
    summary: 'Medial frontal (SMA) and callosal coordination align motor execution with intention and agency.',
    activeRegions: ['medial-frontal-sma', 'corpus-callosum', 'posterior-parietal'],
    keyEvent: 'Bimanual & willed motor control',
  },
];

export function getPhaseForProgress(progress01: number): CyclePhaseDef {
  const pct = Math.max(0, Math.min(99.99, progress01 * 100));
  return (
    CYCLE_PHASES.find((p) => pct >= p.startPct && pct < p.endPct) ?? CYCLE_PHASES[0]
  );
}

export function getPhaseCenter(id: PhaseId): number {
  const phase = CYCLE_PHASES.find((p) => p.id === id);
  if (!phase) return 0;
  return (phase.startPct + phase.endPct) / 200;
}
