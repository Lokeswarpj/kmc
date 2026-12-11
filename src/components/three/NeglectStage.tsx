import React, { useEffect, useRef } from 'react';
import type { ConditionId } from '../../data/types';
import { evaluateSimulation, type TelemetryFrame } from '../../engine/clipBuilder';

export const NeglectStage: React.FC<{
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
  const isNeglect = conditionId === 'hemispatial-neglect';
  const isHemianopia = conditionId === 'homonymous-hemianopia';

  // Sweep offset of the diagonal eye-tracking beam
  const beamShiftX = pose.scanAngleRad * 46;

  // Plate targets: 3 left, 3 right
  const plateLeft: [number, number, boolean][] = [
    [102, 186, true],
    [82, 214, false],
    [106, 240, true],
  ];
  const plateRight: [number, number, boolean][] = [
    [154, 182, pose.plateItemsCancelled[3]],
    [168, 212, pose.plateItemsCancelled[4]],
    [152, 238, pose.plateItemsCancelled[5]],
  ];

  const caption = isNeglect
    ? 'Plate & cancellation: left-space omission'
    : isHemianopia
      ? 'Left visual field cut with active compensatory scanning'
      : 'Symmetric bilateral plate & cancellation';

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top Header matching reference */}
      <div className="relative z-10 flex items-start justify-between px-4 pt-3.5 shrink-0">
        <div>
          <div
            className="font-mono-tech text-[11px] uppercase tracking-[0.12em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            Experimental Simulation Viewport
          </div>
          <div
            className="font-mono-tech text-[11px] uppercase tracking-[0.12em] mt-0.5"
            style={{ color: 'rgba(135, 148, 166, 0.72)' }}
          >
            Simulated View // Eye-Tracking Overlay
          </div>
        </div>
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

      {/* Angled Dark Table, Porcelain Plate, Cancellation Sheet & Eye-Tracking Beam */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <svg viewBox="0 0 360 360" className="w-full h-full max-h-full">
          <defs>
            <linearGradient id="tableSurface" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A2029" />
              <stop offset="60%" stopColor="#222934" />
              <stop offset="100%" stopColor="#141921" />
            </linearGradient>
            <linearGradient id="plateRim" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#EDEAE2" />
              <stop offset="100%" stopColor="#C2BDB3" />
            </linearGradient>
            <linearGradient id="plateWell" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#E3DFD6" />
              <stop offset="100%" stopColor="#CFCAC0" />
            </linearGradient>
            <linearGradient id="paperSheet" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EAECEF" />
              <stop offset="100%" stopColor="#D1D6DD" />
            </linearGradient>
            <linearGradient id="gazeBeam" x1="1" y1="0" x2="0.1" y2="0.9">
              <stop offset="0%" stopColor="#45D6C1" stopOpacity="0.02" />
              <stop offset="45%" stopColor="#45D6C1" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#45D6C1" stopOpacity="0.14" />
            </linearGradient>
            <filter id="objShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#000000" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* Angled studio table surface */}
          <polygon points="0,78 360,185 360,355 0,248" fill="url(#tableSurface)" />
          <line x1="0" y1="248" x2="360" y2="355" stroke="#0B0F15" strokeWidth="3" />

          {/* Left hemianopia scotoma veil over left table when Hemianopia is active */}
          {isHemianopia && (
            <polygon
              points="0,78 165,128 165,295 0,248"
              fill="#080C12"
              fillOpacity="0.55"
            />
          )}

          {/* Porcelain Plate */}
          <g filter="url(#objShadow)">
            <ellipse cx="128" cy="210" rx="84" ry="56" fill="url(#plateRim)" />
            <ellipse
              cx="128"
              cy="208"
              rx="64"
              ry="41"
              fill="url(#plateWell)"
              stroke="#B8B2A7"
              strokeWidth="1"
            />
          </g>

          {/* Plate Left Targets (untouched in Neglect, cancelled in Hemianopia/Baseline) */}
          {plateLeft.map(([x, y, isRed], idx) => {
            const cancelled = pose.plateItemsCancelled[idx];
            return (
              <g key={`pl-${idx}`}>
                <ellipse
                  cx={x}
                  cy={y}
                  rx="7.5"
                  ry="5.2"
                  fill="none"
                  stroke={cancelled ? '#45D6C1' : isRed ? '#E45D5D' : '#5B6472'}
                  strokeWidth="1.5"
                />
                {isRed && !cancelled && <ellipse cx={x} cy={y} rx="3.2" ry="2.2" fill="#E45D5D" />}
                {cancelled && (
                  <g stroke="#45D6C1" strokeWidth="1.8" strokeLinecap="round">
                    <line x1={x - 7} y1={y - 5} x2={x + 7} y2={y + 5} />
                    <line x1={x + 7} y1={y - 5} x2={x - 7} y2={y + 5} />
                  </g>
                )}
              </g>
            );
          })}

          {/* Plate Right Targets */}
          {plateRight.map(([x, y, cancelled], idx) => (
            <g key={`pr-${idx}`}>
              <ellipse
                cx={x}
                cy={y}
                rx="7.5"
                ry="5.2"
                fill="none"
                stroke={cancelled ? '#45D6C1' : '#5B6472'}
                strokeWidth="1.5"
              />
              {cancelled && (
                <g stroke="#45D6C1" strokeWidth="1.8" strokeLinecap="round">
                  <line x1={x - 7} y1={y - 5} x2={x + 7} y2={y + 5} />
                  <line x1={x + 7} y1={y - 5} x2={x - 7} y2={y + 5} />
                </g>
              )}
            </g>
          ))}

          {/* Paper Cancellation Sheet */}
          <g transform="translate(245, 245) rotate(16)" filter="url(#objShadow)">
            <rect x="-52" y="-58" width="104" height="116" rx="2" fill="url(#paperSheet)" />
            <line x1="-22" y1="-48" x2="24" y2="-48" stroke="#64748B" strokeWidth="1.5" />

            {/* Left column on paper (untouched in Neglect) */}
            {[-28, 0, 28].map((sy, idx) => {
              const cancelled = pose.plateItemsCancelled[idx];
              return (
                <g key={`sl-${idx}`}>
                  <circle
                    cx="-24"
                    cy={sy}
                    r="6.5"
                    fill="none"
                    stroke={cancelled ? '#0F766E' : idx === 1 ? '#475569' : '#E45D5D'}
                    strokeWidth="1.6"
                  />
                  {!cancelled && (
                    <circle
                      cx="-24"
                      cy={sy}
                      r="2.6"
                      fill={idx === 1 ? '#475569' : '#E45D5D'}
                    />
                  )}
                  {cancelled && (
                    <g stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round">
                      <line x1="-30" y1={sy - 6} x2="-18" y2={sy + 6} />
                      <line x1="-18" y1={sy - 6} x2="-30" y2={sy + 6} />
                    </g>
                  )}
                </g>
              );
            })}

            {/* Center distractor lines & middle targets */}
            <line x1="-8" y1="-22" x2="2" y2="-10" stroke="#475569" strokeWidth="1.3" />
            <line x1="-6" y1="8" x2="4" y2="-4" stroke="#475569" strokeWidth="1.3" />
            <line x1="-6" y1="32" x2="4" y2="20" stroke="#475569" strokeWidth="1.3" />
            <circle cx="0" cy="-32" r="5" fill="none" stroke="#475569" strokeWidth="1.3" />

            {/* Right column on paper (cancelled in Teal) */}
            {[-28, 0, 28].map((sy, idx) => {
              const cancelled = pose.plateItemsCancelled[idx + 3];
              return (
                <g key={`sr-${idx}`}>
                  <circle
                    cx="26"
                    cy={sy}
                    r="6.5"
                    fill="none"
                    stroke={cancelled ? '#0F766E' : '#475569'}
                    strokeWidth="1.6"
                  />
                  {cancelled && (
                    <g stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round">
                      <line x1="20" y1={sy - 6} x2="32" y2={sy + 6} />
                      <line x1="32" y1={sy - 6} x2="20" y2={sy + 6} />
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Diagonal Teal Eye-Tracking Spotlight Beam */}
          <polygon
            points={`350,24 360,96 ${175 + beamShiftX},292 ${82 + beamShiftX},242`}
            fill="url(#gazeBeam)"
            style={{ mixBlendMode: 'screen' }}
          />
        </svg>
      </div>

      {/* Bottom Caption */}
      <div
        className="relative z-10 pb-3.5 text-center text-xs font-medium shrink-0"
        style={{ color: 'var(--ink-muted)' }}
      >
        {caption}
      </div>
    </div>
  );
};
