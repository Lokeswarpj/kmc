import React, { useEffect, useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { BlindsightPerimetryStage } from '../three/BlindsightPerimetryStage';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import {
  Chip,
  ComparisonToggle,
  Headline,
  More,
  Screen,
  Segmented,
  TraceStrip,
} from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type BlindsightChoice = 'healthy-baseline' | 'blindsight';

export const BlindsightView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const initialChoice: BlindsightChoice =
    initialCondition === 'blindsight' ? 'blindsight' : 'healthy-baseline';

  const [choice, setChoice] = useState<BlindsightChoice>(initialChoice);
  const [camera, setCamera] = useState<CameraPreset>('posterior-occipital');
  const [cutaway, setCutaway] = useState<boolean>(initialChoice === 'blindsight');

  useEffect(() => {
    if (initialCondition === 'blindsight') {
      setChoice('blindsight');
      setCutaway(true);
    }
  }, [initialCondition]);

  const sim = useSimulation(choice, 7);
  const cond = CONDITIONS[choice];
  const isLesion = choice === 'blindsight';

  const handleComparison = (mode: 'normal' | 'lesion') => {
    const next: BlindsightChoice = mode === 'lesion' ? 'blindsight' : 'healthy-baseline';
    setChoice(next);
    setCutaway(mode === 'lesion');
    setCamera('posterior-occipital');
  };

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'primary-visual-v1' || rId === 'lgn-thalamus' || rId === 'extrastriate-hmt') {
      handleComparison('lesion');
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
        isLesion
          ? 'V1 Lesion + Possible LGN → hMT+ Bypass'
          : 'Normal Brain (Intact LGN → V1)'
      }
      isAffected={isLesion}
    />
  );

  const simulation = <BlindsightPerimetryStage pose={sim.pose} />;

  const side = (
    <>
      <Headline
        title="Blindsight"
        meta="03 · Vision Without Awareness"
        caption="Compare intact V1 visual perception with residual motion discrimination after V1 damage."
      />

      <ComparisonToggle
        mode={isLesion ? 'lesion' : 'normal'}
        onChange={handleComparison}
        ariaLabel="Blindsight condition comparison"
      />

      <div
        className="p-3.5 flex flex-col gap-2.5"
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-panel)',
        }}
      >
        <div className="flex items-center justify-between text-xs font-mono-tech uppercase">
          <span style={{ color: 'var(--ink-muted)' }}>Primary Pathway (LGN → V1)</span>
          <span style={{ color: isLesion ? 'var(--lesion)' : 'var(--neural)' }}>
            {isLesion ? 'Disrupted' : 'Intact'}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs font-mono-tech uppercase">
          <span style={{ color: 'var(--ink-muted)' }}>Extrastriate Route (LGN → hMT+)</span>
          <span style={{ color: 'var(--neural)' }}>Intact (Implicated)</span>
        </div>
        <p className="text-sm lg:text-base m-0 pt-1" style={{ color: 'var(--ink)', lineHeight: 1.45 }}>
          {cond.mechanism}
        </p>
        <p className="text-xs m-0" style={{ color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          Schematic example, not patient data or a clinical test. LGN → hMT+ is one implicated route.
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
          onReplay={sim.replay}
          onScrub={sim.scrubTo}
          readoutLabel="Conscious Awareness"
          readoutValuePct={sim.telemetry.awareness * 100}
          conditionId={choice}
          isDivergent={isLesion}
        />
      }
    />
  );
};
