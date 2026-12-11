import React, { useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { AlienHandStage } from '../three/AlienHandStage';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import { Chip, Headline, MetricBar, More, Screen, Segmented, TraceStrip } from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type AlienChoice =
  | 'alien-hand-callosal'
  | 'alien-hand-frontal'
  | 'alien-hand-posterior'
  | 'healthy-baseline';

export const AlienHandView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const startChoice: AlienChoice =
    initialCondition === 'alien-hand-frontal' ||
    initialCondition === 'alien-hand-posterior' ||
    initialCondition === 'healthy-baseline'
      ? initialCondition
      : 'alien-hand-callosal';

  const [choice, setChoice] = useState<AlienChoice>(startChoice);
  const [camera, setCamera] = useState<CameraPreset>(CONDITIONS[startChoice].recommendedCamera);
  const [cutaway, setCutaway] = useState(true);

  const sim = useSimulation(choice);
  const cond = CONDITIONS[choice];

  const selectChoice = (next: AlienChoice) => {
    setChoice(next);
    setCamera(CONDITIONS[next].recommendedCamera);
  };

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'corpus-callosum') selectChoice('alien-hand-callosal');
    else if (rId === 'medial-frontal-sma') selectChoice('alien-hand-frontal');
    else if (rId === 'posterior-parietal') selectChoice('alien-hand-posterior');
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
              : 'Intact Bimanual Control'
      }
      isAffected={choice !== 'healthy-baseline'}
    />
  );

  const simulation = (
    <AlienHandStage
      conditionId={choice}
      progress01={sim.progress01}
      playing={sim.playing}
      speed={sim.speed}
      onAdvanceProgress={sim.scrubTo}
      onTelemetry={sim.setTelemetry}
    />
  );

  const side = (
    <>
      <Headline
        title="Alien Hand Syndrome"
        meta="04 · Voluntary Action"
        caption="Purposeful movement without conscious intention—variants overlap clinically."
      />

      <Segmented
        value={choice}
        onChange={(v) => selectChoice(v as AlienChoice)}
        options={[
          { id: 'alien-hand-callosal', label: 'Callosal' },
          { id: 'alien-hand-frontal', label: 'Frontal' },
          { id: 'alien-hand-posterior', label: 'Posterior' },
          { id: 'healthy-baseline', label: 'Baseline' },
        ]}
      />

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
          tone={choice === 'healthy-baseline' ? 'neural' : 'lesion'}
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
          onScrub={sim.scrubTo}
          readoutLabel="Voluntary Agency"
          readoutValuePct={cond.metrics.voluntaryControlPct}
          conditionId={choice}
          isDivergent={choice !== 'healthy-baseline'}
        />
      }
    />
  );
};
