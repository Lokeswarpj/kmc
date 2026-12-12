import React, { useId } from 'react';
import { NEGLECT_TARGET_COORDS, type SimulationPose } from '../../engine/clipBuilder';

export const NeglectStage: React.FC<{
  pose: SimulationPose;
}> = ({ pose }) => {
  const uid = useId().replace(/:/g, '');
  const n = pose.neglect16;
  const markedSet = new Set(n.markedIndices);
  const scanD =
    n.scanPathPoints.length > 0
      ? 'M' + n.scanPathPoints.map(([x, y]) => `${x} ${y}`).join(' L')
      : '';

  return (
    <div
      className="w-full h-full flex flex-col justify-between p-3 sm:p-4 gap-2.5 min-w-0 select-none"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Top HUD */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <span
          className="font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.12em]"
          style={{ color: 'var(--ink-muted)' }}
        >
          Behavioral Simulation // Attention Trace
        </span>
        <span
          className="font-mono-tech px-2 py-0.5 text-[10px] uppercase tracking-wider shrink-0"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--neural)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
          }}
        >
          {n.markedCount} / {n.totalCount} Marked
        </span>
      </div>

      {/* Top-Down Tabletop: Ceramic Plate & Paper Cancellation Test */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        style={{
          backgroundColor: '#0a111a',
          border: '1px solid var(--border)',
          borderRadius: '8px',
        }}
      >
        <svg
          viewBox="0 0 560 355"
          className="w-full h-full max-h-full block"
          role="img"
          aria-label="Top-down view of a ceramic plate and a paper cancellation test with sixteen targets on both sides"
        >
          <defs>
            <linearGradient id={`desk-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#283946" />
              <stop offset="1" stopColor="#111d28" />
            </linearGradient>
            <radialGradient id={`plate-${uid}`} cx="0.42" cy="0.32">
              <stop stopColor="#faf4df" />
              <stop offset="0.72" stopColor="#e7ddc6" />
              <stop offset="0.9" stopColor="#b6b5a7" />
              <stop offset="1" stopColor="#e4e0cb" />
            </radialGradient>
            <linearGradient id={`paper-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#f1f2e8" />
              <stop offset="1" stopColor="#c5d1ce" />
            </linearGradient>
            <radialGradient id={`focus-${uid}`}>
              <stop stopColor="#60e9d6" stopOpacity="0.24" />
              <stop offset="1" stopColor="#60e9d6" stopOpacity="0" />
            </radialGradient>
            <filter id={`shadow-${uid}`}>
              <feDropShadow dx="0" dy="5" stdDeviation="5" floodOpacity="0.45" />
            </filter>
            <pattern id={`grid-${uid}`} width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M28 0H0V28" stroke="#7899a7" strokeOpacity="0.055" fill="none" />
            </pattern>
          </defs>

          <rect width="560" height="355" fill={`url(#grid-${uid})`} />
          <rect
            x="32"
            y="36"
            width="496"
            height="276"
            rx="16"
            fill={`url(#desk-${uid})`}
            stroke="#405561"
          />

          {/* Optional Hemianopia field cut indicator on left edge */}
          {n.showHemianopiaField && (
            <rect
              x="32"
              y="36"
              width="248"
              height="276"
              rx="16"
              fill="#080c12"
              fillOpacity="0.35"
            />
          )}

          <path
            d="M280 37V311"
            stroke="#a0c0cb"
            strokeOpacity="0.25"
            strokeDasharray="4 6"
          />
          <g
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
            fill="#aabcc8"
            textAnchor="middle"
            letterSpacing="0.8"
          >
            <text x="155" y="60">PLATE / OBJECT TASK</text>
            <text x="405" y="60">PAPER / SEARCH TASK</text>
          </g>

          {/* Ceramic Plate */}
          <g filter={`url(#shadow-${uid})`} transform="translate(0, -14)">
            <circle cx="160" cy="193" r="100" fill={`url(#plate-${uid})`} />
            <circle cx="160" cy="193" r="77" fill="none" stroke="#a19f90" strokeWidth="1.5" />
            <circle cx="160" cy="193" r="71" fill="none" stroke="#f7f2df" strokeOpacity="0.8" />
          </g>

          {/* Paper Cancellation Sheet */}
          <g filter={`url(#shadow-${uid})`} transform="translate(0, -14)">
            <rect x="299" y="99" width="182" height="195" rx="3" fill={`url(#paper-${uid})`} />
            <path d="M317 121H463" stroke="#76838a" strokeWidth="1.4" />
            <text
              x="390"
              y="114"
              textAnchor="middle"
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
              fill="#52646d"
            >
              CANCELLATION TEST
            </text>
            <path d="M390 130V281" stroke="#a6b3b4" strokeDasharray="3 5" />
          </g>

          <path
            d="M160 104V254"
            stroke="#9d9d91"
            strokeOpacity="0.6"
            strokeDasharray="3 5"
          />

          {/* 16 Targets (shifted by -14 in y to align cleanly with plate/paper) */}
          <g transform="translate(0, -14)">
            {NEGLECT_TARGET_COORDS.map(([tx, ty, side], i) => {
              const marked = markedSet.has(i);
              const missedOpacity = side === 0 ? n.missedRevealOpacity : 0;
              return (
                <g key={i} transform={`translate(${tx} ${ty})`}>
                  <circle r="7" stroke="#53616c" strokeWidth="1.8" fill="none" />
                  {marked && (
                    <path
                      d="M-7 7L7 -7"
                      stroke="#008f85"
                      strokeWidth="3"
                      strokeLinecap="round"
                      fill="none"
                    />
                  )}
                  {missedOpacity > 0 && (
                    <circle
                      r="11"
                      stroke="#e96670"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                      fill="none"
                      opacity={missedOpacity}
                    />
                  )}
                </g>
              );
            })}

            {n.cursorVisible && (
              <circle
                cx={n.cursorX}
                cy={n.cursorY}
                r="58"
                fill={`url(#focus-${uid})`}
              />
            )}
            {scanD && (
              <path
                d={scanD}
                fill="none"
                stroke="#67e4d2"
                strokeWidth="1.5"
                strokeDasharray="3 5"
                opacity={n.cursorVisible ? 0.65 : 0.25}
              />
            )}
            {n.cursorVisible && (
              <g transform={`translate(${n.cursorX} ${n.cursorY})`}>
                <circle r="15" stroke="#67e4d2" strokeWidth="1.8" fill="none" />
                <circle r="21" stroke="#67e4d2" strokeWidth="0.7" fill="none" opacity="0.6" />
                <circle r="2.3" fill="#67e4d2" />
              </g>
            )}
          </g>

          <g
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
            fill="#aabcc8"
            textAnchor="middle"
          >
            <text x="160" y="302">PLATE TASK</text>
            <text x="390" y="302">PAPER TASK</text>
            <text x="280" y="336" fill="#67e4d2">
              {n.markedCount} / {n.totalCount} TARGETS MARKED
            </text>
          </g>
        </svg>
      </div>

      {/* Dedicated Non-Overlapping Legend, Phase & Outcome */}
      <div className="shrink-0 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span style={{ color: 'var(--ink)' }}>{n.phaseText}</span>
          <div className="flex items-center gap-3 shrink-0" style={{ color: 'var(--ink-muted)' }}>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#67e4d2' }} />
              Attended
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#ff777d' }} />
              Omitted (reveal)
            </span>
          </div>
        </div>
        <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          <strong style={{ color: 'var(--ink)' }}>Observed effect:</strong> {n.outcomeText}
        </p>
      </div>
    </div>
  );
};
