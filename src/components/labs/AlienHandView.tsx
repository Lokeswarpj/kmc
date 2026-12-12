import React, { useEffect, useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { AlienHandStage } from '../three/AlienHandStage';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import {
  Chip,
  ComparisonToggle,
  Headline,
  MetricBar,
  More,
  Screen,
  Segmented,
  TraceStrip,
} from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type AlienLesionSubtype =
  | 'alien-hand-callosal'
  | 'alien-hand-frontal'
  | 'alien-hand-posterior';
type AlienChoice = 'healthy-baseline' | AlienLesionSubtype;

export const AlienHandView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const initialChoice: AlienChoice =
    initialCondition === 'alien-hand-callosal' ||
    initialCondition === 'alien-hand-frontal' ||
    initialCondition === 'alien-hand-posterior'
      ? initialCondition
      : 'healthy-baseline';

  const [choice, setChoice] = useState<AlienChoice>(initialChoice);
  const [lesionSubtype, setLesionSubtype] = useState<AlienLesionSubtype>(
    initialChoice === 'healthy-baseline' ? 'alien-hand-callosal' : initialChoice,
  );
  const [camera, setCamera] = useState<CameraPreset>(
    initialChoice === 'healthy-baseline'
      ? 'medial-sagittal'
      : CONDITIONS[initialChoice].recommendedCamera,
  );
  const [cutaway, setCutaway] = useState<boolean>(initialChoice !== 'healthy-baseline');

  useEffect(() => {
    if (
      initialCondition === 'alien-hand-callosal' ||
      initialCondition === 'alien-hand-frontal' ||
      initialCondition === 'alien-hand-posterior'
    ) {
      setChoice(initialCondition);
      setLesionSubtype(initialCondition);
      setCamera(CONDITIONS[initialCondition].recommendedCamera);
      setCutaway(true);
    }
  }, [initialCondition]);

  const sim = useSimulation(choice, 8);
  const cond = CONDITIONS[choice];
  const isLesion = choice !== 'healthy-baseline';

  const handleComparison = (mode: 'normal' | 'lesion') => {
    const next: AlienChoice = mode === 'normal' ? 'healthy-baseline' : lesionSubtype;
    setChoice(next);
    setCamera(next === 'healthy-baseline' ? 'medial-sagittal' : CONDITIONS[next].recommendedCamera);
    setCutaway(mode === 'lesion');
  };

  const selectSubtype = (sub: AlienLesionSubtype) => {
    setLesionSubtype(sub);
    setChoice(sub);
    setCamera(CONDITIONS[sub].recommendedCamera);
    setCutaway(true);
  };

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'corpus-callosum') selectSubtype('alien-hand-callosal');
    else if (rId === 'medial-frontal-sma') selectSubtype('alien-hand-frontal');
    else if (rId === 'posterior-parietal') selectSubtype('alien-hand-posterior');
  };

  const specimen = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={camera}
      cutaway={cutaway}
      onSelectRegion={handleRegionClick}
      stageTag={
        choice === 'alien-hand-callosal'
          ? 'Corpus Callosum Lesion'
          : choice === 'alien-hand-frontal'
            ? 'Medial Frontal / SMA Lesion'
            : choice === 'alien-hand-posterior'
              ? 'Posterior Parietal Lesion'
              : 'Normal Brain (Intact Bimanual Control)'
      }
      isAffected={isLesion}
    />
  );

  const simulation = <AlienHandStage pose={sim.pose} />;

  const side = (
    <>
      <Headline
        title="Alien Hand Syndrome"
        meta="04 · Voluntary Action"
        caption="Compare cooperative bimanual control with purposeful movements opposing conscious intent."
      />

      <ComparisonToggle
        mode={isLesion ? 'lesion' : 'normal'}
        onChange={handleComparison}
        ariaLabel="Voluntary action condition comparison"
      />

      {isLesion && (
        <Segmented
          value={lesionSubtype}
          onChange={(v) => selectSubtype(v as AlienLesionSubtype)}
          options={[
            { id: 'alien-hand-callosal', label: 'Callosal' },
            { id: 'alien-hand-frontal', label: 'Frontal' },
            { id: 'alien-hand-posterior', label: 'Posterior' },
          ]}
        />
      )}

      <div
        className="p-3.5 flex flex-col gap-3"
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-panel)',
        }}
      >
        <MetricBar
          label="Voluntary Motor Agency"
          valuePct={cond.metrics.voluntaryControlPct}
          tone={isLesion ? 'lesion' : 'neural'}
        />
        <p className="text-sm lg:text-base m-0" style={{ color: 'var(--ink)', lineHeight: 1.45 }}>
          <strong style={{ color: 'var(--neural)' }}>Finding:</strong> {cond.keyFinding}
        </p>
        <p className="text-sm m-0" style={{ color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          {cond.clinicalNote}
        </p>
      </div>

      <More>
        <div className="flex flex-col gap-2">
          <div className="font-mono-tech text-xs uppercase" style={{ color: 'var(--ink-muted)' }}>
            Camera &amp; Cutaway
          </div>
          <Segmented
            value={camera}
            onChange={(v) => setCamera(v as CameraPreset)}
            options={[
              { id: 'medial-sagittal', label: 'Sagittal' },
              { id: 'lateral-left', label: 'Parietal' },
              { id: 'anterior', label: 'Frontal' },
            ]}
          />
          <Chip
            label={cutaway ? 'Cutaway: On' : 'Cutaway: Off'}
            active={cutaway}
            onClick={() => setCutaway((c) => !c)}
          />
        </div>
        <div className="font-mono-tech text-xs uppercase" style={{ color: 'var(--ink-muted)' }}>
          Playback Speed
        </div>
        <Segmented
          value={String(sim.speed)}
          onChange={(v) => sim.setSpeed(Number(v))}
          options={[
            { id: '0.5', label: '0.5×' },
            { id: '1', label: '1×' },
            { id: '1.5', label: '1.5×' },
          ]}
        />
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          <strong>Fidelity:</strong> {BRAIN_REGIONS['corpus-callosum'].fidelityNote}
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          Ref [5]: {APPROVED_REFERENCES[4].citation}
        </div>
      </More>
    </>
  );

  return (
    <Screen
      specimen={specimen}
      simulation={simulation}
      side={side}
      trace={
        <TraceStrip
          progress01={sim.progress01}
          playing={sim.playing}
          onTogglePlay={sim.togglePlay}
          onReplay={sim.replay}
          onScrub={sim.scrubTo}
          readoutLabel="Voluntary Agency"
          readoutValuePct={cond.metrics.voluntaryControlPct}
          conditionId={choice}
          isDivergent={isLesion}
        />
      }
    />
  );
};
