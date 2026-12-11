import React, { useEffect, useRef } from 'react';
import type { ConditionId } from '../../data/types';
import { evaluateSimulation, type TelemetryFrame } from '../../engine/clipBuilder';

export const AlienHandStage: React.FC<{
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

  // Map 3D pose offsets to SVG coordinates for smooth, lifelike hand motion
  const rightDy = (pose.rightHandPos[2] - 0.05) * 90;
  const rightDx = (pose.rightHandPos[0] - 0.16) * 140;
  const leftDy = (pose.leftHandPos[2] - 0.05) * 90 - (pose.leftHandPos[1] - 0.08) * 180;
  const leftDx = (pose.leftHandPos[0] + 0.14) * 140;

  const isCallosal = conditionId === 'alien-hand-callosal';
  const isFrontal = conditionId === 'alien-hand-frontal';
  const isPosterior = conditionId === 'alien-hand-posterior';

  const caption = isCallosal
    ? 'Intermanual conflict / antagonistic motor behavior'
    : isFrontal
      ? 'Forced grasping / stimulus-driven manipulation'
      : isPosterior
        ? 'Involuntary limb levitation / altered ownership'
        : 'Cooperative bimanual motor control';

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3.5 shrink-0">
        <span
          className="font-mono-tech text-[11px] uppercase tracking-[0.12em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Experimental Simulation Viewport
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

      {/* Tailored Coat + Anatomical Hands SVG Illustration */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <svg viewBox="0 0 360 400" className="w-full h-full max-h-full">
          <defs>
            <linearGradient id="coatGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D242E" />
              <stop offset="100%" stopColor="#0E131A" />
            </linearGradient>
            <linearGradient id="skinGradR" x1="0" y1="0" x2="1" y2="0.4">
              <stop offset="0%" stopColor="#E5B9A3" />
              <stop offset="100%" stopColor="#B8846D" />
            </linearGradient>
            <linearGradient id="skinGradL" x1="1" y1="0" x2="0" y2="0.4">
              <stop offset="0%" stopColor="#E5B9A3" />
              <stop offset="100%" stopColor="#B8846D" />
            </linearGradient>
            <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* Coat torso & dark inner shirt */}
          <path d="M55,0 L305,0 L330,400 L30,400 Z" fill="url(#coatGrad)" />
          <path d="M135,0 L225,0 L180,145 Z" fill="#0B0F15" />
          {/* Tailored lapels */}
          <path d="M110,0 L138,0 L180,145 L145,155 L95,70 Z" fill="#232B37" stroke="#2D3746" strokeWidth="1" />
          <path d="M250,0 L222,0 L180,145 L215,155 L265,70 Z" fill="#232B37" stroke="#2D3746" strokeWidth="1" />
          {/* Center placket seam */}
          <line x1="180" y1="145" x2="180" y2="400" stroke="#080C12" strokeWidth="2" />

          {/* 3 Coat Buttons */}
          {[165, 235, 305].map((by, idx) => {
            const fastened = pose.buttonStates[idx];
            return (
              <g key={by}>
                <circle
                  cx="180"
                  cy={by}
                  r="10"
                  fill="#12171F"
                  stroke={fastened ? '#45D6C1' : '#334155'}
                  strokeWidth={fastened ? '1.8' : '1.2'}
                />
                <circle cx="177" cy={by - 2} r="1.4" fill="#475569" />
                <circle cx="183" cy={by - 2} r="1.4" fill="#475569" />
                <circle cx="177" cy={by + 2} r="1.4" fill="#475569" />
                <circle cx="183" cy={by + 2} r="1.4" fill="#475569" />
              </g>
            );
          })}

          {/* Grasp Cylinder for Frontal Variant */}
          {isFrontal && (
            <rect
              x="212"
              y="195"
              width="18"
              height="68"
              rx="6"
              fill="#D97706"
              stroke="#F59E0B"
              strokeWidth="1.2"
              filter="url(#softShadow)"
            />
          )}

          {/* Right Hand (from viewer's right, fastening / intentional) */}
          <g
            transform={`translate(${rightDx}, ${rightDy})`}
            filter="url(#softShadow)"
          >
            {/* Coat sleeve */}
            <path d="M360,185 L275,172 L270,224 L360,242 Z" fill="#181F29" />
            {/* Anatomically contoured hand */}
            <path
              d="M276,178 C255,175 236,170 218,167 C205,165 196,171 200,178 C206,184 222,184 232,186 C214,186 192,184 184,189 C178,193 184,200 196,200 C210,200 222,199 232,199 C214,202 194,202 188,207 C184,212 191,218 204,216 C216,214 228,212 236,212 C222,216 206,218 202,223 C199,227 207,232 218,229 C235,224 256,222 273,218 Z"
              fill="url(#skinGradR)"
            />
          </g>

          {/* Left Hand (from viewer's left, unbuttoning / alien) */}
          <g
            transform={`translate(${leftDx}, ${leftDy})`}
            filter="url(#softShadow)"
          >
            {/* Coat sleeve */}
            <path d="M0,225 L95,212 L100,264 L0,282 Z" fill="#181F29" />
            {/* Anatomically contoured hand */}
            <path
              d="M94,218 C115,215 134,210 152,207 C165,205 174,211 170,218 C164,224 148,224 138,226 C156,226 178,224 186,229 C192,233 186,240 174,240 C160,240 148,239 138,239 C156,242 176,242 182,247 C186,252 179,258 166,256 C154,254 142,252 134,252 C148,256 164,258 168,263 C171,267 163,272 152,269 C135,264 114,262 97,258 Z"
              fill="url(#skinGradL)"
            />
          </g>

          {/* Leader-line callouts */}
          <line x1="196" y1="168" x2="232" y2="118" stroke="#45D6C1" strokeWidth="1.2" />
          <circle cx="196" cy="168" r="4" fill="#45D6C1" />
          <text x="236" y="114" fill="#DCE5EE" fontSize="11" fontFamily="Inter, sans-serif" fontWeight="500">
            {isFrontal ? 'Right Hand · Forced Grasp' : 'Right Hand · Fastening'}
          </text>

          {conditionId !== 'healthy-baseline' && (
            <>
              <line x1="176" y1="252" x2="142" y2="306" stroke="#E45D5D" strokeWidth="1.2" />
              <circle cx="176" cy="252" r="4" fill="#E45D5D" />
              <text
                x="138"
                y="320"
                textAnchor="end"
                fill="#DCE5EE"
                fontSize="11"
                fontFamily="Inter, sans-serif"
                fontWeight="500"
              >
                {isPosterior ? 'Left Hand · Levitation' : 'Left Hand · Unbuttoning'}
              </text>
            </>
          )}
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
