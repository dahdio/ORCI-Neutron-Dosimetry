import React, { useState } from "react";

// Dark-Glass Neutron Dose Equivalent vs Position Chart (P01..P11)
export default function DoseByPositionChart({ positions = [] }) {
  const [logScale, setLogScale] = useState(true);

  if (!positions.length) {
    return (
      <div className="h-48 flex items-center justify-center text-xs text-zinc-400">
        No position dosimetry data available.
      </div>
    );
  }

  const w = 440;
  const h = 195;
  const padL = 52;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = positions.map((p) => p.Hstar10_mSv_per_Gy);
  const maxV = Math.max(...vals, 1e-4);
  const minPosV = Math.min(...vals.filter((v) => v > 0), maxV * 1e-4);
  const logMax = Math.ceil(Math.log10(maxV * 1.4));
  const logMin = Math.floor(Math.log10(Math.max(minPosV * 0.5, 1e-5)));

  const toX = (i) => padL + (i / Math.max(1, positions.length - 1)) * plotW;
  const toY = (v) => {
    if (logScale) {
      const lv = v > 0 ? Math.log10(v) : logMin;
      const t = (Math.max(logMin, Math.min(logMax, lv)) - logMin) / Math.max(1, logMax - logMin);
      return padT + plotH * (1 - t);
    }
    return padT + plotH * (1 - Math.min(1, v / (maxV * 1.15)));
  };

  const resolvedPts = positions
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.Hstar10_mSv_per_Gy > 0);
  const pathPts = resolvedPts
    .map(({ p, i }, idx) => `${idx === 0 ? "M" : "L"}${toX(i).toFixed(1)},${toY(p.Hstar10_mSv_per_Gy).toFixed(1)}`)
    .join(" ");

  const ticks = logScale
    ? Array.from({ length: logMax - logMin + 1 }, (_, k) => Math.pow(10, logMin + k))
    : [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxV * 1.15);

  return (
    <div className="relative w-full h-full">
      <button
        onClick={() => setLogScale((s) => !s)}
        className="absolute top-0 right-1 text-[10px] px-2.5 py-0.5 rounded-full btn-secondary font-semibold cursor-pointer"
      >
        {logScale ? "Log Scale" : "Linear Scale"}
      </button>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full">
        {ticks.map((tv, idx) => {
          const y = toY(tv);
          return (
            <g key={idx}>
              <line x1={padL} x2={padL + plotW} y1={y} y2={y} stroke="rgba(255,255,255,0.10)" strokeWidth="0.9" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="8.5" fill="#a1a1aa">
                {logScale ? tv.toExponential(0) : tv.toFixed(2)}
              </text>
            </g>
          );
        })}

        {pathPts && <path d={pathPts} fill="none" stroke="#ffffff" strokeWidth="2.1" />}

        {positions.map((p, i) => {
          const cx = toX(i);
          const resolved = p.Hstar10_mSv_per_Gy > 0;
          const cy = toY(p.Hstar10_mSv_per_Gy);
          return (
            <g key={p.pos_id}>
              {resolved ? (
                <circle cx={cx} cy={cy} r="4.2" fill="#075C3B" stroke="#ffffff" strokeWidth="1.5">
                  <title>{`${p.pos_id} (${p.label}): ${p.Hstar10_mSv_per_Gy.toExponential(3)} mSv/Gy (±${(100 * p.rel_stat_unc).toFixed(1)}%)`}</title>
                </circle>
              ) : (
                <circle cx={cx} cy={padT + plotH - 4} r="3.2" fill="none" stroke="#f59e0b" strokeDasharray="2 1" strokeWidth="1.3">
                  <title>{`${p.pos_id}: Unresolved (0 scored events)`}</title>
                </circle>
              )}
              <text x={cx} y={padT + plotH + 13} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#d4d4d8">
                {p.pos_id}
              </text>
            </g>
          );
        })}

        <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke="rgba(255,255,255,0.28)" />
        <line x1={padL} x2={padL} y1={padT} y2={padT + plotH} stroke="rgba(255,255,255,0.28)" />
        <text x={11} y={padT + plotH / 2} transform={`rotate(-90 11 ${padT + plotH / 2})`} textAnchor="middle" fontSize="9" fontWeight="600" fill="#e4e4e7">
          H*(10) [mSv/Gy]
        </text>
        <text x={padL + plotW / 2} y={h - 4} textAnchor="middle" fontSize="9" fontWeight="600" fill="#a1a1aa">
          ORCI Treatment Room &amp; Maze Scoring Positions
        </text>
      </svg>
    </div>
  );
}
