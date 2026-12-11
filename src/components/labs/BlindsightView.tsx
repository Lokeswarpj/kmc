import React, { useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { BlindsightPerimetryStage } from '../three/BlindsightPerimetryStage';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import { Chip, Headline, MetricBar, More, Screen, Segmented, TraceStrip } from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type BlindsightChoice = 'blindsight' | 'healthy-baseline';

export const BlindsightView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const [choice, setChoice] = useState<BlindsightChoice>(
    initialCondition === 'healthy-baseline' ? 'healthy-baseline' : 'blindsight',
  );
  const [camera, setCamera] = useState<CameraPreset>('posterior-occipital');
  const [cutaway, setCutaway] = useState(true);

  const sim = useSimulation(choice);
  const cond = CONDITIONS[choice];

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'primary-visual-v1' || rId === 'lgn-thalamus' || rId === 'extrastriate-hmt') {
      setChoice('blindsight');
    }
  };

  const specimen = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={camera}
      cutaway={cutaway}
      onSelectRegion={handleRegionClick}
      stageTag={
        choice === 'blindsight'
          ? 'V1 Lesion + Spared LGN → hMT+'
          : 'Intact Striate & Extrastriate Vision'
      }
      isAffected={choice === 'blindsight'}
    />
  );

  const simulation = (
    <BlindsightPerimetryStage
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
        title="Blindsight"
        meta="03 · Vision Without Awareness"
        caption="Above-chance forced-choice performance in a blind field via LGN → hMT+."
      />

      <Segmented
        value={choice}
        onChange={(v) => {
          setChoice(v as BlindsightChoice);
          if (v === 'blindsight') setCutaway(true);
        }}
        options={[
          { id: 'blindsight', label: 'Blindsight (V1 Lesion)' },
          { id: 'healthy-baseline', label: 'Intact Vision' },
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
          label="Forced-Choice Accuracy (LGN → hMT+)"
          valuePct={sim.telemetry.forcedChoice * 100}
          tone="neural"
        />
        <MetricBar
          label="Reported Conscious Awareness (V1)"
          valuePct={choice === 'blindsight' ? 4 : 100}
          tone={choice === 'blindsight' ? 'lesion' : 'neural'}
        />
        <p className="text-sm lg:text-base m-0" style={{ color: 'var(--ink-muted)', lineHeight: 1.45 }}>
          {cond.mechanism}
        </p>
      </div>

      <More>
        <div className="flex flex-col gap-2">
          <div className="font-mono-tech text-xs uppercase" style={{ color: 'var(--ink-muted)' }}>
            Camera &amp; Deep Pathway Cutaway
          </div>
          <Segmented
            value={camera}
            onChange={(v) => setCamera(v as CameraPreset)}
            options={[
              { id: 'posterior-occipital', label: 'V1 Posterior' },
              { id: 'medial-sagittal', label: 'LGN Cutaway' },
              { id: 'lateral-left', label: 'hMT+ Lateral' },
            ]}
          />
          <Chip
            label={cutaway ? 'Deep Cutaway: On' : 'Deep Cutaway: Off'}
            active={cutaway}
            onClick={() => setCutaway((c) => !c)}
          />
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          <strong>Fidelity:</strong> {BRAIN_REGIONS['extrastriate-hmt'].fidelityNote}
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          Refs [3, 4]: {APPROVED_REFERENCES[2].shortLabel}; {APPROVED_REFERENCES[3].shortLabel}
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
          readoutLabel="Forced-Choice Accuracy"
          readoutValuePct={sim.telemetry.forcedChoice * 100}
          conditionId={choice}
          isDivergent={choice === 'blindsight'}
        />
      }
    />
  );
};
