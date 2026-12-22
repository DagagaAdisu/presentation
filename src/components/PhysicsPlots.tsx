import React from 'react';
import { EXPERIMENTAL_ROUNDS } from '../data/slides';
import { computeMmiFromPgaG } from '../utils/seismic';

/**
 * Exact discrete high-pass frequency response curve (Report Figure 1):
 * Low-pass: g[n] = alpha * g[n-1] + (1 - alpha) * a[n]
 * High-pass: a_lin[n] = a[n] - g[n] = alpha * (a[n] - a[n-1] + a_lin[n-1])
 * Transfer function: |H(z)| with z = e^(j * 2 * pi * f / fs), alpha = 0.8, fs = 50 Hz.
 */
export const FrequencyResponsePlot: React.FC<{ dark?: boolean }> = ({ dark = false }) => {
  const alpha = 0.8;
  const fs = 50;
  const w = 360;
  const h = 104;
  const padL = 34;
  const padR = 12;
  const padT = 10;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const fMin = 0.05;
  const fMax = 20;
  const logMin = Math.log10(fMin);
  const logMax = Math.log10(fMax);

  const mapX = (f: number) => padL + ((Math.log10(f) - logMin) / (logMax - logMin)) * plotW;
  const mapY = (mag: number) => padT + (1 - Math.min(1, Math.max(0, mag))) * plotH;

  const pts: string[] = [];
  const samples = 90;
  for (let i = 0; i <= samples; i++) {
    const f = Math.pow(10, logMin + (i / samples) * (logMax - logMin));
    const omega = (2 * Math.PI * f) / fs;
    const cosW = Math.cos(omega);
    const sinW = Math.sin(omega);
    // H_lp(z) = (1 - alpha) / (1 - alpha * z^-1)
    // H_hp(z) = 1 - H_lp(z) = alpha * (1 - z^-1) / (1 - alpha * z^-1)
    const numRe = alpha * (1 - cosW);
    const numIm = alpha * sinW;
    const denRe = 1 - alpha * cosW;
    const denIm = alpha * sinW;
    const mag = Math.hypot(numRe, numIm) / Math.hypot(denRe, denIm);
    pts.push(`${i === 0 ? 'M' : 'L'}${mapX(f).toFixed(1)},${mapY(mag).toFixed(1)}`);
  }

  const cutoffX = mapX(2.0);
  const gridStroke = dark ? 'rgba(255,255,255,0.1)' : 'rgba(8,42,48,0.12)';
  const labelFill = dark ? '#A7C0C3' : '#3B5B61';
  const curveStroke = '#FF5A1F';

  return (
    <div
      className={`rounded-lg border p-2 ${
        dark ? 'bg-[#0A2228] border-white/12' : 'bg-[#EDF3F2] border-[#082A30]/12'
      }`}
    >
      <div className="flex items-center justify-between text-[10px] mb-1 px-1">
        <span className={dark ? 'text-[#C8D9DB] font-medium' : 'text-[#082A30] font-semibold'}>
          Filter gain |H(f)| — α = 0.8 at 50 Hz
        </span>
        <span className="font-mono text-[#FF5A1F]">Cutoff ≈ 2 Hz</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="High-pass frequency response curve with 2 Hz cutoff">
        {/* Horizontal gain grid */}
        {[0, 0.5, 1.0].map((v) => (
          <g key={v}>
            <line x1={padL} x2={w - padR} y1={mapY(v)} y2={mapY(v)} stroke={gridStroke} strokeWidth={1} />
            <text x={padL - 5} y={mapY(v) + 3} textAnchor="end" fontSize="8.5" fill={labelFill} fontFamily="JetBrains Mono, monospace">
              {v.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Vertical log frequency ticks */}
        {[0.1, 1, 2, 10].map((f) => (
          <g key={f}>
            <line
              x1={mapX(f)}
              x2={mapX(f)}
              y1={padT}
              y2={padT + plotH}
              stroke={f === 2 ? '#FF5A1F' : gridStroke}
              strokeWidth={f === 2 ? 1.2 : 1}
              strokeDasharray={f === 2 ? '3 2.5' : undefined}
            />
            <text
              x={mapX(f)}
              y={h - 6}
              textAnchor="middle"
              fontSize="8.5"
              fill={f === 2 ? '#FF5A1F' : labelFill}
              fontFamily="JetBrains Mono, monospace"
            >
              {f < 1 ? `${f}` : `${f}Hz`}
            </text>
          </g>
        ))}

        {/* Shaded pass band (> 2 Hz) */}
        <rect
          x={cutoffX}
          y={padT}
          width={w - padR - cutoffX}
          height={plotH}
          fill="#FF5A1F"
          opacity={0.07}
        />

        {/* Response Curve */}
        <path d={pts.join(' ')} fill="none" stroke={curveStroke} strokeWidth={2.2} strokeLinecap="round" />

        {/* Region annotations */}
        <text x={mapX(0.28)} y={padT + 14} textAnchor="middle" fontSize="8" fill={labelFill}>
          Gravity &amp; tilt attenuated
        </text>
        <text x={mapX(6.5)} y={padT + plotH - 8} textAnchor="middle" fontSize="8" fill={labelFill}>
          Seismic band passes
        </text>
      </svg>
    </div>
  );
};

interface ExperimentMmiPlotProps {
  activeRound: number | null;
  onSelectRound: (round: number) => void;
}

/**
 * Exact logarithmic comparison of Report Equation 6 vs. Table 4 Experimental Rounds (Figure 6).
 */
export const ExperimentMmiPlot: React.FC<ExperimentMmiPlotProps> = ({
  activeRound,
  onSelectRound,
}) => {
  const w = 380;
  const h = 132;
  const padL = 32;
  const padR = 14;
  const padT = 12;
  const padB = 24;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const pMin = 0.03;
  const pMax = 0.52;
  const logMin = Math.log10(pMin);
  const logMax = Math.log10(pMax);
  const mMin = 3.5;
  const mMax = 8.4;

  const mapX = (pga: number) => padL + ((Math.log10(pga) - logMin) / (logMax - logMin)) * plotW;
  const mapY = (mmi: number) => padT + ((mMax - mmi) / (mMax - mMin)) * plotH;

  // Equation 6 theoretical straight line in log10(PGA) space
  const x1 = mapX(pMin);
  const y1 = mapY(computeMmiFromPgaG(pMin));
  const x2 = mapX(pMax);
  const y2 = mapY(computeMmiFromPgaG(pMax));

  return (
    <div className="rounded-lg border border-[#082A30]/12 bg-[#EDF3F2] p-2">
      <div className="flex items-center justify-between text-[10px] mb-1 px-1">
        <span className="font-semibold text-[#082A30]">
          MMI vs. PGA (log scale) — Eq. 6 &amp; Rounds R1–R5
        </span>
        <span className="font-mono text-[#FF5A1F]">Mean Δ = 0.06 MMI</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="Experimental MMI versus PGA log-scale chart">
        {/* Horizontal MMI gridlines */}
        {[4, 5, 6, 7, 8].map((m) => (
          <g key={m}>
            <line x1={padL} x2={w - padR} y1={mapY(m)} y2={mapY(m)} stroke="rgba(8,42,48,0.12)" strokeWidth={1} />
            <text x={padL - 5} y={mapY(m) + 3} textAnchor="end" fontSize="8.5" fill="#3B5B61" fontFamily="JetBrains Mono, monospace">
              {m}
            </text>
          </g>
        ))}

        {/* Vertical log PGA ticks */}
        {[0.05, 0.1, 0.2, 0.4].map((p) => (
          <g key={p}>
            <line x1={mapX(p)} x2={mapX(p)} y1={padT} y2={padT + plotH} stroke="rgba(8,42,48,0.08)" strokeWidth={1} />
            <text x={mapX(p)} y={h - 6} textAnchor="middle" fontSize="8.5" fill="#3B5B61" fontFamily="JetBrains Mono, monospace">
              {p}g
            </text>
          </g>
        ))}

        {/* Theoretical Equation 6 line */}
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#082A30" strokeWidth={2} />

        {/* Experimental Points R1–R5 */}
        {EXPERIMENTAL_ROUNDS.map((r) => {
          const cx = mapX(r.pgaG);
          const cy = mapY(r.mmiShown);
          const isSel = activeRound === r.round;
          const labelOffsetY = r.round === 3 || r.round === 1 ? 13 : -9;
          return (
            <g
              key={r.round}
              onClick={() => onSelectRound(r.round)}
              className="cursor-pointer"
            >
              <circle
                cx={cx}
                cy={cy}
                r={isSel ? 6.5 : 4.5}
                fill="#FF5A1F"
                stroke="#FFFFFF"
                strokeWidth={isSel ? 2 : 1.3}
              />
              <text
                x={cx}
                y={cy + labelOffsetY}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight={isSel ? '700' : '600'}
                fill={isSel ? '#FF5A1F' : '#082A30'}
                fontFamily="JetBrains Mono, monospace"
              >
                R{r.round}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
