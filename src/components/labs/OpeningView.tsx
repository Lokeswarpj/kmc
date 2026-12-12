import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import type { CameraPreset, ConditionId, ScreenId } from '../../data/types';
import { SimulationCanvas } from '../three/SimulationCanvas';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import {
  ComparisonToggle,
  Headline,
  MetricBar,
  More,
  Screen,
  Segmented,
  TraceStrip,
} from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type OpeningCondition = 'healthy-baseline' | 'parietal-disengagement';

export const OpeningView: React.FC<{
  onNavigate: (screen: ScreenId, condition?: ConditionId) => void;
}> = ({ onNavigate }) => {
  const [conditionId, setConditionId] = useState<OpeningCondition>('healthy-baseline');
  const [camera, setCamera] = useState<CameraPreset>('superior');
  const sim = useSimulation(conditionId, 8);
  const cond = CONDITIONS[conditionId];
  const isLesion = conditionId === 'parietal-disengagement';

  const handleModeChange = (next: 'normal' | 'lesion') => {
    const nextCond: OpeningCondition =
      next === 'lesion' ? 'parietal-disengagement' : 'healthy-baseline';
    setConditionId(nextCond);
    setCamera(next === 'lesion' ? 'lateral-right' : 'superior');
  };

  const specimen = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={camera}
      cutaway={false}
      stageTag={
        isLesion
          ? 'Right Parietal Disengagement (Illustrative)'
          : 'Normal Brain (Intact Networks)'
      }
      isAffected={isLesion}
    />
  );

  const simulation = <SimulationCanvas pose={sim.pose} />;

  const side = (
    <>
      <Headline
        title="Attention Without Awareness"
        meta="01 · Conceptual Entry"
        caption="Compare flexible selective attention with an illustrative right parietal lesion delaying leftward disengagement."
      />

      <ComparisonToggle
        mode={isLesion ? 'lesion' : 'normal'}
        onChange={handleModeChange}
        ariaLabel="Opening attention comparison"
      />

      <div
        className="p-3 flex flex-col gap-2"
        style={{
          backgroundColor: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-panel)',
        }}
      >
        <MetricBar
          label="Left-Cue Reorienting"
          valuePct={
            isLesion
              ? Math.round(18 + sim.telemetry.routing * 14)
              : Math.round(88 + sim.telemetry.routing * 10)
          }
          tone={isLesion ? 'lesion' : 'neural'}
        />
        <p className="text-xs lg:text-sm m-0" style={{ color: 'var(--ink)', lineHeight: 1.45 }}>
          {cond.mechanism}
        </p>
        <p className="text-xs m-0" style={{ color: 'var(--ink-muted)', lineHeight: 1.38 }}>
          {cond.clinicalNote}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ['neglect', 'hemispatial-neglect', 'Neglect'],
            ['blindsight', 'blindsight', 'Blindsight'],
            ['alien-hand', 'alien-hand-callosal', 'Alien Hand'],
          ] as [ScreenId, ConditionId, string][]
        ).map(([scr, cId, lbl]) => (
          <button
            key={scr}
            type="button"
            onClick={() => onNavigate(scr, cId)}
            className="px-2.5 py-2 text-xs lg:text-sm font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--surface)',
              color: 'var(--ink)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <span>{lbl}</span>
            <ArrowRight size={13} style={{ color: 'var(--neural)' }} />
          </button>
        ))}
      </div>

      <More>
        <div>
          <div className="font-mono-tech text-xs uppercase mb-1.5" style={{ color: 'var(--ink-muted)' }}>
            Camera Angle
          </div>
          <Segmented
            value={camera}
            onChange={(v) => setCamera(v as CameraPreset)}
            options={[
              { id: 'superior', label: 'Top' },
              { id: 'lateral-right', label: 'Right' },
              { id: 'posterior-occipital', label: 'Occipital' },
            ]}
          />
        </div>
        <div>
          <div className="font-mono-tech text-xs uppercase mb-1.5" style={{ color: 'var(--ink-muted)' }}>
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
        </div>
        <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
          Refs [1, 2]: {APPROVED_REFERENCES[0].shortLabel}; {APPROVED_REFERENCES[1].shortLabel}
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
          readoutLabel="Network Routing"
          readoutValuePct={sim.telemetry.routing * 100}
          conditionId={conditionId}
          isDivergent={isLesion}
        />
      }
    />
  );
};
