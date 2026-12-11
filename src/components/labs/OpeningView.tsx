import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import type { CameraPreset, ConditionId, ScreenId } from '../../data/types';
import { SimulationCanvas } from '../three/SimulationCanvas';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import { Headline, MetricBar, More, Screen, Segmented, TraceStrip } from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

export const OpeningView: React.FC<{
  onNavigate: (screen: ScreenId, condition?: ConditionId) => void;
}> = ({ onNavigate }) => {
  const [conditionId, setConditionId] = useState<'inattentional-blindness' | 'healthy-baseline'>(
    'inattentional-blindness',
  );
  const [camera, setCamera] = useState<CameraPreset>('superior');
  const sim = useSimulation(conditionId);
  const cond = CONDITIONS[conditionId];

  const specimen = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={camera}
      cutaway={false}
      stageTag="Healthy Brain (No Lesion)"
      isAffected={false}
    />
  );

  const simulation = (
    <SimulationCanvas
      mode="opening"
      conditionId={conditionId}
      progress01={sim.progress01}
      playing={sim.playing}
      speed={sim.speed}
      onAdvanceProgress={sim.scrubTo}
      onTelemetry={sim.setTelemetry}
      stageTag={
        conditionId === 'inattentional-blindness'
          ? 'Attentional Bottleneck'
          : 'Broad Attentional Sweep'
      }
      isAffected={false}
    />
  );

  const side = (
    <>
      <Headline
        title="Attention Without Awareness"
        meta="01 · Conceptual Entry"
        caption="High focal load narrows conscious perception even in healthy observers."
      />

      <Segmented
        value={conditionId}
        onChange={(v) => setConditionId(v as 'inattentional-blindness' | 'healthy-baseline')}
        options={[
          { id: 'inattentional-blindness', label: 'Inattentional Blindness' },
          { id: 'healthy-baseline', label: 'Full Attention' },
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
          label="Unexpected-Event Awareness"
          valuePct={cond.metrics.reportedAwarenessPct}
          tone={conditionId === 'inattentional-blindness' ? 'lesion' : 'neural'}
        />
        <p className="text-sm lg:text-base m-0" style={{ color: 'var(--ink)', lineHeight: 1.45 }}>
          {cond.mechanism}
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
          Ref [1]: {APPROVED_REFERENCES[0].citation}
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
          readoutLabel="Conscious Awareness"
          readoutValuePct={sim.telemetry.awareness * 100}
          conditionId={conditionId}
          isDivergent={conditionId === 'inattentional-blindness'}
        />
      }
    />
  );
};
