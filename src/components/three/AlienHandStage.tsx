import React, { useId } from 'react';
import { mix, type SimulationPose } from '../../engine/clipBuilder';

export const AlienHandStage: React.FC<{
  pose: SimulationPose;
}> = ({ pose }) => {
  const uid = useId().replace(/:/g, '');
  const m = pose.motorAction;
  const isCallosal = m.variant === 'callosal';
  const isFrontal = m.variant === 'frontal';
  const isPosterior = m.variant === 'posterior';

  const holeCx = mix(296, 280, m.buttonClosed);
  const holeOpacity = 1 - m.buttonClosed;
  const placketD = `M280 178 Q${mix(290, 280, m.buttonClosed)} 213 280 349`;

  const handId = `handshape-${uid}`;
  const fastenerId = `fastener-${uid}`;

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
          Behavioral Simulation // Voluntary Motor Control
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
          Illustrative
        </span>
      </div>

      {/* Tailored Jacket & Anatomical Bimanual Action SVG */}
      <div
        className="flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        style={{
          backgroundColor: '#0a111a',
          border: '1px solid var(--border)',
          borderRadius: '8px',
        }}
      >
        <svg
          viewBox="0 0 560 375"
          className="w-full h-full max-h-full block"
          role="img"
          aria-label="Front view of a jacket and two hands showing cooperative or conflicting motor actions"
        >
          <defs>
            <linearGradient id={`jacket-${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#354856" />
              <stop offset="0.46" stopColor="#22313e" />
              <stop offset="1" stopColor="#111c28" />
            </linearGradient>
            <linearGradient id={`lapel-${uid}`} x1="0" x2="1" y1="0" y2="1">
              <stop stopColor="#415563" />
              <stop offset="1" stopColor="#233441" />
            </linearGradient>
            <linearGradient id={`skin-${uid}`} x1="0" y1="0" x2="0.5" y2="1">
              <stop stopColor="#eac2a6" />
              <stop offset="0.55" stopColor="#c89479" />
              <stop offset="1" stopColor="#a76d58" />
            </linearGradient>
            <linearGradient id={`sleeve-${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#3c4e5c" />
              <stop offset="1" stopColor="#17232f" />
            </linearGradient>
            <radialGradient id={`buttonGrad-${uid}`} cx="0.35" cy="0.25">
              <stop stopColor="#647581" />
              <stop offset="1" stopColor="#17232a" />
            </radialGradient>
            <radialGradient id={`stage-${uid}`}>
              <stop stopColor="#233b45" stopOpacity="0.6" />
              <stop offset="1" stopColor="#0a111a" stopOpacity="0" />
            </radialGradient>
            <filter id={`shadow-${uid}`}>
              <feDropShadow dx="1" dy="5" stdDeviation="5" floodOpacity="0.5" />
            </filter>
            <pattern id={`grid-${uid}`} width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M28 0H0V28" stroke="#7899a7" strokeOpacity="0.055" fill="none" />
            </pattern>

            <g id={handId}>
              <path
                d="M0 13 L39 13 Q53 10 65 13 L85 -1 Q93 -6 99 0 Q104 6 96 12 L84 23 L117 19 Q128 18 130 25 Q131 30 122 33 L101 39 L125 35 Q135 34 136 42 Q136 48 126 50 L101 55 L120 53 Q129 53 129 60 Q129 66 120 68 L96 73 L108 72 Q116 72 116 78 Q115 84 105 85 L76 88 Q55 91 39 78 L0 73Z"
                fill={`url(#skin-${uid})`}
                stroke="#f5d0b0"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d="M42 15Q52 34 75 35 M79 45Q93 42 101 39 M80 59Q91 58 101 55 M78 73Q89 74 96 73 M37 75Q49 71 58 75"
                fill="none"
                stroke="#885d50"
                opacity="0.55"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M112 23l10 -1m-4 16 9 -1m-12 20 7 -1m-19 20 7 -1"
                stroke="#f4d6bf"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.65"
              />
              <path
                d="M-100 7 Q-40 0 18 10 L17 81 Q-36 87 -100 76Z"
                fill={`url(#sleeve-${uid})`}
                stroke="#435563"
              />
              <path d="M8 11L7 80" stroke="#7b8a92" opacity="0.4" />
              <path
                d="M-83 25Q-42 12 -17 20 M-74 65Q-37 77 -11 69"
                fill="none"
                stroke="#96a5ac"
                opacity="0.16"
                strokeWidth="2"
              />
              <circle cx="-7" cy="65" r="3" fill="#0c1721" stroke="#60717b" />
            </g>

            <g id={fastenerId}>
              <circle cx="280" cy="200" r="12" fill={`url(#buttonGrad-${uid})`} stroke="#6d838f" />
              <circle cx="280" cy="200" r="8.5" fill="none" stroke="#8597a0" opacity="0.35" />
              <g fill="#101b23">
                <circle cx="277" cy="197" r="1.7" />
                <circle cx="283" cy="197" r="1.7" />
                <circle cx="277" cy="203" r="1.7" />
                <circle cx="283" cy="203" r="1.7" />
              </g>
              <path d="M277 197l6 6m0 -6 -6 6" stroke="#b3b1a0" strokeWidth="1.2" />
            </g>
          </defs>

          <rect width="560" height="375" fill={`url(#grid-${uid})`} />
          <ellipse cx="280" cy="205" rx="250" ry="185" fill={`url(#stage-${uid})`} />

          {/* Jacket Torso & Lapels */}
          <path
            d="M181 54Q207 34 244 35L316 35Q353 34 379 54L423 91 399 343H161L137 91Z"
            fill={`url(#jacket-${uid})`}
            stroke="#506573"
            strokeWidth="1.3"
            filter={`url(#shadow-${uid})`}
          />
          <path d="M241 35L280 99 319 35 309 130 280 170 251 130Z" fill="#101921" />
          <path
            d="M241 35L210 49 193 105 230 113 211 134 280 173 252 99Z M319 35L350 49 367 105 330 113 349 134 280 173 308 99Z"
            fill={`url(#lapel-${uid})`}
            stroke="#607483"
            strokeOpacity="0.55"
          />
          <path
            d="M176 142Q169 239 175 331 M384 142Q391 239 385 331 M191 305H235 M325 305H369"
            stroke="#9aaeb8"
            opacity="0.2"
            fill="none"
            strokeWidth="1.5"
          />
          <path d={placketD} stroke="#0a1119" strokeWidth="4" fill="none" />
          <path
            d="M274 176L274 338"
            stroke="#8396a2"
            strokeOpacity="0.22"
            strokeDasharray="3 4"
          />

          {/* 3 Buttons */}
          <g transform="translate(0, -8)">
            <use href={`#${fastenerId}`} />
            <g transform="translate(0 67)" opacity="0.65">
              <use href={`#${fastenerId}`} />
            </g>
            <g transform="translate(0 134)" opacity="0.4">
              <use href={`#${fastenerId}`} />
            </g>

            {/* Visible moving buttonhole */}
            <ellipse
              cx={holeCx}
              cy="200"
              rx="3"
              ry="10"
              fill="#080f17"
              stroke="#657986"
              opacity={holeOpacity}
            />
          </g>

          {/* Frontal Variant Grasp Target Cylinder */}
          {isFrontal && (
            <g filter={`url(#shadow-${uid})`}>
              <rect
                x="266"
                y="168"
                width="28"
                height="86"
                rx="9"
                fill="#d97706"
                stroke="#fbbf24"
                strokeWidth="1.5"
              />
            </g>
          )}

          {/* Action Trails & Contact Pulse */}
          <circle
            cx="280"
            cy="192"
            r={m.ringR}
            stroke={m.ringColor}
            fill="none"
            strokeWidth="2"
            opacity={m.ringOpacity}
          />
          <path
            d="M100 221Q168 155 264 189"
            fill="none"
            stroke="#67e4d2"
            strokeWidth="2"
            strokeDasharray="4 6"
            opacity={m.trailROpacity}
          />
          <path
            d={isPosterior ? 'M462 245Q445 190 422 140' : 'M462 221Q397 155 296 189'}
            fill="none"
            stroke={isCallosal || isPosterior ? '#ff777d' : '#67e4d2'}
            strokeWidth="2"
            strokeDasharray="4 6"
            opacity={m.trailLOpacity}
          />

          {/* Subject Right Hand (viewer left) & Left Hand (viewer right) */}
          <g
            transform={`translate(${m.rightX} ${m.rightY - 8}) rotate(${m.rightRot})`}
            filter={`url(#shadow-${uid})`}
          >
            <use href={`#${handId}`} />
          </g>
          <g
            transform={`translate(${m.leftX} ${m.leftY - 8}) scale(-1 1) rotate(${m.leftRot})`}
            filter={`url(#shadow-${uid})`}
          >
            <use href={`#${handId}`} />
          </g>

          {/* Subject-perspective Labels */}
          <g transform="translate(20 336)" fontFamily="IBM Plex Mono, monospace" fontSize="10">
            <circle r="3" fill={isFrontal ? '#ff777d' : '#67e4d2'} />
            <text x="9" y="3" fill={isFrontal ? '#ff777d' : '#67e4d2'}>
              RIGHT HAND
            </text>
            <text x="9" y="17" fill="#aabcc8">
              {m.rightLabel}
            </text>
          </g>
          <g
            transform="translate(540 336)"
            textAnchor="end"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="10"
          >
            <circle r="3" fill={isCallosal || isPosterior ? '#ff777d' : '#67e4d2'} />
            <text x="-9" y="3" fill={isCallosal || isPosterior ? '#ff777d' : '#67e4d2'}>
              LEFT HAND
            </text>
            <text x="-9" y="17" fill="#aabcc8">
              {m.leftLabel}
            </text>
          </g>
        </svg>
      </div>

      {/* Dedicated Non-Overlapping Phase, Legend & Outcome */}
      <div className="shrink-0 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span style={{ color: 'var(--ink)' }}>{m.phaseText}</span>
          <div className="flex items-center gap-3 shrink-0" style={{ color: 'var(--ink-muted)' }}>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#67e4d2' }} />
              Fasten / assist
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#ff777d' }} />
              {isFrontal ? 'Forced grasp' : isPosterior ? 'Levitation' : 'Reverse action'}
            </span>
          </div>
        </div>
        <p className="m-0 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)', lineHeight: 1.4 }}>
          <strong style={{ color: 'var(--ink)' }}>Observed effect:</strong> {m.outcomeText}
        </p>
      </div>
    </div>
  );
};
