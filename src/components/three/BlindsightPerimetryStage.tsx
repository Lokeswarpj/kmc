import React, { useId } from 'react';
import type { SimulationPose } from '../../engine/clipBuilder';

function quadBezierPt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}

function getMainPathPt(f: number): [number, number] {
  // Path: M112 371 Q170 342 225 356 H385 (approx 42% along curve, 58% along line)
  if (f <= 0.42) {
    return quadBezierPt([112, 371], [170, 342], [225, 356], f / 0.42);
  }
  const lf = (f - 0.42) / 0.58;
  return [225 + (385 - 225) * lf, 356];
}

function getBypassPathPt(f: number): [number, number] {
  // Path: M112 371 Q170 400 225 401 H385
  if (f <= 0.42) {
    return quadBezierPt([112, 371], [170, 400], [225, 401], f / 0.42);
  }
  const lf = (f - 0.42) / 0.58;
  return [225 + (385 - 225) * lf, 401];
}

export const BlindsightPerimetryStage: React.FC<{
  pose: SimulationPose;
}> = ({ pose }) => {
  const uid = useId().replace(/:/g, '');
  const b = pose.blindsightMotion;

  const p1 = getMainPathPt(b.pulse1Progress);
  const p2 = getBypassPathPt(b.pulse2Progress);
  const routeColor = b.mainRouteBroken ? '#f47b83' : '#65e1d3';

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
          Behavioral Simulation // Visual-Field Perimetry
        </span>
        <span
          className="font-mono-tech px-2 py-0.5 text-[10px] uppercase tracking-wider shrink-0"
          style={{
            backgroundColor: 'var(--surface)',
            color: 'var(--ink-muted)',
            border: '1px solid var(--border)',
            borderRadius: '4px',
          }}
        >
          Illustrative
        </span>
      </div>

      {/* Calibrated Polar Perimetry & LGN -> V1 / hMT+ Pathways */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        style={{
          backgroundColor: '#0a131e',
          border: '1px solid var(--border)',
          borderRadius: '8px',
        }}
      >
        <svg
          viewBox="0 0 540 430"
          className="w-full h-full max-h-full block"
          role="img"
          aria-label="Visual field perimetry and two simplified neural pathways from LGN to V1 and hMT+"
        >
          <defs>
            <radialGradient id={`bg-${uid}`}>
              <stop stopColor="#1c3342" />
              <stop offset="1" stopColor="#0a131e" />
            </radialGradient>
            <radialGradient id={`halo-${uid}`}>
              <stop stopColor="#64ead5" stopOpacity="0.28" />
              <stop offset="1" stopColor="#64ead5" stopOpacity="0" />
            </radialGradient>
            <clipPath id={`ap-${uid}`}>
              <circle r="33" />
            </clipPath>
          </defs>

          <rect width="540" height="430" rx="10" fill={`url(#bg-${uid})`} />
          <text
            x="18"
            y="23"
            fill="#9eb6c4"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
            letterSpacing="0.8"
          >
            EXTERNAL STIMULUS VIEW / FIXATE CENTER
          </text>

          {/* Left hemifield schematic scotoma in lesion mode */}
          {b.showBlindField && (
            <path
              d="M270 43 A126 126 0 0 0 270 295Z"
              fill="#e96170"
              fillOpacity="0.12"
              stroke="#f47b83"
              strokeDasharray="5 5"
            />
          )}

          {/* Concentric 10, 20, 30 deg rings */}
          <circle cx="270" cy="169" r="42" fill="none" stroke="#496172" opacity="0.48" />
          <circle cx="270" cy="169" r="84" fill="none" stroke="#496172" opacity="0.48" />
          <circle cx="270" cy="169" r="126" fill="none" stroke="#496172" opacity="0.48" />
          <path d="M127 169H413M270 26V312" stroke="#4d6575" strokeDasharray="3 5" />
          <path d="M263 169H277M270 162V176" stroke="#f2f5f4" strokeWidth="2" />

          <g fill="#829ba9" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            <text x="310" y="161">10°</text>
            <text x="352" y="161">20°</text>
            <text x="394" y="161">30°</text>
          </g>

          {/* Clipped Moving-Dot Motion Stimulus */}
          <g transform="translate(185 169)" opacity={b.stimOpacity}>
            <circle r="49" fill={`url(#halo-${uid})`} />
            <circle r="34" fill="#132a34" stroke="#63e2d3" strokeWidth="1.5" />
            <g clipPath={`url(#ap-${uid})`}>
              {b.dotOffsets.map((d, idx) => (
                <circle key={idx} cx={d.cx} cy={d.cy} r="2.4" fill="#93eee0" />
              ))}
            </g>
            <path
              d="M-14 43H14l-6 -5m6 5-6 5"
              stroke="#65e1d3"
              strokeWidth="2"
              fill="none"
              transform={`scale(${b.motionDir} 1)`}
            />
          </g>

          {b.showBlindField && (
            <text
              x="18"
              y="309"
              fill="#f47b83"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              AFFECTED FIELD (SCHEMATIC)
            </text>
          )}

          {/* Compact Dual Neural Pathway Display */}
          <path d="M18 325H522" stroke="#304653" />
          <path
            d="M112 371 Q170 342 225 356 H385"
            stroke={routeColor}
            strokeWidth="2.5"
            strokeDasharray={b.mainRouteBroken ? '6 6' : undefined}
            fill="none"
          />
          <path
            d="M112 371 Q170 400 225 401 H385"
            stroke="#65e1d3"
            strokeWidth="2.5"
            fill="none"
          />

          <g fill="#142531" stroke="#435b69">
            <rect x="24" y="352" width="88" height="38" rx="7" />
            <rect x="385" y="339" width="128" height="34" rx="7" />
            <rect x="385" y="384" width="128" height="34" rx="7" />
          </g>
          <g
            fill="#dce8ed"
            fontSize="12"
            fontFamily="IBM Plex Mono, monospace"
            textAnchor="middle"
          >
            <text x="68" y="375">LGN</text>
            <text x="449" y="360">V1</text>
            <text x="449" y="405">hMT+</text>
          </g>

          {b.mainRouteBroken && (
            <path d="M269 348l-7 16m19-16-7 16" stroke="#f47b83" strokeWidth="3" />
          )}

          {b.pulseVisible && (
            <>
              <circle cx={p1[0]} cy={p1[1]} r="5" fill={routeColor} />
              <circle cx={p2[0]} cy={p2[1]} r="5" fill="#65e1d3" />
            </>
          )}

          <text
            x="196"
            y="341"
            fill={routeColor}
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            {b.mainRouteBroken ? 'DISRUPTED' : 'INTACT'}
          </text>
          <text
            x="206"
            y="420"
            fill="#65e1d3"
            fontSize="9"
            fontFamily="IBM Plex Mono, monospace"
          >
            POSSIBLE BYPASS
          </text>
        </svg>
      </div>

      {/* Dedicated Non-Overlapping Status Metrics & Caption */}
      <div className="shrink-0 flex flex-col gap-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div
            className="px-3 py-2 min-w-0"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
            }}
          >
            <div className="font-mono-tech text-[10px] uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Reported Awareness
            </div>
            <div
              className="text-sm font-medium mt-0.5"
              style={{ color: b.mainRouteBroken && b.awarenessText === 'Not reported' ? 'var(--lesion)' : 'var(--neural)' }}
            >
              {b.awarenessText}
            </div>
          </div>
          <div
            className="px-3 py-2 min-w-0"
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
            }}
          >
            <div className="font-mono-tech text-[10px] uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
              Behavioral Response
            </div>
            <div className="text-sm font-medium mt-0.5" style={{ color: 'var(--neural)' }}>
              {b.responseText}
            </div>
          </div>
        </div>
        <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          {b.noteText}
        </p>
      </div>
    </div>
  );
};
