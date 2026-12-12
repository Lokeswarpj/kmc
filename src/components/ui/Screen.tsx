import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { CYCLE_PHASES, getPhaseForProgress } from '../../data/cycle';
import referenceCurves from '../../data/referenceCurves.json';
import type { ConditionId } from '../../data/types';
import { evaluateSimulation } from '../../engine/clipBuilder';

export const Screen: React.FC<{
  specimen: React.ReactNode;
  simulation: React.ReactNode;
  side: React.ReactNode;
  trace: React.ReactNode;
}> = ({ specimen, simulation, side, trace }) => (
  <div className="flex flex-col flex-1 min-h-0 min-w-0">
    {/* 38% Brain | 37% Simulation | 25% Editorial Panel */}
    <div className="grid flex-1 min-h-0 min-w-0 grid-cols-1 lg:grid-cols-[38fr_37fr_25fr] lg:grid-rows-[minmax(0,1fr)]">
      <section
        className="h-[36vh] min-h-[250px] lg:h-full lg:min-h-0 overflow-hidden border-b lg:border-b-0 lg:border-r min-w-0"
        style={{ borderColor: 'var(--border)' }}
      >
        {specimen}
      </section>
      <section
        className="h-auto lg:h-full lg:min-h-0 overflow-y-auto lg:overflow-hidden border-b lg:border-b-0 lg:border-r min-w-0"
        style={{ borderColor: 'var(--border)' }}
      >
        {simulation}
      </section>
      <aside className="min-h-0 min-w-0 lg:overflow-y-auto px-4 sm:px-5 lg:px-6 py-4 flex flex-col gap-4">
        {side}
      </aside>
    </div>
    <footer className="shrink-0 min-w-0">{trace}</footer>
  </div>
);

export const Headline: React.FC<{
  title: string;
  meta: string;
  caption: string;
}> = ({ title, meta, caption }) => (
  <div
    className="flex flex-col gap-1.5 pb-3"
    style={{ borderBottom: '1px solid var(--border)' }}
  >
    <p
      className="font-mono-tech text-xs font-medium uppercase tracking-[0.14em] m-0"
      style={{ color: 'var(--neural)' }}
    >
      {meta}
    </p>
    <h1 key={title} className="headline-enter">
      {title}
    </h1>
    <p
      className="m-0 text-base lg:text-[18px]"
      style={{
        color: 'var(--ink-muted)',
        lineHeight: 1.45,
      }}
    >
      {caption}
    </p>
  </div>
);

export const ComparisonToggle: React.FC<{
  mode: 'normal' | 'lesion';
  onChange: (next: 'normal' | 'lesion') => void;
  ariaLabel?: string;
}> = ({ mode, onChange, ariaLabel = 'Brain condition comparison' }) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="grid grid-cols-2 p-1 gap-1.5"
    style={{
      backgroundColor: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-control)',
    }}
  >
    <button
      type="button"
      aria-pressed={mode === 'normal'}
      onClick={() => onChange('normal')}
      className="min-h-[42px] px-2.5 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
      style={{
        borderRadius: '4px',
        backgroundColor: mode === 'normal' ? 'var(--neural-dim)' : 'transparent',
        color: mode === 'normal' ? 'var(--neural)' : 'var(--ink-muted)',
        border: mode === 'normal' ? '1px solid var(--neural)' : '1px solid transparent',
      }}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: mode === 'normal' ? 'var(--neural)' : 'rgba(220,229,238,0.22)',
        }}
        aria-hidden="true"
      />
      <span>Normal Brain</span>
    </button>
    <button
      type="button"
      aria-pressed={mode === 'lesion'}
      onClick={() => onChange('lesion')}
      className="min-h-[42px] px-2.5 py-2 text-xs sm:text-sm font-medium cursor-pointer transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
      style={{
        borderRadius: '4px',
        backgroundColor: mode === 'lesion' ? 'var(--lesion-dim)' : 'transparent',
        color: mode === 'lesion' ? 'var(--lesion)' : 'var(--ink-muted)',
        border: mode === 'lesion' ? '1px solid var(--lesion)' : '1px solid transparent',
      }}
    >
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: mode === 'lesion' ? 'var(--lesion)' : 'rgba(220,229,238,0.22)',
        }}
        aria-hidden="true"
      />
      <span>Brain Lesion</span>
    </button>
  </div>
);

export const Chip: React.FC<{
  label: string;
  active?: boolean;
  affected?: boolean;
  onClick: () => void;
}> = ({ label, active = false, affected = false, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="min-h-[44px] px-3.5 py-2 text-left font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 text-base"
    style={{
      borderRadius: 'var(--radius-control)',
      backgroundColor: active
        ? affected
          ? 'var(--lesion-dim)'
          : 'var(--neural-dim)'
        : 'var(--surface)',
      color: 'var(--ink)',
      border: active
        ? `1px solid ${affected ? 'var(--lesion)' : 'var(--neural)'}`
        : '1px solid var(--border)',
    }}
  >
    <span>{label}</span>
    {affected && (
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: 'var(--lesion)',
        }}
        aria-label="Affected"
      />
    )}
  </button>
);

export const MetricBar: React.FC<{
  label: string;
  valuePct: number;
  tone: 'neural' | 'lesion';
}> = ({ label, valuePct, tone }) => {
  const color = tone === 'lesion' ? 'var(--lesion)' : 'var(--neural)';
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium" style={{ color: 'var(--ink-muted)' }}>
          {label}
        </span>
        <span className="font-mono-tech text-base font-semibold" style={{ color }}>
          {Math.round(valuePct)}%
        </span>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden"
        style={{ backgroundColor: 'var(--surface-2)', borderRadius: 'var(--radius-pill)' }}
      >
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${Math.max(2, Math.min(100, valuePct))}%`,
            backgroundColor: color,
            borderRadius: 'var(--radius-pill)',
          }}
        />
      </div>
    </div>
  );
};

export const Segmented: React.FC<{
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}> = ({ options, value, onChange }) => (
  <div
    className="flex flex-wrap sm:flex-nowrap p-1 gap-1"
    style={{
      backgroundColor: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-control)',
    }}
  >
    {options.map((opt) => {
      const active = opt.id === value;
      return (
        <button
          key={opt.id}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(opt.id)}
          className="flex-1 min-h-[38px] px-2 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap text-center"
          style={{
            borderRadius: '4px',
            backgroundColor: active ? 'var(--surface-2)' : 'transparent',
            color: active ? 'var(--ink)' : 'var(--ink-muted)',
            border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
          }}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const More: React.FC<{
  label?: string;
  children: React.ReactNode;
}> = ({ label = 'Technical & Reference Details', children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      style={{
        borderTop: '1px solid var(--border)',
        paddingTop: '10px',
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[40px] py-1.5 flex items-center justify-between font-medium text-sm cursor-pointer"
        style={{ color: 'var(--ink-muted)' }}
      >
        <span>{label}</span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {open && <div className="pt-2.5 flex flex-col gap-3 text-sm">{children}</div>}
    </div>
  );
};

export const TraceStrip: React.FC<{
  progress01: number;
  playing: boolean;
  onTogglePlay: () => void;
  onReplay?: () => void;
  onScrub: (next01: number) => void;
  readoutLabel: string;
  readoutValuePct: number;
  conditionId?: ConditionId;
  isDivergent?: boolean;
}> = ({
  progress01,
  playing,
  onTogglePlay,
  onReplay,
  onScrub,
  readoutLabel,
  readoutValuePct,
  conditionId = 'healthy-baseline',
  isDivergent = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const phase = getPhaseForProgress(progress01);
  const pct = Math.round(progress01 * 100);

  const handlePointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const next = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onScrub(next);
  };

  const baselinePoints = referenceCurves.samples
    .map((s, idx) => `${(idx / 99) * 100},${36 - s.awareness * 30}`)
    .join(' ');

  const activePoints = isDivergent
    ? Array.from({ length: 50 }, (_, idx) => {
        const p = idx / 49;
        const pose = evaluateSimulation(conditionId, p);
        const yVal = conditionId.startsWith('alien-hand')
          ? pose.telemetry.agency
          : conditionId === 'hemispatial-neglect' || conditionId === 'parietal-disengagement'
            ? pose.telemetry.routing
            : pose.telemetry.awareness;
        return `${p * 100},${36 - yVal * 30}`;
      }).join(' ')
    : null;

  return (
    <div
      className="px-3 sm:px-5 lg:px-7 py-2.5 flex flex-wrap lg:flex-nowrap items-center gap-3 lg:gap-5 min-w-0"
      style={{
        backgroundColor: 'var(--surface)',
        borderTop: '1px solid var(--border)',
      }}
    >
      {/* Left: Play/Pause + Replay + Mono Readout */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? 'Pause simulation' : 'Play simulation'}
          className="w-10 h-10 flex items-center justify-center cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--surface-2)',
            color: 'var(--ink)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-control)',
          }}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        {onReplay && (
          <button
            type="button"
            onClick={onReplay}
            aria-label="Replay simulation"
            className="w-10 h-10 flex items-center justify-center cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--surface-2)',
              color: 'var(--ink-muted)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-control)',
            }}
          >
            <RotateCcw size={15} />
          </button>
        )}
        <div>
          <div
            className="font-mono-tech text-[11px] uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            {readoutLabel}
          </div>
          <div
            className="font-mono-tech text-xl lg:text-2xl font-semibold leading-none mt-0.5"
            style={{ color: isDivergent ? 'var(--lesion)' : 'var(--neural)' }}
          >
            {Math.round(readoutValuePct)}%
          </div>
        </div>
      </div>

      {/* Center: Interactive Stages + Dual Neural Waveform (dedicated non-overlapping stack) */}
      <div
        ref={trackRef}
        role="slider"
        aria-label="Neural Processing Timeline"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        tabIndex={0}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          handlePointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) handlePointer(e.clientX);
        }}
        className="relative basis-full lg:basis-0 lg:flex-1 min-w-0 cursor-ew-resize select-none flex flex-col gap-1.5"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-2 gap-y-1 text-[11px] sm:text-xs font-medium">
          {CYCLE_PHASES.map((p) => {
            const active = p.id === phase.id;
            return (
              <div
                key={p.id}
                className="flex items-center gap-1.5 min-w-0"
                style={{
                  color: active ? 'var(--ink)' : 'var(--ink-muted)',
                }}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: active ? 'var(--neural)' : 'rgba(220,229,238,0.2)',
                  }}
                />
                <span className="leading-tight">
                  {p.label.replace('3. Conscious Awareness', '3. Conscious Access')}
                </span>
              </div>
            );
          })}
        </div>

        <div className="relative h-6 w-full">
          <svg viewBox="0 0 100 38" preserveAspectRatio="none" className="w-full h-full">
            <polyline
              fill="none"
              stroke="var(--neural)"
              strokeWidth={activePoints ? '1.2' : '1.8'}
              strokeOpacity={activePoints ? 0.65 : 0.95}
              vectorEffect="non-scaling-stroke"
              points={baselinePoints}
            />
            {activePoints && (
              <polyline
                fill="none"
                stroke="var(--lesion)"
                strokeWidth="1.9"
                vectorEffect="non-scaling-stroke"
                points={activePoints}
              />
            )}
          </svg>
          <div
            className="absolute top-0 bottom-0 w-[1.5px] -translate-x-1/2 pointer-events-none"
            style={{
              left: `${pct}%`,
              backgroundColor: 'var(--ink)',
            }}
          />
        </div>
      </div>

      {/* Right: Simulated Tag */}
      <div className="shrink-0 flex items-center gap-2 text-right ml-auto lg:ml-0">
        <span
          className="font-mono-tech px-2.5 py-1 text-[11px] uppercase tracking-wider whitespace-nowrap"
          style={{
            color: 'var(--ink-muted)',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--bg)',
            borderRadius: '4px',
          }}
        >
          Simulated · {pct}%
        </span>
      </div>
    </div>
  );
};
