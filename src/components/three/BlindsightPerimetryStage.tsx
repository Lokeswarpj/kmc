import React, { useEffect, useRef } from 'react';
import type { ConditionId } from '../../data/types';
import { evaluateSimulation, type TelemetryFrame } from '../../engine/clipBuilder';

export const BlindsightPerimetryStage: React.FC<{
  conditionId: ConditionId;
  progress01: number;
  playing: boolean;
  speed: number;
  onAdvanceProgress?: (next01: number) => void;
  onTelemetry?: (frame: TelemetryFrame) => void;
}> = ({
  conditionId,
  progress01,
  playing,
  speed,
  onAdvanceProgress,
  onTelemetry,
}) => {
  const propsRef = useRef({
    conditionId,
    progress01,
    playing,
    speed,
    onAdvanceProgress,
    onTelemetry,
  });
  propsRef.current = {
    conditionId,
    progress01,
    playing,
    speed,
    onAdvanceProgress,
    onTelemetry,
  };

  useEffect(() => {
    if (!playing) return;
    let disposed = false;
    let last = performance.now();
    let localP = propsRef.current.progress01;
    let raf = 0;

    const tick = (now: number) => {
      if (disposed) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      localP = (localP + dt * 0.16 * propsRef.current.speed) % 1;
      propsRef.current.onAdvanceProgress?.(localP);
      const pose = evaluateSimulation(propsRef.current.conditionId, localP);
      propsRef.current.onTelemetry?.(pose.telemetry);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [playing]);

  const pose = evaluateSimulation(conditionId, progress01);
  const isBlindsight = conditionId === 'blindsight';

  // Map movingTarget [-0.93..-0.37], [-0.26..0.26] into SVG polar coordinates centered at (160, 145)
  const cx = 160;
  const cy = 145;
  const tx = cx - 48 + Math.sin(progress01 * Math.PI * 2) * 24;
  const ty = cy + Math.cos(progress01 * Math.PI * 4) * 32;
  const rx = tx + Math.sin(progress01 * Math.PI * 10) * (isBlindsight ? 4 : 0);
  const ry = ty + Math.cos(progress01 * Math.PI * 10) * (isBlindsight ? 4 : 0);

  const pulseX = 76 + progress01 * 168;

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-4 lg:p-5 select-none overflow-hidden"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between shrink-0">
        <span
          className="font-mono-tech text-[11px] uppercase tracking-[0.12em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Visual-Field Perimetry
        </span>
        <span
          className="font-mono-tech px-2 py-0.5 text-[10px] uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--ink-muted)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
          }}
        >
          Simulated
        </span>
      </div>

      {/* Calibrated Polar Perimetry SVG */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <svg viewBox="0 0 320 290" className="w-full h-full max-h-[340px]">
          {/* Concentric 10, 20, 30 deg rings */}
          {[38, 74, 110].map((r, idx) => (
            <g key={r}>
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="rgba(220,229,238,0.12)"
                strokeWidth="1"
              />
              <text
                x={cx + r * 0.72}
                y={cy - r * 0.72}
                fill="#8794A6"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {(idx + 1) * 10}°
              </text>
            </g>
          ))}

          {/* Meridians */}
          <line x1={cx - 125} y1={cy} x2={cx + 125} y2={cy} stroke="rgba(220,229,238,0.12)" strokeWidth="1" />
          <line x1={cx} y1={cy - 125} x2={cx} y2={cy + 125} stroke="rgba(220,229,238,0.12)" strokeWidth="1" />

          {/* Left-hemifield scotoma wedge */}
          {isBlindsight && (
            <path
              d={`M ${cx} ${cy} L ${cx - 64} ${cy - 88} A 108 108 0 0 0 ${cx - 64} ${cy + 88} Z`}
              fill="rgba(228, 93, 93, 0.16)"
              stroke="#E45D5D"
              strokeWidth="1.2"
            />
          )}

          {/* Forced-choice tracking ring + target */}
          <circle
            cx={rx}
            cy={ry}
            r="14"
            fill="rgba(69, 214, 193, 0.12)"
            stroke="#45D6C1"
            strokeWidth="1.8"
          />
          <circle cx={tx} cy={ty} r="5" fill="#45D6C1" />

          <text
            x={rx + 18}
            y={ry + 3}
            fill="#45D6C1"
            fontSize="9.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            TARGET
          </text>
          <text
            x={rx + 18}
            y={ry + 15}
            fill="#8794A6"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            [{Math.round(pose.telemetry.forcedChoice * 100)}% DETECTION]
          </text>
        </svg>
      </div>

      {/* Bottom Dual Pathway Schematic */}
      <div className="shrink-0 flex flex-col gap-2.5 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3">
          <span
            className="font-mono-tech px-2 py-1 text-[11px] shrink-0"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
              color: 'var(--ink)',
            }}
          >
            LGN → V1
          </span>
          <div className="relative flex-1 flex items-center">
            <div
              className="w-full h-[2px]"
              style={{ backgroundColor: isBlindsight ? 'var(--lesion)' : 'var(--neural)' }}
            />
            {isBlindsight && (
              <span
                className="absolute left-1/2 -translate-x-1/2 px-1.5 font-mono-tech text-xs font-bold"
                style={{ backgroundColor: 'var(--bg)', color: 'var(--lesion)' }}
              >
                //
              </span>
            )}
          </div>
          <span
            className="font-mono-tech text-[11px] uppercase shrink-0"
            style={{ color: isBlindsight ? 'var(--lesion)' : 'var(--neural)' }}
          >
            {isBlindsight ? 'Disrupted' : 'Intact'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="font-mono-tech px-2 py-1 text-[11px] shrink-0"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '4px',
              color: 'var(--ink)',
            }}
          >
            LGN → hMT+
          </span>
          <div className="relative flex-1 h-4 flex items-center">
            <svg viewBox="0 0 320 20" preserveAspectRatio="none" className="w-full h-full">
              <line x1="0" y1="10" x2="320" y2="10" stroke="#45D6C1" strokeWidth="1.8" />
              <circle cx={pulseX} cy="10" r="3.5" fill="#DCE5EE" />
            </svg>
          </div>
          <span
            className="font-mono-tech text-[11px] uppercase shrink-0"
            style={{ color: 'var(--neural)' }}
          >
            Bypass [Intact]
          </span>
        </div>
      </div>
    </div>
  );
};
