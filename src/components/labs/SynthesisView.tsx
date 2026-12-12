import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { CONDITIONS } from '../../data/conditions';
import { APPROVED_REFERENCES } from '../../data/references';
import { TECHNOLOGIES } from '../../data/technologies';
import type { ConditionId } from '../../data/types';
import { SpecimenCanvas } from '../three/SpecimenCanvas';
import { Chip, Headline, More, Screen, Segmented, TraceStrip } from '../ui/Screen';
import { useSimulation } from '../ui/useSimulation';

type SynthesisTarget = 'hemispatial-neglect' | 'blindsight' | 'alien-hand-callosal';
type PanelMode = 'comparison' | 'investigations' | 'matching';

const SYNDROME_ROWS: { id: SynthesisTarget; label: string }[] = [
  { id: 'hemispatial-neglect', label: 'Hemispatial Neglect' },
  { id: 'blindsight', label: 'Blindsight' },
  { id: 'alien-hand-callosal', label: 'Alien Hand (Callosal)' },
];

export const SynthesisView: React.FC<{
  initialCondition?: ConditionId;
}> = ({ initialCondition }) => {
  const start: SynthesisTarget =
    initialCondition === 'blindsight' || initialCondition === 'alien-hand-callosal'
      ? initialCondition
      : 'hemispatial-neglect';

  const [selected, setSelected] = useState<SynthesisTarget>(start);
  const [panelMode, setPanelMode] = useState<PanelMode>('comparison');
  const [revealAnswers, setRevealAnswers] = useState(false);

  const sim = useSimulation(selected);
  const cond = CONDITIONS[selected];
  const healthy = CONDITIONS['healthy-baseline'];

  const specimen = (
    <SpecimenCanvas
      affectedRegions={healthy.affectedRegions}
      sparedRegions={healthy.sparedRegions}
      cameraPreset={cond.recommendedCamera}
      cutaway={selected !== 'hemispatial-neglect'}
      stageTag="Healthy Reference"
      isAffected={false}
    />
  );

  const simulation = (
    <SpecimenCanvas
      affectedRegions={cond.affectedRegions}
      sparedRegions={cond.sparedRegions}
      cameraPreset={cond.recommendedCamera}
      cutaway={selected !== 'hemispatial-neglect'}
      stageTag={cond.shortLabel}
      isAffected
    />
  );

  const side = (
    <>
      <Headline
        title="Clinical Synthesis"
        meta="05 · Clinical Synthesis"
        caption="Assess attention, visual fields, and motor control separately."
      />

      <Segmented
        value={panelMode}
        onChange={(v) => setPanelMode(v as PanelMode)}
        options={[
          { id: 'comparison', label: 'Comparison' },
          { id: 'investigations', label: 'Bedside Tests' },
          { id: 'matching', label: 'Audience Match' },
        ]}
      />

      <div className="grid grid-cols-1 gap-2">
        {SYNDROME_ROWS.map((row) => (
          <Chip
            key={row.id}
            label={row.label}
            active={selected === row.id}
            affected
            onClick={() => setSelected(row.id)}
          />
        ))}
      </div>

      {panelMode === 'comparison' && (
        <div
          className="p-3.5 flex flex-col gap-2.5"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-panel)',
          }}
        >
          <div className="flex items-start gap-2">
            <XCircle size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--lesion)' }} />
            <div className="text-sm lg:text-base">
              <strong>Lost:</strong> {cond.impairedFunction}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--neural)' }} />
            <div className="text-sm lg:text-base">
              <strong>Preserved:</strong> {cond.preservedFunction}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <AlertTriangle size={18} className="shrink-0 mt-0.5" style={{ color: 'var(--ink-muted)' }} />
            <div className="text-sm lg:text-base" style={{ color: 'var(--ink-muted)' }}>
              <strong style={{ color: 'var(--ink)' }}>Test:</strong> {cond.bedsideTest}
            </div>
          </div>
        </div>
      )}

      {panelMode === 'investigations' && (
        <div className="flex flex-col gap-2">
          {TECHNOLOGIES.map((tech) => (
            <div
              key={tech.id}
              className="p-3"
              style={{
                backgroundColor: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-panel)',
              }}
            >
              <div className="font-medium text-sm" style={{ color: 'var(--neural)' }}>
                {tech.shortLabel}
              </div>
              <div className="text-sm mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                {tech.bedsideTakeaway}
              </div>
            </div>
          ))}
        </div>
      )}

      {panelMode === 'matching' && (
        <div
          className="p-3.5 flex flex-col gap-2.5"
          style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-panel)',
          }}
        >
          <div className="font-mono-tech text-xs uppercase" style={{ color: 'var(--neural)' }}>
            Audience Matching Prompt
          </div>
          <ul className="list-disc pl-5 text-sm flex flex-col gap-1.5 m-0" style={{ color: 'var(--ink-muted)' }}>
            <li>
              Left plate omission →{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {revealAnswers ? 'Hemispatial Neglect (Right VAN/DAN)' : '???'}
              </strong>
            </li>
            <li>
              Above-chance 2AFC in blind field →{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {revealAnswers ? 'Blindsight (V1 lesion, LGN→hMT+)' : '???'}
              </strong>
            </li>
            <li>
              Hand unbuttons other hand →{' '}
              <strong style={{ color: 'var(--ink)' }}>
                {revealAnswers ? 'Alien Hand (Corpus Callosum)' : '???'}
              </strong>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => setRevealAnswers((r) => !r)}
            className="px-3.5 py-2 text-sm font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--neural-dim)',
              color: 'var(--neural)',
              border: '1px solid var(--neural)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            {revealAnswers ? 'Hide Answers' : 'Reveal Answers'}
          </button>
        </div>
      )}

      <More>
        <div className="font-mono-tech text-xs uppercase" style={{ color: 'var(--ink-muted)' }}>
          Approved References [1–5]
        </div>
        <ol className="list-decimal pl-5 text-xs flex flex-col gap-1 m-0" style={{ color: 'var(--ink-muted)' }}>
          {APPROVED_REFERENCES.map((r) => (
            <li key={r.id}>{r.shortLabel}</li>
          ))}
        </ol>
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
          readoutLabel="Network Alignment"
          readoutValuePct={
            selected === 'hemispatial-neglect'
              ? cond.metrics.leftSpaceDetectionPct
              : selected === 'blindsight'
                ? cond.metrics.reportedAwarenessPct
                : cond.metrics.voluntaryControlPct
          }
          conditionId={selected}
          isDivergent
        />
      }
    />
  );
};
