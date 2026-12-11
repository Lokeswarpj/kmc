import React, { useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { SimulationCanvas } from '../three/SimulationCanvas';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import { Chip, Headline, MetricBar, More, Screen, Segmented, TraceStrip } from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type NeglectChoice = 'hemispatial-neglect' | 'homonymous-hemianopia' | 'healthy-baseline';

export const NeglectView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const startChoice: NeglectChoice =
    initialCondition === 'homonymous-hemianopia' || initialCondition === 'healthy-baseline'
      ? initialCondition
      : 'hemispatial-neglect';

  const [choice, setChoice] = useState<NeglectChoice>(startChoice);
  const [camera, setCamera] = useState<CameraPreset>('lateral-right');
  const [cutaway, setCutaway] = useState(false);

  const sim = useSimulation(choice);
  const cond = CONDITIONS[choice];

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'right-tpj-van' || rId === 'right-dan') {
      setChoice('hemispatial-neglect');
      setCamera('lateral-right');
    } else if (rId === 'primary-visual-v1') {
      setChoice('homonymous-hemianopia');
      setCamera('posterior-occipital');
    }
  };

  const selectChoice = (next: NeglectChoice) => {
    setChoice(next);
    setCamera(CONDITIONS[next].recommendedCamera);
  };

  const specimen = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={camera}
      cutaway={cutaway}
      onSelectRegion={handleRegionClick}
      stageTag={
        choice === 'hemispatial-neglect'
          ? 'Right VAN / DAN Lesion'
          : choice === 'homonymous-hemianopia'
            ? 'V1 Lesion (Attention Intact)'
            : 'Intact Attention Networks'
      }
      isAffected={choice !== 'healthy-baseline'}
    />
  );

  const simulation = (
    <SimulationCanvas
      mode="neglect"
      conditionId={choice}
      progress01={sim.progress01}
      playing={sim.playing}
      speed={sim.speed}
      onAdvanceProgress={sim.scrubTo}
      onTelemetry={sim.setTelemetry}
      stageTag={
        choice === 'hemispatial-neglect'
          ? 'Plate & Cancellation: Left Omission'
          : choice === 'homonymous-hemianopia'
            ? 'Field Cut + Active Scanning'
            : 'Symmetric Bilateral Cancellation'
      }
      isAffected={choice === 'hemispatial-neglect'}
    />
  );

  const side = (
    <>
      <Headline
        title="Hemispatial Neglect"
        meta="02 · Spatial Attention"
        caption="Right parietal lesion impairs left-space attention while primary vision remains intact."
      />

      <Segmented
        value={choice}
        onChange={(v) => selectChoice(v as NeglectChoice)}
        options={[
          { id: 'hemispatial-neglect', label: 'Neglect' },
          { id: 'homonymous-hemianopia', label: 'Hemianopia' },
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
          label="Left-Space Detection"
          valuePct={cond.metrics.leftSpaceDetectionPct}
          tone={choice === 'hemispatial-neglect' ? 'lesion' : 'neural'}
        />
        <p className="text-sm lg:text-base m-0" style={{ color: 'var(--ink)', lineHeight: 1.45 }}>
          <strong style={{ color: 'var(--neural)' }}>Finding:</strong> {cond.keyFinding}
        </p>
        <p className="text-sm m-0" style={{ color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          {cond.mechanism}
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
              { id: 'lateral-right', label: 'Right Hem' },
              { id: 'posterior-occipital', label: 'Occipital' },
              { id: 'superior', label: 'Top' },
            ]}
          />
          <Chip
            label={cutaway ? 'Cutaway: On' : 'Cutaway: Off'}
            active={cutaway}
            onClick={() => setCutaway((c) => !c)}
          />
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          <strong>Fidelity:</strong> {BRAIN_REGIONS['right-tpj-van'].fidelityNote}
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          Ref [2]: {APPROVED_REFERENCES[1].citation}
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
          readoutLabel="Left-Space Detection"
          readoutValuePct={sim.telemetry.leftDetection * 100}
          conditionId={choice}
          isDivergent={choice === 'hemispatial-neglect'}
        />
      }
    />
  );
};
