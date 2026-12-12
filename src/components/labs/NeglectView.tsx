import React, { useEffect, useState } from 'react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { BRAIN_REGIONS } from '../../data/regions';
import type { CameraPreset, ConditionId, RegionId } from '../../data/types';
import { NeglectStage } from '../three/NeglectStage';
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

type NeglectChoice = 'healthy-baseline' | 'hemispatial-neglect' | 'homonymous-hemianopia';
type NeglectLesionSubtype = 'hemispatial-neglect' | 'homonymous-hemianopia';

export const NeglectView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const initialChoice: NeglectChoice =
    initialCondition === 'hemispatial-neglect' || initialCondition === 'homonymous-hemianopia'
      ? initialCondition
      : 'healthy-baseline';

  const [choice, setChoice] = useState<NeglectChoice>(initialChoice);
  const [lesionSubtype, setLesionSubtype] = useState<NeglectLesionSubtype>(
    initialChoice === 'homonymous-hemianopia' ? 'homonymous-hemianopia' : 'hemispatial-neglect',
  );
  const [camera, setCamera] = useState<CameraPreset>(CONDITIONS[initialChoice].recommendedCamera);
  const [cutaway, setCutaway] = useState(false);

  useEffect(() => {
    if (initialCondition === 'hemispatial-neglect' || initialCondition === 'homonymous-hemianopia') {
      setChoice(initialCondition);
      setLesionSubtype(initialCondition);
      setCamera(CONDITIONS[initialCondition].recommendedCamera);
    }
  }, [initialCondition]);

  const sim = useSimulation(choice, 10);
  const cond = CONDITIONS[choice];
  const isLesion = choice !== 'healthy-baseline';

  const handleComparison = (mode: 'normal' | 'lesion') => {
    const next: NeglectChoice = mode === 'normal' ? 'healthy-baseline' : lesionSubtype;
    setChoice(next);
    setCamera(CONDITIONS[next].recommendedCamera);
  };

  const selectSubtype = (sub: NeglectLesionSubtype) => {
    setLesionSubtype(sub);
    setChoice(sub);
    setCamera(CONDITIONS[sub].recommendedCamera);
  };

  const handleRegionClick = (rId: RegionId) => {
    if (rId === 'right-tpj-van' || rId === 'right-dan') {
      selectSubtype('hemispatial-neglect');
    } else if (rId === 'primary-visual-v1') {
      selectSubtype('homonymous-hemianopia');
    }
  };

  const markedPct = Math.round(
    (sim.pose.neglect16.markedCount / sim.pose.neglect16.totalCount) * 100,
  );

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
            : 'Normal Brain (Intact Attention)'
      }
      isAffected={isLesion}
    />
  );

  const simulation = <NeglectStage pose={sim.pose} />;

  const side = (
    <>
      <Headline
        title="Hemispatial Neglect"
        meta="02 · Spatial Attention"
        caption="Compare intact bilateral search with right-hemisphere spatial neglect and hemianopia."
      />

      <ComparisonToggle
        mode={isLesion ? 'lesion' : 'normal'}
        onChange={handleComparison}
        ariaLabel="Spatial attention condition comparison"
      />

      {isLesion && (
        <Segmented
          value={lesionSubtype}
          onChange={(v) => selectSubtype(v as NeglectLesionSubtype)}
          options={[
            { id: 'hemispatial-neglect', label: 'Spatial Neglect' },
            { id: 'homonymous-hemianopia', label: 'Hemianopia' },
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
          label={`Simulated Targets Marked (${sim.pose.neglect16.markedCount}/${sim.pose.neglect16.totalCount})`}
          valuePct={markedPct}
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
          onReplay={sim.replay}
          onScrub={sim.scrubTo}
          readoutLabel="Simulated Coverage"
          readoutValuePct={markedPct}
          conditionId={choice}
          isDivergent={choice === 'hemispatial-neglect'}
        />
      }
    />
  );
};
